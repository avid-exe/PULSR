import {waveRate,waveSpan} from './effects.js'

const tau=2*Math.PI
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

// The same point in the tunnel keeps its angle and colour as the camera
// passes it. Only the visible section of the helix needs to be projected.
const columns=120
const spokes=Array.from({length:columns},(_,i)=>{
  const angle=tau*i/columns
  return {x:Math.cos(angle),y:Math.sin(angle),band:Math.round((1-Math.cos(6*angle))*5.5)}
})
export function travel(t,hits,punch=1){
  // Accelerate on attack, then ease back to cruising speed. The displacement
  // reaches zero before the beat leaves the shared history.
  let distance=t*6
  for(const hit of hits){
    const age=t-hit.start
    if(age>=0 && age<1) distance+=punch*hit.power*.92*(1-Math.exp(-age*24))*(1-age)**2
  }
  return distance
}

// Project a crest and trailing trough onto the existing geometry. The
// logarithmic radius keeps the wave visible both deep inside and up close.
export function tunnelWave(t,hits,{shock,waveSpeed=.5,waveWidth=.5}){
  if(!shock || !hits.length) return null
  const duration=.65/waveRate(waveSpeed)
  const width=.165*waveSpan(waveWidth)
  const waves=[]
  for(const hit of hits){
    const u=(t-hit.start)/duration
    if(u<0 || u>=1) continue
    const strength=shock*Math.sqrt(hit.power)*smooth(u/.09)*smooth((1-u)/.16)
    waves.push({center:u*1.14-.04,strength})
  }
  if(!waves.length) return null
  return radius=>{
    const depth=Math.log(radius/.12)/3.65
    let offset=0
    for(const wave of waves){
      const d=(depth-wave.center)/width
      if(d>1 || d< -2) continue
      offset+=wave.strength*(smooth(1-Math.abs(d))-.46*smooth(1-Math.abs(d+1)))
    }
    return 1+.34*Math.max(-.65,Math.min(1.2,offset))
  }
}

export function tunnel(c,r,t,colors,amp,rhythm,fx){
  if(!r) return
  const bass=(amp(0)+amp(1)+amp(2))/3
  const wave=tunnelWave(t,rhythm.hits,fx)
  const twist=2*(fx.twist??.5)
  const dive=smooth((t-.25)/2.15)
  const distance=travel(t,rhythm.hits,fx.punch)
  const front=Math.floor(distance)
  const depth=r<150?32:54
  const span=Math.hypot(c.canvas.width,c.canvas.height)
  const values=Array.from({length:12},(_,i)=>amp(i))
  const farX=r*.23*Math.sin(t*.65)*dive
  const farY=r*.17*Math.sin(t*.83)*dive
  // Keep the light steady even on consecutive full-strength hits.
  c.save()
  c.globalCompositeOperation='lighter'
  const haze=c.createRadialGradient(farX,farY,0,farX,farY,r*.85)
  haze.addColorStop(0,colors[2])
  haze.addColorStop(.23,colors[0])
  haze.addColorStop(.6,colors[1])
  haze.addColorStop(1,'transparent')
  c.globalAlpha=.13*fx.glow
  c.fillStyle=haze
  c.fillRect(farX-r,farY-r,2*r,2*r)
  c.lineCap='round'
  for(let row=depth;row>=1;row--){
    const id=front+row
    const z=id-distance+5.6*(1-dive)
    const radius=r*5/(z+.46)
    if(radius>span) continue
    const near=radius/r
    const fog=smooth(1-row/depth)
    const bend=1/(1+near*near*2)
    const x=farX*bend+Math.sin(id*.09-t)*r*.115*dive*bend
    const y=farY*bend+Math.cos(id*.11+t*.5)*r*.12*dive*bend
    // Anchor the twist control near the viewer even late in a long song.
    const angle=t*.23+distance*.043+twist*((id-distance)*.043+.16*Math.sin(id*.15+t*.52))
    const power=values[id%12]
    const spark=id%7===0
    const bright=spark?1:.58+.41*power
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.globalAlpha=clamp((.16+.81*fog)*bright*smooth(depth-row))
    c.strokeStyle=colors[Math.floor(id/4)%3]
    c.lineWidth=Math.max(.72,r*.006*near*(1+power))*(spark?1.45:1)
    const swell=wave?wave(near):1
    const length=1+(.022+.15*Math.max(0,swell-1)+.024*power)*near
    const flare=1+.05*Math.sin(id*.46+t)+.09*bass
    c.beginPath()
    for(let j=0;j<columns;j++){
      const point=spokes[j]
      const level=values[point.band]
      const d=radius*swell*(flare+.21*level*Math.sin(j*.314159+id*.25+t)+.05*values[(j+id)%12])
      const px=point.x*d,py=point.y*d
      c.moveTo(px,py)
      c.lineTo(px*length,py*length)
    }
    c.stroke()
    c.restore()
  }
  // Twelve twisted strands run along the walls. Project short segments
  // toward the camera, fading their tail into the distant particles.
  for(let band=0;band<12;band++){
    const level=values[band]
    const base=band*tau/12+t*.35
    const width=.49+.16*level+.08*Math.cos(base*3+t)
    const path=new Path2D()
    const steps=52
    for(let j=0;j<=steps;j++){
      const z=1-j/steps
      const near=width/(.12+z*2.85+1.12*(1-dive))
      const radius=r*near*(wave?wave(near):1)
      const a=base+twist*(z*2.8+.25*Math.sin(7*z+base+t))
      const x=farX*Math.sqrt(z)+radius*Math.cos(a)
      const y=farY*Math.sqrt(z)+radius*Math.sin(a)
      if(!j) path.moveTo(x,y)
      else path.lineTo(x,y)
    }
    c.strokeStyle=colors[band%3]
    c.globalAlpha=.09+.13*level
    c.lineWidth=Math.max(.8,r*.003)
    c.stroke(path)
    c.setLineDash([r*(.045+.2*level),r*(.65+.14*(band%3))])
    c.lineDashOffset=-r*(distance*.22+band*.29)
    c.lineWidth=Math.max(1,r*(.004+.007*level))
    c.globalAlpha=.55+.4*level
    c.stroke(path)
    c.setLineDash([])
  }
  // A sparse cloud inside the walls provides faster foreground parallax.
  for(let j=0;j<320*fx.particles;j++){
    const z=((j*7.317-distance*.092)%1+1)%1
    const scale=1/(z+.018)
    const radius=r*(.03+.09*values[j%12])*scale
    const a=j*2.4+.22*t
    c.fillStyle=colors[j%3]
    c.globalAlpha=.8*(1-z)*dive
    const size=Math.min(r*.014,Math.max(.85,r*.0017*scale))
    c.fillRect(farX+radius*Math.cos(a),farY+radius*Math.sin(a),size,size)
  }
  c.restore()
}
