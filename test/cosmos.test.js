import test from 'node:test'
import assert from 'node:assert/strict'
import {beat,settings} from '../src/visualizer/effects.js'
import {cosmos,infall,passage} from '../src/visualizer/cosmos.js'
import {cosmicStyles,styles} from '../src/visualizer/styles.js'
import {interpolate} from '../src/export/interpolate.js'

test('space styles append to live IDs and accept bounded preset controls',()=>{
  assert.deepEqual(styles.slice(9,15),cosmicStyles)
  assert.equal(new Set(styles).size,styles.length)
  const fx=settings({gravity:5,travelSpeed:0,drift:-1,dive:0,distortion:.2})
  assert.deepEqual([fx.gravity,fx.travelSpeed,fx.drift,fx.dive,fx.distortion],[1,0,0,0,.2])
})

test('long transitions wait for strong attacks and survive short beat history',()=>{
  const c={}
  for(let t=0;t<1.6;t+=.25) assert.equal(beat(c,t,t%1?0:1).drop,-Infinity)
  beat(c,1.7,.3)
  beat(c,1.9,0)
  assert.equal(beat(c,2,.9).drop,2)
  for(let i=1;i<=28;i++) assert.equal(beat(c,2+i/4,i%2?0:.95).drop,2)
  beat(c,9.25,0)
  assert.equal(beat(c,9.5,.8).drop,9.5)
  assert.equal(beat(c,1,0).drop,-Infinity)
})

test('dives enter and return smoothly, can be disabled and preserve drop time in export',()=>{
  assert.equal(passage(-1,1),0)
  assert.equal(passage(.8,0),0)
  assert.equal(passage(.8,1),1)
  assert.ok(passage(.2,1)>0 && passage(.2,1)<1)
  assert.equal(passage(3,.5),0)
  assert.equal(passage(3,1),1)
  assert.equal(passage(4.2,1),0)
  const sample=t=>({frame:[[],[],1,t,null,'Black Hole',1,null,0,{}],rhythm:{hits:[],pulse:0,drop:2},bursts:[]})
  const middle=interpolate(sample(2.2),sample(2.3),.5)
  assert.equal(middle.rhythm.drop,2)
  assert.equal(middle.frame[3],2.25)
})

test('Black Hole pulses on attacks and sends a wave through the disk without camera zoom',()=>{
  function sample(bass,dive=undefined,pulse=0,boom=1,hits=[]){
    const paths=[],scales=[],light=[]
    const noop=()=>{}
    let radius
    const c={
      canvas:{width:720,height:1280},
      translate:noop,rotate:noop,save:noop,restore:noop,fill:noop,
      scale(x,y){if(x===y) scales.push(x)},
      arc(x,y,r){radius=r},
      beginPath:noop,closePath:noop,moveTo:noop,lineTo(x,y){paths.push([x,y])},
      createRadialGradient:()=>({addColorStop:noop}),
      stroke(){light.push(this.globalAlpha)}
    }
    const fx=settings({glow:0,particles:0,dive,boom})
    cosmos(c,330,180,['red','blue','green'],()=>bass,{drop:179.8,pulse,hits},fx,'Black Hole')
    return {radius,scales,paths,light}
  }
  const quiet=sample(0),hit=sample(1)
  assert.equal(settings().dive,0)
  assert.equal(hit.radius,quiet.radius)
  assert.deepEqual(hit.scales,[330])
  assert.notDeepEqual(hit.light,quiet.light)
  const kick=sample(1,0,1)
  assert.deepEqual(kick.scales,[330])
  assert.ok(kick.radius>quiet.radius*1.1 && kick.radius<quiet.radius*1.15)
  assert.equal(sample(1,0,1,.5).radius, sample(1,0,.5).radius)
  const late=[{start:179.7,power:1}]
  const tail=sample(1,0,0,1,late)
  assert.equal(tail.radius,quiet.radius)
  assert.deepEqual(tail.paths[0],hit.paths[0])
  assert.notDeepEqual(tail.paths.at(-1),hit.paths.at(-1))
  assert.deepEqual(sample(1,0,1,0,late).paths,quiet.paths)
  assert.equal(sample(1,0,1,0,late).radius,quiet.radius)
  assert.deepEqual(sample(1,0,0,1,[{start:179.5,power:1}]).paths,hit.paths)
  assert.deepEqual(sample(1,1).scales,[330])
})

test('Wormhole keeps default streaks sparse and preserves the walls at zero particles',()=>{
  function sample(mobile,particles){
    let segments=0,streaks=0,walls=0
    const noop=()=>{}
    const c={
      canvas:{width:720,height:1280},scale:noop,translate:noop,fill:noop,fillRect:noop,
      createRadialGradient:()=>({addColorStop:noop}),
      beginPath(){segments=0},closePath:noop,moveTo:noop,
      lineTo(x,y){assert.ok(Number.isFinite(x+y));segments++},
      stroke(){if(segments===1) streaks++;else walls++}
    }
    cosmos(c,330,2,['red','blue','green'],()=>.5,{},settings({particles}),'Wormhole',null,mobile)
    return {streaks,walls}
  }
  for(const mobile of [true,false]){
    const off=sample(mobile,0),normal=sample(mobile),high=sample(mobile,1)
    assert.equal(off.streaks,0)
    assert.ok(off.walls>0)
    assert.equal(off.walls,normal.walls)
    assert.ok(normal.streaks>0 && normal.streaks<=(mobile?24:40))
    assert.ok(high.streaks>normal.streaks)
  }
})

test('particles gain speed and curve inward until hidden by the horizon',()=>{
  const core=.33
  const at=(u,warp=.8)=>infall(u,core,1.2,.3,.75,warp)
  const radius=u=>Math.hypot(...at(u))
  for(let i=1;i<=100;i++) assert.ok(radius(i/100)<radius((i-1)/100))
  assert.ok(radius(1)<core)
  assert.ok(radius(.9)-radius(1)>radius(0)-radius(.1))
  assert.notDeepEqual(at(.9,0),at(.9,1))
})
