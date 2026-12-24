const {sin,cos,exp}=Math
const tau=Math.PI*2
const clamp=x=>Math.max(0,Math.min(1,x))

export function supernova(c,v){
  const {age,clock,fx,dust,palette,bands,bass,density,stars,bloom,circle,r,px,py}=v
  stars(c,v)
  const fall=clamp(age/.24)
  const flight=Math.max(0,age-.24)
  const radius=(.18+.04*bass)*(1-.88*fall*exp(-flight*1.8))
  c.globalCompositeOperation='lighter'
  bloom(c,0,0,radius*4,palette[0],fx.glow*.55)
  bloom(c,0,0,radius*1.6,palette[1],.85)
  circle(c,radius,palette[2],0,.68)
  for(let k=0;k<36;k++){
    const a=k*tau/36+clock*.22
    const len=radius*(1.12+.9*bands[k%12]+fx.distortion*.46*sin(k*13+clock*3))
    c.beginPath()
    c.moveTo(radius*cos(a),radius*sin(a))
    c.quadraticCurveTo(len*cos(a+.3),len*sin(a+.3),radius*cos(a+.6),radius*sin(a+.6))
    c.strokeStyle=palette[k%3]
    c.globalAlpha=.51
    c.lineWidth=Math.max(1/r,.004)
    c.stroke()
  }
  // Project a spherical shell of ejecta. Its outer edge slows as it expands.
  const tail=exp(-flight*1.5)
  const burst=flight<3.6
  const reach=(.38+fx.gravity*2.4)*(burst?1-exp(-flight*1.8):.32+.05*sin(clock))
  c.rotate(clock*.17)
  for(let k=0;k<12;k++){
    c.globalAlpha=(burst?clamp(flight*9)*clamp(1-flight/3.6):.28)*(.57+.4*bands[k])
    c.lineWidth=Math.max(.86/r,.002+bands[k]*.003)
    c.strokeStyle=palette[k%3]
    c.beginPath()
    for(let i=k;i<density*dust.length;i+=12){
      const {a,z,q,s}=dust[i]
      const theta=a+fx.distortion*.3*sin(clock*2+z*10+a*4)
      const d=radius+reach*(.12+.88*q)*Math.sqrt(1-(z*2-1)**2)
      const x=d*(cos(theta)+px*.31*z),y=d*(sin(theta)+py*.31*z)
      const length=1.006+(.015+.42*s)*tail
      c.moveTo(x,y)
      c.lineTo(x*length,y*length)
    }
    c.stroke()
  }
}

export function ocean(c,v){
  const {clock,palette,bands,fx,bass,stars,px,py,r,bloom,circle,extent}=v
  const horizon=-.12+py*.1
  c.translate(0,horizon)
  c.save()
  c.beginPath()
  c.rect(-extent,-extent,2*extent,extent)
  c.clip()
  stars(c,v)
  c.translate(.4*px,-.1)
  const sun=.21+bass*.064
  bloom(c,0,0,sun*3,palette[0],.62*fx.glow)
  const disk=c.createLinearGradient(0,-sun,0,sun)
  disk.addColorStop(0,palette[2])
  disk.addColorStop(1,palette[0])
  circle(c,sun,disk,0,.95)
  c.restore()
  // Bound wave sampling to the visible water, including rotated cameras.
  const m=c.getTransform().inverse()
  const w=c.canvas.width,h=c.canvas.height
  const halfWidth=(Math.abs(m.a)*w+Math.abs(m.c)*h)/2
  const center=m.a*w/2+m.c*h/2+m.e
  const left=center-halfWidth-.04,right=center+halfWidth+.04
  const bottom=m.f+Math.max(0,m.b*w)+Math.max(0,m.d*h)
  const rows=v.mobile?54:r<170?40:88
  const scroll=clock*7-Math.floor(clock*7)
  const water=c.createLinearGradient(0,0,0,1.4)
  water.addColorStop(0,palette[1])
  water.addColorStop(.42,'#080d1a')
  water.addColorStop(1,'#020308')
  c.fillStyle=water
  c.globalAlpha=.64
  c.fillRect(left,0,right-left,Math.max(0,bottom))
  c.globalCompositeOperation='lighter'
  for(let j=0;j<rows;j++){
    const f=(j+scroll)/rows
    const depth=.005+f*f*extent*.65
    const step=(.014+.016*f)*Math.max(v.mobile?1.45:1,280/r)
    const phase=clock*2.3-depth*17
    const energy=bands[11-Math.floor(12*f)]
    const height=fx.gravity*(.018+.18*f)*(.23+energy+.33*bass)
    if(depth-2.2*height>bottom) continue
    const reflection=.10+.33*depth
    const offset=px*.4+.12*depth*sin(phase*3)
    const grad=c.createLinearGradient(offset-reflection,0,offset+reflection,0)
    grad.addColorStop(0,palette[1])
    grad.addColorStop(.21,palette[0])
    grad.addColorStop(.5,j%3?'white':palette[2])
    grad.addColorStop(.79,palette[0])
    grad.addColorStop(1,palette[1])
    c.strokeStyle=grad
    c.globalAlpha=(.22+.36*energy)*clamp(f*12)
    c.lineWidth=Math.max(.85/r,.002+f*.006)
    c.beginPath()
    for(let x=left;x<right;x+=step){
      const p=x/(depth+.38)
      const ripple=sin(phase*1.7+12*p)+.45*sin(26*p-phase*2.7)
      const y=depth+height*(.68*sin(p*4+phase)+fx.distortion*ripple*.52)
      c.lineTo(x,y)
    }
    c.stroke()
  }
}

// Bake a turbulent density map once. Overlapping translucent layers move
// at different depths, without sampling noise for every output pixel.
let cloud
function volume(dust){
  if(cloud) return cloud
  cloud=document.createElement('canvas')
  const n=320
  cloud.width=cloud.height=n
  const c=cloud.getContext('2d')
  const pixels=c.createImageData(n,n)
  const mix=(a,b,t)=>a+(b-a)*t*t*(3-2*t)
  const sample=(x,y)=>dust[(x+137*y)%dust.length].q
  function noise(x,y){
    const i=Math.floor(x),j=Math.floor(y)
    return mix(mix(sample(i,j),sample(i+1,j),x-i),mix(sample(i,j+1),sample(i+1,j+1),x-i),y-j)
  }
  for(let y=0,k=0;y<n;y++) for(let x=0;x<n;x++,k+=4){
    const u=x/n,w=y/n
    let d=0
    for(let i=1;i<=64;i*=2) d+=noise(u*i*4,w*i*4)/i**.68
    const edge=clamp(1-4*((u-.5)**2+(w-.5)**2))
    pixels.data[k]=pixels.data[k+1]=pixels.data[k+2]=255
    pixels.data[k+3]=255*edge**1.5*clamp((d-.62)*1.14)**2
  }
  c.putImageData(pixels,0,0)
  return cloud
}

const layers=new Map()
function tinted(color,dust){
  let layer=layers.get(color)
  if(layer) return layer
  const src=volume(dust)
  if(layers.size>=6){
    const key=layers.keys().next().value
    layer=layers.get(key)
    layers.delete(key)
  }else{
    layer=document.createElement('canvas')
    layer.width=layer.height=src.width
  }
  const c=layer.getContext('2d')
  c.globalCompositeOperation='copy'
  c.drawImage(src,0,0)
  c.globalCompositeOperation='source-in'
  c.fillStyle=color
  c.fillRect(0,0,src.width,src.height)
  layers.set(color,layer)
  return layer
}

export function nebula(c,v){
  const {palette,clock,fx,dust,bands,stars,bloom,bass,px,py}=v
  c.globalCompositeOperation='lighter'
  const textures=palette.map(color=>tinted(color,dust))
  for(let i=0;i<12;i++){
    const a=i*2.4+clock*(.05+.01*i)
    const spread=.36+fx.gravity*.72
    const x=cos(a)*spread+px*i*.043,y=sin(a*2)*spread*.56+py*i*.045
    const size=(1.25+.66*fx.gravity+.34*bands[i])*(1+.18*bass)
    c.save()
    c.translate(x,y)
    c.rotate(a+fx.distortion*sin(clock*.7+i)*1.8)
    c.globalAlpha=.31+.28*bands[i]
    c.drawImage(textures[i%3],-size*.67,-size*.44,size*1.34,size*.88)
    c.restore()
    if(!v.mobile || i%2===0) bloom(c,x,y,size*.42,palette[i%3],(v.mobile?.18:.09)*fx.glow)
  }
  stars(c,v)
  for(let i=0;i<42*v.density;i++){
    const {a,q,z}=dust[i]
    const x=(q-.5)*3.2+px*z*.22,y=(z-.5)*1.9+py*q*.22
    bloom(c,x,y,.012+.045*q,palette[i%3],(.38+.23*sin(a+clock))*fx.glow)
    bloom(c,x,y,.009,'white',.9)
  }
}
