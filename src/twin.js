import {defaults} from './effects.js'
import {label} from './ring.js'

const tau=Math.PI*2
// Chord distance keeps each lobe continuous as it crosses zero.
const bell=(angle,width)=>Math.exp((Math.cos(angle)-1)*2/(width*width))

const motions=new WeakMap()
const visible=new WeakMap()
export function snapshot(c) {
  return visible.get(c)?.map(b=>({...b})) || []
}

const distance=(a,b)=>Math.acos(Math.cos(a-b))

// Roll once per hit, keeping even equally strong kicks varied.
function positions(kick,previous,random,fixed) {
  const intensity=Math.min(1,Math.max(0,(kick-.2)/.8))
  const roll=random()
  const count=fixed || (roll<.82*(1-intensity)**2 ? 2 : roll>1-.82*intensity**2 ? 4 : 3)
  const step=tau/count
  let best,clearance=-1
  // Jitter each sector, favouring gaps between the last hit's peaks.
  for(let attempt=0;attempt<16;attempt++) {
    const start=random()*tau
    const angles=Array.from({length:count},(_,i)=>
      (start+step*(i+.3*random()))%tau)
    if(!previous) return angles
    let gap=Infinity
    for(const angle of angles) for(const old of previous) gap=Math.min(gap,distance(angle,old))
    if(gap>clearance) {
      best=angles
      clearance=gap
    }
    if(clearance>.48) break
  }
  return best
}

// Rank the bass bands once per hit. Break near ties so even saturated
// bass has a distinct leading peak and smaller accents.
function heights(count,amp,random) {
  const scores=Array.from({length:count},(_,i)=>({
    i,level:amp(i),bias:random()*.15
  }))
  scores.sort((a,b)=>(b.level+b.bias)-(a.level+a.bias))
  const result=[]
  scores.forEach(({i,level},rank)=>{
    const weight=1-rank/(count-1)
    result[i]=.34+.54*weight+.3*level
  })
  return result
}

// Old peaks keep their angles and relative heights while fading.
export function createPeaks(random=Math.random) {
  let bursts=[],old,previousTime=-Infinity,lastHit=-Infinity,previousKick=0
  return (time,kick,amp=()=>kick,fixed=0)=>{
    if(time<previousTime || time-previousTime>.5) {
      bursts=[]
      old=undefined
      lastHit=-Infinity
      previousKick=0
    }
    const hit=time!==previousTime && time-lastHit>=.115 &&
      kick>.19 && kick-previousKick>.075
    previousTime=time
    previousKick=kick
    bursts=bursts.filter(b=>time-b.start<.36)
    if(hit) {
      const angles=positions(kick,old?.angles,random,fixed)
      old={angles,heights:heights(angles.length,amp,random),start:time,strength:kick}
      bursts.push(old)
      lastHit=time
    }
    for(const burst of bursts) {
      const age=time-burst.start
      const attack=.38+.62*Math.min(1,age/.033)
      const release=Math.max(0,1-Math.max(0,age-.033)/.327)**2
      burst.power=attack*release*(.28+.72*burst.strength)
    }
    return bursts
  }
}

export function twinPeaks(c,amp,t,colors,cover,impact,fx=defaults,key=c) {
  const {width,height}=c.canvas
  // Leave room for a fully extended peak in every direction.
  const r=Math.min(width,height)*.192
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
  let bursts=key.bursts
  if(!bursts){
    if(!motions.has(key)) motions.set(key,createPeaks())
    bursts=motions.get(key)(t,kick,amp,fx.peaks)
    visible.set(c,bursts)
  }
  // Follow the same attack and release as the peaks without stacking rapid kicks.
  let pulse=0
  for(const burst of bursts) pulse=Math.max(pulse,burst.power)
  const core=.94+.17*pulse
  // Trace delayed outlines at the original angles, even after the next kick.
  if(fx.trails) for(const burst of bursts) {
    for(let n=1;n<=3;n++) {
      const age=t-burst.start-.055*n
      if(age<0) continue
      c.strokeStyle=colors[n%3]
      c.lineWidth=.012+.02*fx.trails
      c.globalAlpha=fx.trails*(1.1-.18*n)*(1-age/.36)
      const power=Math.min(1,age/.033)*(1-age/.36)**2*(.28+.72*burst.strength)
      burst.angles.forEach((center,j)=>{
        c.beginPath()
        for(let i=-32;i<=32;i++){
          const a=center+i*.022
          const radius=core+.06+power*burst.heights[j]*bell(a-center,.36+.035*n)
          c.lineTo(radius*Math.sin(a),-radius*Math.cos(a))
        }
        c.stroke()
      })
    }
  }
  for(let layer=0;layer<2;layer++){
    const width=.31+.065*mid+.015*layer
    const offset=.035*layer
    c.beginPath()
    for(let edge=0;edge<2;edge++){
      for(let i=0;i<=384;i++){
        const angle=(edge?384-i:i)*tau/384
        let peak=0
        for(const burst of bursts) {
          for(let j=0;j<burst.angles.length;j++){
            const delta=angle-burst.angles[j]+(j%2?offset:-offset)
            peak=Math.max(peak,burst.power*bell(delta,width)*burst.heights[j])
          }
        }
        const wave=.055+mid*(.06+.05*Math.cos(6*angle))
          +high*(.022+.016*Math.cos(17*angle))
        const spread=.023+.065*peak+.032*mid
        const radius=core+peak+wave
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
  c.lineWidth=.022+.018*pulse
  for(const d of [core,core-.045]){
    c.beginPath()
    c.arc(0,0,d,0,tau)
    c.stroke()
  }
  c.strokeStyle='#ffffff'
  for(let i=0;i<3;i++){
    c.beginPath()
    c.arc(0,0,core-.022,i*tau/3,i*tau/3+.12+.35*amp(i+3))
    c.stroke()
  }
  c.restore()
}
