import {cosmos} from './cosmos.js'
import {city} from './city.js'
import {coverBurst,ferrofluid} from './materials.js'

// Decisions use media seconds. Each cut replaces the entire shot object so
// previously captured frames keep their original outgoing and incoming scene.
export function direct(last,t,amp,rhythm,fx,hasCover){
  const bass=(amp(0)+amp(1)+amp(2))/3
  const energy=(bass*2+amp(4)+amp(6)+amp(9))/5
  if(!last || t<last.start || !t){
    return {style:hasCover?'Cover Burst':'Nebula',start:t}
  }
  const age=t-last.start
  const interval=11-8*fx.pace
  const drop=rhythm.drop===t
  const attack=rhythm.hits.at(-1)?.start===t
  if(energy<.025 || age<interval*.55 || (!drop && age<interval) || (!attack && !drop && age<interval*1.48)) return last
  const calm=['Cosmic Ocean','Nebula']
  const drive=['Infinite City','Ferrofluid']
  const peak=['Wormhole','Supernova','Event Horizon']
  if(hasCover) drive.push('Cover Burst')
  const pool=drop || bass>.78?peak:energy<.26?calm:drive
  const candidates=pool.filter(name=>name!==last.style)
  const index=Math.floor((t*.41+amp(8)*3)%candidates.length)
  return {style:candidates[index],from:last.style,start:t,duration:fx.blend*(drop?.76:1.45)}
}

export function transition(shot,t){
  if(!shot.from || !shot.duration) return 1
  const u=Math.max(0,Math.min(1,(t-shot.start)/shot.duration))
  return u*u*(3-2*u)
}

const buffers=new WeakMap()
function buffer(c){
  let layer=buffers.get(c)
  if(!layer){
    layer=document.createElement('canvas').getContext('2d')
    buffers.set(c,layer)
  }
  if(layer.canvas.width!==c.canvas.width) layer.canvas.width=c.canvas.width
  if(layer.canvas.height!==c.canvas.height) layer.canvas.height=c.canvas.height
  return layer
}

export function cinema(c,r,t,colors,amp,rhythm,fx,style,mobile,cover){
  if(!r) return
  function paint(ctx,name){
    if(name==='Infinite City') city(ctx,r,t,colors,amp,rhythm,fx,mobile)
    else if(name==='Ferrofluid') ferrofluid(ctx,r,t,colors,amp,rhythm,fx,mobile)
    else if(name==='Cover Burst') coverBurst(ctx,r,t,colors,cover,rhythm,fx,mobile)
    else cosmos(ctx,r,t,colors,amp,rhythm,fx,name,null,mobile)
  }
  if(style!=='Director Mode') return paint(c,style)
  const shot=rhythm.shot
  const mix=transition(shot,t)
  if(mix===1) return paint(c,shot.style)
  const layer=buffer(c)
  const view=c.getTransform()
  for(const [name,alpha,zoom] of [[shot.from,1-mix,1+.12*mix],[shot.style,mix,1+.09*(1-mix)]]){
    if(!alpha) continue
    layer.save()
    layer.clearRect(0,0,c.canvas.width,c.canvas.height)
    layer.setTransform(view)
    layer.scale(zoom,zoom)
    paint(layer,name)
    layer.restore()
    c.save()
    c.resetTransform()
    c.globalAlpha=alpha
    c.drawImage(layer.canvas,0,0)
    c.restore()
  }
}
