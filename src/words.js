// Only correct an early cue if the file also runs longer by the silent intro.
// The return value uses the same tenths of a second as the timing controls.
export function introDelay(silence,extra,firstCue){
  if(!(silence>=.4 && silence<=5 && extra>0 && Math.abs(extra-silence)<=.55)) return 0
  if(!(firstCue>=0 && firstCue<silence-.15)) return 0
  return Math.round(silence*10)
}

export function leadingSilence(samples,rate){
  const step=Math.round(rate/100)
  let consecutive=0
  for(let i=0;i+step<=Math.min(samples.length,rate*5.05);i+=step){
    let energy=0
    for(let n=i;n<i+step;n++) energy+=samples[n]*samples[n]
    consecutive=energy/step>1e-5 ? consecutive+1 : 0
    if(consecutive===3) return (i-2*step)/rate
  }
  return 0
}

// Bound decoding to the beginning of the MP3, skipping any embedded cover art.
export async function inspectIntro(file){
  if(!file || !/\.mp3$/i.test(file.name)) return 0
  try{
    const header=new Uint8Array(await file.slice(0,10).arrayBuffer())
    const start=String.fromCharCode(...header.slice(0,3))==='ID3'
      ? 10+header.slice(6,10).reduce((size,byte)=>size*128+(byte&127),0) : 0
    const data=await file.slice(start,start+256*1024).arrayBuffer()
    const context=new OfflineAudioContext(1,1,16000)
    const audio=await context.decodeAudioData(data)
    let silence=Infinity
    for(let i=0;i<audio.numberOfChannels;i++)
      silence=Math.min(silence,leadingSilence(audio.getChannelData(i),audio.sampleRate))
    return silence
  }catch{return 0}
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
