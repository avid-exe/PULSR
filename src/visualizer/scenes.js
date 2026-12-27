import {accents,beat,defaults} from './effects.js'
import {ripple} from './ripple.js'
import {paint} from './ring.js'
import {twinPeaks} from './twin.js'

import {cassette,vinyl} from './analog.js'
import {camera} from './camera.js'
import {cinema,direct} from './director.js'
import {cinemaStyles,cosmicStyles} from './styles.js'
import {cosmos} from './cosmos.js'
import {tunnel} from './tunnel.js'
import {chrome} from './chrome.js'

let three
export function enableThree(draw){three=draw}
export {styles} from './styles.js'
export function scene(c,bands,colors,gain,t,cover,style='Orbit',size=1,samples,impact=0,fx=defaults,mirror,rhythm=beat(c,t,impact),sky) {
  const {width:w,height:h}=c.canvas
  if(!mirror) c.clearRect(0,0,w,h)
  // Orbit's outer ticks already reach 98% of the canvas at rest.
  const room=style==='Orbit' ? 1-.08*fx.punch : 1
  const cosmic=cosmicStyles.includes(style)
  const cinematic=cinemaStyles.includes(style)
  const immersive=style==='Inside the Bass'||cosmic||cinematic
  const zoom=immersive ? size : size*room*(1+.10*fx.punch*rhythm.pulse)
  // The player has a separate background. Exports already have one on the target.
  if(!immersive && sky) ripple(sky.context,t,rhythm.hits,fx.shock,sky.centerY)
  else if(!immersive && mirror) ripple(c,t,rhythm.hits,fx.shock,h/2)
  c.save()
  if((cosmic || cinematic) && sky) c.translate(w*(sky.focusX??.5),h*(sky.focusY??.5))
  else c.translate(w/2,h/2)
  let starScale=1
  if(fx.camera && fx.camera!=='Still'){
    const view=camera(fx.camera,t,impact)
    c.translate(view.x*w,view.y*h)
    c.rotate(view.angle)
    // Keep the singularity framed. Dolly and Roll affect star depth only.
    if(style==='Black Hole') starScale=view.scale
    else c.scale(view.scale,view.scale)
  }
  c.scale(zoom,zoom)
  if(!immersive) accents(c,t,rhythm,colors,fx,style==='Orbit')
  // A transparent embed can only refract its own glow and particles.
  if(!immersive && !sky && (fx.glow || fx.particles)) {
    c.save()
    c.setTransform(1,0,0,1,0,0)
    ripple(c,t,rhythm.hits,fx.shock,h/2)
    c.restore()
  }
  const width=Math.min(w*.89,h*2.4)
  const amp=i=>Math.min(1,gain*bands[i])
  const gradient=c.createLinearGradient(-width/2,0,width/2,0)
  colors.forEach((color,i)=>gradient.addColorStop(i/2,color))
  c.fillStyle=c.strokeStyle=gradient
  const r=Math.min(w,h)*.46
  if(style==='Director Mode'){
    if(!mirror || !rhythm.shot) rhythm.shot=direct(rhythm.shot,t,amp,rhythm,fx)
  }else if(!mirror) rhythm.shot=null
  if(cinematic){
    cinema(c,r,t,colors,amp,rhythm,fx,style,sky?.mobile,three,!!mirror)
  } else if(three&&(immersive||style==='3D Vinyl'||style==='Cassette'||style==='Liquid Chrome')&&
      three(c,r,t,colors,amp,rhythm,fx,style,sky?.mobile,cover,sky?.context||(mirror?c:null),starScale,!!mirror)){
    c.restore()
    return
  } else if(cosmic) {
    cosmos(c,r,t,colors,amp,rhythm,fx,style,sky?.context || (mirror?c:null),sky?.mobile,starScale)
  } else if(immersive) {
    tunnel(c,r,t,colors,amp,rhythm,fx)
  } else if(style==='3D Vinyl') {
    vinyl(c,r,t,colors,cover,amp,fx.hover)
  } else if(style==='Liquid Chrome') {
    chrome(c,r,t,colors,amp,impact,fx.hover)
  } else if(style==='Cassette') {
    cassette(c,r,t,colors,amp,fx.tapeKey)
  } else if(style==='Twin Peaks') {
    twinPeaks(c,amp,t,colors,cover,impact,fx,mirror)
  } else if(style==='Spectrum') {
    for(let i=0;i<48;i++) {
      const bin=i*11/47
      const a=Math.floor(bin),f=bin-a
      const height=h*(.015+(.78+.16*impact*(1-i/48))*((1-f)*amp(a)+f*amp(Math.min(11,a+1))))
      c.beginPath()
      c.roundRect((i-24)*width/48,-height/2,width/64,height,width/128)
      c.fill()
    }
  } else if(style==='Particles') {
    const r=Math.min(w,h)*.26
    for(let i=0;i<850;i++){
      const a=i*2.39996+t*(.07+.012*(i%9))
      const band=Math.floor(i*12/850)
      const power=amp(band)
      const d=r*(.38+band*.058+power*(.1+.72*(i%23)/23)+impact*.55*(1-band/11))
      c.globalAlpha=.24+.7*power
      c.fillStyle=colors[band%3]
      c.beginPath()
      c.arc(d*Math.cos(a),d*Math.sin(a),Math.max(.8,r*(.004+.016*power)),0,Math.PI*2)
      c.fill()
    }
  } else if(style==='Waveform') {
    c.lineWidth=Math.max(1.5,w/800)
    c.beginPath()
    for(let i=0;i<512;i++){
      const x=i/511
      const value=samples ? samples[i] : Math.sin(x*60+t)*bands[Math.floor(x*11.99)]
      c.lineTo((x-.5)*width,Math.max(-1,Math.min(1,value*gain*(1+impact*.85)))*h*.44)
    }
    c.stroke()
  } else {
    c.translate(-w/2,-h/2)
    paint(c,bands,colors,gain,t,cover,impact)
  }
  c.restore()
}

// Cache only the static blur, separately for the preview and export sizes.
// A different cover or a resize invalidates it. Video frames always draw live.
const blurred=new WeakMap()
export function releaseBackdrop(c){blurred.delete(c)}
export function backdrop(c,image,blur=true) {
  if(!blur) return drawBackdrop(c,image,false)
  const {width,height}=c.canvas
  if(!width || !height) return
  let cached=blurred.get(c)
  if(!cached || cached.image!==image || cached.layer.width!==width || cached.layer.height!==height){
    const layer=document.createElement('canvas')
    layer.width=width
    layer.height=height
    drawBackdrop(layer.getContext('2d'),image,true)
    cached={layer,image}
    blurred.set(c,cached)
  }
  c.drawImage(cached.layer,0,0)
}
function drawBackdrop(c,image,blur) {
  const {width:w,height:h}=c.canvas
  const width=image.videoWidth||image.width,height=image.videoHeight||image.height
  const s=Math.max(w/width,h/height)*(blur?1.2:1)
  c.save()
  c.globalAlpha=blur?.36:.58
  if(blur) c.filter='blur(24px)'
  c.drawImage(image,(w-width*s)/2,(h-height*s)/2,width*s,height*s)
  c.restore()
}
