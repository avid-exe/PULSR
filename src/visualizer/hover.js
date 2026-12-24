// Smooth the pointer separately from the music clock. A still player only
// needs extra frames until the surface settles.
export function surfaceHover(canvas,style,reduced,redraw){
  let x=0,y=0,power=0,tx=0,ty=0,target=0,frame=0,last=0
  const seed=Math.random()*Math.PI*2
  const enabled=()=>!reduced.matches && ['3D Vinyl','Liquid Chrome'].includes(style())
  function tick(now){
    const f=1-Math.exp(-Math.min(64,now-last)/75)
    last=now
    frame=0
    x+=(tx-x)*f
    y+=(ty-y)*f
    power+=(target-power)*f
    if(Math.max(Math.abs(tx-x),Math.abs(ty-y),Math.abs(target-power))>.002){
      frame=requestAnimationFrame(tick)
    }else{
      x=tx
      y=ty
      power=target
    }
    redraw()
  }
  function schedule(){
    if(frame) return
    last=performance.now()
    frame=requestAnimationFrame(tick)
  }
  function leave(){
    if(!target) return
    target=0
    schedule()
  }
  function move(e){
    if(e.pointerType!=='mouse' || !enabled()) return leave()
    const rect=canvas.getBoundingClientRect()
    const radius=Math.min(rect.width,rect.height)*.46
    if(!radius) return
    const a=(e.clientX-rect.left-rect.width/2)/radius
    const b=(e.clientY-rect.top-rect.height/2)/radius
    const distance=Math.hypot(a,b)
    if(distance>=1.25) return leave()
    tx=a
    ty=b
    target=Math.min(1,(1.25-distance)*3)
    schedule()
  }
  canvas.addEventListener('pointermove',move)
  canvas.addEventListener('pointerleave',leave)
  window.addEventListener('blur',leave)
  return {
    sample(){
      if(!enabled()){target=power=0;return}
      return {x,y,power,seed}
    },
    destroy(){
      cancelAnimationFrame(frame)
      canvas.removeEventListener('pointermove',move)
      canvas.removeEventListener('pointerleave',leave)
      window.removeEventListener('blur',leave)
    }
  }
}
