import test from 'node:test'
import assert from 'node:assert/strict'
import {direct,transition} from '../src/visualizer/director.js'
import {styles,cinemaStyles} from '../src/visualizer/styles.js'
import {defaults} from '../src/visualizer/effects.js'
import {interpolate} from '../src/export/interpolate.js'

const quiet={hits:[],drop:-Infinity}
const fx={...defaults,pace:1}
const start=direct(null,0,()=>0,quiet,fx)

test('new scene IDs follow all fifteen existing live styles',()=>{
  assert.deepEqual(styles.slice(15),cinemaStyles)
  assert.equal(styles[14],'Nebula')
  assert.equal(styles.length,18)
})

test('director holds through silence and short attacks and resets on backward seeks',()=>{
  assert.equal(start.style,'Nebula')
  assert.equal(direct(start,3,()=>.15,{...quiet,hits:[{start:3}]},fx).style,'Cosmic Ocean')
  assert.equal(direct(start,7,()=>0,quiet,fx),start)
  assert.equal(direct(start,.4,()=>1,{drop:.4,hits:[]},fx),start)
  assert.equal(direct({...start,start:7},3,()=>1,quiet,fx).start,3)
})

test('energy, drops and pace change the shot while blend controls its duration',()=>{
  const hit={...quiet,hits:[{start:3}]}
  assert.ok(['Nebula','Cosmic Ocean'].includes(direct(start,3,()=>.15,hit,fx).style))
  assert.ok(['Ferrofluid','Infinite City'].includes(direct(start,3,()=>.5,hit,fx).style))
  assert.equal(direct(start,3,()=>.5,hit,{...fx,pace:0}),start)
  const cut=direct(start,3,()=>.5,{...hit,drop:3},fx)
  assert.ok(['Wormhole','Supernova','Event Horizon'].includes(cut.style))
  assert.equal(transition(cut,3),0)
  assert.ok(Math.abs(transition(cut,3+cut.duration/2)-.5)<.0001)
  assert.equal(transition(cut,4),1)
  assert.equal(transition({...cut,duration:0},3),1)
})

test('export interpolation holds the captured shot until the cut',()=>{
  const shot=direct(start,3,()=>.5,{...quiet,hits:[{start:3}]},fx)
  const frame=(t,shot)=>({frame:[[],[],1,t,null,'Director Mode',1,null,0,{}],rhythm:{...quiet,pulse:0,shot},bursts:[]})
  assert.equal(interpolate(frame(2.95,start),frame(3,shot),.5).rhythm.shot,start)
  assert.equal(interpolate(frame(3,shot),frame(3.05,shot),.5).rhythm.shot,shot)
})
