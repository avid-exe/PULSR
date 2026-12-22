import test from 'node:test'
import assert from 'node:assert/strict'
import {createDrift,createPeaks} from '../src/twin.js'

test('both bass peaks stay across the ring while their separation changes',()=>{
  let seed=91
  const peaks=createPeaks(()=> (seed=seed*16807%2147483647)/2147483647)
  const gaps=[]
  for(let frame=0;frame<3600;frame++){
    const [a,b]=peaks(frame/60,frame%26===0?1:0)
    const gap=Math.acos(Math.cos(a-b))
    assert.ok(gap>2*Math.PI/3)
    gaps.push(gap)
  }
  assert.ok(Math.max(...gaps)-Math.min(...gaps)>.4)
})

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
