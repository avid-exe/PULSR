// Keep transient accents separate from sustained notes.
export function createSky() {
  let bass=0, kick=0, travel=0, previous=0
  const stars=Array.from({length:560},(_,i)=>({
    x:(i*.754877666)%1-.5,
    y:(i*.569840296)%1-.5,
    depth:(i*.414213562)%1,
    band:7+i%5
  }))

  return function sky(c,levels,colors,sensitivity,dt,centerY,keep=false) {
    const w=c.canvas.width, h=c.canvas.height
    const low=(levels[0]+levels[1]+levels[2])/3
    const attack=Math.max(0,low-previous-.055)
    previous=low
    kick=Math.max(kick*Math.exp(-dt/.22),Math.min(1,attack*2.4))
    bass+=(low-bass)*(1-Math.exp(-dt/.11))
    const push=Math.min(1,(.6*bass+.7*kick)*sensitivity)
    const mid=Math.min(1,(levels[3]+levels[4]+levels[5]+levels[6])*.25*sensitivity)
    travel+=dt*mid*.25
    if(!keep) c.clearRect(0,0,w,h)
    c.save()
    c.translate(w/2,centerY)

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
