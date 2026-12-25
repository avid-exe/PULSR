const {sin,cos,floor}=Math
const fract=x=>x-floor(x)
const hash=n=>fract(sin(n*17.17+3)*8973.13)

// Two rows of towers on each side of the avenue. A block keeps its
// windows, height and band as it passes the camera and recedes behind it.
export function city(c,r,t,palette,amp,rhythm,fx,mobile){
  const {x=0,y=0,power=0}=fx.hover||{}
  const clock=t*fx.travelSpeed*1.6+(fx.timeOffset??0)
  const bass=(amp(0)+amp(1)+amp(2))/3
  const travel=clock*3
  const street=.84+.85*fx.distortion
  const pan=.34*x*power+.28*fx.drift*sin(clock*.74)
  const lift=.68+.23*y*power+.17*fx.drift*cos(clock*.61)
  const horizon=-.08+.07*fx.drift*sin(clock*.32)
  c.scale(r,r)
  c.translate(-pan*.23,horizon)
  c.rotate(-pan*.1)
  const haze=c.createRadialGradient(0,0,0,0,0,1.6)
  haze.addColorStop(0,palette[2])
  haze.addColorStop(.4,palette[1])
  haze.addColorStop(1,'transparent')
  c.fillStyle=haze
  c.globalAlpha=.12+fx.glow*(.53+.13*bass)
  c.fillRect(-1.6,-1.6,3.2,3.2)
  function line(x,y,u,v,width,color,alpha){
    c.globalAlpha=alpha
    c.strokeStyle=color
    c.lineWidth=width
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(u,v)
    c.stroke()
  }
  c.fillStyle='#040612'
  c.globalAlpha=.9
  c.fillRect(-10,0,20,10)
  for(let j=-4;j<=4;j++){
    const lane=(street*j/4-pan)/lift
    line(0,0,10*lane,10,.004,palette[0],j%4===0?.88:.18)
  }
  const count=mobile?16:24
  for(let row=count;row>=0;row--){
    const z=row+1.03-fract(travel)
    const id=floor(travel)+row
    const fade=Math.min(1,(count-row)/6)
    for(const side of [-1,1]) for(let layer=1;layer>=0;layer--){
      const key=4*id+layer+(side===1?2:0)
      const level=amp(Math.abs(key)%12)
      const h=(1.2+hash(key)*4+layer*3.5)*(.43+fx.gravity)*(.76+.34*level)
      const near=1.34/z,far=1.34/(z+.79)
      const start=side*(street+layer*1.06)-pan
      const a=start*near,b=start*far,d=(start+side*.93)*near
      const top=lift-h
      const color=palette[Math.abs(key)%3]
      c.globalAlpha=fade
      c.fillStyle=layer?'#0b0c1c':'#080a14'
      c.fillRect(a,top*near,d-a,h*near)
      c.beginPath()
      c.moveTo(a,top*near);c.lineTo(b,top*far)
      c.lineTo(b,lift*far);c.lineTo(a,lift*near);c.closePath()
      c.fill()
      c.fillStyle=color
      c.globalAlpha=fade*(.055+.12*level)
      c.fill()
      const edge=Math.max(.65/r,.009*near)
      line(a,top*near,b,top*far,edge,color,fade*.8)
      line(a,top*near,d,top*near,edge,color,fade*.6)
      line(a,top*near,a,lift*near,edge,color,fade*(.32+.6*level))
      if(!layer){
        line(a,lift*near,b,lift*far,edge*5,color,fade*fx.glow*.21)
        line(a,lift*near,b,lift*far,edge,color,fade)
      }
      const floors=Math.min(mobile?14:24,floor(h/.16),floor(h*near*r/3))
      c.fillStyle=color
      for(let j=1;j<floors;j++){
        const light=hash(key*79+j)
        if(light>.29+.64*level) continue
        const y=top+h*j/floors
        c.globalAlpha=fade*(.22+.62*light+.14*bass)
        const cols=near*r>45?5:2
        const cell=(d-a)/cols
        for(let k=0;k<cols;k++){
          if((k+key+j)%4) c.fillRect(a+cell*(k+.18),y*near,cell*.54,edge*2.4)
        }
      }
    }
  }
  // Coloured traffic, with a longer exposure on kicks.
  for(let i=0;i<fx.particles*(mobile?80:150);i++){
    const side=i%2?1:-1
    const z=fract(hash(i)-side*clock*.17)*15+.23
    const x=side*street*(.18+hash(i+30)*.62)-pan
    const end=z+.17+rhythm.pulse*.38
    line(x/z,lift/z,x/end,lift/end,Math.max(1/r,.019/z),palette[i%3],.88)
  }
}
