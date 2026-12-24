import {styleIcons} from '../ui/icons.js'
import {editor} from '../ui/editor.js'
import {createPulsr,palettes} from '/pulsr.js'
import {demoSource} from '../audio/demo-source.js'
import {styles} from '../visualizer/scenes.js'
import {defaults} from '../visualizer/effects.js'

const $=s=>document.querySelector(s)
const canvas=$('canvas'),button=$('#listen')
const fx=$('#effects') && editor($('#effects'),refresh)
if(fx) $('#resetFx').onclick=fx.reset
const timeline=$('#timeline')
if(timeline) {
  timeline.oninput=()=>audio.currentTime=timeline.valueAsNumber
}
const audio=new Audio()
const ready=demoSource().then(blob=>{
  audio.src=URL.createObjectURL(blob)
  if(timeline?.valueAsNumber) audio.currentTime=timeline.valueAsNumber
})
audio.loop=true
audio.volume=.38
const film=$('#film')
if(film){
  const watch=$('.watchFilm'),video=film.querySelector('video')
  const preview=watch.querySelector('video')
  const motion=matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)')
  function stopPreview(){
    watch.classList.remove('previewing')
    preview.pause()
    if(preview.currentTime) preview.currentTime=0
  }
  function startPreview(){
    if(!motion.matches || document.hidden || film.open || !preview.paused) return
    if(!preview.src) preview.src='/film-preview.mp4'
    preview.muted=true
    preview.play().catch(()=>{}) // Keep the still image if playback is blocked.
  }
  preview.onplaying=()=>{
    if(!preview.paused) watch.classList.add('previewing')
  }
  preview.onerror=stopPreview
  watch.onpointerenter=e=>{if(e.pointerType!=='touch') startPreview()}
  watch.onpointerleave=stopPreview
  watch.onfocus=()=>{if(watch.matches(':focus-visible')) startPreview()}
  watch.onblur=stopPreview
  motion.addEventListener('change',stopPreview)
  document.addEventListener('visibilitychange',stopPreview)
  watch.onclick=event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return
    event.preventDefault()
    stopPreview()
    audio.pause()
    film.showModal()
    if(!video.src) video.src=watch.href
    video.play().catch(()=>{}) // Native controls remain available if autoplay is blocked.
  }
  film.onclick=event=>{
    if(event.target===film||event.target.closest('button')) film.close()
  }
  film.onclose=()=>{
    video.pause()
    video.currentTime=0
  }
}
if(timeline) audio.ontimeupdate=()=>{
  timeline.value=audio.currentTime
  timeline.style.setProperty('--played',100*audio.currentTime/38.4+'%')
  $('time').textContent='0:'+String(Math.floor(audio.currentTime)).padStart(2,'0')+' / 0:38'
}
let ctx,analyser,ring,ringSource,ringStyle,variant='Orbit'
const base="import {createPulsr} from 'https://pulsr-visualizer.vercel.app/pulsr.js'"
function refresh(){
  canvas.dataset.style=variant
  const size=Number($('#width')?.value || 160)
  const sensitivity=Number($('#level')?.value || 1)
  if($('#width')){
    canvas.style.width=size+'px'
    canvas.style.height='auto'
    $('#widthValue').textContent=size+' px'
    $('#levelValue').textContent=sensitivity+'×'
  }
  fx?.setStyle(variant)
  const effects=fx?.read()
  const source=audio.paused?undefined:analyser
  if(!ring || ringSource!==source || ringStyle!==variant){
    ring?.destroy()
    ring=createPulsr(canvas,{analyser:source,variant,sensitivity,effects})
    ringSource=source
    ringStyle=variant
  }else ring.tune(sensitivity,effects)
  if(!$('#format')) return
  const format=$('#format input:checked').value
  const indent=format==='React'?'    ':format==='HTML'?'  ':''
  const custom=Object.entries(effects).filter(([key,value])=>value!==defaults[key])
  const config={variant,sensitivity}
  if(custom.length) config.effects=Object.fromEntries(custom)
  const options=JSON.stringify(config,null,2).replaceAll('\n','\n'+indent)
  let snippet
  if(format==='React'){
    $('#filename').textContent='Music.jsx'
    $('#help').textContent='Install the package below and pass your existing analyser.'
    snippet=`import {useEffect, useRef} from 'react'
import {createPulsr} from 'pulsr-visualizer'

export function Music({analyser}) {
  const canvas = useRef(null)
  useEffect(() => {
    const options = ${options}
    const ring = createPulsr(canvas.current, {analyser, ...options})
    return () => ring.destroy()
  }, [analyser])
  return <canvas ref={canvas} aria-label="Music spectrum" style={{width:${size}, height:${size}}} />
}`
  } else if(format==='Live badge'){
    $('#filename').textContent='badge.html'
    $('#help').textContent='Call updateSpectrum with twelve levels from your own meter or server.'
    snippet=`<canvas id="badge" style="width:${size}px;height:${size}px"></canvas>
<script type="module">
${base}
const ring = createPulsr(document.querySelector('#badge'), ${options})
window.updateSpectrum = levels => ring.push(levels)
</script>`
  } else {
    $('#filename').textContent='index.html'
    $('#help').textContent='Replace /song.mp3 with a file on your site. No package installation required.'
    snippet=`<canvas id="pulsr" style="width:${size}px;height:${size}px"></canvas>
<audio id="song" src="/song.mp3" controls></audio>
<script type="module">
${base}
const audio = document.querySelector('#song')
audio.addEventListener('play', () => {
  const ctx = new AudioContext()
  const analyser = ctx.createAnalyser()
  analyser.smoothingTimeConstant = 0
  ctx.createMediaElementSource(audio).connect(analyser).connect(ctx.destination)
  ctx.resume()
  const options = ${options}
  createPulsr(document.querySelector('#pulsr'), {analyser, ...options})
}, {once: true})
</script>`
  }
  renderCode(snippet)
  $('#copy').textContent='Copy'
}

// Keep line numbers out of the snippet so native selection and Copy agree.
function renderCode(source){
  const tokens=/("[^"]*"|'[^']*')|(<\/?[\w-]+|\b(?:const|new|import|export|function|return|from)\b)|(\b\d+(?:\.\d+)?\b|\btrue\b)|(\w+)(?=\()/g
  const lines=source.split('\n').map(line=>{
    const row=document.createElement('span')
    let start=0
    for(const match of line.matchAll(tokens)){
      const token=document.createElement('span')
      token.className=match[1]?'literal':match[2]?'keyword':match[3]?'number':'call'
      token.textContent=match[0]
      row.append(line.slice(start,match.index),token)
      start=match.index+match[0].length
    }
    row.append(line.slice(start))
    return row
  })
  $('#exampleCode').replaceChildren(...lines.flatMap((line,i)=>i?['\n',line]:[line]))
}
for(const name of styles) {
  const b=document.createElement('button')
  b.textContent=name
  if(timeline) {
    const paths=['M20 12a6 6 0 1 0 -12 0a6 6 0 1 0 12 0M26 12a12 3 0 1 0 -24 0a12 3 0 1 0 24 0','M1 12h5l3-7 5 14 4-10 3 3h6','M4 10v4m5-8v12m5-15v18m5-14v10m5-8v6','M5 12h.4m5-6h.4m0 12h.4m5-6h.4m4-8h.4m2 12h.4']
    paths.push('M2 17Q6 0 10 10L14 16L18 10Q22 0 26 17')
    const index=styles.indexOf(name)
    b.innerHTML='<span>'+String(index+1).padStart(2,'0')+'</span>'+name+'<svg aria-hidden="true" viewBox="0 0 28 24"><path d="'+(paths[index]??styleIcons[name])+'"/></svg>'
  } else {
    b.setAttribute('aria-label',name)
    b.dataset.name=name
    b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+styleIcons[name]+'"/></svg>'
  }
  b.setAttribute('aria-pressed',String(name===variant))
  b.onclick=()=>{
    $('#variants [aria-pressed=true]').setAttribute('aria-pressed','false')
    b.setAttribute('aria-pressed','true')
    variant=name
    if(!timeline) $('#styleName').textContent=name
    refresh()
  }
  $('#variants').append(b)
}
button.onclick=async()=>{
  if(!analyser){
    ctx??=new AudioContext()
    analyser=ctx.createAnalyser()
    analyser.smoothingTimeConstant=0
    ctx.createMediaElementSource(audio).connect(analyser).connect(ctx.destination)
  }
  await Promise.all([ctx.resume(),ready])
  if(audio.paused) await audio.play()
  else audio.pause()
}
audio.onplay=audio.onpause=()=>{
  refresh()
  if(!audio.paused){
    document.documentElement.classList.add('has-palette')
    document.documentElement.style.setProperty('--accent',palettes[0][0])
  }
  const caption=audio.paused?'Play demo':'Pause demo'
  button.setAttribute('aria-label',caption)
  button.title=caption
  button.querySelector('path').setAttribute('d',audio.paused?'M7 4v16l13-8Z':'M6 5h4v14H6zM14 5h4v14h-4z')
}
function bindCopy(button,code){
  const label=button.querySelector('span') || button
  const initial=label.textContent
  let timer
  button.onclick=async()=>{
    try {await navigator.clipboard.writeText(code.textContent);label.textContent='Copied'}
    catch {getSelection().selectAllChildren(code);label.textContent='Selected'}
    clearTimeout(timer)
    timer=setTimeout(()=>label.textContent=initial,1600)
  }
}
function revealSelection(...elements){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return
  for(const element of elements){
    element.getAnimations().forEach(animation=>animation.cancel())
    element.animate([
      {opacity:.25,transform:'translateY(5px)'},
      {opacity:1,transform:'translateY(0)'}
    ],{duration:220,easing:'cubic-bezier(.2,.8,.2,1)'})
  }
}
if($('#copy')){
  $('#format').onchange=()=>{
    $('#guide pre').scrollTo(0,0)
    revealSelection($('#exampleCode'),$('#filename'),$('#help'))
  }
  bindCopy($('#copy'),$('#exampleCode'))
  bindCopy($('#copyInstall'),$('#command'))
  const managers=document.querySelectorAll('.managers button')
  for(const manager of managers){
    manager.onclick=()=>{
      if(manager.getAttribute('aria-pressed')==='true') return
      for(const item of managers) item.setAttribute('aria-pressed',String(item===manager))
      const name=manager.dataset.name.toLowerCase()
      $('#command').textContent=name+(name==='npm'?' install':' add')+' pulsr-visualizer'
      $('#copyInstall span').textContent='Copy'
      revealSelection($('#command'))
    }
  }
  for(const name of styles.slice(0,5)){
    const port=document.createElement('div')
    port.className='port'
    port.innerHTML='<svg viewBox="0 0 24 24"><path d="'+styleIcons[name]+'"/></svg>'
    $('.installMap').append(port)
  }
  document.querySelectorAll('input,select').forEach(el=>{if(!el.closest('#effects')) el.oninput=refresh})
}
refresh()

// Keep links from the export panel and footer useful even with the notes folded.
function revealNote(){
  const note=document.getElementById(location.hash.slice(1))
  if(!note?.matches('.questions details')) return
  note.open=true
  note.scrollIntoView({block:'start'})
}
window.addEventListener('hashchange',revealNote)
document.querySelector('.siteFooter')?.addEventListener('click',event=>{
  const link=event.target.closest('a')
  if(link?.hash && link.href===location.href) revealNote()
})
revealNote()

// Observe the layout blocks once. Keep content visible without JS, and
// leave the sticky header and interactive controls in place while scrolling.
if('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion:no-preference)').matches){
  const reveal=new IntersectionObserver(entries=>{
    let delay=0
    for(const {target,isIntersecting} of entries){
      if(!isIntersecting) continue
      reveal.unobserve(target)
      if(target.matches(':target,:focus-within')) continue
      target.style.setProperty('--entry-delay',delay+'ms')
      target.classList.add('arrived')
      delay=Math.min(110,delay+55)
    }
  })
  document.querySelectorAll(`
    .record, .record + article > :is(h1,p,.heroActions), .record + article h2,
    .record + article #variants button, .notes > :first-child, .questions details,
    main > :is(h1,p,a), .builder > article, .preview, #guide,
    .installBody, .installMap, .siteFooter
  `).forEach(block=>reveal.observe(block))
}

const footer=$('.siteFooter')
if(footer){
  // The brand silhouette clips the hover tiles, leaving the resting logo smooth.
  const trail=$('.footerLogo .trail')
  if(matchMedia('(any-hover:hover)').matches){
    for(let y=0;y<26;y+=4){
      for(let x=0;x<121;x+=4){
        const tile=document.createElementNS(trail.namespaceURI,'rect')
        tile.setAttribute('x',x)
        tile.setAttribute('y',y)
        tile.setAttribute('width',4)
        tile.setAttribute('height',4)
        trail.append(tile)
      }
    }
  }

  // Route interface ticks straight to the output so they never drive the meter.
  const sound=$('#sounds'),key='pulsr.sounds'
  let enabled=true,lastTick=-Infinity
  function updateSound(){
    sound.setAttribute('aria-checked',String(enabled))
    sound.title=enabled?'Mute interface sounds':'Enable interface sounds'
  }
  function readSound(){
    try {enabled=localStorage.getItem(key)!=='off'} catch {}
    updateSound()
  }
  readSound()
  addEventListener('storage',e=>{if(e.key===key) readSound()})
  addEventListener('pageshow',e=>{if(e.persisted) readSound()})
  sound.onclick=()=>{
    enabled=!enabled
    updateSound()
    try {localStorage.setItem(key,enabled?'on':'off')} catch {}
  }
  function tick(press){
    if(!enabled || !audio.paused || film?.open || !window.AudioContext) return
    if(press){
      ctx??=new AudioContext()
      if(ctx.state==='suspended') ctx.resume().catch(()=>{})
    }else if(ctx?.state!=='running'||performance.now()-lastTick<85) return
    lastTick=performance.now()
    const t=ctx.currentTime, tone=ctx.createOscillator(), envelope=ctx.createGain()
    tone.frequency.setValueAtTime(press?1080:880,t)
    tone.frequency.exponentialRampToValueAtTime(press?420:610,t+.035)
    envelope.gain.setValueAtTime(0,t)
    envelope.gain.linearRampToValueAtTime(press ? .045 : .022,t+.002)
    envelope.gain.exponentialRampToValueAtTime(.0001,t+.05)
    tone.connect(envelope).connect(ctx.destination)
    tone.start(t)
    tone.stop(t+.055)
  }
  const interactive='a,button:not(#listen),summary,.choices label,#format label'
  document.addEventListener('click',e=>{
    if(!e.target.matches('.choices input,#format input')&&e.target.closest(interactive)) tick(true)
  })
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse'||e.target.closest('.watchFilm')) return
    const target=e.target.closest(interactive+',.footerLogo .trail rect')
    if(target&&!target.contains(e.relatedTarget)) tick(false)
  })
  const motion=matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
  let frame
  footer.onpointermove=e=>{
    if(!motion.matches || frame) return
    frame=requestAnimationFrame(()=>{
      frame=0
      const rect=footer.getBoundingClientRect()
      footer.style.setProperty('--drift',((e.clientX-rect.left)/rect.width-.5)*5+'%')
      footer.style.setProperty('--lift',-Math.max(0,(e.clientY-rect.top)/rect.height)*1.6+'%')
    })
  }
  footer.onpointerleave=()=>{
    cancelAnimationFrame(frame)
    frame=0
    footer.style.removeProperty('--drift')
    footer.style.removeProperty('--lift')
  }
}
