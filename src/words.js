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

// Use the same character ranges in the DOM and in wrapped canvas captions.
export function timeWords(lines,duration){
  for(const [i,line] of lines.entries()){
    if(line.words || !line.text || line.text.length>512) continue
    const tokens=[...line.text.matchAll(/\S+/gu)]
    if(tokens.length<2) continue
    const weights=tokens.map(m=>Math.sqrt([...m[0]].length))
    const total=weights.reduce((a,b)=>a+b,0)
    const limit=Math.max(2,tokens.length*.65)
    const available=(lines[i+1]?.time??duration)-line.time
    const span=available>0 ? Math.min(available,limit) : limit
    let used=0
    line.estimated=true
    line.words=tokens.map(({index:start,0:word},j)=>{
      const time=line.time+span*used/total
      used+=weights[j]
      return {time,start,end:start+word.length}
    })
  }
  return lines
}

export function wordIndex(line,seconds){
  return line?.words ? currentLine(line.words,seconds) : -1
}

export function wordSpans(element,line){
  element.replaceChildren()
  let cursor=0
  for(const {start,end} of line.words){
    const span=document.createElement('span')
    span.textContent=line.text.slice(start,end)
    element.append(line.text.slice(cursor,start),span)
    cursor=end
  }
  element.append(line.text.slice(cursor))
}
