import {slidingPanel} from './panel.js'

const tools=[
  ['playlistPanel','Play queue','M3 6h18M3 12h11M3 18h8m6-5 5 3.5-5 3.5Z'],
  ['lyrics','Lyrics','M4 5h16M4 10h10M4 15h6M19 11v7a3 2.5 0 1 1-3-2.5h3m0-4.5 3-1'],
  ['options','Visualizer','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M6 12h2l2-4 3 8 2-4h3'],
  ['motion','Beat effects','M11 3c0 6-2 8-8 8 6 0 8 2 8 8 0-6 2-8 8-8-6 0-8-2-8-8ZM19 15v6m-3-3h6M5 3v4M3 5h4'],
  ['art','Background','M6 3.5h12q3 0 3 3v11q0 3-3 3H6q-3 0-3-3v-11q0-3 3-3ZM3.5 17l5-5 4 4 4-5 4.5 5M10 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0'],
  ['outputs','Record & export','M5 5h9q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM16 10l5-3v10l-5-3M10.5 12a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0'],
  ['broadcast','Live sharing','M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M8 7a6.5 6.5 0 0 0 0 10M16 7a6.5 6.5 0 0 1 0 10M5 4a10.5 10.5 0 0 0 0 16M19 4a10.5 10.5 0 0 1 0 16'],
  ['more','Timer & settings','M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2']
]

export function setupStudio(studio,updateMeter){
  const rail=document.querySelector('#tools')
  const toggle=document.querySelector('#studioButton')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const marker=document.createElement('i')
  marker.className='toolMarker'
  marker.setAttribute('aria-hidden','true')
  let selected='options'
  const panel=slidingPanel(studio)
  const {close}=panel
  function sync(){
    const previous=marker.isConnected && !reduced.matches && studio.open && marker.getBoundingClientRect()
    toggle.setAttribute('aria-expanded',studio.open)
    for(const button of rail.children){
      const active=studio.open && button.dataset.tool===selected
      button.setAttribute('aria-expanded',active)
      if(active && marker.parentElement!==button){
        for(const animation of marker.getAnimations()) animation.cancel()
        button.append(marker)
        if(previous){
          const next=marker.getBoundingClientRect()
          marker.animate([{transform:`translate(${previous.x-next.x}px,${previous.y-next.y}px)`},
            {transform:'none'}],{duration:230,easing:'cubic-bezier(.2,.8,.2,1)'})
        }
      }
    }
    if(!studio.open) marker.remove()
  }
  function open(id){
    const entering=!studio.open || panel.closing
    if(!entering && id===selected) return close()
    selected=id
    studio.dataset.tool=id
    for(const [key,name] of tools){
      document.getElementById(key).hidden=key!==id
      if(key===id) document.querySelector('#toolTitle').textContent=name
    }
    if(!studio.open) studio.show()
    if(entering) panel.enter()
    studio.scrollTop=0
    sync()
    updateMeter()
  }
  for(const [id,name,path] of tools){
    const button=document.createElement('button')
    button.dataset.tool=id
    button.setAttribute('aria-label',name)
    button.setAttribute('aria-controls','studio')
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg>'
    button.onclick=()=>open(id)
    rail.append(button)
  }
  const desktop=matchMedia('(min-width:901px) and (min-height:560px)')
  const compact=matchMedia('(max-width:600px), (max-height:559px)')
  const volume=document.querySelector('#volume')
  const volumeRow=document.querySelector('#volumeRow')
  function placeVolume(){
    volumeRow.hidden=!compact.matches
    const host=compact.matches?volumeRow:document.querySelector('.transport')
    host.append(volume)
  }
  compact.addEventListener('change',placeVolume)
  placeVolume()
  const queue=document.querySelector('#queue')
  const queueBody=document.querySelector('#queueBody')
  function placeQueue(){
    if(desktop.matches){
      if(queue.open) queue.close()
      document.querySelector('#playlistPanel').append(queueBody)
    } else {
      if(selected==='playlistPanel'){
        studio.close()
        selected='options'
      }
      queue.append(queueBody)
    }
    sync()
  }
  desktop.addEventListener('change',placeQueue)
  placeQueue()
  toggle.onclick=()=>open(selected)
  // The canvas is the only outside surface that dismisses Studio. Transport,
  // settings and header taps keep it open, and a drag that started anywhere
  // else (a slider thumb, the gain rail) must never count as an outside tap.
  let pressTarget=null
  const onCanvas=target=>target instanceof Element && target.closest('main')!==null
  document.addEventListener('pointerdown',event=>{pressTarget=event.target},true)
  document.addEventListener('pointercancel',()=>{pressTarget=null},true)
  document.addEventListener('click',event=>{
    if(!studio.open) return
    const path=event.composedPath()
    if(path.some(node=>node instanceof HTMLDialogElement && node.matches(':modal'))) return
    if(path.includes(studio) || path.includes(rail) || path.includes(toggle)) return
    const started=pressTarget
    pressTarget=null
    if(!onCanvas(event.target) || (started && !onCanvas(started))) return
    close()
  },true)
  studio.addEventListener('close',sync)
  sync()
  return close
}
