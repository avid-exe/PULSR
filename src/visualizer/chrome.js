// A bounded height field keeps the cost independent of the export resolution.
// The surface normals reflect stripes of light and the current palette.
const buffers=new WeakMap()
function buffer(n){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=n
  const ctx=canvas.getContext('2d')
  return {canvas,ctx,image:ctx.createImageData(n,n),height:new Float32Array(n*n)}
}
export function chrome(c,r,t,colors,amp,impact,{x:px=0,y:py=0,power=0,seed=0}={}){
  const n=Math.min(480,Math.max(128,Math.ceil(r*1.4)))
  let state=buffers.get(c)
  if(!state || state.canvas.width!==n) buffers.set(c,state=buffer(n))
  const {canvas,ctx,image,height}=state
  const bass=(amp(0)+amp(1)+amp(2))/3
  const size=.6+.085*bass+.06*impact
  const wobble=.075+.088*bass+.055*impact
  const stride=2/n
  const turn=t*.72+seed+.31*Math.sin(t*.39+seed)
  const co=Math.cos(turn),si=Math.sin(turn)
  const u=Math.sin(t*1.6+seed),v=Math.cos(t*1.25-seed)
  const focusX=px*.77,focusY=py*.77
  const wave=5.7+Math.sin(seed+t*.46)
  const wobbleY=5.2+Math.cos(seed*2-t*.31)
  const tint=colors.map(col=>[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)))
  const pixels=image.data
  for(let j=0;j<n;j++){
    const y=j*stride-1
    const dy=(y-focusY)**2
    for(let i=0;i<n;i++){
      const x=i*stride-1,a=x*co-y*si,b=x*si+y*co
      const d=dy+(x-focusX)**2
      const pull=power ? power*(.42/(1+12*d)-.08/(1+2*d)) : 0
      const z=size*size-x*x-y*y+pull+wobble*(Math.sin(wave*a+u)*Math.cos(wobbleY*b+v)
        +.55*Math.sin(8*b+t*2)*Math.cos(3*a-t))
      height[j*n+i]=z>0?Math.sqrt(z):0
    }
  }
  for(let p=n;p<n*n-n;p++){
    const o=p*4
    if(!height[p]){pixels[o+3]=0;continue}
    const dx=(height[p-1]-height[p+1])/(stride*2)
    const dy=(height[p-n]-height[p+n])/(stride*2)
    const f=2/(1+dx*dx+dy*dy)
    const y=dy*f,x=dx*f
    const a=y+.26*x+.14*Math.sin(6*x+t+seed)+power*(.26*px-.32*py)
    const strip=Math.max(0,1-Math.abs(a+.42)*4)
    const shine=strip**2+Math.max(0,1-Math.abs(a-.64)*18)
    const shade=.035+.54*Math.max(0,-a)+.24*Math.max(0,1-Math.abs(a-.27)*3)
    const edge=Math.max(0,1-f)**3
    const color=tint[a<-.35?0:a<.2?1:2]
    for(let k=0;k<3;k++) pixels[o+k]=255*(shine+edge*.75)+shade*(100+color[k]*.85)+color[k]*edge
    pixels[o+3]=Math.min(255,height[p]*2800)
  }
  ctx.putImageData(image,0,0)
  c.drawImage(canvas,-r,-r,r*2,r*2)
}
