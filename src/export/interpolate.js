// Sample the visual state at the output frame's timestamp, between preview updates.
export function interpolate(a,b,mix){
  if(!b || mix<=0 || a.frame[5]!==b.frame[5]) return a
  const frame=a.frame.slice()
  const lerp=(x,y)=>x+(y-x)*mix
  for(const i of [0,7]){
    if(frame[i] && b.frame[i]) frame[i]=frame[i].map((v,k)=>lerp(v,b.frame[i][k]))
  }
  for(const i of [2,3,6,8]) frame[i]=lerp(frame[i],b.frame[i])
  const pointer=a.frame[9]?.hover,other=b.frame[9]?.hover
  if(pointer && other){
    const hover={...pointer}
    for(const key of ['x','y','power']) hover[key]=lerp(pointer[key],other[key])
    frame[9]={...frame[9],hover}
  }
  const bursts=a.bursts.map(hit=>{
    const next=b.bursts.find(n=>n.start===hit.start)
    return {...hit,power:lerp(hit.power,next?.power||0)}
  })
  const rhythm=a.rhythm && {hits:a.rhythm.hits,pulse:lerp(a.rhythm.pulse,b.rhythm.pulse)}
  return {frame,bursts,rhythm,phase:lerp(a.phase ?? 0,b.phase ?? 0)}
}
