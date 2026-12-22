import {label} from './ring.js'

const tau=Math.PI*2
const bell=x=>Math.exp(-x*x)

// A pair of continuous ribbons mirrored across the vertical axis.
// Low attacks stretch the tips, mids bend them and highs ripple the rim.
export function twinPeaks(c,amp,t,colors,cover,impact) {
  const {width,height}=c.canvas
  const r=Math.min(width*.248,height*.238)
  const low=.48*amp(0)+.36*amp(1)+.16*amp(2)
  const mid=(amp(3)+amp(4)+amp(5)+amp(6))*.25
  const high=(amp(8)+amp(9)+amp(10)+amp(11))*.25
  const kick=impact*(.72+.28*low)
  c.save()
  c.translate(0,.22*r)
  c.scale(r,r)
  const ink=c.createLinearGradient(-1,-1.4,1,1)
  ink.addColorStop(0,colors[0])
  ink.addColorStop(.5,colors[1])
  ink.addColorStop(1,colors[2])
  c.fillStyle=ink
  for(let i=0;i<96;i++){
    const phase=i*.618034+t*(.025+.008*(i%5))
    const y=(phase%1-.5)*4.4
    const x=((i*.75487766)%1-.5)*5.6-y*.38
    c.globalAlpha=(.15+.65*high)*Math.max(0,1-(y/2.2)**4)
    c.beginPath()
    c.ellipse(x,y,.006,.012+.025*high,.4,0,tau)
    c.fill()
  }
  c.globalAlpha=1
  const core=.94+.06*kick
  for(let layer=0;layer<2;layer++){
    const tip=.57+.12*mid-.075*kick+.034*layer
    const height=.42+.32*low+.55*kick
    c.beginPath()
    for(let edge=0;edge<2;edge++){
      for(let i=0;i<=384;i++){
        const angle=(edge?384-i:i)*tau/384
        const a=Math.min(angle,tau-angle)
        const peak=bell((a-tip)/(.29+.045*mid))
        const side=bell((a-1.87-.17*mid)/.28)
        const wave=high*(.022+.016*Math.cos(17*a-5*t))
        const spread=.023+.065*peak+.045*mid
        const radius=core+peak*height+side*(.38*mid+.16*kick)+wave
          -(layer*1.32+edge)*spread
        c.lineTo(radius*Math.sin(angle),-radius*Math.cos(angle))
      }
      c.closePath()
    }
    c.fillStyle=ink
    c.globalAlpha=layer?.78:1
    c.fill('evenodd')
  }
  c.globalAlpha=1
  c.fillStyle='#08090e'
  c.beginPath()
  c.arc(0,0,core,0,tau)
  c.fill()
  label(c,core*.94,colors,cover)
  c.strokeStyle=ink
  c.lineWidth=.022+.012*kick
  for(const d of [core,core-.045]){
    c.beginPath()
    c.arc(0,0,d,0,tau)
    c.stroke()
  }
  c.rotate(t*.32)
  c.strokeStyle='#ffffff'
  for(let i=0;i<3;i++){
    c.beginPath()
    c.arc(0,0,core-.022,i*tau/3,i*tau/3+.12+.35*amp(i+3))
    c.stroke()
  }
  c.restore()
}
