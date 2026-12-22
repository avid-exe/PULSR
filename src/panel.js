// Keep the dialog open through the exit animation so focus returns on close.
export function slidingPanel(dialog){
  let slide,closing=false
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  function move(opening){
    closing=!opening
    if(reduced.matches){
      slide?.cancel()
      if(closing) dialog.close()
      return
    }
    const css=getComputedStyle(dialog)
    const out={opacity:0,transform:css.getPropertyValue('--slide-offset').trim()}
    const inside={opacity:1,transform:'translate(0,0)'}
    // Resume from the current position when a click interrupts the slide.
    const from=slide?{opacity:css.opacity,transform:css.transform}:opening?out:inside
    slide?.cancel()
    const animation=dialog.animate([from,opening?inside:out],{
      duration:opening?240:175,easing:'cubic-bezier(.22,.75,.25,1)'
    })
    slide=animation
    animation.onfinish=()=>{
      if(slide!==animation) return
      slide=null
      if(closing) dialog.close()
    }
  }
  function close(){
    if(dialog.open && !closing) move(false)
  }
  dialog.querySelector('[data-close]').onclick=close
  dialog.addEventListener('cancel',event=>{
    event.preventDefault()
    close()
  })
  dialog.addEventListener('close',()=>{
    if(dialog.open) return
    slide?.cancel()
    slide=null
    closing=false
  })
  return {
    get closing(){return closing},
    enter(){move(true)},
    close
  }
}
