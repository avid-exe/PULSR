import test from 'node:test'
import assert from 'node:assert/strict'
import {createMeter,contour} from '../src/audio/spectrum.js'

test('each frequency region responds independently and fades to silence',()=>{
  for (const [i,hz] of [43,86,130,215,350,600,900,1500,2250,4000,6000,10000].entries()) {
    const meter = createMeter(44100,2048)
    const db = new Float32Array(1024).fill(-Infinity)
    db[Math.round(hz*2048/44100)]=-20
    const levels = meter(db)
    assert.ok(levels[i]>.99)
    assert.equal(levels.filter(x=>x>0).length,1)
    assert.ok(meter(db.fill(-Infinity),1)[i]<.001)
  }
})
test('bass at the bottom, highs at the top, sides mirrored',()=>{
  const levels = Array.from({length:12},(_,i)=>i)
  assert.equal(contour(levels,Math.PI/2),0)
  assert.equal(contour(levels,-Math.PI/2),11)
  assert.equal(contour(levels,0),contour(levels,Math.PI))
})
