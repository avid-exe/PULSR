import {createMeter} from './spectrum.js'
import {paint,palettes} from './ring.js'
import {makeDemo} from './demo.js'
import {createSky} from './sky.js'
import {artwork} from './cover.js'

import {setupQueue} from './queue.js'

const $ = selector => document.querySelector(selector)
const audio = $('audio')
const canvas = $('main canvas')
const sky = $('#sky')
const background = sky.getContext('2d')
let drawSky=createSky(), centerY=0
const c = canvas.getContext('2d')
const message = $('#message')
const seek = $('#seek')
const play = $('#play')
const volume = $('#volume')
const gain = $('#gain')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let ctx, analyser, meter, bins, output, url, frame, last=0
let levels=new Float32Array(12)
let colors=palettes[0]
let cover, coverColors, revision=0, manual=0
function remember(key,value) {
  try { localStorage.setItem('pulsr.'+key,value) } catch {}
}
function recall(key,fallback) {
  try { return localStorage.getItem('pulsr.'+key) ?? fallback } catch {return fallback}
}
function preference(input) {
  input.value=recall(input.id,input.value)
  input.addEventListener('input',()=>remember(input.id,input.value))
}
preference(gain)
preference(volume)
manual=Number(recall('palette',0))
if(!palettes[manual]) manual=0
const auto=$('#auto')

function render(dt=0) {
  if(!reduced.matches) drawSky(background,levels,colors,Number(gain.value),dt,centerY)
  paint(c,levels,colors,Number(gain.value),reduced.matches ? 0 : audio.currentTime,cover)
}
reduced.onchange=()=>{
  background.clearRect(0,0,sky.width,sky.height)
  render()
}
const resize=new ResizeObserver(()=>{
  const scale=Math.min(devicePixelRatio,2)
  sky.width=sky.clientWidth
  sky.height=sky.clientHeight
  centerY=canvas.offsetTop+canvas.clientHeight/2
  canvas.width=Math.round(canvas.clientWidth*scale)
  canvas.height=Math.round(canvas.clientHeight*scale)
  render()
})
resize.observe(canvas)
resize.observe(sky)

function animate(now) {
  if(audio.paused) return
  if(now-last>=(reduced.matches ? 200 : 1000/60-1)) {
    analyser.getFloatFrequencyData(bins)
    const dt=(now-last)/1000
    levels=meter(bins,dt)
    last=now
    render(Math.min(.1,dt))
  }
  frame=requestAnimationFrame(animate)
}

function updateRail(input) {
  const min=Number(input.min)
  const fraction=(input.valueAsNumber-min)/(Number(input.max)-min)
  input.style.setProperty('--progress',(fraction*100).toFixed(3)+'%')
  if(input===seek) input.setAttribute('aria-valuetext',time(input.valueAsNumber)+' of '+time(Number(input.max)))
  else input.setAttribute('aria-valuetext',input===gain ? input.value+' times' : Math.round(fraction*100)+' percent')
}
for(const input of [gain,volume,seek]) {
  updateRail(input)
  input.addEventListener('input',()=>updateRail(input))
}
let muted=false
function applyVolume() {
  $('#mute').setAttribute('aria-label',muted || !volume.valueAsNumber ? 'Unmute' : 'Mute')
  const fade=sleepEnd ? Math.max(0,Math.min(1,(sleepEnd-Date.now())/5000)) : 1
  if(output) output.gain.setTargetAtTime(muted ? 0 : Number(volume.value)*fade,ctx.currentTime,.04)
}
async function start() {
  try {
    if(!ctx) {
      ctx=new AudioContext()
      analyser=ctx.createAnalyser()
      analyser.fftSize=2048
      analyser.smoothingTimeConstant=0
      bins=new Float32Array(analyser.frequencyBinCount)
      output=ctx.createGain()
      ctx.createMediaElementSource(audio).connect(analyser).connect(output).connect(ctx.destination)
      applyVolume()
    }
    meter=createMeter(ctx.sampleRate,analyser.fftSize)
    await Promise.all([ctx.resume(),audio.play()])
  } catch(e) {
    if(e.name!=='AbortError') message.textContent='Could not play this track. Try another audio file.'
  }
}
async function readCover(file,id) {
  try {
    const {embeddedCover}=await import('./metadata.js')
    const blob=await embeddedCover(file)
    if(!blob || id!==revision) return
    const result=await artwork(blob)
    if(!result || id!==revision) return
    cover=result.cover
    coverColors=result.palette
    auto.style.setProperty('--cover','url('+result.thumbnail+')')
    auto.hidden=false
    choose(auto,coverColors)
  } catch {
    // Unsupported or damaged tags must never interrupt audio playback.
  }
}
function load(file) {
  if(file && !file.type.startsWith('audio/') && !/\.(mp3|m4a|flac|wav|aac|ogg|opus|weba|aiff)$/i.test(file.name)) {
    message.textContent='Choose an audio file. MP3, WAV or FLAC work well.'
    return
  }
  revision++
  cover=coverColors=null
  auto.hidden=true
  auto.style.removeProperty('--cover')
  audio.pause()
  if(url) URL.revokeObjectURL(url)
  url=URL.createObjectURL(file || makeDemo())
  audio.src=url
  seek.value=0
  updateRail(seek)
  $('#now').textContent=$('#end').textContent='0:00'
  $('#name').textContent=file ? file.name.replace(/\.[^.]+$/,'') : 'Night Signal'
  $('#name').title=$('#name').textContent
  $('#source').textContent=file ? 'LOCAL FILE' : 'DEMO TRACK'
  levels.fill(0)
  drawSky=createSky()
  choose(presets[manual],palettes[manual])
  if(file) {
    start()
    readCover(file,revision)
  }
}
function sync() {
  const paused=audio.paused
  play.setAttribute('aria-label',paused ? 'Play' : 'Pause')
  play.querySelector('path').setAttribute('d',paused ? 'M7 4v16l13-8Z' : 'M6 5h4v14H6zM14 5h4v14h-4z')
  message.textContent=paused ? 'Press play or drop an audio file' : 'Playing locally · 12 frequency bands'
  cancelAnimationFrame(frame)
  if(!paused) frame=requestAnimationFrame(animate)
}
function time(seconds) {
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}
audio.onplay=audio.onpause=sync
audio.ondurationchange=()=>{
  if(!Number.isFinite(audio.duration)) return
  seek.max=audio.duration
  updateRail(seek)
  $('#end').textContent=time(audio.duration)
}
audio.ontimeupdate=()=>{
  seek.value=audio.currentTime
  updateRail(seek)
  $('#now').textContent=time(audio.currentTime)
}
seek.oninput=()=>{if(Number.isFinite(audio.duration)) audio.currentTime=Number(seek.value)}
play.onclick=()=>audio.paused ? start() : audio.pause()
volume.oninput=()=>{muted=false; applyVolume()}
$('#mute').onclick=()=>{
  if(!volume.valueAsNumber) {
    volume.value=.45
    updateRail(volume)
    muted=false
  } else muted=!muted
  applyVolume()
}
gain.oninput=()=>render()
function choose(button,palette) {
  $('#colors [aria-pressed=true]').setAttribute('aria-pressed','false')
  button.setAttribute('aria-pressed','true')
  colors=palette
  document.documentElement.style.setProperty('--accent',colors[0])
  render()
}
auto.onclick=()=>choose(auto,coverColors)
const presets=document.querySelectorAll('#colors button:not(#auto)')
presets.forEach((button,i)=>{
  button.style.setProperty('--swatch','linear-gradient(135deg,'+palettes[i].join(',')+')')
  button.onclick=()=>{
    manual=i
    remember('palette',i)
    choose(button,palettes[i])
  }
})
const immersive=()=>document.body.classList.contains('immersive')
function leave() {
  document.body.classList.remove('immersive')
  if(document.fullscreenElement) document.exitFullscreen().catch(()=>{})
}
function expand() {
  document.body.classList.add('immersive')
  // Keep the edge-to-edge layout if the browser disallows native fullscreen.
  if(document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(()=>{})
}
document.onfullscreenchange=()=>document.body.classList.toggle('immersive',!!document.fullscreenElement)
$('#full').onclick=expand
$('main').onclick=()=>{if(immersive()) leave()}
document.onkeydown=e=>{
  if(e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  if($('dialog[open]')) return
  if(e.code==='KeyM') $('#mute').click()
  if(e.code.startsWith('Arrow') && !e.target.matches('input,select')) {
    e.preventDefault()
    if(['ArrowUp','ArrowDown'].includes(e.code)){
      volume.value=volume.valueAsNumber+(e.code==='ArrowUp'?.05:-.05)
      volume.dispatchEvent(new Event('input'))
    } else if(Number.isFinite(audio.duration)) {
      audio.currentTime=Math.min(audio.duration,Math.max(0,audio.currentTime+(e.code==='ArrowRight'?5:-5)))
    }
  }
  if(e.code==='Escape' && immersive()) leave()
  if(e.code==='KeyF') immersive() ? leave() : expand()
  if(e.code==='Space' && !e.repeat && !e.target.matches('button,input')) {
    e.preventDefault()
    play.click()
  }
}
$('#studioButton').onclick=()=>$('#studio').showModal()
document.querySelectorAll('dialog').forEach(d=>{
  d.querySelector('[data-close]').onclick=()=>d.close()
  d.onclick=e=>{if(e.target===d && !d.matches(':hover')) d.close()}
})
let sleepEnd=0, sleepTick
$('#sleep').onchange=()=>{
  clearInterval(sleepTick)
  const duration=Number($('#sleep').value)*60000
  sleepEnd=duration ? Date.now()+duration : 0
  $('#timer').textContent=''
  applyVolume()
  if(!duration) return
  function tick() {
    const ms=sleepEnd-Date.now()
    $('#timer').textContent='Pausing in '+time(Math.max(0,Math.ceil(ms/1000)))
    if(ms<=5000) applyVolume()
    if(ms<=0) {
      audio.pause()
      $('#sleep').value='0'
      $('#sleep').onchange()
    }
  }
  sleepTick=setInterval(tick,250)
  tick()
}
load()
setupQueue(load,text=>message.textContent=text)
