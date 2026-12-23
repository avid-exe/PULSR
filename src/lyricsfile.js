import {parse} from 'yaml'

// Loaded only for search results that advertise native word timing.
export function parseLyricsfile(source){
  if(typeof source!=='string' || source.length>1024*1024) return []
  const data=parse(source,{schema:'failsafe',maxAliasCount:0,logLevel:'silent'})
  if(!Array.isArray(data?.lines) || data.lines.length>5000) return []
  const lines=[]
  for(const row of data.lines){
    const time=Number(row.start_ms)/1000
    if(!Number.isFinite(time) || typeof row.text!=='string') return []
    const text=row.text.trim(),line={time,text}
    const end=Number(row.end_ms)/1000
    if(text.length<=512 && Array.isArray(row.words)){
      let cursor=0,last=time
      const words=[]
      for(const token of row.words){
        const part=token.text?.trim(),at=Number(token.start_ms)/1000
        if(!part) continue
        const start=text.indexOf(part,cursor)
        if(start<0 || text.slice(cursor,start).trim() || !Number.isFinite(at) || at<last || (end>time && at>=end)) break
        cursor=start+part.length
        words.push({time:at,start,end:cursor})
        last=at
      }
      if(words.length && !text.slice(cursor).trim()) line.words=words
    }
    lines.push(line)
    if(end>time) line.until=end
  }
  lines.sort((a,b)=>a.time-b.time)
  return lines.flatMap((line,i)=>line.until && line.until<(lines[i+1]?.time??Infinity)
    ? [line,{time:line.until,text:''}] : [line])
}
