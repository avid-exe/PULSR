import {immersiveStyles} from '../visualizer/styles.js'
import {scene} from '../visualizer/scenes.js'

function fit(c,text,y,size,weight,color){
  c.fillStyle=color
  c.font=weight+' '+size+'px system-ui'
  const width=c.measureText(text).width
  if(width>930) c.font=weight+' '+Math.max(36,Math.floor(930*size/width))+'px system-ui'
  if(c.measureText(text).width>930){
    const chars=Array.from(text).slice(0,100)
    while(c.measureText(chars.join('')+'…').width>930) chars.pop()
    text=chars.join('')+'…'
  }
  c.fillText(text,72,y)
}

export function poster(canvas,{title,artist,frame},story){
  canvas.width=1080
  canvas.height=story?1920:1350
  const c=canvas.getContext('2d'),h=canvas.height
  const [bands,colors,gain,time,cover,style,,samples,impact,fx]=frame
  const top=story?240:90,center=h/2-55
  c.fillStyle='#09090b'
  c.fillRect(0,0,1080,h)
  const light=c.createRadialGradient(540,center,0,540,center,920)
  light.addColorStop(0,colors[0]+'83')
  light.addColorStop(.55,colors[1]+'38')
  light.addColorStop(1,colors[2]+'00')
  c.fillStyle=light
  c.fillRect(0,0,1080,h)
  const layer=document.createElement('canvas')
  layer.width=layer.height=1080
  const quiet=!bands.some(v=>v>.01)
  const signal=quiet?bands.map((_,i)=>.3+.22*Math.sin(2*i)):bands
  scene(layer.getContext('2d'),signal,colors,gain,time,cover,style,.91,quiet?null:samples,impact,{...fx,camera:'Still'})
  if(style==='Inside the Bass'||immersiveStyles.includes(style)){
    const mask=layer.getContext('2d')
    const fade=mask.createLinearGradient(0,0,0,1080)
    fade.addColorStop(0,'transparent')
    fade.addColorStop(.21,'black')
    fade.addColorStop(.77,'black')
    fade.addColorStop(.96,'transparent')
    mask.globalCompositeOperation='destination-in'
    mask.fillStyle=fade
    mask.fillRect(0,0,1080,1080)
  }
  c.drawImage(layer,0,center-540)
  c.fillStyle='white'
  ;[14,32,51,32,14].forEach((height,i)=>{
    c.beginPath()
    c.roundRect(72+i*11,top-height/2,6,height,3)
    c.fill()
  })
  c.font='900 38px system-ui'
  c.fillText('P U L S R',144,top+14)
  c.textAlign='right'
  c.font='500 28px monospace'
  c.fillText('NOW PLAYING',1008,top+10)
  c.textAlign='left'
  const base=story?1510:1125
  fit(c,title,base,86,800,'#fff')
  fit(c,artist||style,base+66,43,500,'#dfdfe4')
  for(let i=0;i<72;i++){
    const bar=6+46*signal[i%12]*(.5+.5*Math.abs(Math.sin(i*7)))
    c.fillStyle=colors[Math.floor(i/24)]
    c.beginPath()
    c.roundRect(72+i*13,base+125-bar/2,8,bar,4)
    c.fill()
  }
}

export function setupPoster(getTrack){
  const dialog=document.querySelector('#poster')
  const canvas=dialog.querySelector('canvas')
  const download=dialog.querySelector('a')
  const send=dialog.querySelector('#sendPoster')
  const message=dialog.querySelector('small')
  let url,file,version=0,track
  function clear(){
    version++
    if(url) URL.revokeObjectURL(url)
    url=file=null
    download.removeAttribute('href')
    send.hidden=true
    message.textContent=''
  }
  function draw(story){
    clear()
    const id=version
    for(const b of dialog.querySelectorAll('[data-layout]')) b.setAttribute('aria-pressed',(b.dataset.layout==='story')===story)
    poster(canvas,track,story)
    canvas.toBlob(blob=>{
      if(id!==version) return
      if(!blob){message.textContent='Could not create this card.';return}
      file=new File([blob],'PULSR-'+(story?'story':'post')+'.png',{type:'image/png'})
      download.href=url=URL.createObjectURL(blob)
      download.download=file.name
      send.hidden=!navigator.canShare?.({files:[file]})
    })
  }
  document.querySelector('#shareCard').onclick=()=>{
    track=getTrack()
    dialog.showModal()
    draw(false)
  }
  dialog.querySelector('.dismiss').onclick=()=>dialog.close()
  dialog.onclose=()=>{clear();track=null;canvas.width=0}
  for(const b of dialog.querySelectorAll('[data-layout]')) b.onclick=()=>draw(b.dataset.layout==='story')
  send.onclick=async()=>{
    try {await navigator.share({files:[file]})}
    catch(error){if(error.name!=='AbortError') message.textContent='Download the PNG to share it manually.'}
  }
}
