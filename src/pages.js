import {createPulsr} from '/pulsr.js'
import {makeDemo} from './demo.js'
import {styles} from './scenes.js'

const $=s=>document.querySelector(s)
const canvas=$('canvas'),button=$('#listen')
const audio=new Audio(URL.createObjectURL(makeDemo()))
audio.loop=true
audio.volume=.38
let ctx,analyser,ring,variant='Orbit'
const base="import {createPulsr} from 'https://pulsr-visualizer.vercel.app/pulsr.js'"
function refresh(){
  const size=Number($('#width')?.value || 160)
  const sensitivity=Number($('#level')?.value || 1)
  if($('#width')){
    canvas.style.width=size+'px'
    canvas.style.height=size+'px'
    $('output').textContent=size+' px'
  }
  ring?.destroy()
  ring=createPulsr(canvas,{analyser,variant,sensitivity})
  if(!$('#format')) return
  const options=JSON.stringify({variant,sensitivity})
  const format=$('#format').value
  $('#guide').textContent=format+' example'
  const code=$('code')
  if(format==='React'){
    $('#help').textContent='Install the package below and pass your existing analyser.'
    code.textContent=`import {Pulsr} from 'pulsr-visualizer/react'

export function Music({analyser}) {
  return <Pulsr analyser={analyser} variant="${variant}" size={${size}} sensitivity={${sensitivity}} />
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
  b.setAttribute('aria-pressed',String(name===variant))
  b.onclick=()=>{
    $('#variants [aria-pressed=true]').setAttribute('aria-pressed','false')
    b.setAttribute('aria-pressed','true')
    variant=name
    refresh()
  }
  $('#variants').append(b)
}
button.onclick=async()=>{
  if(!ctx){
    ctx=new AudioContext()
    analyser=ctx.createAnalyser()
    analyser.smoothingTimeConstant=0
    ctx.createMediaElementSource(audio).connect(analyser).connect(ctx.destination)
    refresh()
  }
  await ctx.resume()
  if(audio.paused) await audio.play()
  else audio.pause()
  button.textContent=audio.paused?'Play demo':'Pause demo'
}
if($('#copy')){
  $('#copy').onclick=async()=>{
    try {await navigator.clipboard.writeText($('code').textContent);$('#copy').textContent='Copied'}
    catch {getSelection().selectAllChildren($('code'))}
  }
  document.querySelectorAll('input,select').forEach(el=>el.oninput=refresh)
}
refresh()
