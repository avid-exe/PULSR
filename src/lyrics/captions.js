import {currentLine,wordIndex} from './words.js'
import {motionFrame,moveCaption} from './motion.js'
import {setupFonts,canvasFont} from './fonts.js'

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

export function layoutCaption(c,text,{size,x,y,font='sans'}){
  const {width:w,height:h}=c.canvas
  const side=Math.min(w,h),max=w*.88
  // Bound measurement work even for malformed files with a whole song in one cue.
  if(text.length>512) text=Array.from(text.slice(0,512)).slice(0,511).join('')+'…'
  let px=side*.054*size/100,rows
  for(let i=0;i<12;i++){
    c.font=canvasFont(font,px)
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

// Clip a second pass of the shaped row to the active word. Keep kerning and
// handle words broken across rows without remeasuring on every video frame.
function wordClips(c,layout,cue){
  const clips=cue.words.map(()=>[])
  let cursor=0
  for(const [i,row] of layout.rows.entries()){
    const offsets=[]
    for(const char of row.split('')){
      if(char!==' ') while(/\s/.test(cue.text[cursor]||'')) cursor++
      offsets.push(cursor)
      if(char!==' ') cursor++
    }
    const width=c.measureText(row).width,scale=Math.min(1,layout.max/width)
    const rtl=/^[^\p{L}]*[\u0590-\u08ff]/u.test(row)
    const edge=n=>(c.measureText(row.slice(0,n)).width-width/2)*scale*(rtl?-1:1)+layout.x
    for(const [j,word] of cue.words.entries()){
      const start=offsets.findIndex(n=>n>=word.start)
      if(start<0 || offsets[start]>=word.end) continue
      const end=offsets.findIndex(n=>n>=word.end)
      const a=edge(start),b=edge(end<0?row.length:end)
      clips[j][i]={left:Math.min(a,b),width:Math.abs(b-a),text:row.slice(start,end<0?row.length:end)}
    }
  }
  return clips
}

// Measure only on cue changes. Each recording owns its immutable source and layout.
export function captionPainter({lines,delay,size,x,y,motion,highlight,font,glow=50,style='Classic'}){
  const kinetic=style!=='Classic'
  let lastWord
  let last,layout,width,height
  return (c,seconds,sample=false,accent='#fff')=>{
    const time=seconds-delay
    const index=currentLine(lines,time)
    let cue=lines[index]
    const fallback=!cue?.text
    if(fallback && sample) cue=lines.slice(index+1).find(row=>row.text) || lines.find(row=>row.text)
    if(!cue?.text) return false
    const frame=kinetic && motionFrame(cue,lines[index+1],time,style,highlight,fallback)
    if(kinetic && !frame) return false
    const solo=frame?.solo
    c.save()
    if(cue!==last || (solo && lastWord!==frame.index) || width!==c.canvas.width || height!==c.canvas.height){
      width=c.canvas.width
      height=c.canvas.height
      last=cue
      lastWord=frame?.index
      layout=layoutCaption(c,frame?.text??cue.text,{size:solo?size*2.6:size,x,y,font})
      if(!solo && highlight && cue.words) layout.clips=wordClips(c,layout,cue)
    }
    const age=Math.max(0,time-cue.time)
    const lift=motion && !solo && !fallback ? Math.max(0,1-age/.16)**3 : 0
    c.font=layout.font
    c.textAlign='center'
    c.textBaseline='middle'
    const current=layout.clips?.[fallback?0:wordIndex(cue,time)]
    c.fillStyle=layout.clips?'#bcbcc5':'#fff'
    c.strokeStyle='rgba(0,0,0,.4)'
    c.lineJoin='round'
    c.lineWidth=Math.max(1,layout.px*.082)
    c.shadowColor='rgba(0,0,0,.85)'
    c.shadowBlur=layout.px*.21
    c.shadowOffsetY=layout.px*.07
    c.globalAlpha=1-.32*lift
    if(kinetic && motion) moveCaption(c,layout,frame,style,accent,(index+Math.max(0,frame.index))%2?1:-1,glow)
    if(solo){
      c.fillStyle=accent
      c.shadowOffsetY=0
      c.shadowColor=glow?accent:'transparent'
      c.shadowBlur=layout.px*.55*glow/100
    }
    const first=layout.y-(layout.rows.length-1)*layout.step/2+lift*layout.px*.22
    layout.rows.forEach((text,i)=>{
      const baseline=first+i*layout.step
      if(solo){
        c.save()
        c.shadowColor='rgba(0,0,0,.9)'
        c.shadowBlur=layout.px*.14
        c.strokeText(text,layout.x,baseline,layout.max)
        c.restore()
      }else c.strokeText(text,layout.x,baseline,layout.max)
      c.fillText(text,layout.x,baseline,layout.max)
      const box=current?.[i]
      if(box){
        c.save()
        // Draw only the shadow of the isolated word so the halo can extend
        // past the clip without colouring neighbouring glyphs.
        c.shadowOffsetY=0
        if(glow>0){
          c.shadowOffsetX=width*2
          c.shadowColor=accent
          const alpha=c.globalAlpha
          const halo=strength=>{
            c.globalAlpha=alpha*strength
            c.fillText(box.text,box.left+box.width/2-width*2,baseline,box.width)
          }
          c.shadowBlur=layout.px*.36
          halo(Math.min(1,glow/50))
          if(glow>50){
            c.shadowBlur=layout.px*.75
            halo((glow-50)/50)
          }
          c.globalAlpha=alpha
        }
        c.shadowBlur=c.shadowOffsetX=0
        c.beginPath()
        c.rect(box.left,baseline-layout.step/2,box.width,layout.step)
        c.clip()
        c.fillStyle=accent
        c.fillText(text,layout.x,baseline,layout.max)
        c.restore()
      }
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
  const font=setupFonts(el,update),glow=el('captionGlow')
  const studio=el('studio'),hint=el('captionHint')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const rights=el('lyricRights')
  const layer=el('motionLyrics'),live=layer.getContext('2d')
  let minSize=0
  let locked=false,paint,player,last=-Infinity,source
  function painter(forPlayer=false){
    if(!forPlayer && !enabled.checked) return
    const source=lyrics.snapshot()
    const minimum=source.style==='Pulse'?minSize:minSize*.63
    return captionPainter({...source,size:forPlayer?Math.max(minimum,size.valueAsNumber):size.valueAsNumber,x:x.valueAsNumber,
      y:y.valueAsNumber,font:font.value,motion:!reduced.matches})
  }
  function update(){
    for(const input of sliders){
      input.style.setProperty('--progress',100*(input.valueAsNumber-input.min)/(input.max-input.min)+'%')
      input.nextElementSibling.value=input.value+'%'
      input.setAttribute('aria-valuetext',input.value+'%')
    }
    const previous=player
    const {style,lines}=lyrics.snapshot()
    player=style!=='Classic' && lines.length && el('showLyric').checked ? painter(true) : null
    layer.hidden=!player
    document.body.classList.toggle('kinetic',!!player)
    paint=painter()
    last=-Infinity
    if((previous || player || paint) && !locked) redraw()
  }
  new ResizeObserver(([entry])=>{
    const {width,height}=entry.contentRect
    const ratio=Math.min(devicePixelRatio,2)
    layer.width=Math.round(width*ratio)
    layer.height=Math.round(height*ratio)
    if(!player || !width || !height) return
    // Keep the player readable when the mobile Studio sheet takes up half the screen.
    minSize=100*16/(.054*Math.min(width,height))
    player=painter(true)
    if(audio.paused) redraw()
  }).observe(layer)
  function sync(){
    const {lines,highlight}=lyrics.snapshot()
    const available=!!lines.length
    if(source!==lines || !enabled.checked) rights.checked=false
    source=lines
    rights.disabled=locked
    el('exportTiming').textContent=highlight && lines.some(row=>row.words)
      ? lines.some(row=>row.estimated) ? 'Word highlight · Includes estimates' : 'Word highlight · Source timing'
      : 'Line by line'
    if(!available && !locked) enabled.checked=false
    enabled.disabled=locked || !available
    el('addLyrics').hidden=available || locked
    controls.hidden=locked || !enabled.checked
    for(const input of sliders) input.disabled=locked
    el('resetCaption').disabled=locked
    if(!locked) update()
  }
  audio.addEventListener('lyricschange',sync)
  reduced.addEventListener('change',update)
  audio.addEventListener('seeked',()=>{if((paint || player) && audio.paused && !locked) redraw()})
  for(const event of ['pause','ended','error']) audio.addEventListener(event,()=>{if(player) redraw()})
  enabled.onchange=()=>{
    sync()
    if(enabled.checked) controls.scrollIntoView({block:'nearest'})
  }
  el('addLyrics').onclick=()=>document.querySelector('#tools [data-tool=lyrics]').click()
  for(const input of sliders) input.oninput=update
  el('resetCaption').onclick=()=>{
    for(const input of sliders) input.value=input.defaultValue
    el('captionMotion').value='Classic'
    el('captionMotion').dispatchEvent(new Event('input'))
    el('captionMotion').dispatchEvent(new Event('change'))
    font.reset()
    glow.value=glow.defaultValue
    glow.dispatchEvent(new Event('input'))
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
    authorized(){
      if(enabled.checked && !font.ready()) return false
      if(!enabled.checked || rights.checked) return true
      rights.focus()
      rights.reportValidity()
      return false
    },
    lock(value){locked=value;font.lock(value);sync()},
    painter,
    playback(accent){
      if(!player || !layer.width || !layer.height) return
      live.clearRect(0,0,layer.width,layer.height)
      if(!audio.ended && !audio.error) player(live,audio.currentTime,false,accent)
    },
    resize(w,h){
      const scale=540/Math.max(w,h)
      canvas.width=Math.round(w*scale)
      canvas.height=Math.round(h*scale)
      if(!controls.hidden && !locked) update()
    },
    preview(draw,now,accent){
      if(!paint || locked || !studio.open || studio.dataset.tool!=='outputs') return
      if(!audio.paused && now-last<1000/15) return
      last=now
      preview.fillStyle='#0a0a0a'
      preview.fillRect(0,0,canvas.width,canvas.height)
      draw(preview)
      const sample=paint(preview,audio.currentTime,audio.paused,accent)
      const message=sample ? 'Sample line · Drag to place' : 'Drag to place'
      if(hint.textContent!==message) hint.textContent=message
    }
  }
}
