import test from 'node:test'
import assert from 'node:assert/strict'
import {travel,tunnelWave} from '../src/visualizer/tunnel.js'
import {styles} from '../src/visualizer/styles.js'
import {styleIcons} from '../src/ui/icons.js'

test('bass pushes the camera forward without a jump when hits expire',()=>{
  const hits=[{start:1,power:1}]
  assert.equal(travel(0,hits),0)
  assert.ok(travel(1.06,hits)>travel(1.06,[]))
  assert.equal(travel(2,hits),travel(2,[]))
  for(let i=0;i<8;i++) hits.push({start:1+.131*(i+1),power:1})
  for(let i=1;i<=300;i++) assert.ok(travel(i/100,hits)>travel((i-1)/100,hits))
})

test('the tunnel has its own live protocol ID and icon',()=>{
  assert.equal(styles[8],'Inside the Bass')
  for(const name of styles) assert.ok(styleIcons[name])
})

test('a bass wave pushes the walls outward, leaves a trough and expires',()=>{
  const hits=[{start:1,power:1}]
  const sample=(age,options={})=>tunnelWave(1+age,hits,{shock:1,...options})
  const center=phase=>.12*Math.exp((phase*1.14-.04)*3.65)
  const early=sample(.65*.3),late=sample(.65*.7)
  assert.ok(early(center(.3))>1.3)
  assert.ok(early(center(.15))<1)
  assert.equal(early(center(.7)),1)
  assert.ok(late(center(.7))>1.3)
  assert.equal(late(center(.3)),1)
  assert.equal(sample(-.1),null)
  assert.equal(sample(.2,{shock:0}),null)
  assert.equal(sample(1.01,{waveSpeed:0}),null)
  assert.equal(sample(.55,{waveSpeed:1}),null)
  assert.ok(sample(.55,{waveSpeed:0}))
  assert.ok(sample(.325,{waveWidth:1})(center(.6))>sample(.325,{waveWidth:0})(center(.6)))
  assert.ok(sample(.325,{shock:.5})(center(.5))<sample(.325)(center(.5)))
  assert.equal(travel(1.1,hits,0),travel(1.1,[]))
})

test('overlapping bass hits stay bounded',()=>{
  const hits=Array.from({length:8},(_,i)=>({start:i*.131,power:1}))
  const wave=tunnelWave(.94,hits,{shock:1,waveWidth:1,waveSpeed:0})
  for(let i=1;i<=500;i++) assert.ok(wave(i/100)>.77 && wave(i/100)<1.41)
})
