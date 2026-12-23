import test from 'node:test'
import assert from 'node:assert/strict'
import {createSky} from '../src/sky.js'

function frame(mode,energy,scale,opacity){
  const lines=[],lights=[],starts=[]
  const noop=()=>{}
  const gradient=()=>({addColorStop:noop})
  const c={canvas:{width:720,height:405},save:noop,restore:noop,clearRect:noop,
    translate:noop,scale:noop,createLinearGradient:gradient,createRadialGradient:gradient,
    beginPath:noop,moveTo(x,y){starts.push([x,y])},lineTo:noop,
    stroke(){lines.push(this.globalAlpha)},
    fillRect(x,y,w,h){lights.push([x,y,w,h,this.globalAlpha])}}
  createSky()(c,new Float32Array(12).fill(energy),['#88ffff','#6655ff','#ff88ff'],1,1/60,180,false,mode,scale,opacity)
  return {lines,lights,starts}
}

test('Grid scales both axes and changes line opacity independently of highlights',()=>{
  for(const mode of ['grid','static']){
    const normal=frame(mode,0),large=frame(mode,0,2,.75)
    assert.deepEqual(normal.lines,[.12])
    assert.deepEqual(large.lines,[.75])
    assert.ok(large.starts.length<normal.starts.length)
    assert.equal(large.starts[1][0]-large.starts[0][0],64)
    assert.equal(large.starts.at(-1)[1]-large.starts.at(-2)[1],64)
    const dots=frame(mode,1,1,0)
    assert.deepEqual(dots.lines,[])
    assert.deepEqual(dots.lights,frame(mode,1).lights)
    assert.deepEqual(frame(mode,1,1,1).lines,[1])
  }
})

test('Grid draws one lattice and lights intersections as the music rises',()=>{
  assert.deepEqual(frame(undefined,1).lines,[])
  const idle=frame('grid',0),live=frame('grid',1)
  assert.equal(live.lines.length,1)
  assert.ok(live.lines[0]>idle.lines[0])
  assert.ok(live.lights.slice(3).some(light=>light[4]>.6))
  assert.ok(idle.lights.slice(3).every(light=>light[4]<.6))
})

test('reduced motion keeps the grid visible and still',()=>{
  const idle=frame('static',0)
  assert.equal(idle.lines.length,1)
  assert.deepEqual(frame('static',1),idle)
})
