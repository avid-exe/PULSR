// Rank common hues, then favour distinct accents over neighbouring shades.
export function paletteFromPixels(pixels) {
  const buckets = new Map()
  for(let i=0;i<pixels.length;i+=4) {
    if(pixels[i+3]<128) continue
    const [r,g,b]=pixels.subarray(i,i+3)
    const key=(r>>5)*64+(g>>5)*8+(b>>5)
    const bucket=buckets.get(key) || [0,0,0,0]
    bucket[0]+=r
    bucket[1]+=g
    bucket[2]+=b
    bucket[3]++
    buckets.set(key,bucket)
  }
  const choices=Array.from(buckets.values(),([r,g,b,count])=>{
    const rgb=[r/count,g/count,b/count]
    const chroma=Math.max(...rgb)-Math.min(...rgb)
    const weight=Math.sqrt(count)*(.12+chroma/100)*(.35+Math.max(...rgb)/255)
    return {rgb,weight}
  })
  if(!choices.length) return null
  const selected=[]
  for(let i=0;i<3;i++) {
    let best,score=-1
    for(const {rgb,weight} of choices) {
      const distance=Math.min(255,...selected.map(c=>Math.hypot(...rgb.map((v,j)=>v-c[j]))))
      if(weight*distance>score) {
        score=weight*distance
        best=rgb
      }
    }
    selected.push(best)
  }
  return selected.map((rgb,i)=>{
    // Lift dark colours for the thin spectrum lines, preserving hue.
    const peak=Math.max(...rgb)
    const target=[255,184,243][i]
    const lift=[.23,.03,.12][i]
    return '#'+rgb.map(v=>{
      const value=peak>12 ? target*v/peak : target
      return Math.round(value+(255-value)*lift).toString(16).padStart(2,'0')
    }).join('')
  })
}

export async function artwork(blob) {
  const image=await createImageBitmap(blob)
  const side=Math.min(image.width,image.height)
  const cover=document.createElement('canvas')
  cover.width=cover.height=Math.min(side,768)
  const ctx=cover.getContext('2d')
  ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,cover.width,cover.height)
  image.close()
  const sample=document.createElement('canvas')
  sample.width=sample.height=48
  const small=sample.getContext('2d')
  small.drawImage(cover,0,0,48,48)
  const palette=paletteFromPixels(small.getImageData(0,0,48,48).data)
  if(palette) return {cover,palette,thumbnail:sample.toDataURL()}
}
