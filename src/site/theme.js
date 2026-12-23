// Restore the page palette before first paint, independently of the audio bundle.
;(()=>{
  const key='pulsr.theme', root=document.documentElement
  const system=matchMedia('(prefers-color-scheme: light)')
  let mode='dark',choices=[]
  function apply(){
    const light=mode==='light'||(mode==='system'&&system.matches)
    root.classList.toggle('light',light)
    for(const choice of choices){
      choice.setAttribute('aria-pressed',String(choice.dataset.theme===mode))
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
    choices=document.querySelectorAll('[data-theme]')
    for(const choice of choices) choice.onclick=()=>select(choice.dataset.theme)
    apply()
  })
  system.addEventListener('change',()=>{if(mode==='system') apply()})
  addEventListener('pageshow',event=>{if(event.persisted) restore()})
  addEventListener('storage',event=>{if(event.key===key) restore()})
})()
