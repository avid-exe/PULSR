import {accelerated} from './gpu.js'

const {sin,cos}=Math
const tau=Math.PI*2
function halo(c,r,color,strength){
  if(!strength) return
  const g=c.createRadialGradient(0,0,0,0,0,r)
  g.addColorStop(0,color)
  g.addColorStop(1,'transparent')
  c.fillStyle=g
  c.globalAlpha=strength
  c.fillRect(-r,-r,r*2,r*2)
  c.globalAlpha=1
}

export function ferrofluid(c,r,t,colors,amp,rhythm,fx,mobile){
  const {x=0,y=0,power=0}=fx.hover||{}
  const px=x*power,py=y*power
  const clock=t*fx.travelSpeed*1.6+(fx.timeOffset??0)
  const bass=(amp(0)+amp(1)+amp(2))/3
  const kick=rhythm.pulse
  c.translate(r*.17*px,r*.17*py)
  c.rotate(fx.drift*.34*sin(clock*.83))
  halo(c,r,colors[1],fx.glow*.36)
  const drawn=accelerated(c,r,mobile,colors,[mobile?96:160,fx.distortion,power,fx.gravity],
    [clock,bass,kick,fx.glow],[px*.64,-py*.64])
  if(!drawn){
    const metal=c.createLinearGradient(-r*.3,-r*.64,r*.3,r*.57)
    ;['#070712',colors[0],'white','#151226',colors[1],'#080817',colors[2]].forEach((color,i)=>metal.addColorStop(i/6,color))
    c.fillStyle=metal
    for(let layer=0;layer<5;layer++){
      c.beginPath()
      for(let j=0;j<=420;j++){
        const a=tau*j/420
        const spikes=(.5+.5*cos(a*Math.round(11+fx.distortion*22)+clock+layer*.6))**6
        const d=r*(.44+.06*bass+.045*sin(a*5+clock)+spikes*fx.gravity*(.18+.42*kick)+.12*(px*cos(a)+py*sin(a)))*(1-layer*.13)
        c.lineTo(d*cos(a),d*sin(a))
      }
      c.closePath()
      c.fill()
      c.strokeStyle=colors[layer%3]
      c.lineWidth=r*.004
      c.stroke()
      c.rotate(.19)
    }
  }
  for(let i=0;i<Math.floor(fx.particles*62);i++){
    const a=i*2.4+clock*.21
    const d=r*(.62+.27*sin(i*38)**2+.18*kick)
    c.fillStyle=colors[i%3]
    c.globalAlpha=.35+.6*amp(i%12)
    c.beginPath()
    c.arc(d*cos(a),d*sin(a),r*(.002+.009*amp(i%12)),0,tau)
    c.fill()
  }
}
