import {monitorRender} from './progress.js'
import {captureSeconds} from './loop.js'
import {setupCaptions} from '../lyrics/captions.js'
import {releaseBackdrop} from '../visualizer/scenes.js'
import {releaseRipple} from '../visualizer/ripple.js'
import {setupClip,clockText} from './clip.js'

export function clipTime(value,fallback){
  const text=value.trim()
  if(!text) return fallback
  const parts=/^(?:(\d+):([0-5]?\d)|(\d+))(?:\.(\d{1,3}))?$/.exec(text)
  if(!parts) return NaN
  return Number(parts[1]||0)*60+Number(parts[2]||parts[3])+Number('0.'+(parts[4]||0))
}

export function outputs(audio,graph,redraw,lyrics) {
  const $=s=>document.querySelector(s)
  const surface=document.createElement('canvas')
  const c=surface.getContext('2d',{alpha:false})
  const video=document.createElement('video')
  video.muted=true
  video.playsInline=true
  let stream,recorder,download,starting=false,busy=false,fps
  const record=$('#record'),pip=$('#pip'),status=$('#outputStatus')
  const card=$('#exportCard'),studio=$('#studio'),bar=$('#exportProgress')
  const title=$('#exportTitle'),details=$('#exportDetails'),percent=$('#exportPercent')
  const cancel=$('#cancelExport')
  cancel.onclick=()=>{
    if(cancel.hidden || !recorder) return
    recorder.cancel()
    showExport('')
    reset('Render cancelled')
  }
  let dismissed=false
  function placeCard(){
    const inside=studio.open && studio.dataset.tool==='outputs'
    const host=inside?$('#outputs'):$('header')
    if(card.parentElement!==host) host.append(card)
    card.hidden=!title.textContent || (!inside && dismissed)
  }
  new MutationObserver(placeCard).observe(studio,{attributes:true,attributeFilter:['open','data-tool']})
  $('#hideExport').onclick=()=>{dismissed=true;placeCard()}
  function showExport(label,info=''){
    dismissed=false
    cancel.hidden=true
    $('#exportMessage').hidden=!$('#save').hidden
    title.textContent=label
    details.textContent=info
    percent.textContent=''
    bar.hidden=true
    placeCard()
    // Wait for the progress bar and buttons to finish changing the panel height.
    if(label) requestAnimationFrame(()=>{
      if(!card.hidden && studio.open && studio.dataset.tool==='outputs'){
        studio.scrollTop=studio.scrollHeight
      }
    })
  }
  const aspect=$('#aspect'),quality=$('#quality'),container=$('#container')
  const exportMode=$('#exportMode')
  const looping=()=>exportMode.value==='Canvas'
  const captions=setupCaptions(audio,lyrics,redraw)
  let width,height,overlay
  function resize(){
    if(looping()){
      width=720
      height=1280
      fps=30
      return
    }
    const short=Number(quality.value),long=short*16/9
    fps=short===2160?30:60
    width=aspect.value==='wide'?long:short
    height=aspect.value==='vertical'?long:short
    captions.resize(width,height)
    $('#resolution').textContent=width+' × '+height+' · up to '+fps+' fps'
  }
  exportMode.oninput=()=>{
    $('#outputs').classList.toggle('loopMode',looping())
    $('#loopNote').hidden=!looping()
    record.textContent=looping()?'Create loop':'Record video'
    resize()
  }
  aspect.oninput=quality.oninput=resize
  resize()
  let lastDraw=0
  function composite(draw,freeze,accent) {
    captions.playback(accent)
    if(recorder?.capture){
      if(!busy) recorder.capture(()=>freeze(draw,overlay))
      return
    }
    const now=performance.now()
    if(!looping()) captions.preview(draw,now,accent)
    if(!stream || now-lastDraw<1000/fps-2) return
    lastDraw=now
    c.fillStyle='#0a0a0a'
    c.fillRect(0,0,surface.width,surface.height)
    draw(c)
    if(recorder) overlay?.(c,audio.currentTime,false,accent)
  }
  function begin(live=true){
    if(surface.width!==width) surface.width=width
    if(surface.height!==height) surface.height=height
    if(live) stream ||= surface.captureStream(fps)
    for(const radio of document.querySelectorAll('[name=aspect],[name=quality],[name=container],[name=camera],[name=exportMode]')) radio.disabled=true
  }
  function release(){
    if(recorder || document.pictureInPictureElement===video || starting || busy) return
    stream?.getTracks().forEach(track=>track.stop())
    stream=null
    releaseBackdrop(c)
    releaseRipple(c)
    surface.width=surface.height=0
    for(const radio of document.querySelectorAll('[name=aspect],[name=quality],[name=container],[name=camera],[name=exportMode]')) radio.disabled=false
    video.srcObject=null
  }
  pip.disabled=!document.pictureInPictureEnabled || !surface.captureStream
  pip.onclick=async()=>{
    if(document.pictureInPictureElement===video) return document.exitPictureInPicture()
    starting=true
    try {
      begin()
      lastDraw=0
      redraw()
      video.srcObject=stream
      await video.play()
      await video.requestPictureInPicture()
      pip.textContent='Close floating player'
    } catch { status.textContent='Floating playback unavailable in this browser' }
    finally {starting=false;release()}
  }
  video.onleavepictureinpicture=()=>{pip.textContent='Picture-in-picture';release()}
  const from=$('#clipStart'),to=$('#clipEnd')
  const lockClip=setupClip(audio,graph,clipTime)
  const clock=$('#recClock')
  clock.onclick=()=>record.click()
  let timer
  function hideClock(){
    clearInterval(timer)
    clock.hidden=true
  }
  function lockMedia(locked){
    $('#speedButton').disabled=locked
    captions.lock(locked)
    lockClip(locked)
    from.disabled=to.disabled=locked
    $('#seek').disabled=locked && Boolean(to.value.trim())
    for(const control of document.querySelectorAll('[name=backdrop],#image')) control.disabled=locked
    pip.disabled=locked || !document.pictureInPictureEnabled || !surface.captureStream
  }
  function reset(text){
    hideClock()
    if(text===failed && $('#save').hidden) showExport('Export failed','Try 720p in Studio')
    status.textContent=text
    record.textContent=looping()?'Create loop':'Record video'
    record.disabled=busy=false
    recorder=null
    overlay=undefined
    lockMedia(false)
    document.body.classList.remove('recording')
    release()
  }
  const failed='Could not encode the video. Try 720p in a current desktop browser.'
  if(!surface.captureStream || !window.VideoEncoder || !window.AudioEncoder){
    record.disabled=true
    status.textContent='Recording needs a browser with WebCodecs audio and video support.'
  }
  record.onclick=async()=>{
    if(busy) return
    const loop=looping()
    if(!recorder && !loop && !captions.authorized()) return
    if(!recorder && loop && ($('#backdrop').value==='Custom video' || document.pictureInPictureElement===video)){
      status.textContent='For a loop, close the floating player and choose a still or reactive background.'
      return
    }
    for(const radio of document.querySelectorAll('[name=exportMode]')) radio.disabled=true
    busy=record.disabled=true
    try {
      if(recorder) {
        if(loop && !recorder.complete){
          recorder.cancel()
          return reset('Loop cancelled')
        }
        hideClock()
        document.body.classList.remove('recording')
        status.textContent=''
        const info=recorder.ext.toUpperCase()+' · '+surface.width+' × '+surface.height
        showExport(recorder.capture?'Rendering video':'Finishing video',info)
        cancel.hidden=false
        bar.hidden=false
        bar.removeAttribute('value')
        const session=recorder
        let blob
        try {
          blob=await monitorRender(session,value=>{
            if(session!==recorder || (bar.hasAttribute('value') && bar.value===value)) return
            bar.value=value
            percent.textContent=value+'%'
          },stage=>{
            if(session===recorder) title.textContent=stage
          })
        } catch(error) {
          if(session!==recorder) return
          const stage=title.textContent
          session.cancel()
          const reason=error.message===stage+' stalled'?'stalled':'failed'
          showExport('Export '+reason,stage)
          return reset(stage+' '+reason+'. Keep this tab open and retry at 720p.')
        }
        if(session!==recorder) return
        const link=$('#save')
        if(download) URL.revokeObjectURL(download)
        download=URL.createObjectURL(blob)
        link.href=download
        link.download='PULSR-'+Date.now()+'.'+recorder.ext
        $('#downloadTitle').textContent='Download '+recorder.ext.toUpperCase()
        const bytes=blob.size<1000000?Math.ceil(blob.size/1000)+' KB':(blob.size/1e6).toFixed(1)+' MB'
        $('#downloadInfo').textContent=surface.width+' × '+surface.height+' · '+bytes
        link.hidden=false
        showExport('Video ready')
        reset('')
        return
      }
      const span=captureSeconds*audio.playbackRate
      if(loop && audio.duration<span) return reset('Choose a longer track or reduce playback speed.')
      const start=loop?Math.min(audio.ended?0:audio.currentTime,audio.duration-span):clipTime(from.value,audio.ended?0:audio.currentTime)
      const end=loop?null:clipTime(to.value,null)
      if(audio.error) return reset('Audio unavailable. Choose another track.')
      if(!Number.isFinite(audio.duration)) return reset('Wait for the track to load.')
      if(!(start>=0 && start<audio.duration)) return reset('Choose a start time within this track.')
      if(end!==null && !(end>start && end<=audio.duration))
        return reset('End must be after Start and within this track.')
      const src=audio.src
      const {ctx,analyser}=graph()
      const deferred=$('#backdrop').value!=='Custom video' && document.pictureInPictureElement!==video
      overlay=loop?undefined:captions.painter()
      lockMedia(true)
      if(loop) $('#seek').disabled=true
      status.textContent='Preparing encoder…'
      audio.pause()
      await ctx.resume()
      if(src!==audio.src || audio.error) return reset('Track changed or unavailable.')
      audio.currentTime=start
      if(audio.seeking) await new Promise(resolve=>{
        function done(){
          audio.removeEventListener('seeked',done)
          audio.removeEventListener('emptied',done)
          audio.removeEventListener('error',done)
          resolve()
        }
        for(const event of ['seeked','emptied','error']) audio.addEventListener(event,done)
      })
      if(src!==audio.src || audio.error) return reset('Track changed or unavailable.')
      begin(!deferred)
      const {encode}=await import('./encode.js')
      if(src!==audio.src || audio.error) return reset('Track changed or unavailable.')
      let error=false,limitReached=false
      recorder=await encode(deferred?surface:stream,{ctx,analyser},loop?'MP4':container.value,
        surface.width,surface.height,fps,session=>{
          error=true
          if(session===recorder){
            session.cancel()
            if(!busy) reset(failed)
          }
        },loop?captureSeconds:end===null?null:(end-start)/audio.playbackRate,()=>{
          limitReached=true
          if(loop && recorder) recorder.complete=true
          if(!busy && recorder && audio.src===src) audio.pause()
        },loop)
      if(!error && src===audio.src) await audio.play()
      if(error || audio.paused || audio.src!==src){
        recorder.cancel()
        reset(error?failed:'Playback paused before recording started')
        return
      }
      $('#save').hidden=true
      showExport('')
      document.body.classList.add('recording')
      status.textContent=loop?'Capturing a silent loop…':recorder.ext==='mkv' && container.value==='MP4'
        ? 'MP4 unavailable here. Recording MKV with track audio.'
        : 'Recording '+container.value+' with track audio, even when muted'
      clock.hidden=false
      clock.textContent='0:00'
      const began=ctx.currentTime
      timer=setInterval(()=>clock.textContent=clockText(ctx.currentTime-began),200)
      record.textContent=loop?'Cancel loop':'Stop recording'
      busy=record.disabled=false
      redraw()
      if(limitReached){recorder.complete=true;audio.pause()}
    } catch {
      recorder?.cancel()
      reset(failed)
    }
  }
  audio.addEventListener('pause',()=>{if(recorder && !busy) record.click()})
  return composite
}
