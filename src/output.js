export function outputs(audio,graph,redraw) {
  const $=s=>document.querySelector(s)
  const surface=document.createElement('canvas')
  const c=surface.getContext('2d',{alpha:false})
  const video=document.createElement('video')
  video.muted=true
  video.playsInline=true
  let stream,recorder,destination,download,starting=false,busy=false,fps
  const record=$('#record'),pip=$('#pip'),status=$('#outputStatus')
  const card=$('#exportCard'),studio=$('#studio'),bar=$('#exportProgress')
  const title=$('#exportTitle'),details=$('#exportDetails'),percent=$('#exportPercent')
  let dismissed=false
  function placeCard(){
    const host=studio.open?$('#outputs'):$('header')
    if(card.parentElement!==host) host.append(card)
    card.hidden=!title.textContent || (!studio.open && dismissed)
  }
  new MutationObserver(placeCard).observe(studio,{attributes:true,attributeFilter:['open']})
  $('#hideExport').onclick=()=>{dismissed=true;placeCard()}
  function showExport(label,info=''){
    dismissed=false
    $('#exportMessage').hidden=!$('#save').hidden
    title.textContent=label
    details.textContent=info
    percent.textContent=''
    bar.hidden=true
    placeCard()
  }
  const aspect=$('#aspect'),quality=$('#quality'),container=$('#container')
  function resize(){
    const short=Number(quality.value),long=short*16/9
    fps=short===2160?30:60
    surface.width=aspect.value==='wide'?long:short
    surface.height=aspect.value==='vertical'?long:short
    $('#resolution').textContent=surface.width+' × '+surface.height+' · up to '+fps+' fps'
  }
  aspect.oninput=quality.oninput=resize
  resize()
  let lastDraw=0
  function composite(draw,freeze) {
    if(recorder?.capture){
      if(!busy) recorder.capture(()=>freeze(draw))
      return
    }
    const now=performance.now()
    if(!stream || now-lastDraw<1000/fps-2) return
    lastDraw=now
    c.fillStyle='#08090f'
    c.fillRect(0,0,surface.width,surface.height)
    draw(c)
  }
  function begin(){
    stream ||= surface.captureStream(fps)
    for(const radio of document.querySelectorAll('[name=aspect],[name=quality],[name=container]')) radio.disabled=true
  }
  function release(){
    if(recorder || document.pictureInPictureElement===video || starting || busy) return
    stream?.getTracks().forEach(track=>track.stop())
    stream=null
    for(const radio of document.querySelectorAll('[name=aspect],[name=quality],[name=container]')) radio.disabled=false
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
  function lockMedia(locked){
    for(const control of document.querySelectorAll('[name=backdrop],#image')) control.disabled=locked
    pip.disabled=locked || !document.pictureInPictureEnabled || !surface.captureStream
  }
  function reset(text){
    if(text===failed && $('#save').hidden) showExport('Export failed','Try Full HD in Studio')
    lockMedia(false)
    status.textContent=text
    record.textContent='Record video'
    record.disabled=busy=false
    recorder=null
    document.body.classList.remove('recording')
    release()
  }
  const failed='Could not encode both tracks. Try Full HD in a current desktop browser.'
  if(!surface.captureStream || !window.VideoEncoder || !window.AudioEncoder){
    record.disabled=true
    status.textContent='Recording needs a browser with WebCodecs audio and video support.'
  }
  record.onclick=async()=>{
    if(busy) return
    const {ctx,analyser}=graph()
    if(!recorder && (!ctx || audio.paused)) {
      status.textContent='Play a track first, then start recording'
      return
    }
    busy=record.disabled=true
    try {
      if(recorder) {
        document.body.classList.remove('recording')
        status.textContent=''
        const info=recorder.ext.toUpperCase()+' · '+surface.width+' × '+surface.height
        showExport(recorder.capture?'Rendering video':'Finishing video',info)
        bar.hidden=false
        bar.removeAttribute('value')
        const blob=await recorder.finish(value=>{
          if(bar.hasAttribute('value') && bar.value===value) return
          bar.value=value
          percent.textContent=value+'%'
        })
        const link=$('#save')
        if(download) URL.revokeObjectURL(download)
        download=URL.createObjectURL(blob)
        link.href=download
        link.download='PULSR-'+Date.now()+'.'+recorder.ext
        $('#downloadTitle').textContent='Download '+recorder.ext.toUpperCase()
        $('#downloadInfo').textContent=surface.width+' × '+surface.height+' · '+(blob.size/1e6).toFixed(1)+' MB'
        link.hidden=false
        showExport('Video ready')
        reset('')
        return
      }
      const deferred=$('#backdrop').value!=='Custom video' && document.pictureInPictureElement!==video
      lockMedia(true)
      status.textContent='Preparing encoder…'
      begin()
      const {encode}=await import('./encode.js')
      if(!destination) {
        destination=ctx.createMediaStreamDestination()
        analyser.connect(destination)
      }
      let error=false
      recorder=await encode(deferred?surface:stream,destination.stream.getAudioTracks()[0],container.value,
        surface.width,surface.height,fps,session=>{
          error=true
          if(session===recorder){
            session.cancel()
            if(!busy) reset(failed)
          }
        })
      if(error || audio.paused){
        recorder.cancel()
        reset(error?failed:'Playback paused before recording started')
        return
      }
      $('#save').hidden=true
      showExport('')
      document.body.classList.add('recording')
      status.textContent=recorder.ext==='mkv' && container.value==='MP4'
        ? 'MP4 unavailable here. Recording MKV with track audio.'
        : 'Recording '+container.value+' with track audio, even when muted'
      record.textContent='Stop recording'
      busy=record.disabled=false
      redraw()
    } catch {
      recorder?.cancel()
      reset(failed)
    }
  }
  audio.addEventListener('pause',()=>{if(recorder && !busy) record.click()})
  return composite
}
