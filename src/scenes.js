import {accents,defaults} from './effects.js'
import {paint} from './ring.js'
import {twinPeaks} from './twin.js'

export const styles=['Orbit','Waveform','Spectrum','Particles','Twin Peaks']
export function scene(c,bands,colors,gain,t,cover,style='Orbit',size=1,samples,impact=0,fx=defaults) {
  const {width:w,height:h}=c.canvas
  c.clearRect(0,0,w,h)
  c.save()
  c.translate(w/2,h/2)
  const zoom=size*(1+.04*fx.punch*impact**3)
  c.scale(zoom,zoom)
  accents(c,t,impact,colors,fx)
  const width=Math.min(w*.89,h*2.4)
  const amp=i=>Math.min(1,gain*bands[i])
  const gradient=c.createLinearGradient(-width/2,0,width/2,0)
  colors.forEach((color,i)=>gradient.addColorStop(i/2,color))
  c.fillStyle=c.strokeStyle=gradient
  if(style==='Twin Peaks') {
    twinPeaks(c,amp,t,colors,cover,impact,fx)
  } else if(style==='Spectrum') {
    for(let i=0;i<48;i++) {
      const bin=i*11/47
      const a=Math.floor(bin),f=bin-a
      const height=h*(.015+(.78+.16*impact*(1-i/48))*((1-f)*amp(a)+f*amp(Math.min(11,a+1))))
      c.beginPath()
      c.roundRect((i-24)*width/48,-height/2,width/64,height,width/128)
      c.fill()
    }
  } else if(style==='Particles') {
    const r=Math.min(w,h)*.26
    for(let i=0;i<850;i++){
      const a=i*2.39996+t*(.07+.012*(i%9))
      const band=Math.floor(i*12/850)
      const power=amp(band)
      const d=r*(.38+band*.058+power*(.1+.72*(i%23)/23)+impact*.55*(1-band/11))
      c.globalAlpha=.24+.7*power
      c.fillStyle=colors[band%3]
      c.beginPath()
      c.arc(d*Math.cos(a),d*Math.sin(a),Math.max(.8,r*(.004+.016*power)),0,Math.PI*2)
      c.fill()
    }
  } else if(style==='Waveform') {
    c.lineWidth=Math.max(1.5,w/800)
    c.beginPath()
    for(let i=0;i<512;i++){
      const x=i/511
      const value=samples ? samples[i] : Math.sin(x*60+t)*bands[Math.floor(x*11.99)]
      c.lineTo((x-.5)*width,Math.max(-1,Math.min(1,value*gain*(1+impact*.85)))*h*.44)
    }
    c.stroke()
  } else {
    c.translate(-w/2,-h/2)
    paint(c,bands,colors,gain,t,cover,impact)
  }
  c.restore()
}

export function backdrop(c,image) {
  const {width:w,height:h}=c.canvas
  const s=Math.max(w/image.width,h/image.height)*1.2
  c.save()
  c.globalAlpha=.36
  c.filter='blur(24px)'
  c.drawImage(image,(w-image.width*s)/2,(h-image.height*s)/2,image.width*s,image.height*s)
  c.restore()
}
