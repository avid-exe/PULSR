const signature=text=>String(text||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'')

export function fileTags(name){
  const stem=name.replace(/\.[^.]+$/,'').replace(/^(?:\d{1,2}[._-]\s*|0\d\s+)(?=\D)/,'')
  const split=stem.split(/\s+[-–—]\s+/)
  return split.length>1 ? {artist:split.shift(),title:split.join(' - ')} : {artist:'',title:stem}
}

export function parseLrc(source){
  const lines=[]
  const offset=Number(source.match(/\[offset:\s*([+-]?\d+)\]/i)?.[1]||0)
  for(const row of source.split(/\r\n?|\n/)){
    const stamps=/\[(\d{1,3}):([0-5]\d)(?:[.:](\d{1,3}))?\]/g
    const text=row.replace(stamps,'').replace(/<\d+:\d\d(?:\.\d+)?>/g,'').trim()
    for(const [,m,s,f] of row.matchAll(stamps)){
      const ms=(Number(m)*60+Number(s))*1000+Number((f||'').padEnd(3,'0'))-offset
      lines.push({time:ms/1000,text})
      if(lines.length>5000) throw Error('Too many lyric lines.')
    }
  }
  return lines.sort((a,b)=>a.time-b.time)
}

export function currentLine(lines,seconds){
  // Browsers can land a sample before an exact seek. LRC precision is 1 ms.
  seconds=Math.round(seconds*1000)/1000
  let low=0,high=lines.length
  while(low<high){
    const mid=(low+high)>>>1
    if(lines[mid].time<=seconds) low=mid+1
    else high=mid
  }
  return low-1
}

export function rankMatches(records,title,artist,duration){
  const song=signature(title),by=signature(artist)
  return records.filter(item=>item && typeof item.trackName==='string').map(item=>{
    const sameTitle=signature(item.trackName)===song
    const sameArtist=!!by && signature(item.artistName)===by
    const delta=Number.isFinite(duration) && Number.isFinite(item.duration) ? Math.abs(item.duration-duration) : Infinity
    const timed=typeof item.syncedLyrics==='string' && /\[\d+:\d\d/.test(item.syncedLyrics)
    const exact=!!song && sameTitle && sameArtist && delta<=2
    const score=Number(sameTitle)*16+Number(sameArtist)*8+(delta<=2?4:0)+Number(timed)*2+1/(1+delta)
    return {item,timed,exact,score}
  }).sort((a,b)=>b.score-a.score)
}

export async function searchLyrics(title,artist,signal){
  const query=new URLSearchParams({track_name:title})
  if(artist) query.set('artist_name',artist)
  const response=await fetch('https://lrclib.net/api/search?'+query,{
    signal,credentials:'omit',referrerPolicy:'no-referrer',
    headers:{'Lrclib-Client':'PULSR (https://github.com/avid-exe/PULSR)'}
  })
  if(!response.ok) throw Error('Lyrics service unavailable')
  const results=await response.json()
  if(!Array.isArray(results)) throw Error('Invalid lyrics response')
  return results
}

const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')

export function setupLyrics(audio,studio){
  const el=id=>document.getElementById(id)
  const form=el('lyricSearch'),title=el('lyricTitle'),artist=el('lyricArtist'),find=el('findLyrics')
  const status=el('lyricStatus'),matches=el('lyricMatches'),reader=el('lyricReader')
  const list=el('lyricLines'),show=el('showLyric'),offset=el('lyricOffset')
  const line=el('lyricLine'),full=el('fullLyric')
  const cache=new WeakMap()
  let track,controller,edited,version=0,lines=[],active=-2,delay=0,selected
  function page(view,message){
    form.hidden=view!=='search'
    matches.hidden=view!=='matches'
    reader.hidden=view!=='reader'
    el('resumeLyrics').hidden=!selected
    status.textContent=message
    if(studio.dataset.tool==='lyrics') studio.scrollTop=0
  }
  function stop(){
    version++
    controller?.abort()
    find.disabled=false
  }
  function center(){
    const row=list.children[active]
    if(row && !reader.hidden && studio.open && studio.dataset.tool==='lyrics')
      list.scrollTop=row.offsetTop-(list.clientHeight-row.offsetHeight)/2
  }
  new ResizeObserver(center).observe(list)
  function display(){
    const text=show.checked && !audio.ended && !audio.error ? lines[active]?.text || '' : ''
    line.textContent=full.textContent=text
    line.hidden=full.hidden=!text
  }
  function tick(){
    if(!lines.length) return
    const next=currentLine(lines,audio.currentTime-delay/10)
    if(active===next) return
    list.children[active]?.removeAttribute('aria-current')
    active=next
    list.children[active]?.setAttribute('aria-current','true')
    display()
    center()
  }
  for(const event of ['timeupdate','seeking','seeked','pause','play']) audio.addEventListener(event,tick)
  audio.addEventListener('ended',display)
  audio.addEventListener('error',display)
  show.onchange=display
  function timing(value){
    delay=Math.max(-100,Math.min(100,value))
    offset.textContent=(delay>0?'+':'')+(delay/10).toFixed(1)+' s'
    if(selected) selected.delay=delay
    audio.dispatchEvent(new Event('lyricschange'))
    tick()
  }
  el('lyricEarlier').onclick=()=>timing(delay-1)
  el('lyricLater').onclick=()=>timing(delay+1)
  offset.onclick=()=>timing(0)
  function clear(){
    stop()
    selected=null
    lines=[]
    audio.dispatchEvent(new Event('lyricschange'))
    active=-2
    display()
    list.replaceChildren()
    matches.replaceChildren()
  }
  function load(file){
    clear()
    track=file
    edited=false
    const tags=file ? fileTags(file.name) : {title:'Night Signal',artist:''}
    title.value=tags.title
    artist.value=tags.artist
    if(file && cache.has(file)) return open(cache.get(file))
    page('search',file?'':'Night Signal is instrumental. Open a song or enter a title to search.')
  }
  function tags(data){
    if(edited) return
    if(data.title) title.value=data.title
    if(data.artist) artist.value=data.artist
  }
  form.oninput=()=>{edited=true;stop();status.textContent=''}
  el('clearLyrics').onclick=()=>{
    if(track) cache.delete(track)
    clear()
    page('search','Lyrics cleared.')
  }
  function open(entry){
    const {item}=entry
    let timed
    try {timed=item.syncedLyrics ? parseLrc(item.syncedLyrics) : []}
    catch {status.textContent='Could not read the timestamps. Try another version.';return}
    const plain=item.plainLyrics?.trim()
    if(!timed.some(row=>row.text) && !plain){
      status.textContent=item.instrumental?'This version is instrumental.':'No readable lyrics for this version.'
      return
    }
    selected=entry
    if(track) cache.set(track,entry)
    lines=timed.some(row=>row.text) ? timed : []
    active=-2
    list.replaceChildren()
    if(lines.length){
      const fragment=document.createDocumentFragment()
      for(const row of lines){
        const button=document.createElement('button')
        button.dir='auto'
        button.textContent=row.text
        button.hidden=!row.text
        button.onclick=()=>{
          if(Number.isFinite(audio.duration) && !el('seek').disabled)
            audio.currentTime=Math.max(0,Math.min(row.time+delay/10,audio.duration))
        }
        fragment.append(button)
      }
      list.append(fragment)
    }else list.textContent=plain
    el('lyricTiming').hidden=!lines.length
    el('lyricVersions').hidden=!matches.childElementCount
    const source=entry.local?'Local file':'LRCLIB'
    page('reader',source+' · '+(lines.length?'Synced':'Text only')+' · '+item.trackName+(item.artistName?' — '+item.artistName:''))
    list.scrollTop=0
    display()
    timing(entry.delay||0)
  }
  el('lyricBack').onclick=()=>page('search','')
  el('resumeLyrics').onclick=()=>{
    stop()
    open(selected)
  }
  el('lyricVersions').onclick=()=>page('matches','Choose a version.')
  form.onsubmit=async event=>{
    event.preventDefault()
    const song=title.value.trim(),by=artist.value.trim()
    if(!song){status.textContent='Enter a song title.';return}
    stop()
    edited=true
    const id=version,request=controller=new AbortController()
    const timer=setTimeout(()=>request.abort(),12000)
    find.disabled=true
    matches.replaceChildren()
    status.textContent='Searching LRCLIB…'
    try{
      const data=await searchLyrics(song,by,request.signal)
      if(id!==version) return
      const ranked=rankMatches(data,song,by,audio.duration)
      const choices=ranked.filter(({item,timed})=>timed || item.plainLyrics?.trim())
      if(!choices.length){
        status.textContent=ranked.some(r=>r.item.instrumental)?'Instrumental version found. Try another title or artist.':'No match. Check the title and artist or open a local .lrc file.'
        return
      }
      const back=document.createElement('button')
      back.textContent='Edit search'
      back.onclick=()=>page('search','')
      matches.append(back)
      for(const {item,timed} of choices){
        const row=document.createElement('button'),detail=document.createElement('span')
        row.textContent=[item.trackName,item.artistName].filter(Boolean).join(' — ')
        detail.textContent=[timed?'Synced':'Text only',Number.isFinite(item.duration)?clock(item.duration):'',item.albumName].filter(Boolean).join(' · ')
        row.append(detail)
        row.onclick=()=>open({item})
        matches.append(row)
      }
      if(choices[0].exact && choices[0].timed && track) open({item:choices[0].item})
      else page('matches','Choose a version. Track length '+(Number.isFinite(audio.duration)?clock(audio.duration):'unknown')+'.')
    }catch{
      if(id===version) status.textContent='Could not reach LRCLIB. Try again or open a local .lrc file.'
    }finally{
      clearTimeout(timer)
      if(id===version) find.disabled=false
    }
  }
  const file=el('lrcFile')
  el('openLrc').onclick=()=>file.click()
  file.onchange=async()=>{
    const chosen=file.files[0]
    if(!chosen) return
    file.value=''
    stop()
    const id=version
    if(chosen.size>1024*1024){status.textContent='Choose an LRC file under 1 MB.';return}
    try{
      const syncedLyrics=await chosen.text()
      if(id!==version) return
      matches.replaceChildren()
      open({local:true,item:{trackName:chosen.name,syncedLyrics}})
    }catch{if(id===version) status.textContent='Could not read this LRC file.'}
  }
  return {load,tags,tick,snapshot:()=>({lines,delay:delay/10})}
}
