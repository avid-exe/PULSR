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
  const {clock,palette,bass,fx,r,bands,px,py,boost}=v
  const opacity=v.opacity
  const bend=fx.gravity*(.44+.34*bass)
  const bx=px*.62+bend*cos(clock*.89),by=py*.56+bend*sin(clock*1.13)
  const rows=v.mobile?34:r<170?28:54,cols=v.mobile?40:r<170?32:64
  const last=new Float32Array(cols*2)
  bloom(c,bx,by,.82,palette[1],opacity*.29*fx.glow)
  c.lineJoin='bevel'
  for(let i=0;i<=rows;i++){
    const z=(i+(clock*13-Math.floor(clock*13)))/rows
    const radius=.028*exp(z*5.55)
    const curve=1/(1+radius*radius*3)
    const x=curve*(bx+.42*bend*sin(radius*5))
    const y=curve*(by+.37*bend*(cos(radius*5)-1))
    const twist=z*3.8+clock*.29+fx.distortion*sin(z*8-clock)
    const shade=smooth(z*4)*smooth((1-z)*6)
    const band=((rows+Math.floor(clock*13)-i)%12+12)%12
    c.strokeStyle=palette[Math.floor(band/4)]
    c.globalAlpha=opacity*shade*(.22+.36*bands[band]+.17*fx.glow)
    c.lineWidth=Math.max(.65/r,.0015+radius*.003)
    c.beginPath()
    let firstX,firstY
    for(let j=0;j<cols;j++){
      const theta=tau*j/cols+twist
      const d=radius*(1+fx.distortion*(.11+.13*bands[band])*sin(3*theta+z*13+clock))
      const u=x+cos(theta)*d,w=y+sin(theta)*d
      if(!j){firstX=u;firstY=w;c.moveTo(u,w)}
      else c.lineTo(u,w)
      if(i && j%2===0){
        c.lineTo(last[j*2],last[j*2+1])
        c.moveTo(u,w)
      }
      last[j*2]=u
      last[j*2+1]=w
    }
    c.lineTo(firstX,firstY)
    c.stroke()
  }
  stars(c,v,.22+boost*1.9)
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
    c.globalAlpha=.28+.22*group+.13*boom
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

function blackHole(c,v,t,hits=[]){
  const {clock,fx,palette,core,bands,py,px,r,boom}=v
  const radius=core*(1+.14*boom)
  c.rotate(-.16+.21*sin(clock*.43)*fx.drift+.35*px)
  const tilt=.18+.09*cos(clock*.67)*fx.drift+py*.1
  stars(c,v,0,core)
  accretion(c,v,radius)
  bloom(c,0,0,radius*2.7,palette[0],(.45+.16*boom)*fx.glow)
  // Back half of the disk wraps over the silhouette. The near half
  // crosses in front of it. Inner orbits turn faster than outer lanes.
  c.save()
  c.scale(1,tilt)
  bloom(c,0,0,1.9,palette[1],.52*fx.glow)
  c.restore()
  circle(c,radius,'#010104',0,1)
  c.globalCompositeOperation='lighter'
  for(let i=8;i>=1;i--){
    circle(c,radius*(1+i*.015),palette[1],radius*i*.043,fx.glow*(.048+.026*boom))
  }
  circle(c,radius,palette[2],.009,.95)
  circle(c,radius,'white',.003,.94)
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
    c.globalAlpha=(.095+.36*q)*(.54+.46*energy)*(1-.76*f)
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
