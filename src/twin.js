import {label} from './ring.js'

const tau=Math.PI*2
// Chord distance keeps each lobe continuous as it crosses zero.
const bell=(angle,width)=>Math.exp((Math.cos(angle)-1)*2/(width*width))

const motions=new WeakMap()

// Choose a new course on an attack, then ease into it. Playback time
// keeps a paused frame still, including while the canvas is resized.
export function createDrift(random=Math.random) {
  let angle=0, spread=0, desiredSpread=0, speed=0, target=0
  let previousTime=0, previousKick=0, elapsed=0, interval=0
  return (time,kick)=>{
    const dt=Math.min(.08,Math.max(0,time-previousTime))
    previousTime=time
    if(!dt) return {angle,spread}
    elapsed+=dt
    const hit=kick>.42 && previousKick<=.42
    previousKick=kick
    if(elapsed>=interval || (hit && elapsed>.38)) {
      const direction=target===0 ? (random()<.5?-1:1) : Math.sign(target)*(random()<.28?-1:1)
      target=direction*(.65+random()*1.15)
      desiredSpread=random()*.37-.08
      elapsed=0
      interval=1.3+random()*1.7
    }
    speed+=(target-speed)*(1-Math.exp(-dt*6))
    spread+=(desiredSpread-spread)*(1-Math.exp(-dt*4))
    angle+=speed*dt*(1+1.6*kick)
    return {angle,spread}
  }
}

export function createPeaks(random=Math.random) {
  const first=createDrift(random), second=createDrift(random)
  return (time,kick)=>{
    const left=first(time,kick), right=second(time,kick)
    // Independent wandering within opposing sectors prevents bunching.
    const a=left.angle+.29*Math.sin(right.angle)+left.spread
    const b=left.angle+Math.PI+.29*Math.sin(left.angle*1.3)-right.spread+.2
    return [a,b]
  }
}

// The two bass peaks share the kick but respond to different low bands.
// Midrange lobes occupy the gaps on either side, even on sustained bass.
export function twinPeaks(c,amp,t,colors,cover,impact) {
  const {width,height}=c.canvas
  // Leave room for a fully extended peak in every direction.
  const r=Math.min(width,height)*.206
  const low=.48*amp(0)+.36*amp(1)+.16*amp(2)
  const mid=(amp(3)+amp(4)+amp(5)+amp(6))*.25
  const high=(amp(8)+amp(9)+amp(10)+amp(11))*.25
  const kick=impact*(.72+.28*low)
  c.save()
  c.scale(r,r)
  const ink=c.createLinearGradient(-1,-1.4,1,1)
  ink.addColorStop(0,colors[0])
  ink.addColorStop(.5,colors[1])
  ink.addColorStop(1,colors[2])
  c.fillStyle=ink
  for(let i=0;i<96;i++){
    const phase=i*.618034+t*(.025+.008*(i%5))
    const y=(phase%1-.5)*4.4
    const x=((i*.75487766)%1-.5)*5.6-y*.38
    c.globalAlpha=(.15+.65*high)*Math.max(0,1-(y/2.2)**4)
    c.beginPath()
    c.ellipse(x,y,.006,.012+.025*high,.4,0,tau)
    c.fill()
  }
  c.globalAlpha=1
  const core=.94+.06*kick
  if(!motions.has(c)) motions.set(c,createPeaks())
  const [first,second]=motions.get(c)(t,kick)
  const gap=(first+second)/2
  const base=.3+.22*low+.5*kick
  const strengthA=base+.19*amp(0)
  const strengthB=base+.19*amp(1)
  for(let layer=0;layer<2;layer++){
    const width=.31+.065*mid+.015*layer
    const offset=.035*layer
    c.beginPath()
    for(let edge=0;edge<2;edge++){
      for(let i=0;i<=384;i++){
        const angle=(edge?384-i:i)*tau/384
        const a=bell(angle-first-offset,width)
        const b=bell(angle-second+offset,width)
        const sideA=bell(angle-gap-.14*amp(4),.39)
        const sideB=bell(angle-gap-Math.PI+.14*amp(6),.39)
        const sides=sideA*(.13+.35*amp(3)+.19*kick)+sideB*(.13+.35*amp(5)+.19*kick)
        const wave=.055+.035*mid+high*(.022+.016*Math.cos(17*angle-5*t))
        const spread=.023+.065*(a+b)+.032*mid
        const radius=core+a*strengthA+b*strengthB+sides+wave
          -(layer*1.32+edge)*spread
        c.lineTo(radius*Math.sin(angle),-radius*Math.cos(angle))
      }
      c.closePath()
    }
    c.fillStyle=ink
    c.globalAlpha=layer?.78:1
    c.fill('evenodd')
  }
  c.globalAlpha=1
  c.fillStyle='#08090e'
  c.beginPath()
  c.arc(0,0,core,0,tau)
  c.fill()
  label(c,core*.94,colors,cover)
  c.strokeStyle=ink
  c.lineWidth=.022+.012*kick
  for(const d of [core,core-.045]){
    c.beginPath()
    c.arc(0,0,d,0,tau)
    c.stroke()
  }
  c.rotate(t*.32)
  c.strokeStyle='#ffffff'
  for(let i=0;i<3;i++){
    c.beginPath()
    c.arc(0,0,core-.022,i*tau/3,i*tau/3+.12+.35*amp(i+3))
    c.stroke()
  }
  c.restore()
}
