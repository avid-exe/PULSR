import {slidingPanel} from './panel.js'

// Decode one local thumbnail at a time and let removed files be collected.
const metadata=new WeakMap()
let pending=Promise.resolve()
function mediaDuration(file){
  return new Promise(resolve=>{
    const probe=new Audio()
    const url=URL.createObjectURL(file)
    const timeout=setTimeout(finish,5000)
    function finish(){
      clearTimeout(timeout)
      probe.onloadedmetadata=probe.onerror=null
      resolve(probe.duration)
      probe.removeAttribute('src')
      probe.load()
      URL.revokeObjectURL(url)
    }
    probe.preload='metadata'
    probe.onloadedmetadata=probe.onerror=finish
    probe.src=url
  })
}
function trackInfo(file){
  if(!metadata.has(file)){
    pending=pending.then(async()=>{
      const {embeddedCover}=await import('../audio/metadata.js')
      const {blob,duration}=await embeddedCover(file).catch(()=>({}))
      let thumbnail
      if(blob){
        const bitmap=await createImageBitmap(blob)
        const canvas=document.createElement('canvas')
        canvas.width=canvas.height=80
        const side=Math.min(bitmap.width,bitmap.height)
        canvas.getContext('2d').drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,80,80)
        bitmap.close()
        thumbnail=canvas.toDataURL()
      }
      return {duration,thumbnail}
    }).catch(()=>({})).then(async info=>{
      if(!Number.isFinite(info.duration)) info.duration=await mediaDuration(file)
      return info
    })
    metadata.set(file,pending)
  }
  return metadata.get(file)
}

export function setupQueue(load,notify) {
  const $=s=>document.querySelector(s)
  const audio=$('audio')
  // Only parse artwork near the visible part of an open queue.
  const entries=[]
  const rows=new WeakMap()
  const visibleTracks=new IntersectionObserver(changes=>{
    for(const {target,isIntersecting} of changes){
      if(!isIntersecting || !target.isConnected) continue
      visibleTracks.unobserve(target)
      const {file,art,duration}=rows.get(target)
      trackInfo(file).then(info=>{
        if(!target.isConnected) return
        if(info.thumbnail){
          art.firstChild.remove()
          art.style.backgroundImage='url('+info.thumbnail+')'
        }
        if(Number.isFinite(info.duration)) duration.textContent=Math.floor(info.duration/60)+':'+String(Math.floor(info.duration%60)).padStart(2,'0')
      })
    }
  },{rootMargin:'100px'})
  let originalOrder=null
  let active,repeat=1,appending=false
  const status=$('#listStatus')
  $('#saveList').onclick=()=>{
    const link=document.createElement('a')
    const names=entries.map(file=>'./'+file.name.replace(/[\r\n]/g,''))
    link.href=URL.createObjectURL(new Blob(['#EXTM3U\n'+names.join('\n')+'\n'],{type:'audio/x-mpegurl'}))
    link.download='PULSR.m3u8'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),30000)
  }
  $('#loadList').onclick=()=>$('#playlist').click()
  $('#playlist').onchange=async e=>{
    const file=e.target.files[0]
    e.target.value=''
    if(!file) return
    if(file.size>1048576) {status.textContent='Choose a playlist under 1 MB.';return}
    try {
      const names=(await file.text()).split(/\r?\n/).filter(s=>s && !s.startsWith('#')).map(s=>s.split(/[\\/]/).pop())
      const byName=new Map()
      for(const song of entries){
        if(!byName.has(song.name)) byName.set(song.name,[])
        byName.get(song.name).push(song)
      }
      const matched=names.map(n=>byName.get(n)?.shift()).filter(Boolean)
      if(!matched.length){status.textContent='No matches. Add the audio files first.';return}
      const ordered=new Set(matched)
      const extras=entries.filter(song=>!ordered.has(song))
      originalOrder=null
      entries.splice(0,entries.length,...ordered,...extras)
      render()
      status.textContent=ordered.size+(ordered.size===1?' song':' songs')+' ordered. '+(names.length-matched.length)+' missing. Other tracks stay at the end.'
    } catch {status.textContent='Could not read this playlist.'}
  }
  function select(file) {
    active=file
    load(file)
    render()
  }
  function move(index,delta) {
    if(!delta) return
    originalOrder=null
    entries.splice(index+delta,0,entries.splice(index,1)[0])
    render()
  }
  function render() {
    visibleTracks.disconnect()
    $('#songs').replaceChildren()
    for(const [i,file] of entries.entries()) {
      const row=document.createElement('li')
      function button(label,caption,fn,disabled=false) {
        const b=document.createElement('button')
        b.title=label
        b.textContent=caption
        b.setAttribute('aria-label',label)
        b.onclick=fn
        b.disabled=disabled
        row.append(b)
        return b
      }
      const name=file.name.replace(/\.[^.]+$/,'')
      const drag=button('Reorder '+name,'',null,entries.length<2)
      drag.className='grip'
      drag.innerHTML='<svg viewBox="0 0 24 24"><path stroke-width="3" stroke-dasharray=".1 5" d="M9 7v11M15 7v11"/></svg>'
      drag.onpointerdown=e=>{
        if(!e.isPrimary || e.button!==0) return
        drag.setPointerCapture(e.pointerId)
        const y=e.clientY,box=row.getBoundingClientRect()
        const scroller=row.closest('dialog'),top=scroller.scrollTop
        row.classList.add('dragging')
        let target=i
        drag.onpointermove=event=>{
          if(event.pointerId!==e.pointerId || !row.isConnected) return
          const bounds=scroller.getBoundingClientRect()
          if(event.clientY>bounds.bottom-35) scroller.scrollTop+=12
          if(event.clientY<bounds.top+60) scroller.scrollTop-=12
          const dy=event.clientY-y+scroller.scrollTop-top
          row.style.translate='0 '+dy+'px'
          target=Math.max(0,Math.min(entries.length-1,i+Math.round(dy/box.height)))
          Array.from(row.parentElement.children).forEach((el,j)=>{
            if(j!==i) el.style.translate='0 '+(i<j && j<=target?-box.height:j<i && j>=target?box.height:0)+'px'
          })
        }
        drag.onpointerup=event=>{
          if(event.pointerId!==e.pointerId || entries[i]!==file) return
          if(target!==i) move(i,target-i)
        }
        drag.onlostpointercapture=()=>{
          row.classList.remove('dragging')
          if(row.isConnected) for(const el of row.parentElement.children) el.style.translate=''
          drag.onpointermove=drag.onpointerup=null
        }
      }
      drag.onkeydown=e=>{
        if(!['ArrowUp','ArrowDown'].includes(e.key)) return
        e.preventDefault()
        const delta=e.key==='ArrowUp'?-1:1
        if(!entries[i+delta]) return
        move(i,delta)
        $('#songs').children[i+delta].querySelector('.grip').focus()
      }
      const song=button(name,'',()=>select(file))
      song.className='song'
      const art=document.createElement('span'),caption=document.createElement('span')
      art.className='album'
      art.textContent='♪'
      caption.textContent=name
      song.append(art,caption)
      const duration=document.createElement('time')
      row.append(duration)
      rows.set(row,{file,art,duration})
      visibleTracks.observe(row)
      if(file===active){
        const wave=document.createElement('span')
        wave.className='trackWave'
        wave.setAttribute('aria-hidden','true')
        for(let j=0;j<5;j++) wave.append(document.createElement('i'))
        art.append(wave)
      }
      const menu=document.createElement('div')
      menu.className='songActions'
      menu.hidden=true
      const more=button('Track options','•••',()=>{
        const open=menu.hidden
        closeMenus()
        menu.hidden=!open
        more.setAttribute('aria-expanded',open)
      })
      more.className='moreSong'
      more.setAttribute('aria-expanded','false')
      menu.append(button('Move up','Move up',()=>move(i,-1),!i),
        button('Move down','Move down',()=>move(i,1),i===entries.length-1),
        button('Remove','Remove',()=>{
          entries.splice(i,1)
          if(originalOrder) originalOrder=originalOrder.filter(song=>song!==file)
          if(file===active) select(entries[i]||entries[0])
          else render()
        }))
      row.append(menu)
      $('#songs').append(row)
    }
    if(!entries.length) $('#songs').textContent='Add local audio files or drop them into the player.'
    $('#prev').hidden=$('#next').hidden=entries.length<2
    $('#saveList').disabled=!entries.length
    if(entries.length<2) originalOrder=null
    $('#shuffle').disabled=entries.length<2
    audio.loop=!active || repeat===2 || (entries.length===1 && repeat===1)
    $('#repeat').setAttribute('aria-label',['Repeat off','Repeat all','Repeat one'][repeat])
    $('#repeat').setAttribute('aria-pressed',repeat!==0)
    $('#repeat').classList.toggle('single',repeat===2)
    $('#shuffle').setAttribute('aria-pressed',Boolean(originalOrder))
  }
  function accept(files,append) {
    const list=Array.from(files).filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|flac|wav|aac|ogg|opus|weba|aiff)$/i.test(f.name))
    if(!list.length) return notify('Choose an audio file')
    if(!append){entries.length=0;originalOrder=null}
    else originalOrder?.push(...list)
    entries.push(...list)
    if(!append || !active) select(list[0])
    else render()
  }
  function closeMenus(){
    for(const menu of document.querySelectorAll('.songActions:not([hidden])')){
      menu.hidden=true
      menu.previousElementSibling.setAttribute('aria-expanded','false')
    }
  }
  document.addEventListener('pointerdown',e=>{
    if(!e.target.closest('.moreSong,.songActions')) closeMenus()
  })
  $('#songs').onkeydown=e=>{
    if(e.key==='Escape' && $('.songActions:not([hidden])')){
      e.preventDefault()
      e.stopPropagation()
      $('.moreSong[aria-expanded=true]').focus()
      closeMenus()
    }
  }
  const queue=$('#queue')
  const panel=slidingPanel(queue)
  $('#queueButton').onclick=()=>{
    queue.showModal()
    panel.enter()
  }
  // Only a tap that starts and ends on the backdrop dismisses the queue;
  // releasing a drag that began inside the panel keeps it open.
  let backdropPress=false
  queue.addEventListener('pointerdown',event=>{backdropPress=event.target===queue},true)
  queue.addEventListener('pointercancel',()=>{backdropPress=false},true)
  queue.onclick=event=>{
    const started=backdropPress
    backdropPress=false
    if(event.target!==queue || !started) return
    const {left,right,top,bottom}=queue.getBoundingClientRect()
    const {clientX:x,clientY:y}=event
    if(x<left || x>right || y<top || y>bottom) panel.close()
  }
  // Fetch just the parser while the picker is open. Files stay local.
  const warm=()=>import('../audio/metadata.js').catch(()=>{})
  $('#file').addEventListener('click',warm,{once:true})
  document.addEventListener('dragenter',warm,{once:true})
  $('#add').onclick=()=>{appending=true;$('#file').click()}
  $('#open').onclick=()=>{appending=false;$('#file').click()}
  $('#file').onchange=e=>{
    if(e.target.files.length) accept(e.target.files,appending)
    e.target.value=''
  }
  document.ondragover=e=>{
    if(!e.dataTransfer.types.includes('Files')) return
    e.preventDefault()
    document.body.classList.add('drag')
  }
  document.ondragleave=()=>document.body.classList.remove('drag')
  document.ondrop=e=>{
    e.preventDefault()
    document.body.classList.remove('drag')
    if(e.dataTransfer.files.length) accept(e.dataTransfer.files,$('#queueBody').getClientRects().length>0)
  }
  $('#repeat').onclick=()=>{repeat=(repeat+1)%3;render()}
  $('#shuffle').onclick=()=>{
    if(originalOrder){
      entries.splice(0,entries.length,...originalOrder)
      originalOrder=null
      return render()
    }
    originalOrder=entries.slice()
    for(let i=entries.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1))
      ;[entries[i],entries[j]]=[entries[j],entries[i]]
    }
    if(entries.every((file,i)=>file===originalOrder[i])) entries.push(entries.shift())
    render()
  }
  const advance=delta=>select(entries[(entries.indexOf(active)+delta+entries.length)%entries.length])
  $('#prev').onclick=()=>advance(-1)
  $('#next').onclick=()=>advance(1)
  audio.onended=()=>{
    if(active && (repeat || active!==entries.at(-1))) advance(1)
  }
  render()
}
