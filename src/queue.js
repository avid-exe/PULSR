import {slidingPanel} from './panel.js'

export function setupQueue(load,notify) {
  const $=s=>document.querySelector(s)
  const audio=$('audio')
  const entries=[]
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
      const byName=new Map(entries.map(song=>[song.name,song]))
      const matched=names.map(n=>byName.get(n)).filter(Boolean)
      if(!matched.length){status.textContent='No matches. Add the audio files first.';return}
      const ordered=[...new Set(matched)]
      const extras=entries.filter(song=>!ordered.includes(song))
      entries.splice(0,entries.length,...ordered,...extras)
      render()
      status.textContent=ordered.length+' songs ordered. '+(names.length-matched.length)+' missing. Other tracks stay at the end.'
    } catch {status.textContent='Could not read this playlist.'}
  }
  function select(file) {
    active=file
    load(file)
    render()
  }
  function move(index,delta) {
    entries.splice(index+delta,0,entries.splice(index,1)[0])
    render()
  }
  function render() {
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
      const song=button(file.name,file.name,()=>select(file))
      song.setAttribute('aria-current',String(file===active))
      if(file===active){
        const wave=document.createElement('span')
        wave.className='trackWave'
        wave.setAttribute('aria-hidden','true')
        for(let j=0;j<5;j++) wave.append(document.createElement('i'))
        song.prepend(wave)
      }
      button('Move up','Up',()=>move(i,-1),!i)
      button('Move down','Down',()=>move(i,1),i===entries.length-1)
      button('Remove','',()=>{
        entries.splice(i,1)
        if(file===active) select(entries[i]||entries[0])
        else render()
      }).className='dismiss'
      $('#songs').append(row)
    }
    if(!entries.length) $('#songs').textContent='Add local audio files or drop them into the player.'
    $('#prev').hidden=$('#next').hidden=entries.length<2
    $('#saveList').disabled=!entries.length
    $('#shuffle').disabled=entries.length<2
    audio.loop=!active || repeat===2 || (entries.length===1 && repeat===1)
    $('#repeat').textContent=['Repeat off','Repeat all','Repeat one'][repeat]
  }
  function accept(files,append) {
    const list=Array.from(files).filter(f=>f.type.startsWith('audio/')||/\.(mp3|m4a|flac|wav|aac|ogg|opus|weba|aiff)$/i.test(f.name))
    if(!list.length) return notify('Choose an audio file')
    if(!append) entries.length=0
    entries.push(...list)
    if(!append || !active) select(list[0])
    else render()
  }
  const queue=$('#queue')
  const panel=slidingPanel(queue)
  $('#queueButton').onclick=()=>{
    queue.showModal()
    panel.enter()
  }
  queue.onclick=event=>{
    if(event.target!==queue) return
    const {left,right,top,bottom}=queue.getBoundingClientRect()
    const {clientX:x,clientY:y}=event
    if(x<left || x>right || y<top || y>bottom) panel.close()
  }
  $('#add').onclick=()=>{appending=true;$('#file').click()}
  $('#open').onclick=()=>{appending=false;$('#file').click()}
  $('#file').onchange=e=>{
    if(e.target.files.length) accept(e.target.files,appending)
    e.target.value=''
  }
  document.ondragover=e=>{e.preventDefault();document.body.classList.add('drag')}
  document.ondragleave=()=>document.body.classList.remove('drag')
  document.ondrop=e=>{
    e.preventDefault()
    document.body.classList.remove('drag')
    accept(e.dataTransfer.files,$('#queueBody').getClientRects().length>0)
  }
  $('#repeat').onclick=()=>{repeat=(repeat+1)%3;render()}
  $('#shuffle').onclick=()=>{
    for(let i=entries.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1))
      ;[entries[i],entries[j]]=[entries[j],entries[i]]
    }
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
