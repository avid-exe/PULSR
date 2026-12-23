import {contour,bandPosition,sampleBand} from '../audio/spectrum.js'

export const palettes = [
  ['#78e7ff','#8772ff','#ff86d8'],
  ['#fff296','#ff834c','#ff4285'],
  ['#8affe1','#00bba3','#62aeff'],
  ['#ffffff','#96adc6','#edf0ff']
]
const tau = Math.PI*2

// Orbit samples the same 15 paths every frame. Only time and audio change.
let orbit
function buildOrbit(){
  const points=Array.from({length:257},(_,i)=>{
    const a=i*tau/256
    return {x:Math.cos(a),y:Math.sin(a),s5:Math.sin(5*a),c5:Math.cos(5*a),s7:Math.sin(7*a),c7:Math.cos(7*a)}
  })
  const bands=Array.from({length:15},(_,j)=>
    Float64Array.from(points,(_,i)=>bandPosition(i*tau/256+.22*(j/14))))
  return {points,bands}
}

// Draw the label as an original miniature landscape.
export function label(c,r,colors,cover) {
  c.save()
  c.beginPath()
  c.arc(0,0,r,0,tau)
  c.clip()
  if(cover) {
    c.drawImage(cover,-r,-r,2*r,2*r)
    c.restore()
    return
  }
  const sky=c.createLinearGradient(0,-r,0,r*.5)
  sky.addColorStop(0,'#11102a')
  sky.addColorStop(.55,colors[1])
  sky.addColorStop(1,colors[2])
  c.fillStyle=sky
  c.fillRect(-r,-r,2*r,2*r)
  c.fillStyle='#fff7ef'
  c.beginPath()
  c.arc(.12*r,-.1*r,r*.28,0,tau)
  c.fill()
  for(let j=0;j<6;j++) {
    c.fillStyle='rgba(6,6,26,'+(.35+j*.12)+')'
    c.beginPath()
    c.moveTo(-r,r)
    for(let i=-100;i<=100;i++) {
      const x=i/100
      const y=.22+j*.12-.34*Math.abs(x)+.1*Math.sin(6*x+j*1.9)+.045*Math.sin(18*x+j)+.015*Math.cos(77*x)
      c.lineTo(r*x,r*y)
    }
    c.lineTo(r,r)
    c.fill()
  }
  c.restore()
}

export function paint(c,levels,colors,sensitivity,seconds,cover,impact=0) {
  const {width:w,height:h}=c.canvas
  const r=Math.min(w*.316,h*.325)
  const bass=Math.max(...levels.subarray(0,3))
  c.save()
  c.translate(w/2,h/2)
  const aura=c.createRadialGradient(0,0,r*.45,0,0,r*1.53)
  aura.addColorStop(0,colors[1]+'44')
  aura.addColorStop(1,colors[1]+'00')
  c.fillStyle=aura
  c.fillRect(-w/2,-h/2,w,h)
  const grad=c.createLinearGradient(-r,-r,r,r)
  colors.forEach((color,i)=>grad.addColorStop(i/2,color))
  c.strokeStyle=grad
  c.fillStyle=grad
  for(let i=0;i<180;i++) {
    const a=i*2.4, distance=r*(1.14+((i*73)%181)/105)
    const edge=Math.min(w/2-Math.abs(distance*Math.sin(a)),h/2-Math.abs(distance*Math.cos(a)))
    c.globalAlpha=Math.max(0,Math.min(1,edge/(r*.25)))*(.15+.25*(1+Math.sin(i+seconds)))
    c.fillRect(distance*Math.sin(a),distance*Math.cos(a),r*.009,r*.009)
  }
  for(let i=0;i<144;i++) {
    const a=i*tau/144
    const amp=Math.min(1,contour(levels,a)*sensitivity)
    c.globalAlpha=Math.min(1,.34+amp*.6+impact*.28)
    c.lineWidth=r*(.006+.004*impact)
    c.beginPath()
    for(const d of [1.38,1.38+(i%6===0?.045:.019)+amp*.09]) c.lineTo(Math.cos(a)*r*d,Math.sin(a)*r*d)
    c.stroke()
  }
  c.globalAlpha=1
  c.fillStyle='#0b0a15'
  c.beginPath()
  c.arc(0,0,r,0,tau)
  c.fill()
  for(let i=0;i<18;i++) {
    c.globalAlpha=i%3===0?.18:.07
    c.beginPath()
    c.arc(0,0,r*(.52+i*.026),0,tau)
    c.lineWidth=r*.006
    c.stroke()
  }
  c.globalAlpha=1
  label(c,r*((cover ? .65 : .49)+.035*bass+.145*impact),colors,cover)
  c.globalCompositeOperation='lighter'
  orbit ||= buildOrbit()
  for(let j=0;j<=14;j++) {
    const f=j/14
    const a5=f*4+seconds,a7=f*3+seconds
    const s5=Math.sin(a5),c5=Math.cos(a5),s7=Math.sin(a7),c7=Math.cos(a7)
    c.globalAlpha=j===0||j===14?.92:.19
    c.lineWidth=r*(j===0?.014+.009*impact:.006)
    c.shadowColor=colors[j?1:0]
    c.shadowBlur=j===0||j===14?r*.06:0
    c.beginPath()
    for(let i=0;i<=256;i++) {
      const p=orbit.points[i]
      const amp=Math.min(1,sampleBand(levels,orbit.bands[j][i])*sensitivity)
      const ripple=.5+.28*(p.s5*c5+p.c5*s5)+.22*(p.c7*c7+p.s7*s7)
      const d=r*(1+(.04+.13*f)*ripple+(.29-.15*f)*amp+impact*(.125-.055*f))
      c.lineTo(p.x*d,p.y*d)
    }
    c.closePath()
    c.stroke()
  }
  c.restore()
}
