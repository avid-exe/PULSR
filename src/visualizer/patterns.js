function palette(c,w,colors){
  const ink=c.createLinearGradient(-w/2,0,w/2,0)
  colors.forEach((color,i)=>ink.addColorStop(i/2,color))
  return ink
}

// Sweep translucent ribbons between neighbouring curves. Varying their
// separation concentrates the highlights at the creases.
function silk(c,w,h,colors,levels,gain,push,time,settings){
  const {folds,opacity}=settings
  const flow=time
  const high=Math.min(1,gain*(levels[8]+levels[10])*.5)
  const ink=palette(c,w,colors)
  c.fillStyle=ink
  c.strokeStyle=ink
  const depth=h*(.24+.085*push)
  const steps=36
  for(let i=0;i<folds;i++){
    const angle=i*2.4+flow
    const base=h*((i+.5)/folds-.5)*.84
    const left=base+depth*Math.sin(angle)
    const right=base+depth*Math.cos(angle*.73+flow*.29)
    const crest=base-depth*(1.15+.45*Math.sin(angle*.82))
    const dip=base+depth*(1.25+.48*Math.cos(angle))
    const width=h*(.105+.14/folds+.035*high)
    const x=w*(.16+.16*Math.cos(angle*.64))
    const bend=Math.sin(angle+.5)
    let a=left-width,b=crest+width*bend,d=dip-width,e=right+width*bend
    for(let n=1;n<=steps;n++){
      const u=n/steps,t=u*2-1
      const nextA=left+width*t,nextB=crest-width*t*bend
      const nextD=dip+width*t,nextE=right-width*t*bend
      c.beginPath()
      c.moveTo(-w*.52,a)
      c.bezierCurveTo(-x,b,x,d,w*.52,e)
      c.lineTo(w*.52,nextE)
      c.bezierCurveTo(x,nextD,-x,nextB,-w*.52,nextA)
      c.closePath()
      const sheen=Math.exp(-((t-.34)**2)*36)
      c.globalAlpha=opacity*(.55+.25*push+.2*high)*(1-t*t)*(.32+.68*sheen)
      c.fill()
      c.lineWidth=.75
      c.globalAlpha*=.55
      c.stroke()
      a=nextA;b=nextB;d=nextD;e=nextE
    }
  }
}

// Trace level sets of a slowly changing height field. Only test levels that
// actually cross a cell. The two rows and four edge crossings are reused.
function terrain(){
  const rowA=new Float32Array(145),rowB=new Float32Array(145)
  const px=new Float32Array(4),py=new Float32Array(4)
  return (c,w,h,colors,levels,gain,push,t,{spacing,opacity})=>{
    const unit=Math.min(w,h)
    const step=Math.max(unit/68,Math.max(w,h)/144)
    const cols=Math.ceil(w/step),rows=Math.ceil(h/step)
    const ridge=.17+.055*Math.min(1,gain*levels[6])
    const scale=(4.8+.65*push)/spacing
    let prev=rowA,row=rowB
    c.strokeStyle=palette(c,w,colors)
    c.globalAlpha=Math.min(1,opacity*(1+.45*push))
    c.lineWidth=Math.max(.85,unit/850)
    c.beginPath()
    for(let j=0;j<=rows;j++){
      const y=(j*step-h/2)/unit
      const twist=.85*Math.sin(y*6+t)
      for(let i=0;i<=cols;i++){
        const x=(i*step-w/2)/unit
        row[i]=scale*(.72*Math.sin(x*5+twist+t*.6)+.64*Math.cos(y*7-x*2-t*.5)
          +.36*Math.sin(9*x+6*y-t)+ridge*Math.cos(14*y-11*x+twist+t*.83))
        if(!i || !j) continue
        const a=prev[i-1],b=prev[i],d=row[i],e=row[i-1]
        const max=Math.max(a,b,d,e)
        for(let z=Math.floor(Math.min(a,b,d,e))+1;z<=max;z++){
          let n=0
          if((a<z)!==(b<z)){px[n]=(z-a)/(b-a);py[n++]=0}
          if((b<z)!==(d<z)){px[n]=1;py[n++]=(z-b)/(d-b)}
          if((e<z)!==(d<z)){px[n]=(z-e)/(d-e);py[n++]=1}
          if((a<z)!==(e<z)){px[n]=0;py[n++]=(z-a)/(e-a)}
          const x0=(i-1)*step-w/2,y0=(j-1)*step-h/2
          for(let k=0;k<n;k+=2){
            c.moveTo(x0+step*px[k],y0+step*py[k])
            c.lineTo(x0+step*px[k+1],y0+step*py[k+1])
          }
        }
      }
      const swap=prev;prev=row;row=swap
    }
    c.stroke()
  }
}

// Cache the lattice and phase offsets. Group equal radii into eight fills.
function matrix(){
  let lastW,lastH,lastGap
  const points=[],buckets=Array.from({length:8},()=>[])
  return (c,w,h,colors,levels,gain,push,time,{spacing,size,opacity})=>{
    const gap=Math.max(Math.sqrt(w*h/1800),14,Math.min(w,h)/32)*spacing
    if(w!==lastW || h!==lastH || gap!==lastGap){
      lastW=w;lastH=h;lastGap=gap
      points.length=0
      const nx=Math.floor(w/(2*gap)),ny=Math.floor(h/(2*gap))
      for(let j=-ny;j<=ny;j++) for(let i=-nx;i<=nx;i++){
        const phase=Math.hypot(i,j)*.58+Math.sin(j*.33)
        points.push({x:i*gap,y:j*gap,phase,band:Math.abs(i+j*2)%12})
      }
    }
    for(const group of buckets) group.length=0
    for(const p of points){
      const energy=Math.min(1,levels[p.band]*gain)
      const wave=.5+.5*Math.cos(p.phase-time*3)
      const light=.25*push+energy*(.22+.53*wave)
      buckets[Math.round(light*7)].push(p)
    }
    c.fillStyle=palette(c,w,colors)
    for(let i=0;i<buckets.length;i++){
      if(!buckets[i].length) continue
      const r=Math.min(gap*.4,Math.max(1.3,Math.min(w,h)/390)*size*(1+i*.16))
      c.globalAlpha=Math.min(1,opacity*(.65+i*.23))
      c.beginPath()
      for(const p of buckets[i]){
        c.moveTo(p.x+r,p.y)
        c.arc(p.x,p.y,r,0,Math.PI*2)
      }
      c.fill()
    }
  }
}

export function createPatterns(){
  return {'Liquid silk':silk,Topography:terrain(),'Dot matrix':matrix()}
}
