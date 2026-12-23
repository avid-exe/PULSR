import {createPatterns} from './patterns.js'

// One path for the lattice. Only a sparse, stable subset of intersections glints.
function grid(c,w,h,centerY,colors,levels,sensitivity,push,travel,scale,opacity){
  const gap=Math.max(1,Math.round(Math.max(32,Math.min(w,h)/14)*scale))
  const nx=Math.ceil(w/(2*gap)),top=-Math.ceil(centerY/gap),bottom=Math.ceil((h-centerY)/gap)
  const ink=c.createLinearGradient(-w/2,0,w/2,0)
  colors.forEach((color,i)=>ink.addColorStop(i/2,color))
  c.strokeStyle=ink
  c.lineWidth=1
  c.globalAlpha=Math.min(1,opacity*(1+.45*push))
  c.beginPath()
  for(let i=-nx;i<=nx;i++){
    const x=i*gap
    c.moveTo(x,-centerY)
    c.lineTo(x,h-centerY)
  }
  for(let j=top;j<=bottom;j++){
    const y=j*gap
    c.moveTo(-w/2,y)
    c.lineTo(w/2,y)
  }
  if(opacity) c.stroke()
  for(let j=top;j<=bottom;j++) for(let i=-nx;i<=nx;i++){
    const seed=Math.imul(i,73856093)^Math.imul(j,19349663)
    const id=(seed^(seed>>>13))>>>0
    if(id%5) continue
    const x=i*gap,y=j*gap
    const energy=Math.min(1,levels[4+id%8]*sensitivity)
    const glint=energy*(.5+.5*Math.sin(travel*9+id%113))**4
    const size=1+.8*push+2.6*glint
    c.fillStyle=colors[id%3]
    c.globalAlpha=.24+.2*push+.52*glint
    c.fillRect(x-size,y-.6,size*2,1.2)
    c.fillRect(x-.6,y-size,1.2,size*2)
    if(glint>.25){
      c.globalAlpha=.09*glint
      c.fillRect(x-size,y-size,size*2,size*2)
    }
  }
}

// Keep transient accents separate from sustained notes.
export function createSky() {
  const patterns=createPatterns()
  const silence=new Float32Array(12)
  let bass=0, kick=0, travel=0, previous=0, phase=0
  const stars=Array.from({length:560},(_,i)=>({
    x:(i*.754877666)%1-.5,
    y:(i*.569840296)%1-.5,
    depth:(i*.414213562)%1,
    band:7+i%5
  }))

  return function sky(c,levels,colors,sensitivity,dt,centerY,keep=false,settings,motion=true,recordedPhase) {
    const w=c.canvas.width, h=c.canvas.height
    if(!w || !h) return
    if(!keep) c.clearRect(0,0,w,h)
    c.save()
    c.translate(w/2,centerY)
    const pattern=settings && patterns[settings.name]
    if(!motion){
      if(pattern && settings.opacity){
        c.translate(0,h/2-centerY)
        pattern(c,w,h,colors,silence,0,0,0,settings)
      }
      else if(settings?.name==='Grid') grid(c,w,h,centerY,colors,levels,0,0,0,settings.size,settings.opacity)
      c.restore()
      return 0
    }
    const low=(levels[0]+levels[1]+levels[2])/3
    const attack=Math.max(0,low-previous-.055)
    previous=low
    kick=Math.max(kick*Math.exp(-dt/.22),Math.min(1,attack*2.4))
    bass+=(low-bass)*(1-Math.exp(-dt/.11))
    const push=Math.min(1,(.6*bass+.7*kick)*sensitivity)
    const mid=Math.min(1,(levels[3]+levels[4]+levels[5]+levels[6])*.25*sensitivity)
    travel+=dt*mid*.25

    function mist(x,y,rx,ry,color,opacity) {
      c.save()
      c.translate(x,y)
      c.scale(rx,ry)
      const glow=c.createRadialGradient(0,0,0,0,0,1)
      glow.addColorStop(0,color)
      glow.addColorStop(1,color+'00')
      c.fillStyle=glow
      c.globalAlpha=opacity
      c.fillRect(-1,-1,2,2)
      c.restore()
    }
    const drift=h*.055*Math.sin(travel)
    const radius=.32+push*.08
    mist(-w*.22,drift,w*radius,h*.45,colors[0],.018+.072*push)
    mist(w*.22,-drift,w*radius,h*.45,colors[2],.02+.075*push)
    mist(0,0,w*.48,h*.58,colors[1],.035+.08*mid)

    if(settings){
      if(pattern){
        // Integrate speed so dragging the slider never jumps through the animation.
        phase=recordedPhase ?? phase+dt*mid*.75*(settings.speed ?? 1)
        c.translate(0,h/2-centerY)
        if(settings.opacity) pattern(c,w,h,colors,levels,sensitivity,push,phase,settings)
      } else grid(c,w,h,centerY,colors,levels,sensitivity,push,travel,settings.size,settings.opacity)
      c.restore()
      return phase
    }
    const count=Math.min(stars.length,Math.ceil(w*h/3000))
    for(let i=0;i<count;i++) {
      const {x,y,depth,band}=stars[i]
      const high=Math.min(1,levels[band]*sensitivity)
      const stretch=1+depth*push*.034
      const px=x*w*stretch, py=y*h*stretch+h*.16-centerY*.38
      const size=.7+depth**3*(1+high)
      c.globalAlpha=(.1+.22*depth+.45*high*depth)*Math.max(0,1-Math.abs(y)**3*6)
      c.fillStyle=colors[i%3]
      c.fillRect(px,py,size,size)
      if(depth>.94 && high>.18) {
        c.globalAlpha*=.55*high
        c.fillRect(px-size,py+size/2,3*size,.9)
        c.fillRect(px+size/2,py-size,.9,3*size)
      }
    }
    c.restore()
  }
}
