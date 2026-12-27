import {prepareThree} from '../visualizer/accelerate.js'
import {captionTime} from '../lyrics/captions.js'
import {setupPatterns} from '../visualizer/backgrounds.js'
import {setupLyrics} from '../lyrics/lyrics.js'
import {setupControls} from './controls.js'
import {styleIcons,backgroundIcons} from '../ui/icons.js'
import {interpolate} from '../export/interpolate.js'
import {immersiveStyles} from '../visualizer/styles.js'
import {surfaceHover} from '../visualizer/hover.js'
import {tapeKey} from '../visualizer/analog.js'
import {beat} from '../visualizer/effects.js'
import {setupStudio} from './studio.js'
import {snapshot} from '../visualizer/twin.js'
import {editor} from '../ui/editor.js'
import {createMeter,createImpact} from '../audio/spectrum.js'
import {scene,backdrop,releaseBackdrop} from '../visualizer/scenes.js'
import {lookup} from '../audio/lookup.js'
import {palettes} from '../visualizer/ring.js'
import {demoSource} from '../audio/demo-source.js'
import {createSky} from '../visualizer/sky.js'
import {artwork} from '../audio/cover.js'

import {share} from '../live/share.js'
import {setupPoster} from '../export/poster.js'
import {outputs} from '../export/output.js'
import {slidingPanel} from './panel.js'
import {setupQueue} from './queue.js'

const $ = selector => document.querySelector(selector)
const audio = $('audio')
const canvas = $('#visualizer')
const sky = $('#sky')
const background = sky.getContext('2d')
let drawSky=createSky()
const skyView={context:background,centerY:0}
const c = canvas.getContext('2d')
const message = $('#message')
const seek = $('#seek')
const play = $('#play')
const volume = $('#volume')
const gain = $('#gain')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
let ctx, analyser, meter, bins, output, url, frame, last=0
let levels=new Float32Array(12)
let detectImpact=createImpact(), impact=0
let colors=palettes[0],lyricAccent
let cover, coverColors, revision=0, manual=0
function remember(key,value) {
  try { localStorage.setItem('pulsr.'+key,value) } catch {}
}
function recall(key,fallback) {
  try { return localStorage.getItem('pulsr.'+key) ?? fallback } catch {return fallback}
}
function preference(input) {
  const saved=recall(input.id,input.value)
  if(!input.options || Array.from(input.options).some(option=>option.value===saved)) input.value=saved
  input.addEventListener('input',()=>remember(input.id,input.value))
}
preference(gain)
preference(volume)
manual=Number(recall('palette',0))
if(!palettes[manual]) manual=0
const auto=$('#auto')

const speedPanel=$('#speedPanel'),speedButton=$('#speedButton'),speed=$('#speed')
const speedSlide=slidingPanel(speedPanel)
speedButton.onclick=()=>{
  speedPanel.showModal()
  speedSlide.enter()
  speed.focus({preventScroll:true})
}
let speedBackdropPress=false
speedPanel.addEventListener('pointerdown',event=>{speedBackdropPress=event.target===speedPanel},true)
speedPanel.addEventListener('pointercancel',()=>{speedBackdropPress=false},true)
speedPanel.onclick=e=>{
  const started=speedBackdropPress
  speedBackdropPress=false
  if(e.target!==speedPanel || !started) return
  const r=speedPanel.getBoundingClientRect()
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) speedSlide.close()
}
const rates=speedPanel.querySelectorAll('.rates button')
const pitchKey=['preservesPitch','webkitPreservesPitch','mozPreservesPitch'].find(key=>key in audio)
if(pitchKey){
  const keep=$('#keepPitch')
  $('#pitchMode').hidden=false
  keep.checked=recall('keepPitch','false')==='true'
  function applyPitch(){
    audio[pitchKey]=keep.checked
    $('#pitchHint').textContent=keep.checked
      ? 'Keeps vocals in key. Extreme speeds can sound grainy.'
      : 'Like vinyl, pitch falls at slower speeds and rises at faster speeds.'
  }
  keep.onchange=()=>{
    remember('keepPitch',String(keep.checked))
    applyPitch()
  }
  applyPitch()
}

function setSpeed(rate){
  if(audio.playbackRate!==rate) audio.playbackRate=rate
  if(audio.defaultPlaybackRate!==rate) audio.defaultPlaybackRate=rate
  showSpeed(rate)
}
function showSpeed(rate){
  speedButton.classList.toggle("adjusted",rate!==1)
  speed.value=rate
  speed.setAttribute('aria-valuetext',rate+' times')
  speedButton.textContent=speedPanel.querySelector('output').textContent=rate+'×'
  speedButton.setAttribute('aria-label','Playback speed, '+rate+' times')
  speedPanel.style.setProperty('--offset',(1-rate)*200+'px')
  for(const button of rates) button.setAttribute('aria-pressed',parseFloat(button.textContent)===rate)
}
speed.oninput=()=>setSpeed(speed.valueAsNumber)
// Drag the scale under the fixed needle. Each 10px tick represents 0.05×.
const ruler=speed.parentElement
ruler.onpointerdown=e=>{
  if(!e.isPrimary || e.button!==0) return
  speed.focus({preventScroll:true})
  ruler.setPointerCapture(e.pointerId)
  const initial=speed.valueAsNumber
  // Keep the audio clock steady while the ruler moves. Commit once on release.
  const rateAt=px=>Math.max(.5,Math.min(2,Math.round(initial*20+px/10)/20))
  let dragged=false
  ruler.onpointermove=move=>{
    if(move.pointerId!==e.pointerId) return
    const dx=e.clientX-move.clientX
    if(Math.abs(dx)>4) dragged=true
    if(dragged) showSpeed(rateAt(dx))
  }
  ruler.onpointerup=up=>{
    if(up.pointerId!==e.pointerId || !speedPanel.open) return
    const box=ruler.getBoundingClientRect()
    const dx=e.clientX-up.clientX
    setSpeed(rateAt(dragged || Math.abs(dx)>4?dx:up.clientX-box.left-box.width/2))
  }
  ruler.onlostpointercapture=()=>{
    ruler.onpointermove=ruler.onpointerup=null
    showSpeed(audio.playbackRate)
  }
}
for(const button of rates) button.onclick=()=>setSpeed(parseFloat(button.textContent))
setSpeed(1)

const broadcast=share()
const exportSky=createSky()
const atmosphere=document.createElement('canvas').getContext('2d')
const studio=$('#studio')
const lyrics=setupLyrics(audio,studio)
const composite=outputs(audio,prepareAudio,()=>render(),lyrics)
const mode=$('#style'), size=$('#size'), bass=$('#bass'), bg=$('#backdrop')
for(const name of immersiveStyles) mode.add(new Option(name,name))
const hover=surfaceHover(canvas,()=>mode.value,reduced,()=>{if(audio.paused) render()},window)
let timeOffset=0
const fx=editor($('#effects'),values=>{
  // Keep the current pose when changing travel speed late in a song.
  timeOffset+=audio.currentTime*(effects.travelSpeed-values.travelSpeed)*1.6
  effects=values
  remember('fx',JSON.stringify({...values,version:2}))
  render()
})
try {
  const saved=JSON.parse(recall('fx','{}')) || {}
  // Older saves included 65% even when only an unrelated slider changed.
  if(!saved.version && saved.dive===.65) delete saved.dive
  fx.set(saved)
} catch {}
let effects=fx.read()
$('#resetFx').onclick=fx.reset
const patterns=setupPatterns($('#patternControls'),bg,preference,render)
const camera=$('#camera')
preference(camera)
camera.oninput=()=>render()
const presetControls=[mode,size,bass,gain,bg,camera,...patterns.inputs]
$('#preset').onclick=async()=>{
  const params=new URLSearchParams({preset:'1',...effects,palette:fixedPalette?manual:'auto',fallback:manual})
  for(const input of presetControls){
    if(!input.closest('.patternControls[hidden]')) params.set(input.id,input.value)
  }
  const link=location.origin+location.pathname+'#'+params
  const field=$('#presetLink')
  field.hidden=true
  const local=bg.value.startsWith('Custom')?' Select local backgrounds again on the other device.':''
  try {
    await navigator.clipboard.writeText(link)
    $('#presetStatus').textContent='Preset link copied.'+local
  } catch {
    field.hidden=false
    field.value=link
    field.select()
    $('#presetStatus').textContent='Copy the selected link.'+local
  }
  if(studio.open && studio.dataset.tool==='motion'){
    (field.hidden?$('#presetStatus'):field).scrollIntoView({block:'nearest'})
  }
}
let image,video,mediaId=0, currentFile, search, transition=0, fromColors=colors, toColors=colors
let tags={},currentFrame,waitingForCover=false
setupPoster(()=>({
  title:tags.title||$('#name').textContent,
  artist:tags.artist||(!currentFile?'PULSR':''),
  frame:currentFrame.map(v=>v instanceof Float32Array?v.slice():v)
}))
const samples=new Float32Array(512), shaped=new Float32Array(12)
for(const control of [mode,size,bass,bg]) {
  preference(control)
  control.oninput=()=>{ updateMedia();if(control===mode) resizeSurface();render() }
}
function updateMedia(){
  document.body.classList.toggle('tunnel',mode.value==='Inside the Bass'||immersiveStyles.includes(mode.value))
  fx.setStyle(mode.value)
  patterns.sync()
  if(bg.value!=='Blurred cover') releaseBackdrop(background)
  $('#pickImage').hidden=!bg.value.startsWith('Custom')
  $('#image').accept=bg.value==='Custom video'?'video/*':'image/*'
  if(!video) return
  if(bg.value==='Custom video' && !audio.paused && !reduced.matches) video.play().catch(()=>message.textContent='Video playback unavailable')
  else video.pause()
}
updateMedia()
$('#image').onchange=async e=>{
  const file=e.target.files[0]
  if(!file) return
  const id=++mediaId
  if(bg.value==='Custom video'){
    if(video) {video.pause();URL.revokeObjectURL(video.src)}
    video=document.createElement('video')
    Object.assign(video,{loop:true,muted:true,playsInline:true,preload:'auto'})
    video.onloadeddata=()=>{if(id===mediaId){updateMedia();render()}}
    video.onerror=()=>{if(id===mediaId) message.textContent='Could not read this video'}
    video.src=URL.createObjectURL(file)
  } else try {
    const next=await createImageBitmap(file)
    if(id!==mediaId) return next.close()
    image?.close()
    image=next
    render()
  } catch {message.textContent='Could not read this image'}
  e.target.value=''
}
$('#lookup').checked=recall('lookup','false')==='true'
$('#lookup').onchange=()=>{
  remember('lookup',$('#lookup').checked)
  if(currentFile) readCover(currentFile,revision)
}
const studioMeter=$('#studioMeter')
for(let i=0;i<12;i++) studioMeter.append(document.createElement('i'))
const meterBars=Array.from(studioMeter.children)
function updateMeter(){
  if(!studio.open && !$('#queue').open) return
  const queueActive=$('#queue').open || studio.dataset.tool==='playlistPanel'
  const bars=queueActive?$('#songs .trackWave')?.children:meterBars
  if(!bars) return
  const playing=!audio.paused && !reduced.matches
  for(let i=0;i<bars.length;i++){
    const level=playing?levels[Math.floor(i*12/bars.length)]:0
    const scale='scaleY('+(.16+.84*level).toFixed(2)+')'
    if(bars[i].style.transform!==scale) bars[i].style.transform=scale
  }
}
function render(dt=0) {
  prepareThree(mode.value,()=>render())
  updateMeter()
  // Keep the previous frame briefly instead of painting a temporary preset
  // while the new embedded cover decodes. Audio never waits on this.
  if(waitingForCover) return
  const mix=Math.min(1,(performance.now()-transition)/540)
  colors=mix>=1 ? toColors : toColors.map((end,i)=>'#'+[1,3,5].map(j=>{
    const a=parseInt(fromColors[i].slice(j,j+2),16),b=parseInt(end.slice(j,j+2),16)
    return Math.round(a+(b-a)*mix).toString(16).padStart(2,'0')
  }).join(''))
  if(colors[0]!==lyricAccent){
    lyricAccent=colors[0]
    document.documentElement.style.setProperty('--lyric-accent',lyricAccent)
  }
  const photo=bg.value==='Blurred cover'?cover:bg.value==='Custom image'?image:bg.value==='Custom video' && video?.readyState>=2?video:null
  shaped.set(levels)
  for(let i=0;i<3;i++) shaped[i]=Math.min(1,levels[i]*bass.valueAsNumber)
  background.clearRect(0,0,sky.width,sky.height)
  if(photo) backdrop(background,photo,bg.value==='Blurred cover')
  const pattern=patterns.settings,motion=!reduced.matches
  const phase=(motion || pattern) ? drawSky(background,shaped,colors,gain.valueAsNumber,dt,skyView.centerY,true,pattern,motion) : 0
  const args=[shaped,colors,gain.valueAsNumber,reduced.matches?0:audio.currentTime,cover,mode.value,size.valueAsNumber,samples,reduced.matches?0:Math.min(1,impact*bass.valueAsNumber),{...effects,timeOffset:motion?timeOffset:0,hover:hover.sample(),tapeKey:audio.paused?(audio.currentTime?-1:1):0,camera:motion?camera.value:'Still'}]
  currentFrame=args
  const rhythm=beat(c,args[3],args[8])
  scene(c,...args,undefined,rhythm,skyView)
  if(!audio.paused) broadcast(shaped,colors,mode.value,size.valueAsNumber,gain.valueAsNumber)
  const blur=bg.value==='Blurred cover'
  composite((target,frame=args,key=c,step=dt)=>{
    if(photo) backdrop(target,photo,blur)
    if(motion || pattern){
      const {width,height}=target.canvas
      const scale=Math.min(1,1080/Math.max(width,height))
      const w=Math.round(width*scale), h=Math.round(height*scale)
      if(atmosphere.canvas.width!==w || atmosphere.canvas.height!==h){
        atmosphere.canvas.width=w
        atmosphere.canvas.height=h
      }
      exportSky(atmosphere,frame[0],frame[1],frame[2],step,h/2,false,pattern,motion,key.phase ?? phase)
      target.drawImage(atmosphere.canvas,0,0,width,height)
    }
    scene(target,...frame,key,key.rhythm ?? rhythm)
  },(draw,overlay)=>{
    const frame=args.slice()
    frame[0]=shaped.slice()
    frame[7]=mode.value==='Waveform'?samples.slice():null
    const state={frame,sourceTime:audio.currentTime,phase:phase ?? 0,bursts:snapshot(c),rhythm:{shot:rhythm.shot,drop:rhythm.drop,hits:rhythm.hits,pulse:rhythm.pulse}}
    return {state,paint(target,next,mix,step){
      const sample=interpolate(state,next,mix)
      draw(target,sample.frame,sample,step)
      if(overlay) overlay(target,captionTime(state.sourceTime,next?.sourceTime,mix),false,sample.frame[1][0])
    }}
  },colors[0])
}
reduced.onchange=()=>{
  updateMedia()
  background.clearRect(0,0,sky.width,sky.height)
  render()
}
function resizeSurface(){
  const w=sky.clientWidth,h=sky.clientHeight
  // Keep preview cost tied to the viewport, independent of export resolution.
  skyView.mobile=immersiveStyles.includes(mode.value) && (Math.min(w,h)<=600 || matchMedia('(pointer:coarse)').matches)
  const scale=skyView.mobile
    ? Math.min(devicePixelRatio,1.4,Math.sqrt(800000/Math.max(1,w*h)))
    : Math.min(devicePixelRatio,2)
  const cw=Math.round(canvas.clientWidth*scale),ch=Math.round(canvas.clientHeight*scale)
  if(sky.width!==w) sky.width=w
  if(sky.height!==h) sky.height=h
  skyView.centerY=canvas.offsetTop+canvas.clientHeight/2
  // Reframe only the live view above the mobile sheet. The recorder
  // always renders around the output frame's own centre.
  const compact=studio.open && matchMedia('(max-width:900px),(max-height:559px)').matches
  const area=compact && $('main').getBoundingClientRect()
  skyView.focusX=area?(area.left+area.width/2)/w:.5
  skyView.focusY=area?(area.top+area.height/2)/h:.5
  if(canvas.width!==cw) canvas.width=cw
  if(canvas.height!==ch) canvas.height=ch
}
const resize=new ResizeObserver(()=>{
  resizeSurface()
  render()
})
resize.observe(canvas)
resize.observe(sky)
resize.observe($('main'))

function animate(now) {
  if(audio.paused) return
  lyrics.tick()
  if(now-last>=(reduced.matches ? 200 : 1000/60-1)) {
    analyser.getFloatFrequencyData(bins)
    if(mode.value==='Waveform') analyser.getFloatTimeDomainData(samples)
    const dt=(now-last)/1000
    levels=meter(bins,dt)
    impact=detectImpact(levels,dt)
    last=now
    render(Math.min(.1,dt))
  }
  frame=requestAnimationFrame(animate)
}

function updateRail(input) {
  const min=Number(input.min)
  const fraction=(input.valueAsNumber-min)/(Number(input.max)-min)
  input.style.setProperty('--progress',(fraction*100).toFixed(3)+'%')
  if(input===size || input===bass || input.dataset.unit!==undefined){
    const value=input===bass ? input.value+'×' : input===size ? Math.round(input.valueAsNumber*100)+'%' : input.value+input.dataset.unit
    input.nextElementSibling.value=value
    input.setAttribute('aria-valuetext',value)
    return
  }
  if(input===seek) input.setAttribute('aria-valuetext',time(input.valueAsNumber)+' of '+time(Number(input.max)))
  else input.setAttribute('aria-valuetext',input===gain ? input.value+' times' : Math.round(fraction*100)+' percent')
}
for(const input of [gain,volume,seek,size,bass,...patterns.inputs]) {
  updateRail(input)
  input.addEventListener('input',()=>updateRail(input))
}
let muted=false
function applyVolume() {
  $('#mute').setAttribute('aria-label',muted || !volume.valueAsNumber ? 'Unmute' : 'Mute')
  const fade=sleepEnd ? Math.max(0,Math.min(1,(sleepEnd-Date.now())/5000)) : 1
  if(output) output.gain.setTargetAtTime(muted ? 0 : Number(volume.value)*fade,ctx.currentTime,.04)
}
function prepareAudio() {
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
  return {ctx,analyser}
}
async function start() {
  const id=revision
  try {
    prepareAudio()
    await Promise.all([ctx.resume(),url?audio.play():demoSource().then(()=>{
      if(id===revision) return audio.play()
    })])
  } catch(e) {
    if(id===revision && e.name!=='AbortError') message.textContent='Could not play this track. Try another audio file.'
  }
}
async function readCover(file,id) {
  search?.abort()
  const controller=search=new AbortController()
  $('#match').textContent=''
  try {
    const {embeddedCover}=await import('../audio/metadata.js')
    const data=await embeddedCover(file)
    if(id!==revision || controller.signal.aborted) return
    tags={artist:data.artist,title:data.title}
    lyrics.tags(data)
    let blob=data.blob
    if(!blob) finishCoverWait()
    if(!blob && $('#lookup').checked) {
      $('#match').textContent='Looking for cover...'
      blob=await lookup(data,AbortSignal.any ? AbortSignal.any([controller.signal,AbortSignal.timeout(20000)]) : controller.signal)
      if(controller.signal.aborted) return
      $('#match').textContent=blob?'Cover found':'No matching cover'
    }
    if(!blob || id!==revision) return
    const result=await artwork(blob)
    if(!result || id!==revision || controller.signal.aborted) return
    cover=result.cover
    coverColors=result.palette
    auto.style.setProperty('--cover','url('+result.thumbnail+')')
    auto.hidden=false
    waitingForCover=false
    if(!fixedPalette) choose(auto,coverColors,true,true)
    else render()
  } catch {
    if(!controller.signal.aborted) $('#match').textContent='Artwork unavailable'
  } finally {
    if(id===revision && !controller.signal.aborted) finishCoverWait()
  }
}
function finishCoverWait(){
  if(!waitingForCover) return
  waitingForCover=false
  setTheme(toColors)
  render()
}
function load(file) {
  timeOffset=0
  if(file && !file.type.startsWith('audio/') && !/\.(mp3|m4a|flac|wav|aac|ogg|opus|weba|aiff)$/i.test(file.name)) {
    message.textContent='Choose an audio file. MP3, WAV or FLAC work well.'
    return
  }
  tags={}
  currentFile=file
  lyrics.load(file)
  search?.abort()
  $('#match').textContent=''
  if(revision && !reduced.matches && (!file || fixedPalette)) canvas.animate([{opacity:.25},{opacity:1}],{duration:480,easing:'ease-out'})
  if(revision && !reduced.matches) $('#name').animate([{opacity:.2,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:280})
  revision++
  waitingForCover=Boolean(file && !fixedPalette)
  if(file){
    const id=revision
    readCover(file,id)
    if(waitingForCover) setTimeout(()=>{if(id===revision) finishCoverWait()},100)
  }
  releaseBackdrop(background)
  cover=coverColors=null
  auto.hidden=true
  auto.style.removeProperty('--cover')
  audio.pause()
  if(url) URL.revokeObjectURL(url)
  if(file){
    audio.src=url=URL.createObjectURL(file)
  }else{
    url=null
    const id=revision
    demoSource().then(blob=>{
      if(id===revision) audio.src=url=URL.createObjectURL(blob)
    })
  }
  seek.max=100
  seek.value=0
  updateRail(seek)
  $('#now').textContent=$('#end').textContent='0:00'
  $('#name').textContent=file ? file.name.replace(/\.[^.]+$/,'') : 'Night Signal'
  $('#name').title=$('#name').textContent
  $('#source').hidden=!!file
  samples.fill(0)
  levels.fill(0)
  detectImpact=createImpact()
  impact=0
  drawSky=createSky()
  choose(presets[manual],palettes[manual],Boolean(file || fixedPalette))
  if(file) start()
}
function sync() {
  updateMeter()
  updateMedia()
  const paused=audio.paused
  if(!paused && !waitingForCover) setTheme(toColors)
  play.setAttribute('aria-label',paused ? 'Play' : 'Pause')
  play.classList.toggle('playing',!paused)
  if(!CSS.supports('d','path("M0 0Z")')){
    play.querySelector('path').setAttribute('d',paused?'M6 4L19 12L6 20Z':'M6 5h4v14H6zM14 5h4v14h-4z')
  }
  message.textContent=audio.error?'Could not play this track. Try another audio file.'
    :paused && !currentFile?'Press play or drop an audio file':''
  cancelAnimationFrame(frame)
  if(!paused) frame=requestAnimationFrame(animate)
  else if(mode.value==='Cassette') render()
}
function time(seconds) {
  return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
}
audio.onplay=audio.onpause=audio.onerror=sync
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
function cassetteButton(event){
  if(mode.value!=='Cassette' || immersive() || seek.disabled) return
  const rect=canvas.getBoundingClientRect()
  return tapeKey(c,(event.clientX-rect.left)*canvas.width/rect.width,(event.clientY-rect.top)*canvas.height/rect.height)
}
canvas.onpointermove=event=>{canvas.style.cursor=cassetteButton(event)===undefined?'':'pointer'}
canvas.onclick=event=>{
  const key=cassetteButton(event)
  if(key===undefined) return
  if(key===0) return start()
  if(Math.abs(key)===1) audio.pause()
  if(key===1) audio.currentTime=0
  if(Math.abs(key)===2 && Number.isFinite(audio.duration)){
    audio.currentTime=Math.max(0,Math.min(audio.duration,audio.currentTime+key*2.5))
  }
  render()
}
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
function setTheme(palette){
  const root=document.documentElement
  root.classList.toggle('has-palette',!!palette)
  if(palette) root.style.setProperty('--accent',palette[0])
  else root.style.removeProperty('--accent')
}
function choose(button,palette,active=true,instant=false) {
  $('#colors [aria-pressed=true]').setAttribute('aria-pressed','false')
  button.setAttribute('aria-pressed','true')
  fromColors=colors
  toColors=palette
  transition=instant || audio.paused || reduced.matches ? -1000 : performance.now()
  if(!waitingForCover) setTheme(active?palette:null)
  render()
}
let fixedPalette=false
auto.onclick=()=>{fixedPalette=false;choose(auto,coverColors)}
const presets=document.querySelectorAll('#colors button:not(#auto)')
presets.forEach((button,i)=>{
  button.style.setProperty('--swatch','linear-gradient(135deg,'+palettes[i].join(',')+')')
  button.onclick=()=>{
    fixedPalette=true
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
  studio.close()
  document.body.classList.add('immersive')
  // Keep the edge-to-edge layout if the browser disallows native fullscreen.
  if(document.fullscreenEnabled) document.documentElement.requestFullscreen().catch(()=>{})
}
document.onfullscreenchange=()=>document.body.classList.toggle('immersive',!!document.fullscreenElement)
$('#full').onclick=expand
$('main').onclick=()=>{if(immersive()) leave()}
const help=$('#shortcuts'),helpPanel=slidingPanel(help)
function showHelp(){help.showModal();helpPanel.enter()}
$('#help').onclick=showHelp
help.onclick=e=>{
  const r=help.getBoundingClientRect()
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) helpPanel.close()
}
document.onkeydown=e=>{
  if(e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  if($('#queue').open || speedPanel.open || help.open) return
  if(e.key==='?' && !e.target.matches('input[type=text],textarea') && !immersive()) return showHelp()
  if(studio.open && e.code==='Escape') return closeStudio()
  if(e.target.matches('input[type=text],input[readonly],textarea') || e.target.isContentEditable) return
  if(e.target.closest('#studio') && e.code!=='KeyF') return
  if(e.code==='KeyM') $('#mute').click()
  if(e.code.startsWith('Arrow') && !e.target.matches('input,select')) {
    e.preventDefault()
    if(['ArrowUp','ArrowDown'].includes(e.code)){
      volume.value=volume.valueAsNumber+(e.code==='ArrowUp'?.05:-.05)
      volume.dispatchEvent(new Event('input'))
    } else if(!seek.disabled && Number.isFinite(audio.duration)) {
      audio.currentTime=Math.min(audio.duration,Math.max(0,audio.currentTime+(e.code==='ArrowRight'?5:-5)))
    }
  }
  if(e.code==='Escape' && immersive()) leave()
  if(e.code==='KeyF') immersive() ? leave() : expand()
  if(e.code==='Space' && !e.target.closest('button,input,a,summary')) {
    e.preventDefault()
    play.click()
  }
}
const closeStudio=setupStudio(studio,updateMeter)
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
      $('#sleep').dispatchEvent(new Event('change'))
    }
  }
  sleepTick=setInterval(tick,250)
  tick()
}
const params=new URLSearchParams(location.hash.slice(1))
if(params.get('preset')==='1'){
  for(const input of presetControls){
    const value=params.get(input.id)
    if(value===null) continue
    if(input.options && !Array.from(input.options).some(o=>o.value===value)) continue
    input.value=value
    if(!input.options) updateRail(input)
  }
  fx.set(Object.fromEntries(Object.keys(effects).filter(k=>params.has(k)).map(k=>[k,Number(params.get(k))])))
  effects=fx.read()
  fixedPalette=params.get('palette')!=='auto'
  const index=Number(params.get(fixedPalette?'palette':'fallback'))
  if(Number.isInteger(index) && palettes[index]) manual=index
  updateMedia()
}
load()
setupQueue(load,text=>message.textContent=text)

if('serviceWorker' in navigator && location.protocol==='https:') {
  navigator.serviceWorker.register('/sw.js').catch(()=>{})
}

// Keep the original controls as the single source for saved settings and timer resets.
for(const select of document.querySelectorAll('dialog select:not(#captionFont)')) {
  const row=select.parentElement
  const group=document.createElement('fieldset')
  group.className='choices'
  const legend=document.createElement('legend')
  legend.textContent=row.firstChild.textContent
  const items=document.createElement('div')
  group.append(legend,items)
  const icons=select===mode ? styleIcons : select===bg ? backgroundIcons : null
  if(icons){
    group.classList.add('style-picker')
    const current=document.createElement('span')
    current.textContent=select.value
    legend.append(current)
    select.addEventListener('change',()=>current.textContent=select.value)
  }
  for(const option of select.options) {
    const label=document.createElement('label')
    const input=document.createElement('input')
    input.type='radio'
    input.name=select.id
    input.value=option.value
    input.checked=option.selected
    input.onchange=()=>{
      select.value=input.value
      select.dispatchEvent(new Event('input',{bubbles:true}))
      select.dispatchEvent(new Event('change',{bubbles:true}))
    }
    select.addEventListener('change',()=>input.checked=option.selected)
    const caption=document.createElement('span')
    caption.textContent=option.textContent.replace(' minutes','m')
    if(select.id==='aspect'){
      input.setAttribute('aria-label',option.textContent)
      label.title=option.textContent
      caption.textContent=option.textContent.split(' ')[0]
    }
    if(select.id==='sleep') input.setAttribute('aria-label',option.textContent)
    if(icons){
      input.setAttribute('aria-label',option.textContent)
      label.dataset.name=option.textContent
      caption.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[option.value]+'"/></svg>'
    }
    label.append(input,caption)
    items.append(label)
  }
  row.before(group)
  row.hidden=true
  select.hidden=true
}

// Keep the timestamp inside the screen even at the very ends of the rail.
const seekTip=$('#seekTip')
seek.addEventListener('blur',()=>seekTip.hidden=true)
function previewPosition(event){
  const r=seek.getBoundingClientRect()
  const x=Math.max(0,Math.min(r.width,event.clientX-r.left))
  if(!r.width || seek.disabled) return
  seekTip.hidden=false
  seekTip.textContent=time(x/r.width*Number(seek.max))
  seekTip.style.left=x+'px'
}
seek.onpointermove=seek.onpointerdown=previewPosition
seek.onpointerleave=seek.onpointercancel=()=>seekTip.hidden=true
seek.onpointerup=e=>{if(e.pointerType==='touch') seekTip.hidden=true}

setupControls()
const landingTool=params.get('studio')
if(['options','art','lyrics','outputs','broadcast'].includes(landingTool))
  document.querySelector('#tools [data-tool="'+landingTool+'"]').click()
