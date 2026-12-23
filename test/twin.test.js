import test from 'node:test'
import assert from 'node:assert/strict'
import {createPeaks,twinPeaks} from '../src/visualizer/twin.js'

test('no idle peaks or repeated hits on sustained bass',()=>{
  const peaks=createPeaks()
  assert.equal(peaks(0,0).length,0)
  assert.equal(peaks(.1,.8).length,1)
  assert.equal(peaks(.3,.8).length,1)
  assert.equal(peaks(.5,.8).length,0)
  assert.equal(peaks(.7,.8).length,0)
})

test('new hits pop elsewhere while the old peaks fade in place',()=>{
  const values=[.8,0,0,0,0,0,.8,.125,0,0,0,0]
  const peaks=createPeaks(()=>values.shift()??.5)
  const original=peaks(0,1)[0]
  const angles=[...original.angles]
  const top=peaks(.033,.7)[0].power
  peaks(.14,.1)
  const [old,next]=peaks(.17,.95)
  assert.equal(old,original)
  assert.ok(old.power>0 && old.power<top)
  assert.deepEqual(old.angles,angles)
  assert.notDeepEqual(next.angles,angles)
  assert.equal(peaks(.17,.95).length,2)
  assert.equal(peaks(.4,.1).length,1)
  assert.equal(peaks(.1,0).length,0)
})

test('random hits cover every quadrant and stay separated',()=>{
  let seed=91
  const peaks=createPeaks(()=> (seed=seed*16807%2147483647)/2147483647)
  const sectors=new Set()
  for(let i=0;i<100;i++){
    const [{angles}]=peaks(i*.5,.25+.35*(i%3))
    sectors.add(Math.floor(2*angles[0]/Math.PI))
    for(let j=0;j<angles.length;j++) for(let k=0;k<j;k++) {
      assert.ok(Math.acos(Math.cos(angles[j]-angles[k]))>=.7*2*Math.PI/angles.length)
    }
    peaks(i*.5+.25,0)
  }
  assert.equal(sectors.size,4)
})

test('stronger kicks favour more peaks but the count varies at the same strength',()=>{
  function counts(kick) {
    return Array.from({length:100},(_,i)=>createPeaks(()=>(i+.5)/100)(0,kick)[0].angles.length)
  }
  for(const [kick,expected] of [[.25,2],[.6,3],[.95,4]]) {
    const hits=counts(kick)
    assert.ok(hits.filter(n=>n===expected).length>50)
    assert.ok(new Set(hits).size>1)
    assert.ok(hits.every(n=>[2,3,4].includes(n)))
  }
})

test('peak heights follow individual bands and stay fixed through the fade',()=>{
  const peaks=createPeaks(()=>.5)
  const bands=[.4,1,.1,.7]
  const [hit]=peaks(0,1,i=>bands[i])
  const saved=[...hit.heights]
  const [a,b,c,d]=saved
  assert.ok(b>d && d>a && a>c)
  assert.ok(b>2*c)
  peaks(.1,.5,i=>1-bands[i])
  assert.deepEqual(hit.heights,saved)
  const [,next]=peaks(.2,1,i=>1-bands[i])
  assert.ok(next.heights[2]>next.heights[1])
})

test('even saturated kicks have a clear lead and distinct smaller peaks',()=>{
  for(const roll of [.05,.5,.95]){
    const [hit]=createPeaks(()=>roll)(0,.6,()=>1)
    const h=hit.heights
    assert.equal(new Set(h).size,hit.angles.length)
    assert.ok(Math.max(...h)-Math.min(...h)>.5)
    assert.ok(Math.max(...h)<=1.18+Number.EPSILON)
  }
})

test('the circle and cover pulse together, then settle on held bass',()=>{
  let radius,coverSize
  const noop=()=>{}
  const canvas={
    canvas:{width:500,height:500},
    createLinearGradient:()=>({addColorStop:noop}),
    save:noop,restore:noop,scale:noop,beginPath:noop,closePath:noop,
    lineTo:noop,ellipse:noop,fill:noop,clip:noop,stroke:noop,
    arc(x,y,r){radius??=r},
    drawImage(image,x,y,width){coverSize=width}
  }
  function frame(t,impact){
    radius=undefined
    twinPeaks(canvas,()=>1,t,[],{},impact)
    assert.equal(coverSize,radius*.94*2)
    return radius
  }
  const rest=frame(0,0)
  frame(.1,.4)
  const soft=frame(.133,.4)
  frame(.5,0)
  const start=frame(.6,1)
  const hard=frame(.633,1)
  assert.ok(rest<soft && soft<hard && start<hard)
  assert.ok(hard>rest*1.15)
  assert.ok(frame(.75,1)<hard)
  assert.equal(frame(1,1),rest)
})
