import test from 'node:test'
import assert from 'node:assert/strict'
import {interpolate} from '../src/export/interpolate.js'

test('output frames interpolate between irregular preview samples without moving peaks',()=>{
  const point=x=>({frame:[Float32Array.of(x),null,1,x,null,'Twin Peaks',1,null,x],
    phase:2*x,rhythm:{hits:[{start:x}],pulse:x},bursts:[{start:0,angles:[2],power:x}]})
  const a=point(0),b=point(1)
  const mid=interpolate(a,b,.5)
  assert.equal(mid.frame[0][0],.5)
  assert.equal(mid.frame[3],.5)
  assert.equal(mid.rhythm.hits,a.rhythm.hits)
  assert.equal(mid.rhythm.pulse,.5)
  assert.equal(mid.phase,1)
  assert.equal(mid.bursts[0].power,.5)
  assert.equal(mid.bursts[0].angles[0],2)
  assert.equal(a.bursts[0].power,0)
  assert.equal(interpolate(b,null,0),b)
})

test('export interpolates hover without changing the recorded endpoints',()=>{
  const point=x=>({frame:[[],null,1,x,null,'Liquid Chrome',1,null,0,
    {hover:{x,y:-x,power:x,seed:3}}],bursts:[]})
  const a=point(0),b=point(1)
  assert.deepEqual(interpolate(a,b,.25).frame[9].hover,{x:.25,y:-.25,power:.25,seed:3})
  assert.equal(a.frame[9].hover.power,0)
})
