export function clockText(seconds,precise=false){
  const ms=Math.floor(seconds*1000+1e-7)
  const fraction=precise?String(ms%1000).padStart(3,'0').replace(/0+$/,''):''
  return Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+(fraction?'.'+fraction:'')
}
export const videoRate=quality=>quality===720?10000000:quality===2160?65000000:28000000
export const audioRate=256000

export function setupClip(audio,graph,parse){
  const $=id=>document.getElementById(id)
  const from=$('clipStart'),to=$('clipEnd'),rail=$('clipRail'),preview=$('previewClip')
  const markers=[$('markIn'),$('markOut')]
  let playing=false,frame,locked=false,previewId=0
  const read=()=>[parse(from.value,audio.ended?0:audio.currentTime),parse(to.value,audio.duration)]
  function refresh(){
    const duration=audio.duration
    if(!Number.isFinite(duration) || !duration || audio.error){
      preview.disabled=true
      $('clipHint').textContent=audio.error?'Track unavailable':'Waiting for audio'
      rail.style.removeProperty('--in')
      rail.style.removeProperty('--out')
      rail.style.removeProperty('--head')
      return
    }
    const [start,end]=read()
    const valid=start>=0 && start<end && end<=duration
    const seconds=(end-start)/audio.playbackRate
    const mb=seconds*(videoRate(Number($('quality').value))+audioRate)/8000000
    $('clipHint').textContent=valid?clockText(seconds)+' · ~'+mb.toFixed(1)+' MB'+(to.value.trim()?'':' to end'):'Check start and end'
    preview.disabled=locked || (!valid && !playing)
    const position=value=>100*value/duration+'%'
    rail.style.setProperty('--head',position(audio.currentTime))
    if(!valid) return
    rail.style.setProperty('--in',position(start))
    rail.style.setProperty('--out',position(end))
    markers.forEach((marker,i)=>{
      marker.setAttribute('aria-valuemin',i?start:0)
      marker.setAttribute('aria-valuemax',i?duration:end)
      marker.setAttribute('aria-valuenow',i?end:start)
      marker.setAttribute('aria-valuetext',clockText(i?end:start,true))
    })
  }
  function stop(pause=true){
    if(!playing) return
    playing=false
    previewId++
    cancelAnimationFrame(frame)
    preview.textContent='Preview'
    if(pause) audio.pause()
  }
  function setMark(i,seconds){
    if(locked) return
    stop()
    const duration=audio.duration
    if(!Number.isFinite(duration) || duration<.01) return
    const [start,end]=read()
    if(i && !from.value.trim()) from.value=clockText(start,true)
    const min=i && Number.isFinite(start)?start+.01:0
    const max=!i && Number.isFinite(end)?end-.01:duration
    if(!Number.isFinite(seconds) || min>max) return
    const value=Math.max(min,Math.min(max,seconds))
    const field=i?to:from
    field.value=clockText(value,true)
    $('outputStatus').textContent=''
    refresh()
  }
  markers.forEach((marker,i)=>{
    marker.onpointerdown=e=>{
      if(locked || e.button!==0) return
      marker.setPointerCapture(e.pointerId)
      const r=rail.getBoundingClientRect()
      marker.onpointermove=move=>setMark(i,(move.clientX-r.left)/r.width*audio.duration)
      marker.onlostpointercapture=()=>marker.onpointermove=null
    }
    marker.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) return
      e.preventDefault()
      const delta=(e.shiftKey?1:.1)*(e.key==='ArrowLeft'?-1:1)
      setMark(i,e.key==='Home'?0:e.key==='End'?audio.duration:read()[i]+delta)
    }
  })
  preview.onclick=async()=>{
    if(playing) return stop()
    const [start,end]=read()
    if(!from.value.trim()) from.value=clockText(start,true)
    const id=++previewId
    playing=true
    preview.textContent='Stop preview'
    const src=audio.src
    const tick=()=>{
      if(!playing || id!==previewId) return
      if(audio.src!==src) return clear()
      if(audio.currentTime>=end || audio.currentTime<start-.05) return stop()
      rail.style.setProperty('--head',100*audio.currentTime/audio.duration+'%')
      frame=requestAnimationFrame(tick)
    }
    try{
      const {ctx}=graph()
      audio.currentTime=start
      await Promise.all([ctx.resume(),audio.play()])
      tick()
    }catch{
      if(id!==previewId) return
      stop()
      $('outputStatus').textContent='Preview unavailable. Try another track.'
    }
  }
  function clear(){
    stop(false)
    from.value=to.value=''
    refresh()
  }
  $('clearClip').onclick=()=>{
    stop()
    clear()
    $('outputStatus').textContent=''
  }
  audio.addEventListener('loadstart',clear)
  audio.addEventListener('pause',()=>{if(audio.paused) stop()})
  for(const event of ['timeupdate','durationchange','ratechange','error']) audio.addEventListener(event,refresh)
  for(const field of [from,to]) field.oninput=()=>{
    stop()
    $('outputStatus').textContent=''
    refresh()
  }
  $('quality').addEventListener('input',refresh)
  refresh()
  return lock=>{
    stop()
    // Keep a typed end time paired with the original playhead, even after recording.
    if(lock && to.value.trim() && !from.value.trim()) from.value=clockText(read()[0],true)
    locked=lock
    $('clearClip').disabled=lock
    markers.forEach(m=>m.setAttribute('aria-disabled',lock))
    refresh()
  }
}
