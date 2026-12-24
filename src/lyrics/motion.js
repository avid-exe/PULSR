import {wordIndex} from './words.js'

// Work in media seconds. Fast syllables shorten the attack instead of
// queuing animations that would keep playing during a pause or seek.
export function motionFrame(cue,next,time,style,highlight,sample=false){
  const solo=style==='Impact'||style==='Echo'
  const words=highlight && cue.words?.length ? cue.words : null
  const i=words ? (sample?0:wordIndex(cue,time)) : -1
  if(solo && words && i<0) return null
  const word=words?.[i]
  const start=word?.time??cue.time
  const end=(word && words[i+1]?.time)??next?.time??Infinity
  const duration=Math.max(.03,end-start)
  const age=Math.max(0,time-start)
  const phase=sample?1:Math.min(1,age/Math.min(duration*.64,.36))
  const attack=(1-phase)**3
  const release=sample?0:Math.max(0,1-(end-time)/Math.min(.09,duration*.2))**2
  return {
    text:solo && word?cue.text.slice(word.start,word.end):cue.text,
    solo,index:i,attack,release,phase
  }
}

export function moveCaption(c,layout,frame,style,accent,direction,glow){
  const {x,y,rows,step,px,max}=layout
  const {attack,release,phase}=frame
  const pulse=style==='Pulse'
  const echo=style==='Echo'
  const scale=pulse?1+.075*attack:echo?1-.22*attack:1-.37*attack+.075*Math.sin(phase*Math.PI)
  c.translate(x,y)
  if(!pulse){
    c.rotate(direction*(echo ? .035 : .085)*attack)
    c.translate(direction*px*(echo ? .48 : .16)*attack,-.12*px*release)
  }else c.translate(0,-.13*px*attack)
  c.scale(scale,scale)
  c.translate(-x,-y)
  c.globalAlpha*=1-.45*release
  if(!echo || phase>=1) return
  c.save()
  c.strokeStyle=accent
  c.lineWidth=Math.max(1,px*.019)
  c.shadowBlur=px*.12*glow/100
  c.shadowColor=accent
  const alpha=c.globalAlpha
  for(let n=3;n>0;n--){
    c.globalAlpha=alpha*(1-phase)*(.64-n*.13)
    for(const [j,row] of rows.entries()){
      const baseline=y+(j-(rows.length-1)/2)*step
      c.strokeText(row,x-direction*px*.09*n,baseline-px*n*(.15+.1*phase),max)
    }
  }
  c.restore()
}
