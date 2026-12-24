const modules=new WeakMap()
export async function prepareCapture(ctx){
  if(!modules.has(ctx)) modules.set(ctx,ctx.audioWorklet.addModule('/src/capture.js'))
  await modules.get(ctx)
}

export function captureAudio(ctx,analyser,source,onError,duration,onLimit){
  const node=new AudioWorkletNode(ctx,'pulsr-stereo',{
    processorOptions:{frames:duration ? Math.max(1,Math.round(duration*ctx.sampleRate)) : Infinity},
    numberOfOutputs:0,channelCount:2,channelCountMode:'explicit'
  })
  let pending,frames=0,writing=Promise.resolve(),resolveStop,cancelled=false
  const stopped=new Promise(resolve=>resolveStop=resolve)
  function write(channels,last){
    const length=channels[0].length
    // Silent Canvas exports use the worklet as a sample-accurate clock only.
    if(!source){frames+=length;return}
    const buffer=ctx.createBuffer(2,length,ctx.sampleRate)
    const fade=Math.round(ctx.sampleRate*.005)
    for(let c=0;c<2;c++){
      const out=buffer.getChannelData(c)
      for(let i=0;i<length;i++){
        const envelope=Math.min(1,(frames+i)/fade,last?(length-1-i)/fade:1)
        out[i]=channels[c][i]*.86*envelope
      }
    }
    frames+=length
    writing=writing.then(()=>cancelled?undefined:source.add(buffer)).catch(onError)
  }
  function disconnect(){
    if(cancelled) return
    cancelled=true
    analyser.disconnect(node)
    node.port.close()
    resolveStop()
  }
  node.onprocessorerror=onError
  node.port.onmessage=({data})=>{
    if(cancelled) return
    if(pending) write(pending,!data)
    pending=data
    if(!data){
      resolveStop()
      if(duration && frames>=Math.round(duration*ctx.sampleRate)) onLimit()
    }
  }
  analyser.connect(node)
  return {
    cancel:disconnect,
    async finish(){
      node.port.postMessage('stop')
      await stopped
      await writing
      disconnect()
      if(!frames) throw Error('No captured audio')
      source?.close()
      return frames/ctx.sampleRate
    }
  }
}
