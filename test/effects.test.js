import test from 'node:test'
import assert from 'node:assert/strict'
import {settings,defaults,beat,accents} from '../src/visualizer/effects.js'
import {waveField,ripple} from '../src/visualizer/ripple.js'
import {createPeaks} from '../src/visualizer/twin.js'

test('effects accept zero, bound shared values and ignore unknown keys',()=>{
  assert.deepEqual(settings({glow:9,punch:-2,particles:0,peaks:42,extra:'x'}),
    {...defaults,glow:1,punch:0,particles:0})
})

test('a short kick drives a full pulse that settles on sustained bass',()=>{
  const c={}
  assert.equal(beat(c,1,0).pulse,0)
  beat(c,1.1,1)
  assert.equal(beat(c,1.134,1).pulse,1)
  assert.equal(beat(c,1.4,1).pulse,0)
  assert.equal(beat(c,1.8,1).hits.length,1)
  assert.equal(beat(c,2.2,1).hits.length,0)
})

test('Orbit accents switch off independently and batch particles by colour',()=>{
  const noop=()=>{}
  let particles=0,glows=0,strokes=0
  const c={canvas:{width:500,height:500},save:noop,restore:noop,beginPath:noop,
    stroke(){strokes++},lineTo:noop,moveTo(){particles++},
    createRadialGradient:()=>({addColorStop:noop}),fillRect(){glows++}}
  beat(c,1,1)
  const rhythm=beat(c,1.12,0)
  const draw=fx=>accents(c,1.12,rhythm,['red','green','blue'],fx,true)
  draw({shock:1,particles:0,glow:0})
  assert.deepEqual([particles,glows,strokes],[0,0,0])
  draw({shock:0,particles:1,glow:1})
  assert.deepEqual([particles,glows,strokes],[96,1,3])
})

test('water displacement travels across the background and pins frame edges',()=>{
  for(const [w,h,y] of [[1280,720,260],[390,844,310],[3840,2160,1080]]){
    const hits=[{start:0,power:1}]
    const field=t=>waveField(t,hits,1,w,h,y)
    assert.equal(field(1.06),undefined)
    assert.equal(waveField(.2,hits,0,w,h,y),undefined)
    const early=field(.12),late=field(.6)
    const x=w*.83,py=y+(h-y)*.77
    assert.ok(Math.abs(early(x,py))===0)
    assert.ok(Math.abs(late(x,py))>0)
    assert.ok(Math.abs(late(w,py))===0)
    assert.ok(Math.abs(late(x,h))===0)
  }
})

test('software ripple moves existing pixels only and preserves a flat background',t=>{
  const w=160,h=100
  const before=globalThis.document,previous=globalThis.ImageData
  globalThis.document={createElement:()=>({getContext:()=>null})}
  globalThis.ImageData=class {constructor(){this.data=new Uint8ClampedArray(w*h*4)}}
  t.after(()=>{globalThis.document=before;globalThis.ImageData=previous})
  const src=Uint32Array.from({length:w*h},(_,i)=>i+1)
  let result
  const c={canvas:{width:w,height:h},getImageData:()=>({data:src}),putImageData:out=>{result=new Uint32Array(out.data.buffer)}}
  const draw=strength=>ripple(c,.28,[{start:0,power:1}],strength,45)
  draw(0)
  assert.equal(result,undefined)
  draw(1)
  assert.ok(result.some((v,i)=>v!==src[i]))
  assert.ok(result.every(v=>v>0 && v<=src.length))
  src.fill(0xff302010)
  draw(1)
  assert.deepEqual(result,src)
})

test('busy beats bound displacement work and preserve recorded hit lists',()=>{
  const c={}
  const initial=beat(c,1,1).hits
  for(let i=1;i<=5;i++){
    beat(c,1+i*.16-.08,0)
    beat(c,1+i*.16,1)
  }
  const {hits}=beat(c,1.92,0)
  assert.equal(initial.length,1)
  assert.equal(hits.length,6)
  const shift=list=>waveField(1.92,list,1,720,720,360)(550,380)
  assert.equal(shift(hits),shift(hits.slice(-3)))
  assert.equal(beat(c,.2,0).hits.length,0)
})
test('fixed peak counts keep the selected count across soft and hard hits',()=>{
  for(const n of [2,3,4]){
    const peaks=createPeaks()
    for(const kick of [.23,1]) assert.equal(peaks(kick,kick,()=>kick,n)[0].angles.length,n)
  }
})
