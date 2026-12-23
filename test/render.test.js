import test from 'node:test'
import assert from 'node:assert/strict'
import {backdrop,releaseBackdrop} from '../src/visualizer/scenes.js'
import {bandPosition,sampleBand} from '../src/audio/spectrum.js'

test('cached Orbit positions match the original interpolation on all 15 paths',()=>{
  const bands=Float32Array.from({length:12},(_,i)=>Math.sin(i)**2)
  for(let line=0;line<15;line++){
    for(let i=0;i<=256;i++){
      const a=i*2*Math.PI/256+.22*(line/14)
      const index=Math.abs(Math.atan2(Math.cos(a),Math.sin(a)))*11/Math.PI
      const lo=Math.floor(index)
      const blend=.5-.5*Math.cos(Math.PI*(index-lo))
      const expected=bands[lo]*(1-blend)+bands[Math.min(11,lo+1)]*blend
      assert.ok(Math.abs(sampleBand(bands,bandPosition(a))-expected)<1e-12)
    }
  }
})

test('blurred covers are reused until the cover or size changes or the export ends',t=>{
  let filters=0
  const frame={canvas:{width:320,height:200},drawImage(){}}
  const cover={width:100,height:100}
  globalThis.document={createElement(){
    const layer={getContext:()=>({canvas:layer,save(){},restore(){},drawImage(){filters++}})}
    return layer
  }}
  t.after(()=>delete globalThis.document)
  backdrop(frame,cover)
  backdrop(frame,cover)
  assert.equal(filters,1)
  frame.canvas.width=480
  backdrop(frame,cover)
  assert.equal(filters,2)
  const next={...cover}
  backdrop(frame,next)
  assert.equal(filters,3)
  releaseBackdrop(frame)
  backdrop(frame,next)
  assert.equal(filters,4)
})
