import test from 'node:test'
import assert from 'node:assert/strict'
import {settings,defaults} from '../src/effects.js'
import {createPeaks} from '../src/twin.js'

test('effects accept zero, bound shared values and ignore unknown keys',()=>{
  assert.deepEqual(settings({glow:9,punch:-2,particles:0,peaks:42,extra:'x'}),
    {...defaults,glow:1,punch:0,particles:0})
})
test('fixed peak counts keep the selected count across soft and hard hits',()=>{
  for(const n of [2,3,4]){
    const peaks=createPeaks()
    for(const kick of [.23,1]) assert.equal(peaks(kick,kick,()=>kick,n)[0].angles.length,n)
  }
})
