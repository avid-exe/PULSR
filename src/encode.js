import {registerAacEncoder} from '@mediabunny/aac-encoder'
import {CanvasSource,Output,BufferTarget,Mp4OutputFormat,MkvOutputFormat,MediaStreamVideoTrackSource,
  MediaStreamAudioTrackSource,canEncodeVideo,canEncodeAudio} from 'mediabunny'

export async function encode(stream,audio,format,width,height,fps,onError) {
  const videoConfig={width,height,bitrate:fps===30?65000000:28000000}
  const audioConfig={sampleRate:audio.getSettings().sampleRate||48000,numberOfChannels:2,bitrate:256000}
  const avc=await canEncodeVideo('avc',videoConfig)
  if(format==='MP4' && avc && !await canEncodeAudio('aac',audioConfig)) registerAacEncoder()
  const mp4=format==='MP4' && avc && await canEncodeAudio('aac',audioConfig)
  const codec=avc?'avc':await canEncodeVideo('vp9',videoConfig)?'vp9':'vp8'
  if(!mp4 && !(await canEncodeAudio('opus',audioConfig) && await canEncodeVideo(codec,videoConfig)))
    throw Error('No supported encoder')
  const target=new BufferTarget()
  const output=new Output({target,format:mp4?new Mp4OutputFormat():new MkvOutputFormat()})
  let frames=0,packets=0
  const deferred=stream instanceof HTMLCanvasElement
  const config={
    codec,bitrate:videoConfig.bitrate,latencyMode:deferred?'quality':'realtime',onEncodedPacket:()=>frames++
  }
  const videoSource=deferred?new CanvasSource(stream,config)
    :new MediaStreamVideoTrackSource(stream.getVideoTracks()[0],config,{frameRate:null})
  const audioSource=new MediaStreamAudioTrackSource(audio,{
    codec:mp4?'aac':'opus',bitrate:audioConfig.bitrate,onEncodedPacket:()=>packets++
  })
  output.addVideoTrack(videoSource)
  output.addAudioTrack(audioSource)
  const ext=mp4?'mp4':'mkv'
  // Capture lightweight scene snapshots while audio plays. Render on a fixed
  // timeline after Stop so slow 4K encodes cannot stall the audio meter.
  const timeline=[]
  let start
  const session={
    ext,
    capture:deferred?freeze=>{
      const time=(performance.now()-start)/1000
      timeline.push({time,draw:freeze()})
    }:null,
    async finish(progress){
      if(deferred){
        audioSource.close()
        if(!timeline.length) throw Error('No visual frames captured')
        const count=Math.max(1,Math.round((performance.now()-start)*fps/1000))
        const c=stream.getContext('2d')
        for(let i=0,j=0;i<count;i++){
          const t=i/fps
          while(j+1<timeline.length && timeline[j+1].time<=t) j++
          c.fillStyle='#08090f'
          c.fillRect(0,0,width,height)
          timeline[j].draw(c)
          await videoSource.add(t,1/fps)
          progress(Math.round((i+1)*100/count))
        }
      }
      await output.finalize()
      if(!frames || !packets) throw Error('Incomplete recording')
      return new Blob([target.buffer],{type:mp4?'video/mp4':'video/x-matroska'})
    },
    cancel:()=>output.cancel().catch(()=>{})
  }
  if(!deferred) videoSource.errorPromise.catch(()=>onError(session))
  audioSource.errorPromise.catch(()=>onError(session))
  try {await output.start()} catch(e){session.cancel();throw e}
  start=performance.now()
  return session
}
