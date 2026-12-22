const tools=[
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
  let selected='options',slide,closing=false
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function move(opening){
    closing=!opening
    if(reduced.matches){
      slide?.cancel()
      if(closing) studio.close()
      return
    }
    const css=getComputedStyle(studio)
    const out={opacity:0,transform:css.getPropertyValue('--slide-offset').trim()}
    const inside={opacity:1,transform:'translate(0,0)'}
    // Resume from the current position when a click interrupts the slide.
    const from=slide?{opacity:css.opacity,transform:css.transform}:opening?out:inside
    slide?.cancel()
    const animation=studio.animate([from,opening?inside:out],{
      duration:opening?240:175,easing:'cubic-bezier(.22,.75,.25,1)'
    })
    slide=animation
    animation.onfinish=()=>{
      if(slide!==animation) return
      slide=null
      if(closing) studio.close()
    }
  }
  function close(){
    if(studio.open && !closing) move(false)
  }
  function sync(){
    toggle.setAttribute('aria-expanded',studio.open)
    for(const button of rail.children){
      button.setAttribute('aria-expanded',studio.open && button.dataset.tool===selected)
    }
  }
  function open(id){
    const entering=!studio.open || closing
    if(!entering && id===selected) return close()
    selected=id
    studio.dataset.tool=id
    for(const [key,name] of tools){
      document.getElementById(key).hidden=key!==id
      if(key===id) document.querySelector('#toolTitle').textContent=name
    }
    if(!studio.open) studio.show()
    if(entering) move(true)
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
  toggle.onclick=()=>open(selected)
  studio.querySelector('[data-close]').onclick=close
  document.addEventListener('click',event=>{
    if(!studio.open) return
    const path=event.composedPath()
    if(!path.includes(studio) && !path.includes(rail) && !path.includes(toggle)) close()
  },true)
  studio.addEventListener('close',()=>{
    if(studio.open) return
    slide?.cancel()
    slide=null
    closing=false
    sync()
  })
  sync()
  return close
}
