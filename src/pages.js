import {styleIcons} from './icons.js'
import {editor} from './editor.js'
import {createPulsr,palettes} from '/pulsr.js'
import {demoSource} from './demo-source.js'
import {styles} from './scenes.js'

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
  const options=JSON.stringify({variant,sensitivity,effects})
  const format=$('#format input:checked').value
  $('#guide').textContent=format+' example'
  const code=$('code')
  if(format==='React'){
    $('#help').textContent='Install the package below and pass your existing analyser.'
    code.textContent=`import {useEffect, useRef} from 'react'
import {createPulsr} from 'pulsr-visualizer'

export function Music({analyser}) {
  const canvas = useRef(null)
  useEffect(() => {
    const ring = createPulsr(canvas.current, {analyser, ...${options}})
    return () => ring.destroy()
  }, [analyser])
  return <canvas ref={canvas} aria-label="Music spectrum" style={{width:${size}, height:${size}}} />
}`
  } else if(format==='Live badge'){
    $('#help').textContent='Call updateSpectrum with twelve levels from your own meter or server.'
    code.textContent=`<canvas id="badge" style="width:${size}px;height:${size}px"></canvas>
<script type="module">
${base}
const ring = createPulsr(document.querySelector('#badge'), ${options})
window.updateSpectrum = levels => ring.push(levels)
</script>`
  } else {
    $('#help').textContent='Replace /song.mp3 with a file on your site. No package installation required.'
    code.textContent=`<canvas id="pulsr" style="width:${size}px;height:${size}px"></canvas>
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
  createPulsr(document.querySelector('#pulsr'), {analyser, ...${options}})
}, {once: true})
</script>`
  }
  $('#copy').textContent='Copy code'
}
for(const name of styles) {
  const b=document.createElement('button')
  b.textContent=name
  if(timeline) {
    const paths=['M20 12a6 6 0 1 0 -12 0a6 6 0 1 0 12 0M26 12a12 3 0 1 0 -24 0a12 3 0 1 0 24 0','M1 12h5l3-7 5 14 4-10 3 3h6','M4 10v4m5-8v12m5-15v18m5-14v10m5-8v6','M5 12h.4m5-6h.4m0 12h.4m5-6h.4m4-8h.4m2 12h.4']
    paths.push('M2 17Q6 0 10 10L14 16L18 10Q22 0 26 17')
    const index=styles.indexOf(name)
    b.innerHTML='<span>0'+(index+1)+'</span>'+name+'<svg aria-hidden="true" viewBox="0 0 28 24"><path d="'+paths[index]+'"/></svg>'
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
if($('#copy')){
  $('#copy').onclick=async()=>{
    try {await navigator.clipboard.writeText($('code').textContent);$('#copy').textContent='Copied'}
    catch {getSelection().selectAllChildren($('code'));$('#copy').textContent='Selected'}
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

const footer=$('.siteFooter')
if(footer){
  const logo=$('.pixelLogo')
  const letters=[
    ['11110','10001','11110','10000','10000'],
    ['10001','10001','10001','10001','01110'],
    ['10000','10000','10000','10000','11111'],
    ['01111','10000','01110','00001','11110'],
    ['11110','10001','11110','10010','10001']
  ]
  letters.forEach((rows,i)=>rows.forEach((row,y)=>{
    for(let x=0;x<row.length;x++){
      if(row[x]==='0') continue
      const pixel=document.createElementNS(logo.namespaceURI,'rect')
      pixel.setAttribute('x',i*6+x)
      pixel.setAttribute('y',y)
      pixel.setAttribute('width',1)
      pixel.setAttribute('height',1)
      logo.append(pixel)
    }
  }))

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
    if(!enabled || !audio.paused || !window.AudioContext) return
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
  const interactive='a,button:not(#listen),summary,.choices label'
  document.addEventListener('click',e=>{
    if(!e.target.matches('.choices input')&&e.target.closest(interactive)) tick(true)
  })
  document.addEventListener('pointerover',e=>{
    if(e.pointerType!=='mouse') return
    const target=e.target.closest(interactive+',.pixelLogo rect')
    if(target&&!target.contains(e.relatedTarget)) tick(false)
  })
  if('IntersectionObserver' in window){
    const reveal=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting) return
      footer.classList.add('arrived')
      reveal.disconnect()
    })
    reveal.observe(footer)
  }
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
