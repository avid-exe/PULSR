import test from 'node:test'
import assert from 'node:assert/strict'
import {camera} from '../src/visualizer/camera.js'

test('camera presets are bounded, deterministic and fall back to a still shot',()=>{
  const still={x:0,y:0,scale:1,angle:0}
  assert.deepEqual(camera('Still',23,1),still)
  assert.deepEqual(camera(undefined,0,0),still)
  for(const name of ['Dolly','Roll','Drift']){
    const shot=camera(name,1,1)
    assert.notDeepEqual(shot,still)
    assert.deepEqual(shot,camera(name,1,1))
    for(let t=0;t<16;t+=.1){
      const {scale,x,y,angle}=camera(name,t,1)
      assert.ok(scale>.75 && scale<1.1 && Math.abs(x)<.05 && Math.abs(y)<.05 && Math.abs(angle)<.3)
    }
  }
})
