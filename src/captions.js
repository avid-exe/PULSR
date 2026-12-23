import {currentLine} from './lyrics.js'

// The visualizer clock can stop under reduced motion. Captions always follow media time.
export function captionTime(a,b,mix){
  if(b==null || b<a || b-a>.5) return a
  return a+(b-a)*Math.max(0,Math.min(1,mix))
}

function wrap(c,text,max){
  const rows=[]
  let row=''
  for(const word of text.split(/\s+/)){
    const joined=row ? row+' '+word : word
    if(c.measureText(joined).width<=max){row=joined;continue}
    if(row) rows.push(row)
    row=word
    if(c.measureText(word).width<=max) continue
    row=''
    for(const letter of word){
      if(row && c.measureText(row+letter).width>max){
        rows.push(row)
        row=''
      }
      row+=letter
    }
  }
  if(row) rows.push(row)
  return rows
}

export function layoutCaption(c,text,{size,x,y}){
  const {width:w,height:h}=c.canvas
  const side=Math.min(w,h),max=w*.88
  // Bound measurement work even for malformed files with a whole song in one cue.
  if(text.length>512) text=Array.from(text.slice(0,512)).slice(0,511).join('')+'…'
  let px=side*.054*size/100,rows
  for(let i=0;i<12;i++){
    c.font='750 '+px+'px system-ui, sans-serif'
    rows=wrap(c,text,max)
    if(rows.length<=3 && rows.length*px*1.22<=h*.36) break
    if(i<11) px*=.86
  }
  if(rows.length>3) rows=[rows[0],rows[1],rows[2]+'…']
  const step=px*1.22
  const halfWidth=Math.min(max,Math.max(...rows.map(row=>c.measureText(row).width)))/2
  const padX=w*.055+halfWidth,padY=h*.055+step*rows.length/2
  const clamp=(n,margin,extent)=>Math.max(margin,Math.min(extent-margin,n*extent/100))
  return {font:c.font,px,rows,step,x:clamp(x,padX,w),y:clamp(y,padY,h),max}
}

// Measure only on cue changes. Each recording owns its immutable source and layout.
export function captionPainter({lines,delay,size,x,y,motion}){
  let last,layout,width,height
  return (c,seconds,sample=false)=>{
    const time=seconds-delay
    const index=currentLine(lines,time)
    let cue=lines[index]
    const fallback=!cue?.text
    if(fallback && sample) cue=lines.slice(index+1).find(row=>row.text) || lines.find(row=>row.text)
    if(!cue?.text) return false
    c.save()
    if(cue!==last || width!==c.canvas.width || height!==c.canvas.height){
      width=c.canvas.width
      height=c.canvas.height
      last=cue
      layout=layoutCaption(c,cue.text,{size,x,y})
    }
    const age=Math.max(0,time-cue.time)
    const lift=motion && !fallback ? Math.max(0,1-age/.16)**3 : 0
    c.font=layout.font
    c.textAlign='center'
    c.textBaseline='middle'
    c.fillStyle='#fff'
    c.strokeStyle='rgba(0,0,0,.4)'
    c.lineJoin='round'
    c.lineWidth=Math.max(1,layout.px*.082)
    c.shadowColor='rgba(0,0,0,.85)'
    c.shadowBlur=layout.px*.21
    c.shadowOffsetY=layout.px*.07
    c.globalAlpha=1-.32*lift
    const first=layout.y-(layout.rows.length-1)*layout.step/2+lift*layout.px*.22
    layout.rows.forEach((text,i)=>{
      const baseline=first+i*layout.step
      c.strokeText(text,layout.x,baseline,layout.max)
      c.fillText(text,layout.x,baseline,layout.max)
    })
    c.restore()
    return fallback
  }
}

export function setupCaptions(audio,lyrics,redraw){
  const el=id=>document.getElementById(id)
  const enabled=el('includeLyrics'),controls=el('captionControls')
  const canvas=el('captionPreview'),preview=canvas.getContext('2d',{alpha:false})
  const sliders=['captionSize','captionX','captionY'].map(el)
  const [size,x,y]=sliders
  const studio=el('studio'),hint=el('captionHint')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let locked=false,paint,last=-Infinity
  function painter(){
    if(!enabled.checked) return
    return captionPainter({...lyrics.snapshot(),size:size.valueAsNumber,x:x.valueAsNumber,
      y:y.valueAsNumber,motion:!reduced.matches})
  }
  function update(){
    for(const input of sliders){
      input.style.setProperty('--progress',100*(input.valueAsNumber-input.min)/(input.max-input.min)+'%')
      input.nextElementSibling.value=input.value+'%'
      input.setAttribute('aria-valuetext',input.value+'%')
    }
    paint=painter()
    last=-Infinity
    if(paint && !locked) redraw()
  }
  function sync(){
    const available=!!lyrics.snapshot().lines.length
    if(!available && !locked) enabled.checked=false
    enabled.disabled=locked || !available
    el('addLyrics').hidden=available || locked
    controls.hidden=locked || !enabled.checked
    for(const input of sliders) input.disabled=locked
    el('resetCaption').disabled=locked
    if(!locked) update()
  }
  audio.addEventListener('lyricschange',sync)
  audio.addEventListener('seeked',()=>{if(paint && audio.paused && !locked) redraw()})
  enabled.onchange=()=>{
    sync()
    if(enabled.checked) controls.scrollIntoView({block:'nearest'})
  }
  el('addLyrics').onclick=()=>document.querySelector('#tools [data-tool=lyrics]').click()
  for(const input of sliders) input.oninput=update
  el('resetCaption').onclick=()=>{
    for(const input of sliders) input.value=input.defaultValue
    update()
  }
  function move(e){
    if(locked || !canvas.hasPointerCapture(e.pointerId)) return
    const r=canvas.getBoundingClientRect()
    x.value=Math.round(100*(e.clientX-r.left)/r.width)
    y.value=Math.round(100*(e.clientY-r.top)/r.height)
    update()
  }
  canvas.onpointerdown=e=>{
    if(locked || !e.isPrimary || e.button!==0) return
    canvas.setPointerCapture(e.pointerId)
    move(e)
  }
  canvas.onpointermove=move
  new ResizeObserver(()=>{if(!controls.hidden && !locked) update()}).observe(canvas)
  sync()
  return {
    lock(value){locked=value;sync()},
    painter,
    resize(w,h){
      const scale=540/Math.max(w,h)
      canvas.width=Math.round(w*scale)
      canvas.height=Math.round(h*scale)
      if(!controls.hidden && !locked) update()
    },
    preview(draw,now){
      if(!paint || locked || !studio.open || studio.dataset.tool!=='outputs') return
      if(!audio.paused && now-last<1000/15) return
      last=now
      preview.fillStyle='#0a0a0a'
      preview.fillRect(0,0,canvas.width,canvas.height)
      draw(preview)
      const sample=paint(preview,audio.currentTime,audio.paused)
      const message=sample ? 'Sample line · Drag to place' : 'Drag to place'
      if(hint.textContent!==message) hint.textContent=message
    }
  }
}
