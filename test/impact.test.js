import test from 'node:test'
import assert from 'node:assert/strict'
import {createImpact} from '../src/audio/spectrum.js'

test('a held bass note settles while a second band can still trigger a kick',()=>{
  const hit=createImpact()
  assert.equal(hit([0,0,0,1,1],.016),0)
  assert.equal(hit([1,0,0],.016),1)
  assert.ok(hit([1,0,0],.4)<.31)
  assert.ok(hit([1,.9,0],.016)>.95)
  assert.ok(hit([0,0,0],.5)<.01)
})
