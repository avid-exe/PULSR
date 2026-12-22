export const defaults={glow:.65,particles:.65,shock:.65,punch:.55,trails:.6,peaks:0}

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
export function accents(c,t,impact,colors,fx) {
  let state=states.get(c)
  if(!state || t<state.time || t-state.time>.6 || !t) {
    state={time:t,last:-1,level:0,hits:[]}
    states.set(c,state)
  }
  if(impact>.2 && impact-state.level>.075 && t-state.last>.13) {
    state.hits.push({start:t,power:impact,angle:Math.random()*6.28})
    state.last=t
  }
  state.time=t
  state.level=impact
  state.hits=state.hits.filter(hit=>t-hit.start<.58)
  const r=Math.min(c.canvas.width,c.canvas.height)*.5
  c.save()
  if(fx.glow && impact) {
    const light=c.createRadialGradient(0,0,0,0,0,r)
    light.addColorStop(0,colors[0])
    light.addColorStop(.52,colors[1])
    light.addColorStop(1,'transparent')
    c.fillStyle=light
    c.globalAlpha=fx.glow*impact*.55
    c.fillRect(-r,-r,2*r,2*r)
  }
  for(const hit of state.hits) {
    const u=(t-hit.start)/.58
    const fade=hit.power*(1-u)**2
    if(fx.shock) {
      c.globalAlpha=fade*.66*fx.shock
      c.strokeStyle=colors[2]
      c.lineWidth=Math.max(1,r*.009*(1-u))
      c.beginPath()
      c.arc(0,0,r*(.39+.6*(1-(1-u)**2)),0,2*Math.PI)
      c.stroke()
    }
    for(let i=0;i<60*fx.particles;i++){
      const theta=hit.angle+i*2.4
      const speed=.24+.32*((i*.73)%1)
      const d=r*(.39+speed*(1-(1-u)**3))
      const s=Math.max(1,r*(.003+.005*(i%5)/5))
      c.globalAlpha=fade*.88
      c.fillStyle=colors[i%3]
      c.fillRect(d*Math.cos(theta),d*Math.sin(theta),s,s)
    }
  }
  c.restore()
}
