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
  function composite() {
    if(!stream) return
    c.fillStyle='#08090f'
    c.fillRect(0,0,1280,720)
    c.drawImage(sky,0,0,1280,720)
    if(!canvas.width || !canvas.height) return
    const scale=Math.min(1280/canvas.width,720/canvas.height)
    const w=canvas.width*scale,h=canvas.height*scale
    c.drawImage(canvas,(1280-w)/2,(720-h)/2,w,h)
  }
  function begin(){
    stream ||= surface.captureStream(30)
    composite()
    return stream.getVideoTracks()[0]
  }
  function release(){
    if(recorder || document.pictureInPictureElement===video || starting) return
    stream?.getTracks().forEach(track=>track.stop())
    stream=null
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
