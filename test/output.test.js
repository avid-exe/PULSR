import test from 'node:test'
import assert from 'node:assert/strict'
import {clipTime} from '../src/output.js'

test('recording times accept a playhead fallback, seconds and fractional timestamps',()=>{
  assert.equal(clipTime('',23),23)
  assert.equal(clipTime(' ',null),null)
  assert.equal(clipTime('01:05.25'),65.25)
  assert.equal(clipTime('65.25'),65.25)
  assert.equal(clipTime('0:00'),0)
  for(const bad of ['1:60','-1','3:','abc']) assert.ok(Number.isNaN(clipTime(bad)))
})
