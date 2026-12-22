import test from 'node:test'
import assert from 'node:assert/strict'
import {createPeaks} from '../src/twin.js'

test('no idle peaks or repeated hits on sustained bass',()=>{
  const peaks=createPeaks()
  assert.equal(peaks(0,0).length,0)
  assert.equal(peaks(.1,.8).length,1)
  assert.equal(peaks(.3,.8).length,1)
  assert.equal(peaks(.5,.8).length,0)
  assert.equal(peaks(.7,.8).length,0)
})

test('new hits pop elsewhere while the old pair fades in place',()=>{
  const values=[0,.5,.25,.5]
  const peaks=createPeaks(()=>values.shift())
  const original=peaks(0,1)[0]
  const top=peaks(.033,.7)[0].power
  peaks(.14,.1)
  const [old,next]=peaks(.17,.95)
  assert.equal(old,original)
  assert.ok(old.power>0 && old.power<top)
  assert.deepEqual([old.first,old.second],[0,Math.PI])
  assert.deepEqual([next.first,next.second],[Math.PI/2,1.5*Math.PI])
  assert.equal(peaks(.17,.95).length,2)
  assert.equal(peaks(.4,.1).length,1)
  assert.equal(peaks(.1,0).length,0)
})

test('random hits cover every quadrant and stay separated',()=>{
  let seed=91
  const peaks=createPeaks(()=> (seed=seed*16807%2147483647)/2147483647)
  const sectors=new Set()
  for(let i=0;i<100;i++){
    const [p]=peaks(i*.5,1)
    sectors.add(Math.floor(2*p.first/Math.PI))
    assert.ok(Math.acos(Math.cos(p.first-p.second))>2*Math.PI/3)
    peaks(i*.5+.25,0)
  }
  assert.equal(sectors.size,4)
})
