// Restore the page palette before first paint, independently of the audio bundle.
;(()=>{
  const key='pulsr.theme', root=document.documentElement
  let button
  function apply(light){
    root.classList.toggle('light',light)
    if(button){
      button.title=light?'Switch to dark mode':'Switch to light mode'
      button.setAttribute('aria-label',button.title)
    }
  }
  function restore(){
    try {apply(localStorage.getItem(key)==='light')} catch {}
  }
  restore()
  addEventListener('DOMContentLoaded',()=>{
    button=document.querySelector('.theme')
    button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><g><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g><path d="M20.6 14A9 9 0 0 1 10 3.4 9 9 0 1 0 20.6 14Z"/></svg>'
    apply(root.classList.contains('light'))
    button.onclick=()=>{
      const light=!root.classList.contains('light')
      apply(light)
      try {localStorage.setItem(key,light?'light':'dark')} catch {}
    }
  })
  addEventListener('pageshow',event=>{if(event.persisted) restore()})
  addEventListener('storage',event=>{if(event.key===key) restore()})
})()
