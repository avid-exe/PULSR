import test from 'node:test'
import assert from 'node:assert/strict'
import {createSky} from '../src/visualizer/sky.js'
import {patternSettings,backgrounds} from '../src/visualizer/backgrounds.js'
import {backgroundIcons} from '../src/ui/icons.js'
import {createPatterns} from '../src/visualizer/patterns.js'

function frame(mode,energy,scale,opacity){
  const lines=[],lights=[],starts=[]
  const noop=()=>{}
  const gradient=()=>({addColorStop:noop})
  const c={canvas:{width:720,height:405},save:noop,restore:noop,clearRect:noop,
    translate:noop,scale:noop,createLinearGradient:gradient,createRadialGradient:gradient,
    beginPath:noop,moveTo(x,y){starts.push([x,y])},lineTo:noop,
    stroke(){lines.push(this.globalAlpha)},
    fillRect(x,y,w,h){lights.push([x,y,w,h,this.globalAlpha])}}
  const settings=mode ? {name:'Grid',size:scale??1,opacity:opacity??.12} : undefined
  createSky()(c,new Float32Array(12).fill(energy),['#88ffff','#6655ff','#ff88ff'],1,1/60,180,false,settings,mode!=='static')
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

const colors=['#88ffff','#6655ff','#ff88ff']
function recorder(){
  const marks=[]
  const noop=()=>{}
  const gradient=()=>({addColorStop:noop})
  const c={canvas:{width:360,height:720},save:noop,restore:noop,translate:noop,scale:noop,
    clearRect:noop,fillRect:noop,createLinearGradient:gradient,createRadialGradient:gradient,
    beginPath:noop,closePath:noop,moveTo:noop}
  for(const name of ['bezierCurveTo','arc','lineTo','fill','stroke']){
    c[name]=(...args)=>marks.push([name,c.globalAlpha,...args])
  }
  return {c,marks}
}

for(const name of Object.keys(createPatterns())){
  test(name+' reacts to audio and respects opacity, reduced motion and recorded timing',()=>{
    const settings=patternSettings(name)
    assert.ok(backgroundIcons[name])
    function draw(energy,motion=true,opacity=settings.opacity){
      const {c,marks}=recorder()
      const phase=createSky()(c,new Float32Array(12).fill(energy),colors,1,.05,240,false,
        {...settings,opacity},motion,.58)
      assert.equal(phase,motion ? .58 : 0)
      return marks
    }
    const live=draw(1)
    assert.ok(live.length>0)
    assert.notDeepEqual(live,draw(0))
    assert.deepEqual(draw(0,false),draw(1,false))
    assert.deepEqual(draw(1,true,0),[])
    for(const [,alpha,...values] of live){
      assert.ok(alpha>=0 && alpha<=1)
      assert.ok(values.every(Number.isFinite))
    }
  })
  test(name+' controls change their own pattern at both ends of the range',()=>{
    const sky=createSky()
    function sample(id,value){
      const {c,marks}=recorder()
      const settings=patternSettings(name,key=>key===id ? value : undefined)
      const phase=sky(c,new Float32Array(12).fill(.8),colors,1,.05,250,false,settings)
      return {marks,phase}
    }
    for(const [id,,min,max,,,key] of backgrounds[name]){
      const a=sample(id,min),b=sample(id,max)
      if(key==='speed') assert.ok(b.phase>a.phase)
      else if(key==='spacing') assert.ok(a.marks.length>b.marks.length)
      else if(key==='folds') assert.ok(a.marks.length<b.marks.length)
      else if(key==='opacity') assert.equal(a.marks.length,0)
      else if(key==='size') assert.ok(a.marks[0][4]<b.marks[0][4])
    }
  })
}
