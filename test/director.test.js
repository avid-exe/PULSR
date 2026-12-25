import test from 'node:test'
import assert from 'node:assert/strict'
import {direct,transition} from '../src/visualizer/director.js'
import {scatter} from '../src/visualizer/materials.js'
import {styles,cinemaStyles} from '../src/visualizer/styles.js'
import {defaults} from '../src/visualizer/effects.js'
import {interpolate} from '../src/export/interpolate.js'

const quiet={hits:[],drop:-Infinity}
const fx={...defaults,pace:1}
const start=direct(null,0,()=>0,quiet,fx,true)

test('new scene IDs follow all fifteen existing live styles',()=>{
  assert.deepEqual(styles.slice(15),cinemaStyles)
  assert.equal(styles[14],'Nebula')
  assert.equal(styles.length,19)
})

test('director holds through silence and short attacks and resets on backward seeks',()=>{
  assert.equal(start.style,'Cover Burst')
  assert.equal(direct(null,0,()=>0,quiet,fx,false).style,'Nebula')
  assert.equal(direct(start,7,()=>0,quiet,fx,true),start)
  assert.equal(direct(start,.4,()=>1,{drop:.4,hits:[]},fx,true),start)
  assert.equal(direct({...start,start:7},3,()=>1,quiet,fx,false).start,3)
})

test('energy, drops and pace change the shot while blend controls its duration',()=>{
  const hit={...quiet,hits:[{start:3}]}
  assert.ok(['Nebula','Cosmic Ocean'].includes(direct(start,3,()=>.15,hit,fx,true).style))
  assert.ok(['Ferrofluid','Infinite City'].includes(direct(start,3,()=>.5,hit,fx,true).style))
  assert.equal(direct(start,3,()=>.5,hit,{...fx,pace:0},true),start)
  const cut=direct(start,3,()=>.5,{...hit,drop:3},fx,true)
  assert.ok(['Wormhole','Supernova','Event Horizon'].includes(cut.style))
  assert.equal(transition(cut,3),0)
  assert.ok(Math.abs(transition(cut,3+cut.duration/2)-.5)<.0001)
  assert.equal(transition(cut,4),1)
  assert.equal(transition({...cut,duration:0},3),1)
})

test('export interpolation holds the captured shot until the cut',()=>{
  const shot=direct(start,3,()=>.5,{...quiet,hits:[{start:3}]},fx,true)
  const frame=(t,shot)=>({frame:[[],[],1,t,null,'Director Mode',1,null,0,{}],rhythm:{...quiet,pulse:0,shot},bursts:[]})
  assert.equal(interpolate(frame(2.95,start),frame(3,shot),.5).rhythm.shot,start)
  assert.equal(interpolate(frame(3,shot),frame(3.05,shot),.5).rhythm.shot,shot)
})

test('cover particles disperse after impact and return fully to the source',()=>{
  const hits=[{start:1,power:1}]
  assert.equal(scatter(.9,hits),0)
  assert.ok(scatter(1.1,hits)>.6)
  assert.ok(scatter(1.5,hits)<scatter(1.1,hits))
  assert.equal(scatter(2,hits),0)
})
