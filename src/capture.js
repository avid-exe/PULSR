// Run on the Web Audio rendering thread, independently of canvas and encoder load.
class StereoCapture extends AudioWorkletProcessor {
  constructor(){
    super()
    this.channels=[new Float32Array(8192),new Float32Array(8192)]
    this.used=0
    this.done=false
    this.port.onmessage=()=>{
      this.done=true
      this.flush()
      this.port.postMessage(null)
    }
  }
  flush(){
    if(!this.used) return
    this.port.postMessage(this.channels.map(channel=>channel.slice(0,this.used)))
    this.used=0
  }
  process([input]){
    if(this.done) return false
    if(!input.length) return true
    for(let offset=0;offset<input[0].length;){
      const count=Math.min(8192-this.used,input[0].length-offset)
      for(let i=0;i<2;i++){
        this.channels[i].set((input[i]||input[0]).subarray(offset,offset+count),this.used)
      }
      this.used+=count
      offset+=count
      if(this.used===8192) this.flush()
    }
    return true
  }
}
registerProcessor('pulsr-stereo',StereoCapture)
