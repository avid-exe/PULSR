import {accelerated} from './gpu.js'

const {sin,cos,exp}=Math
const tau=Math.PI*2
let placeholder,key
function sleeve(colors){
  const id=colors.join()
  if(key===id) return placeholder
  key=id
  const canvas=placeholder=document.createElement('canvas')
  canvas.width=canvas.height=384
  const c=canvas.getContext('2d')
  const g=c.createLinearGradient(0,0,384,384)
  colors.forEach((color,i)=>g.addColorStop(i/2,color))
  c.fillStyle=g
  c.fillRect(0,0,384,384)
  c.fillStyle='#111118'
  for(const [i,h] of [36,91,142,91,36].entries()){
    c.beginPath()
    c.roundRect(118+33*i,192-h/2,16,h,8)
    c.fill()
  }
  return canvas
}

function halo(c,r,color,strength){
  if(!strength) return
  const g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,color)
  g.addColorStop(1,'transparent')
  c.fillStyle=g
  c.globalAlpha=strength
  c.fillRect(-r,-r,r*2,r*2)
  c.globalAlpha=1
}

// A brief attack followed by a much longer return to the original pixels.
export function scatter(t,hits){
  let amount=0
  for(const hit of hits){
    const age=t-hit.start
    if(age>=0 && age<1) amount=Math.max(amount,Math.sqrt(hit.power)*(1-exp(-age*30))*(1-age)**3)
  }
  return amount
}

export function coverBurst(c,r,t,colors,cover,rhythm,fx,mobile){
  const image=cover||sleeve(colors)
  const {x=0,y=0,power=0}=fx.hover||{}
  const px=x*power,py=y*power
  const clock=t*fx.travelSpeed*1.6+(fx.timeOffset??0)
  const force=fx.gravity*Math.min(1,scatter(t,rhythm.hits)*1.65+.23*power)
  const n=Math.round(32+fx.particles*(mobile?72:128))
  c.translate(px*r*.14*fx.drift,py*r*.14*fx.drift)
  halo(c,r*1.3,colors[0],fx.glow*.39)
  const half=.65*r
  const fade=Math.min(1,force*8)
  if(fade<1){
    c.globalAlpha=1-fade
    c.drawImage(image,-half,-half,half*2,half*2)
  }
  c.globalAlpha=fade
  if(!fade || accelerated(c,half/.42,mobile,colors,image,[n,force,fx.distortion,fx.drift],[clock,0,0,fx.glow],[px,py])) return
  // Canvas fallback samples the same source in larger tiles.
  const side=Math.min(n,Math.round(22+fx.particles*(mobile?26:46)))
  const step=2*half/side
  for(let i=0;i<side*side;i++){
    const a=i%side,b=Math.floor(i/side)
    const seed=sin(i*78.23)*.5+.5
    const angle=i*2.4+clock*.3
    const flight=force*(.3+.85*seed)
    const turn=flight*fx.distortion*3.5
    const u=(a+.5)*step-half,v=(b+.5)*step-half
    const dx=u+flight*(u*1.37+sin(angle)*half*.8)
    const dy=v+flight*(v*1.37+cos(angle)*half*.8)
    c.drawImage(image,a*image.width/side,b*image.height/side,image.width/side,image.height/side,
      dx*cos(turn)-dy*sin(turn)-step/2,dy*cos(turn)+dx*sin(turn)-step/2,step,step)
  }
}

export function ferrofluid(c,r,t,colors,amp,rhythm,fx,mobile){
  const {x=0,y=0,power=0}=fx.hover||{}
  const px=x*power,py=y*power
  const clock=t*fx.travelSpeed*1.6+(fx.timeOffset??0)
  const bass=(amp(0)+amp(1)+amp(2))/3
  const kick=rhythm.pulse
  c.translate(r*.17*px,r*.17*py)
  c.rotate(fx.drift*.34*sin(clock*.83))
  halo(c,r,colors[1],fx.glow*.36)
  const drawn=accelerated(c,r,mobile,colors,null,[mobile?96:160,fx.distortion,power,fx.gravity],
    [clock,bass,kick,fx.glow],[px*.64,-py*.64])
  if(!drawn){
    const metal=c.createLinearGradient(-r*.3,-r*.64,r*.3,r*.57)
    ;['#070712',colors[0],'white','#151226',colors[1],'#080817',colors[2]].forEach((color,i)=>metal.addColorStop(i/6,color))
    c.fillStyle=metal
    for(let layer=0;layer<5;layer++){
      c.beginPath()
      for(let j=0;j<=420;j++){
        const a=tau*j/420
        const spikes=(.5+.5*cos(a*Math.round(11+fx.distortion*22)+clock+layer*.6))**6
        const d=r*(.44+.06*bass+.045*sin(a*5+clock)+spikes*fx.gravity*(.18+.42*kick)+.12*(px*cos(a)+py*sin(a)))*(1-layer*.13)
        c.lineTo(d*cos(a),d*sin(a))
      }
      c.closePath()
      c.fill()
      c.strokeStyle=colors[layer%3]
      c.lineWidth=r*.004
      c.stroke()
      c.rotate(.19)
    }
  }
  for(let i=0;i<Math.floor(fx.particles*62);i++){
    const a=i*2.4+clock*.21
    const d=r*(.62+.27*sin(i*38)**2+.18*kick)
    c.fillStyle=colors[i%3]
    c.globalAlpha=.35+.6*amp(i%12)
    c.beginPath()
    c.arc(d*cos(a),d*sin(a),r*(.002+.009*amp(i%12)),0,tau)
    c.fill()
  }
}
