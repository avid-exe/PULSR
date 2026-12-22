import test from 'node:test'
import assert from 'node:assert/strict'
import {createDrift} from '../src/twin.js'

test('ribbons travel around the full circle without jumping on kicks or seeks',()=>{
  const move=createDrift(()=>.7)
  let last=0
  for(let i=0;i<360;i++) {
    const {angle}=move(i/60,i%30===0?1:0)
    assert.ok(Math.abs(angle-last)<.09)
    last=angle
  }
  assert.ok(last>2*Math.PI)
  assert.equal(move(1,1).angle,last)
  assert.equal(move(1,0).angle,last)
  assert.equal(move(0,0).angle,last)
})

test('a new bass attack can reverse the orbit and change peak spacing',()=>{
  const values=[.8,.5,.5,.5,.1,.7,.95,.7]
  const move=createDrift(()=>values.shift())
  let before,after
  for(let i=1;i<=90;i++) {
    const state=move(i/60,i===46?1:0)
    if(i===45) before=state
    if(i===90) after=state
  }
  assert.ok(after.angle<before.angle)
  assert.ok(after.spread>before.spread)
})
