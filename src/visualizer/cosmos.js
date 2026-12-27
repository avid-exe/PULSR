import {lens} from './ripple.js'
import {ocean,nebula,supernova} from './atmosphere.js'

const tau=Math.PI*2
const {sin,cos,exp}=Math
const clamp=x=>Math.max(0,Math.min(1,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))

// Reuse positions for all aspect ratios and for resampled export frames.
let seed=3411
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const dust=Array.from({length:2200},()=>({a:random()*tau,z:random(),q:random(),s:random()}))

export function passage(age,dive){
  if(!dive || age<0 || age>1.1+3*dive) return 0
  return smooth(age/.53)*smooth((1.1+3*dive-age)/.8)
}

function bloom(c,x,y,r,color,alpha){
  if(alpha<=0) return
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color)
  g.addColorStop(1,'transparent')
  c.fillStyle=g
  c.globalAlpha=alpha
  c.fillRect(x-r,y-r,r*2,r*2)
}

function circle(c,r,color,width,alpha){
  c.globalAlpha=alpha
  c.beginPath()
  c.arc(0,0,r,0,tau)
  if(width){
    c.lineWidth=width
    c.strokeStyle=color
    c.stroke()
  }else{
    c.fillStyle=color
    c.fill()
  }
}

// Depth is reciprocal distance. Stretch the stars along their projected
// trajectories, with the strongest angular deflection near the throat.
function stars(c,v,stretch=0,core=0){
  const {clock,palette,density,bands,px,py,fx,r}=v
  const count=Math.floor(density*(stretch?1900:840))
  for(let k=0;k<6;k++){
    c.strokeStyle=k>2?'#fff':palette[k]
    c.lineWidth=Math.max(1/r,k>2?.003:.004)
    c.globalAlpha=(v.opacity??1)*(k>2?.73:.56)
    c.beginPath()
    for(let i=k;i<count;i+=6){
      const {a,z,q,s}=dust[i]
      const distance=z+clock*(stretch?.38:.054)
      const depth=distance-Math.floor(distance)
      const d=core+(.025+q*.23)*v.starScale/(1.015-depth)
      if(d>v.extent) continue
      const len=.004+d*stretch*(.06+.24*s)*(.5+bands[i%12])
      const angle=a+.12*sin(clock+s*6)+fx.gravity*.33/(d+.13)
      const x=px*depth*.2,y=py*depth*.2
      c.moveTo(x+d*cos(angle),y+d*sin(angle))
      c.lineTo(x+(d+len)*cos(angle),y+(d+len)*sin(angle))
    }
    c.stroke()
  }
}

function wormhole(c,v){
  const {clock,palette,bass,fx,r,bands,px,py,boost,opacity,mobile}=v
  const bend=fx.gravity*(.56+.23*bass)
  const bx=px*.48+bend*cos(clock*.62),by=py*.46+bend*sin(clock*.81)
  const throat=.125+.025*bass
  const glow=fx.glow
  const steps=mobile?48:72
  const strands=mobile?76:128
  const reach=Math.max(3,v.extent*.7)
  const depth=Math.log(reach/throat)
  // Project a bent tube. The distant mouth follows the bend while the
  // near walls sweep past the camera, even on tall export frames.
  function section(z){
    const d=throat*exp(z*depth)
    const curve=1/(1+2*d*d)
    const wave=sin(18*z-clock*5)
    return {
      x:curve*(bx+bend*.49*sin(d*3.6)),
      y:curve*(by+bend*.44*(cos(d*3.6)-1)),
      radius:d*(1+wave*fx.distortion*(.035+bass*.045)),
      twist:2.9*(1-exp(-z*3))+.24*clock+fx.distortion*.19*wave,
      phase:z*9-clock*1.3
    }
  }
  const sections=Array.from({length:steps+1},(_,i)=>section(i/steps))
  const mouth=sections[0]
  bloom(c,mouth.x,mouth.y,1.45,palette[0],opacity*.34*glow)
  bloom(c,mouth.x,mouth.y,.55,palette[2],opacity*.47*glow)
  // Use the same surface for the flowing ribbons, wave fronts and streaks.
  function point(s,a,move=false){
    const theta=a+s.twist
    const d=s.radius*(1+fx.distortion*(.08*sin(3*theta+s.phase)+.035*cos(5*theta-s.phase)))
    const x=s.x+d*cos(theta),y=s.y+d*sin(theta)
    if(move)c.moveTo(x,y)
    else c.lineTo(x,y)
  }
  c.lineJoin='round'
  c.lineCap='round'
  for(let j=0;j<strands;j++){
    const {a,q,s}=dust[j],band=bands[j%12]
    const width=.003+q**4*.12
    const angle=a+.17*sin(clock*.47+q*6)
    c.beginPath()
    for(let i=0;i<=steps;i++)point(sections[i],angle,i===0)
    for(let i=steps;i>=0;i--)point(sections[i],angle+width)
    c.closePath()
    c.fillStyle=palette[j%3]
    c.globalAlpha=opacity*(.025+.13*(1-q)**2+.06*band)*(mobile?1.4:1)
    c.fill()
    if(s>.68){
      c.beginPath()
      for(let i=0;i<=steps;i++)point(sections[i],angle,i===0)
      c.strokeStyle=palette[j%3]
      c.globalAlpha=opacity*(.13+.2*band+.12*glow)
      c.lineWidth=Math.max(.7/r,.002)
      c.stroke()
    }
  }
  const sides=mobile?64:96
  for(let i=steps-1;i>=0;i--){
    const z=i/steps
    const crest=(.5+.5*cos(29*z-clock*6))**6
    c.beginPath()
    for(let j=0;j<=sides;j++)point(sections[i],tau*j/sides,j===0)
    c.closePath()
    c.strokeStyle=palette[2]
    c.lineWidth=.003+.024*sections[i].radius
    c.globalAlpha=opacity*(.04+crest*(.18+.24*bass+.13*boost))*(1-z)
    c.stroke()
    if(!i){
      c.globalCompositeOperation='source-over'
      const portal=c.createRadialGradient(mouth.x,mouth.y,0,mouth.x,mouth.y,mouth.radius*1.15)
      portal.addColorStop(0,'#02020a')
      portal.addColorStop(.62,'#09091d')
      portal.addColorStop(1,palette[0])
      c.fillStyle=portal
      c.globalAlpha=opacity
      c.fill()
      c.globalCompositeOperation='lighter'
      c.strokeStyle='#fff'
      c.globalAlpha=opacity*.85
      c.lineWidth=Math.max(1/r,.005)
      c.stroke()
    }
  }
  c.strokeStyle='#fff'
  c.lineWidth=Math.max(.8/r,.003)
  // Sparse by default, with more headroom at the top of the density slider.
  const count=Math.floor(84*v.density*fx.particles)
  for(let j=0;j<count;j++){
    const {a,z,q}=dust[j+300]
    const travel=z+clock*(.28+.1*q)
    const t=travel-Math.floor(travel)
    c.beginPath()
    point(section(t),a,true)
    point(section(t+.012+.04*boost),a)
    c.globalAlpha=opacity*.58*sin(t*Math.PI)
    c.stroke()
  }
}

// The same trajectory drives the head and tail. Radius decreases faster
// near the horizon, and the angular velocity rises as the orbit tightens.
export function infall(u,core,reach,angle,gravity,warp){
  const remaining=1-u
  const radius=core*.96+reach*remaining**(1-.43*gravity)
  const turn=angle-(.32+gravity*.94+warp*.48)*Math.log(.08+remaining)
  return [radius*cos(turn),radius*sin(turn)]
}

function accretion(c,v,core){
  const {clock,density,fx,palette,r,boom,starScale}=v
  if(!density) return
  // Reserve the rest of the particle budget for the original star field.
  const count=Math.floor(510*density)
  c.lineCap='round'
  // Batch the trails by colour and weight instead of stroking per star.
  for(let k=0;k<9;k++){
    const group=Math.floor(k/3)
    c.strokeStyle=palette[k%3]
    c.globalAlpha=(v.opacity??1)*(.28+.22*group+.13*boom)
    c.lineWidth=Math.max(.75/r,.002+group*.0016)
    c.beginPath()
    for(let i=k;i<count;i+=9){
      const {a,z,q,s}=dust[i]
      const progress=clock*(.12+.18*q)+z
      const u=progress-Math.floor(progress)
      const reach=(.55+2.15*s)*starScale
      const angle=a+Math.floor(progress)*2.4
      const tail=(.002+.008*q+.012*boom)*(1+.7*u)
      const [x,y]=infall(u,core,reach,angle,fx.gravity,fx.distortion)
      const [tx,ty]=infall(Math.max(0,u-tail),core,reach,angle,fx.gravity,fx.distortion)
      c.moveTo(tx,ty)
      c.lineTo(x,y)
    }
    c.stroke()
  }
}

// A short pressure wave travels through the existing lanes, even after
// the core settles. Overlapping hits never stack into a large displacement.
function diskWave(t,hits,f){
  let wave=0
  for(const hit of hits){
    const offset=(t-hit.start-.085-.24*f*f)/.085
    if(Math.abs(offset)<1) wave=Math.max(wave,hit.power*(1-offset*offset)**2)
  }
  return wave
}

export function blackHole(c,v,t,hits=[],layer='all'){
  const {clock,fx,palette,core,bands,py,px,r,boom}=v
  const opacity=v.opacity??1
  const radius=core*(1+.14*boom)
  c.rotate(-.16+.21*sin(clock*.43)*fx.drift+.35*px)
  const tilt=.18+.09*cos(clock*.67)*fx.drift+py*.1
  if(layer!=='lanes'){
    stars(c,v,0,core)
    accretion(c,v,radius)
    bloom(c,0,0,radius*2.7,palette[0],(.45+.16*boom)*fx.glow*opacity)
    // Back half of the disk wraps over the silhouette. The near half
    // crosses in front of it. Inner orbits turn faster than outer lanes.
    c.save()
    c.scale(1,tilt)
    bloom(c,0,0,1.9,palette[1],.52*fx.glow*opacity)
    c.restore()
    if(layer==='field') return
  }
  if(layer==='all') circle(c,radius,'#010104',0,1)
  c.globalCompositeOperation='lighter'
  for(let i=8;i>=1;i--){
    circle(c,radius*(1+i*.015),palette[1],radius*i*.043,opacity*fx.glow*(.048+.026*boom))
  }
  circle(c,radius,palette[2],.009,.95*opacity)
  circle(c,radius,'white',.003,.94*opacity)
  const lanes=v.mobile?72:r<180?56:128
  for(let j=0;j<lanes;j++){
    const {a,q,s}=dust[j]
    const f=j/lanes
    const rest=core*(1.1+4.8*f*f)
    const wave=fx.boom ? diskWave(t,hits,f)*fx.boom : 0
    const lift=boom*(1-f)**2
    const d=rest+core*(.16*lift+.19*wave)
    const energy=bands[j%12]
    // The fixed core keeps the original orbital speed independent of bass.
    const phase=a+clock*.55/(rest*Math.sqrt(rest))
    const response=energy*fx.boom/.8
    const height=tilt*d*(1+.16*response+.16*wave)+.035*(q-.5)
    const wrap=(1+.12*response+.14*lift)*core*fx.distortion*1.55
    c.beginPath()
    const steps=v.mobile?44:r<180?36:68
    for(let n=0;n<=steps;n++){
      const theta=phase+n/steps*(1.4+s*4.7)
      const x=d*cos(theta),y=sin(theta)
      const arch=y<0 ? wrap*y*exp(-x*x/(core*core*1.6)) : 0
      c.lineTo(x,y*height+arch+.005*sin(theta*9+phase))
    }
    c.strokeStyle=j%11===0?'white':palette[f<.24?2:f<.6?0:1]
    c.globalAlpha=opacity*(.095+.36*q)*(.54+.46*energy)*(1-.76*f)
    c.lineWidth=Math.max(.65/r,.002+s*.008)*(1+.4*wave)
    c.stroke()
  }
}

function horizon(c,v){
  const {clock,fx,bass,palette,boost}=v
  const approach=.5-.5*cos(clock*1.8)
  const core=(.07+fx.gravity*.35)*(1+approach*.65+.18*bass)
  c.rotate(clock*.1)
  stars(c,v,(.15+fx.distortion*2.2)*(1+approach+boost),core)
  bloom(c,0,0,core*3.6,palette[2],.48*fx.glow)
  const stride=v.mobile?2:1
  for(let i=0;i<38;i+=stride){
    const d=core*(1+i*.008)
    circle(c,d,palette[Math.floor(i/13)],.006*stride,.6*(1-i/38)**4)
  }
  circle(c,core,'#010103',0,1)
  circle(c,core,'white',.003,.85)
}

export function cosmos(c,r,t,palette,amp,rhythm,fx,style,background,mobile=false,starScale=1){
  if(!r) return
  const bands=Array.from({length:12},(_,i)=>amp(i))
  const bass=(bands[0]+bands[1]+bands[2])/3
  const {x=0,y=0,power=0}=fx.hover||{}
  const px=x*power,py=y*power
  const age=t-(rhythm.drop??-Infinity)
  const dive=style==='Black Hole'?passage(age,fx.dive):0
  const boost=age>=0?exp(-age*2.6):0
  const warp=style==='Wormhole'||dive>0
  const clock=t*fx.travelSpeed*1.6+(fx.timeOffset??0)
  const hole=style==='Black Hole'
  const boom=hole?(rhythm.pulse??0)*fx.boom:0
  const core=.21+.21*fx.gravity
  const v={mobile,core,boom,starScale,palette,bands,bass,fx,r,px,py,boost,clock,age,dust,stars,bloom,circle,
    density:fx.particles*(mobile?.62:Math.min(1,r/280)),extent:Math.hypot(c.canvas.width,c.canvas.height)/r}
  const dx=.24*px+.22*sin(t*.39)*fx.drift,dy=.22*py+.16*cos(t*.51)*fx.drift
  c.scale(r,r)
  c.translate(dx,dy)
  if(background && (style==='Black Hole'||style==='Event Horizon') && dive<1 && fx.distortion){
    const m=c.getTransform()
    const sx=background.canvas.width/c.canvas.width,sy=background.canvas.height/c.canvas.height
    lens(background,m.e*sx,m.f*sy,Math.hypot(m.a,m.b)*sx*core,fx.distortion*(1-dive),hole?.65+boom*.85:0)
  }
  if(style==='Black Hole' && dive<1){
    c.save()
    blackHole(c,v,t,rhythm.hits)
    c.restore()
  }
  if(warp){
    // A transient acceleration with a finite displacement, not a jump in time.
    c.globalCompositeOperation='source-over'
    if(dive) circle(c,v.extent,'#030308',0,smooth(dive))
    v.clock+=age>=0 && age<4?1.7*(1-boost)*(1-age/4)**3:0
    c.globalCompositeOperation='lighter'
    v.opacity=style==='Wormhole'?1:dive
    wormhole(c,v)
  }else if(style==='Event Horizon') horizon(c,v)
  else if(style==='Supernova') supernova(c,v)
  else if(style==='Cosmic Ocean') ocean(c,v)
  else if(style==='Nebula') nebula(c,v)
}
