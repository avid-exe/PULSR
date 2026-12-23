import {defaults} from '../visualizer/effects.js'

export function setupControls(){
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  for(const input of document.querySelectorAll('input[type=range]:not(#seek)')){
    input.addEventListener('dblclick',()=>{
      input.value=defaults[input.id]??input.defaultValue
      input.dispatchEvent(new Event('input',{bubbles:true}))
    })
  }
  for(const group of document.querySelectorAll('.choices div')){
    let previous=group.querySelector(':checked')?.parentElement
    group.addEventListener('change',e=>{
      const active=e.target.parentElement
      if(previous && previous!==active && !reduced.matches){
        const a=previous.getBoundingClientRect(),b=active.getBoundingClientRect()
        const indicator=document.createElement('i')
        indicator.className='selectionSlide'
        active.append(indicator)
        indicator.animate([
          {transform:'translate('+(a.x-b.x)+'px,'+(a.y-b.y)+'px) scaleX('+a.width/b.width+')'},
          {transform:'none'}
        ],{duration:200,easing:'cubic-bezier(.2,.75,.24,1)'}).onfinish=()=>indicator.remove()
      }
      previous=active
    })
  }
  // A single hint follows mouse and keyboard focus, including in modal dialogs.
  const tip=document.createElement('span')
  tip.className='buttonHint'
  tip.setAttribute('aria-hidden','true')
  tip.hidden=true
  document.body.append(tip)
  let current,timer,expiry
  function hide(){
    clearTimeout(timer)
    clearTimeout(expiry)
    current=null
    tip.hidden=true
  }
  function show(event){
    if(event.pointerType==='touch') return
    const control=event.target.closest('button[aria-label],#gain,#lyricGlow,#volume,#size,#bass,.patternControls input[type=range],#effects input[type=range],#captionControls input[type=range]')
    if(!control || control.closest('#tools') || control===current) return
    if(event.type==='focusin' && !control.matches(':focus-visible')) return
    hide()
    current=control
    const slider=control.type==='range'
    if(control.title && !slider) control.removeAttribute('title')
    timer=setTimeout(()=>{
      if(!control.getClientRects().length) return hide()
      const host=control.closest('dialog:modal') || document.body
      host.append(tip)
      const label=control.getAttribute('aria-label')
      tip.textContent=slider?(label?label+' · ':'')+(control.getAttribute('aria-valuetext')||control.nextElementSibling.value):label
      const r=control.getBoundingClientRect()
      tip.hidden=false
      const w=tip.offsetWidth
      const bounds=host===document.body?{left:0,right:innerWidth,top:0}:host.getBoundingClientRect()
      const x=Math.max(bounds.left+w/2+6,Math.min(bounds.right-w/2-6,r.x+r.width/2))
      tip.style.left=(x-bounds.left)+'px'
      tip.style.top=((r.top-bounds.top>tip.offsetHeight+10?r.top-tip.offsetHeight-5:r.bottom+5)-bounds.top)+'px'
      if(slider) expiry=setTimeout(hide,1200)
    },slider?80:380)
  }
  for(const event of ['focusin','pointerover']) document.addEventListener(event,show)
  for(const event of ['focusout','pointerout']) document.addEventListener(event,e=>{
    if(current && current.contains(e.target) && !current.contains(e.relatedTarget)) hide()
  })
  document.addEventListener('pointerdown',hide,true)
  document.addEventListener('click',hide,true)
  document.addEventListener('keydown',e=>{if(e.key==='Escape') hide()})
  document.addEventListener('close',hide,true)
  document.addEventListener('scroll',hide,true)
  window.addEventListener('blur',hide)
  document.addEventListener('input',e=>{
    if(e.target.matches('#gain,#lyricGlow,#volume')){
      hide()
      show(e)
    }
  })
}
