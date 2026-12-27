import {prepareThree} from '../visualizer/accelerate.js'
import {scene,styles} from '../visualizer/scenes.js'
import {createImpact} from '../audio/spectrum.js'
const detectImpact=createImpact()
const [room,mode]=location.hash.slice(1).split('/')
document.body.classList.toggle('obs',mode==='obs')
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d'),message=document.querySelector('p')
function resize(){
  canvas.width=innerWidth*Math.min(devicePixelRatio,2)
  canvas.height=innerHeight*Math.min(devicePixelRatio,2)
}
resize()
window.onresize=resize
const socket=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/live?watch='+encodeURIComponent(room))
socket.binaryType='arraybuffer'
let timer, last=-Infinity
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function idle(reason) {
  c.clearRect(0,0,canvas.width,canvas.height)
  message.textContent=reason
  message.hidden=false
}
socket.onmessage=e=>{
  const data=new Uint8Array(e.data)
  const now=performance.now()
  if(data.length!==24 || (reduced.matches && now-last<200)) return
  const dt=(now-last)/1000
  last=now
  const levels=Float32Array.from(data.slice(0,12),n=>n/255)
  const hex=Array.from(data.slice(12,21),n=>n.toString(16).padStart(2,'0')).join('')
  const colors=hex.match(/.{6}/g).map(x=>'#'+x)
  message.hidden=true
  prepareThree(styles[data[21]])
  scene(c,levels,colors,data[23]/100,reduced.matches?0:now/1000,null,styles[data[21]],data[22]/100,null,reduced.matches?0:detectImpact(levels,dt))
  clearTimeout(timer)
  timer=setTimeout(()=>idle('Waiting for music…'),2000)
}
socket.onclose=()=>{clearTimeout(timer);idle('This live link ended or is unavailable')}
