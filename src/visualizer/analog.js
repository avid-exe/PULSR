import {label} from './ring.js'

const tau=2*Math.PI
function circle(c,x,y,r,fill){
  c.beginPath()
  c.arc(x,y,r,0,tau)
  c.fillStyle=fill
  c.fill()
}
function rect(c,x,y,w,h,r,color){
  c.fillStyle=color
  c.beginPath()
  c.roundRect(x,y,w,h,r)
  c.fill()
}
function metal(c,angle,x=0,y=0){
  const g=c.createConicGradient(angle,x,y)
  const stops=['#121316','#555965','#f8faff','#5a6070','#17191d','#a3a6ab','#121316']
  stops.forEach((color,i)=>g.addColorStop(i/6,color))
  return g
}

export function vinyl(c,r,t,colors,cover,amp,{x=0,y=0,power=0,seed=0}={}){
  const tilt=x*power, pitch=y*power
  const drift=.04*Math.sin(t*.63+seed)*Math.sin(t*.29)
  const spin=t*tau*33.333/60
  c.scale(r/500,r/500)
  c.rotate(-.18+drift+tilt*.32)
  c.transform(1,tilt*.09,0,1,0,0)
  c.scale(1,.79+.045*Math.sin(.75*t+seed)-.19*pitch)
  for(let i=28;i>=0;i-=4) circle(c,0,i,481,i===20?colors[0]:'#191a22')
  circle(c,0,0,480,metal(c,.45+.12*Math.sin(spin+seed)+tilt*1.1+.65*pitch+.24*power))
  circle(c,0,0,475,'#04050bba')
  if(power){
    const light=c.createRadialGradient(tilt*380,pitch*380,0,tilt*380,pitch*380,340)
    light.addColorStop(0,'rgba(255,255,255,'+.36*power+')')
    light.addColorStop(1,'#ffffff00')
    circle(c,0,0,473,light)
  }
  c.lineWidth=1.8
  for(let i=201;i<470;i+=4){
    c.strokeStyle=i%32===9?'#000000bf':'#00000066'
    c.beginPath()
    c.arc(0,0,i,0,tau)
    c.stroke()
  }
  for(let i=0;i<96;i++){
    const a=tau*i/96+spin
    const length=6+amp(i%12)*17
    c.strokeStyle=i%4?colors[0]:'#ffffff'
    c.beginPath()
    c.moveTo(443*Math.cos(a),443*Math.sin(a))
    c.lineTo((443+length)*Math.cos(a),(443+length)*Math.sin(a))
    c.stroke()
  }
  c.rotate(spin)
  circle(c,0,0,193,colors[0])
  label(c,184,colors,cover)
  circle(c,0,0,19,metal(c,-spin))
  circle(c,0,0,10,'#080809')
}

const transforms=new WeakMap()
export function mapTapeKeys(c,project){transforms.set(c,project)}
export function tapeKey(c,x,y){
  const transform=transforms.get(c)
  if(!transform) return
  const p=transform.transformPoint({x,y})
  if(Math.abs(p.x)<=290 && p.y>=188 && p.y<=290) return Math.round(p.x/116)
}

export function cassette(c,r,t,colors,amp,active=0,faceOnly=false){
  c.scale(r/510,r/510)
  transforms.set(c,c.getTransform().inverse())
  const body=c.createLinearGradient(0,-310,0,310)
  ;['#666870','#24252a','#0e0f12','#393a40','#0a0a0a'].forEach((v,i)=>body.addColorStop(i/4,v))
  rect(c,-480,-303,960,617,38,'#09090b')
  rect(c,-478,-308,956,608,38,body)
  rect(c,-439,-270,878,433,21,'#efece1')
  rect(c,-421,-152,842,285,15,colors[0])
  for(let i=0;i<3;i++) rect(c,-421,-140+i*18,842,10,0,colors[i])
  c.fillStyle='#151519'
  c.font='italic 900 61px Arial, sans-serif'
  c.textAlign='left'
  c.fillText('PULSR',-390,-184)
  c.font='bold 40px monospace'
  c.fillText('A   C·90',182,-187)
  rect(c,-386,-80,772,196,98,'#15161a')
  rect(c,-153,-44,306,124,9,'#37383d')
  for(let i=0;i<12;i++){
    const h=7+88*amp(i)
    rect(c,-136+i*23,65-h,18,h,2,colors[Math.floor(i/4)])
  }
  for(const side of [-1,1]){
    const x=side*280
    circle(c,x,18,89,'#050506')
    if(!faceOnly){
      circle(c,x,18,70,metal(c,t,x,18))
      circle(c,x,18,56,'#141419')
      c.save()
      c.translate(x,18)
      c.rotate(t*(side===1?2.1:2.5))
      for(let i=0;i<6;i++){
        rect(c,-9,-60,18,23,2,'#efeee6')
        c.rotate(tau/6)
      }
      c.restore()
    }
    for(const y of [-282,271]){
      circle(c,side*449,y,14,metal(c,0,side*449,y))
      rect(c,side*449-9,y-2,18,4,2,'#111')
    }
  }
  if(faceOnly)return
  for(let i=-2;i<=2;i++){
    const down=i===active?9:0
    rect(c,i*116-54,196,108,83,8,'#08090b')
    rect(c,i*116-52,199+down,104,65,6,i===active?colors[0]:'#46484d')
    c.fillStyle=i===active?'#141419':'#efeee6'
    c.font='bold 28px sans-serif'
    c.textAlign='center'
    c.fillText(['◀◀','Ⅱ','▶','■','▶▶'][i+2],116*i,242+down)
  }
}
