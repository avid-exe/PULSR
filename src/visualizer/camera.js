// Derive camera position from track time so seeking and offline renders agree.
export function camera(preset,t,impact){
  if(preset==='Drift') return {x:.044*Math.sin(t*.73),y:.033*Math.cos(t*.49),scale:.93,angle:.064*Math.sin(t*.41)}
  if(preset==='Dolly') return {x:0,y:0,scale:.94-.15*Math.cos(t*Math.PI/4),angle:0}
  if(preset==='Roll') return {x:0,y:0,scale:.94+.06*impact,angle:.23*Math.sin(t*1.5)+.055*impact}
  return {x:0,y:0,scale:1,angle:0}
}
