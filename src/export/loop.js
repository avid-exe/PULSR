// Save the first 0.4 s, dissolve the last 0.4 s into it, then wrap to
// the frame immediately after the dissolve. No duplicated endpoints.
export const overlapSeconds=.4
export const captureSeconds=6+overlapSeconds

export function loopFrames(fps,count){
  const overlap=Math.round(overlapSeconds*fps)
  const head=[]
  return {
    async frame(c,i){
      if(i<overlap){
        head.push(await createImageBitmap(c.canvas))
        return null
      }
      const index=i-count+overlap
      if(index>=0){
        c.save()
        c.globalAlpha=(index+1)/overlap
        c.drawImage(head[index],0,0)
        c.restore()
        head[index].close()
        head[index]=null
      }
      return (i-overlap)/fps
    },
    release(){
      for(const frame of head) frame?.close()
      head.length=0
    }
  }
}
