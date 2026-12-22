export function outputs(canvas,sky,audio,graph) {
  const $=s=>document.querySelector(s)
  const surface=document.createElement('canvas')
  surface.width=1280
  surface.height=720
  const c=surface.getContext('2d')
  const video=document.createElement('video')
  video.muted=true
  video.playsInline=true
  let stream,recorder,destination,download,starting=false
  const record=$('#record'),pip=$('#pip'),status=$('#outputStatus')
  const aspect=$('#aspect')
  const formats={wide:[1280,720],vertical:[720,1280],square:[1080,1080]}
  function resize(){
    const [width,height]=formats[aspect.value]
    $('#resolution').textContent=width+' × '+height
    if(stream) return
    surface.width=width
    surface.height=height
  }
  aspect.oninput=resize
  resize()
  function composite() {
    if(!stream) return
    c.fillStyle='#08090f'
    const {width,height}=surface
    c.fillRect(0,0,width,height)
    if(!canvas.width || !canvas.height || !sky.width || !sky.height) return
    const fill=Math.max(width/sky.width,height/sky.height)
    c.drawImage(sky,(width-sky.width*fill)/2,(height-sky.height*fill)/2,sky.width*fill,sky.height*fill)
    const round=['Orbit','Twin Peaks','Particles'].includes($('#style').value)
    const scale=round ? Math.min(width,height)/Math.min(canvas.width,canvas.height)
      : Math.min(width/canvas.width,height/canvas.height)
    const w=canvas.width*scale,h=canvas.height*scale
    c.drawImage(canvas,(width-w)/2,(height-h)/2,w,h)
  }
  function begin(){
    stream ||= surface.captureStream(30)
    for(const radio of document.querySelectorAll('[name=aspect]')) radio.disabled=true
    composite()
    return stream.getVideoTracks()[0]
  }
  function release(){
    if(recorder || document.pictureInPictureElement===video || starting) return
    stream?.getTracks().forEach(track=>track.stop())
    stream=null
    for(const radio of document.querySelectorAll('[name=aspect]')) radio.disabled=false
    video.srcObject=null
  }
  pip.disabled=!document.pictureInPictureEnabled || !surface.captureStream
  pip.onclick=async()=>{
    if(document.pictureInPictureElement===video) return document.exitPictureInPicture()
    starting=true
    try {
      begin()
      video.srcObject=stream
      await video.play()
      await video.requestPictureInPicture()
      pip.textContent='Close floating player'
    } catch { status.textContent='Floating playback unavailable in this browser' }
    finally {starting=false;release()}
  }
  video.onleavepictureinpicture=()=>{pip.textContent='Picture-in-picture';release()}
  record.disabled=!window.MediaRecorder || !surface.captureStream
  record.onclick=()=>{
    if(recorder) {
      record.disabled=true
      recorder.stop()
      return
    }
    const {ctx,analyser}=graph()
    if(!ctx || audio.paused) {
      status.textContent='Play a track first, then start recording'
      return
    }
    const type=['video/webm;codecs=vp8,opus','video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))
    if(!type) { status.textContent='This browser cannot record video';return }
    const chunks=[]
    try {
      if(!destination) {
        destination=ctx.createMediaStreamDestination()
        analyser.connect(destination)
      }
      const tracks=[begin(),...destination.stream.getAudioTracks()]
      recorder=new MediaRecorder(new MediaStream(tracks),{mimeType:type,videoBitsPerSecond:5000000})
      recorder.ondataavailable=e=>{if(e.data.size) chunks.push(e.data)}
      recorder.onstop=()=>{
        const link=$('#save')
        if(chunks.length){
          if(download) URL.revokeObjectURL(download)
          download=URL.createObjectURL(new Blob(chunks,{type}))
          link.href=download
          link.download='PULSR-'+Date.now()+(type.includes('mp4')?'.mp4':'.webm')
          link.hidden=false
        }
        status.textContent=chunks.length?'Recording ready':'Recording failed'
        record.textContent='Record video'
        record.disabled=false
        recorder=null
        document.body.classList.remove('recording')
        release()
      }
      recorder.start(1000)
      composite()
      tracks[0].requestFrame?.()
      $('#save').hidden=true
      document.body.classList.add('recording')
      status.textContent='Recording video with track audio, even when muted'
      record.textContent='Stop recording'
    } catch {
      recorder=null
      release()
      status.textContent='Recording unavailable in this browser'
    }
  }
  audio.addEventListener('pause',()=>{if(recorder?.state==='recording') record.click()})
  return composite
}
