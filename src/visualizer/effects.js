export const defaults={glow:.65,particles:.65,shock:.65,punch:.55,trails:.6,peaks:0,waveSpeed:.5,waveWidth:.5,twist:.5,gravity:.55,travelSpeed:.5,distortion:.55,drift:.45,dive:0,boom:.8,pace:.5,blend:.5}

export const waveRate=value=>.65+.7*value
export const waveSpan=value=>.5+value

export function settings(options={}) {
  const result={...defaults}
  for(const key of Object.keys(result)) {
    const value=options[key]
    if(!Number.isFinite(value)) continue
    result[key]=key==='peaks' ? ([2,3,4].includes(value)?value:0) : Math.min(1,Math.max(0,value))
  }
  return result
}

const states=new WeakMap()
export const lifetime=1.05
export function beat(c,t,impact) {
  let state=states.get(c)
  if(!state || t<state.time || t-state.time>.6 || !t) {
    state={time:t,last:-1,drop:-Infinity,level:0,hits:[]}
    states.set(c,state)
  }
  // Recorded frames share the same list until a hit arrives or expires.
  let first=0
  while(first<state.hits.length && t-state.hits[first].start>=lifetime) first++
  if(first) state.hits=state.hits.slice(first)
  if(impact>.2 && impact-state.level>.075 && t-state.last>.13) {
    state.hits=state.hits.concat({start:t,power:impact,angle:Math.random()*6.28})
    // Reserve long transitions for strong attacks, with time to recover.
    if(t>=1.6 && impact>=.55 && t-state.drop>7) state.drop=t
    state.last=t
  }
  state.time=t
  state.level=impact
  // Hold a short attack even when the analyser catches only one loud frame.
  state.pulse=0
  for(const hit of state.hits){
    const age=t-hit.start
    const envelope=Math.min(1,.48+age/.065)*Math.max(0,1-Math.max(0,age-.034)/.24)**2
    state.pulse=Math.max(state.pulse,Math.sqrt(hit.power)*envelope)
  }
  return state
}

export function accents(c,t,{hits,pulse},colors,fx,orbit) {
  const r=Math.min(c.canvas.width,c.canvas.height)*.5
  const edge=orbit ? .66 : .4
  c.save()
  if(fx.glow && pulse) {
    const light=c.createRadialGradient(0,0,0,0,0,r)
    light.addColorStop(0,colors[0])
    light.addColorStop(edge,colors[1])
    light.addColorStop(edge+.09,colors[0])
    light.addColorStop(1,'transparent')
    c.fillStyle=light
    c.globalCompositeOperation='screen'
    c.globalAlpha=fx.glow*pulse
    c.fillRect(-r,-r,2*r,2*r)
    c.globalCompositeOperation='source-over'
  }
  if(fx.particles) for(const hit of hits) {
    const u=(t-hit.start)/.65
    if(u>=1) continue
    const fade=Math.sqrt(hit.power)*(1-u)
    const tail=r*(.015+.075*fx.particles)*(1-u)**2
    const travel=(1-edge)*(1-(1-u)**3)
    c.globalAlpha=fade
    for(let group=0;group<3;group++){
      c.strokeStyle=colors[group]
      c.lineWidth=Math.max(1,r*(.003+.009*fx.particles)*(1-group*.24))
      c.beginPath()
      for(let i=group;i<96*fx.particles;i+=3){
        const theta=hit.angle+i*2.4
        const d=r*(edge+travel*(.38+.68*((i*.73)%1)))
        const x=Math.cos(theta),y=Math.sin(theta)
        c.moveTo(d*x,d*y)
        c.lineTo((d+tail)*x,(d+tail)*y)
      }
      c.stroke()
    }
  }
  c.restore()
}
