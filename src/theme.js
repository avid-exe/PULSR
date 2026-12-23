// Restore the page palette before first paint, independently of the audio bundle.
;(()=>{
  const key='pulsr.theme', root=document.documentElement
  const system=matchMedia('(prefers-color-scheme: light)')
  let mode='dark',button,choices
  function apply(){
    const light=mode==='light'||(mode==='system'&&system.matches)
    root.classList.toggle('light',light)
    if(!button) return
    button.title=light?'Switch to dark mode':'Switch to light mode'
    button.setAttribute('aria-label',button.title)
    for(const choice of choices){
      choice.setAttribute('aria-pressed',String(choice.dataset.theme===mode))
      if(choice.dataset.theme===(light?'dark':'light')){
        button.replaceChildren(choice.querySelector('svg').cloneNode(true))
      }
    }
  }
  function restore(){
    try {mode=localStorage.getItem(key)||'dark'} catch {}
    apply()
  }
  function select(value){
    mode=value
    apply()
    try {localStorage.setItem(key,mode)} catch {}
  }
  restore()
  addEventListener('DOMContentLoaded',()=>{
    button=document.querySelector('.theme')
    choices=document.querySelectorAll('[data-theme]')
    for(const choice of choices) choice.onclick=()=>select(choice.dataset.theme)
    button.onclick=()=>select(root.classList.contains('light')?'dark':'light')
    apply()
  })
  system.addEventListener('change',()=>{if(mode==='system') apply()})
  addEventListener('pageshow',event=>{if(event.persisted) restore()})
  addEventListener('storage',event=>{if(event.key===key) restore()})
})()
