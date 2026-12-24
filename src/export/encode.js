import {loopFrames} from './loop.js'
import {videoRate,audioRate} from './clip.js'
import {captureAudio,prepareCapture} from './audio-track.js'
import {registerAacEncoder} from '@mediabunny/aac-encoder'
import {CanvasSource,Output,BufferTarget,Mp4OutputFormat,MkvOutputFormat,MediaStreamVideoTrackSource,
  AudioBufferSource,canEncodeVideo,canEncodeAudio} from 'mediabunny'

export async function encode(stream,{ctx,analyser},format,width,height,fps,onError,duration,onLimit,loop=false) {
  await prepareCapture(ctx)
  const videoConfig={width,height,bitrate:videoRate(Math.min(width,height))}
  const audioConfig={sampleRate:ctx.sampleRate,numberOfChannels:2,bitrate:audioRate}
  const avc=await canEncodeVideo('avc',videoConfig)
  if(!loop && format==='MP4' && avc && !await canEncodeAudio('aac',audioConfig)) registerAacEncoder()
  const mp4=format==='MP4' && avc && (loop || await canEncodeAudio('aac',audioConfig))
  const codec=avc?'avc':await canEncodeVideo('vp9',videoConfig)?'vp9':'vp8'
  if(!mp4 && !((loop || await canEncodeAudio('opus',audioConfig)) && await canEncodeVideo(codec,videoConfig)))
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
  const audioSource=loop?null:new AudioBufferSource({
    codec:mp4?'aac':'opus',bitrate:audioConfig.bitrate,onEncodedPacket:()=>packets++
  })
  output.addVideoTrack(videoSource)
  if(audioSource) output.addAudioTrack(audioSource)
  const ext=mp4?'mp4':'mkv'
  // Capture lightweight scene snapshots while audio plays. Render on a fixed
  // timeline after Stop so slow 4K encodes cannot stall the audio meter.
  const timeline=[]
  const controller=new AbortController()
  let start,capture,failed=false
  const session={
    ext,
    capture:deferred?freeze=>{
      const time=ctx.currentTime-start
      timeline.push({time,...freeze()})
    }:null,
    async finish(progress,mark){
      const duration=await capture.finish()
      controller.signal.throwIfAborted()
      if(failed) throw Error('Audio capture interrupted')
      if(deferred){
        mark('Rendering video')
        if(!timeline.length) throw Error('No visual frames captured')
        const count=Math.max(1,Math.round(duration*fps))
        const dissolve=loop?loopFrames(fps,count):null
        const c=stream.getContext('2d')
        try {
          for(let i=0,j=0;i<count;i++){
            controller.signal.throwIfAborted()
            const t=i/fps
            // Drop each snapshot as soon as interpolation no longer needs it.
            while(j+1<timeline.length && timeline[j+1].time<=t) timeline[j++]=null
            c.fillStyle='#0a0a0a'
            c.fillRect(0,0,width,height)
            const now=timeline[j],next=timeline[j+1]
            const mix=next && next.time>now.time?(t-now.time)/(next.time-now.time):0
            now.paint(c,next?.state,mix,1/fps)
            mark('Rendering video')
            const timestamp=dissolve?await dissolve.frame(c,i):t
            if(timestamp===null) continue
            await videoSource.add(timestamp,1/fps)
            progress(Math.round((i+1)*100/count))
            if(i%4===3) await new Promise(resolve=>setTimeout(resolve,0))
          }
        } finally {dissolve?.release()}
      }
      controller.signal.throwIfAborted()
      timeline.length=0
      mark('Finalizing file')
      await output.finalize()
      controller.signal.throwIfAborted()
      if(!frames || (!loop && !packets)) throw Error('Incomplete recording')
      return new Blob([target.buffer],{type:mp4?'video/mp4':'video/x-matroska'})
    },
    cancel(){
      controller.abort()
      timeline.length=0
      capture?.cancel()
      return output.cancel().catch(()=>{})
    }
  }
  if(!deferred) videoSource.errorPromise.catch(()=>onError(session))
  try {
    await output.start()
    start=ctx.currentTime
    capture=captureAudio(ctx,analyser,audioSource,()=>{
      failed=true
      session.cancel()
      onError(session)
    },duration,onLimit)
  } catch(e){session.cancel();throw e}
  return session
}
