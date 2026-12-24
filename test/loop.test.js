import test from 'node:test'
import assert from 'node:assert/strict'
import {captureSeconds,loopFrames} from '../src/export/loop.js'

test('Canvas wraps to the next frame after its opening dissolve',async t=>{
  const released=[],drawn=[],times=[]
  let frame
  globalThis.createImageBitmap=async()=>({index:frame,close(){released.push(this.index)}})
  t.after(()=>delete globalThis.createImageBitmap)
  const c={save(){},restore(){},drawImage(image){drawn.push([image.index,this.globalAlpha])}}
  const count=captureSeconds*30
  const loop=loopFrames(30,count)
  for(frame=0;frame<count;frame++){
    const time=await loop.frame(c,frame)
    if(time!==null) times.push(time)
  }
  loop.release()
  assert.equal(times.length,180)
  assert.equal(times[0],0)
  assert.equal(times.at(-1),179/30)
  assert.deepEqual(drawn.at(-1),[11,1])
  assert.deepEqual(released,Array.from({length:12},(_,i)=>i))
  const cancelled=loopFrames(30,count)
  await cancelled.frame(c,0)
  cancelled.release()
  assert.equal(released.length,13)
})
