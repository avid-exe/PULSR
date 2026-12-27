import * as T from 'three'
import {deck} from './deck.js'
import {matter} from './matter.js'
import {space} from './space.js'
import {flight} from './flight.js'
import {blackHole,passage} from '../cosmos.js'
import {lens} from '../ripple.js'

// One offscreen context per JS realm. The player, recorder and both sides
// of a Director crossfade submit complete frames sequentially.
export function createRenderer(){
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'high-performance'})
  if(!context)return
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true})
  const camera=new T.PerspectiveCamera(30,1,.025,125)
  camera.position.z=4
  const scenes=new Map()
  const color=()=>new T.Color()
  const u={}
  for(const [k,value] of Object.entries({
    a:color(),b:color(),d:color(),pointer:new T.Vector2(),span:new T.Vector2(),
    origin:new T.Vector2(),impulses:new Float32Array(6),
    bands:new Float32Array(12),clock:0,time:0,bass:0,hit:0,age:0,seed:0,
    glow:0,gravity:0,warp:0,drift:0,density:0,boom:0,pixels:0,starScale:1
  }))u[k]={value}
  const shared=`
    uniform vec3 a,b,d;
    uniform vec2 pointer,span,impulses[3];
    uniform float bands[12],clock,time,bass,hit,age,seed,glow,gravity,warp,drift,density,boom,pixels,starScale;
    const float tau=6.2831853;
    mat2 turn(float ang){float s=sin(ang),c=cos(ang);return mat2(c,s,-s,c);}
  `
  function material(vertexShader,fragmentShader,extra={}){
    return new T.ShaderMaterial({uniforms:u,vertexShader:shared+vertexShader,
      fragmentShader:shared+fragmentShader,...extra})
  }
  function build(name){
    const scene=new T.Scene()
    const params={name,scene,material,u}
    const update=deck(params)||matter(params)||space(params)||flight(params)
    if(!update)throw Error('Unknown Three.js scene '+name)
    const entry={scene,update}
    scenes.set(name,entry)
    return entry
  }
  function draw(c,r,t,colors,amp,rhythm,fx,name,mobile,cover,background,starScale=1,exporting=false){
    if(!r||context.isContextLost())return false
    const {width,height}=c.canvas
    const limit=exporting?8294400:mobile?660000:1800000
    const ratio=Math.min(1,Math.sqrt(limit/(width*height)))
    const w=Math.max(1,Math.round(width*ratio)),h=Math.max(1,Math.round(height*ratio))
    if(canvas.width!==w||canvas.height!==h)renderer.setSize(w,h,false)
    camera.aspect=width/height
    camera.fov=Math.atan(height/(8*r))*360/Math.PI
    camera.updateProjectionMatrix()
    u.span.value.set(width/(2*r),height/(2*r))
    u.a.value.set(colors[0]);u.b.value.set(colors[1]);u.d.value.set(colors[2])
    const {x=0,y=0,power=0,seed=0}=fx.hover||{}
    u.pointer.value.set(x*power,-y*power)
    u.seed.value=seed
    for(let i=0;i<12;i++)u.bands.value[i]=amp(i)
    u.bass.value=(amp(0)+amp(1)+amp(2))/3
    u.hit.value=rhythm.pulse||0
    u.age.value=Math.min(100,t-(rhythm.drop??-Infinity))
    u.time.value=t;u.clock.value=t*fx.travelSpeed*1.6+(fx.timeOffset||0)
    u.glow.value=fx.glow;u.gravity.value=fx.gravity;u.warp.value=fx.distortion
    u.drift.value=fx.drift;u.density.value=fx.particles;u.boom.value=fx.boom
    u.pixels.value=r*ratio;u.starScale.value=starScale
    const clock=u.clock.value
    u.origin.value.set(.2*x*power+.17*fx.drift*Math.sin(clock*.46),
      -.2*y*power+.17*fx.drift*Math.cos(clock*.34))
    if(name==='Black Hole'){
      for(let i=0;i<3;i++){
        const impulse=rhythm.hits?.at(-1-i)
        u.impulses.value[i*2]=impulse?t-impulse.start:0
        u.impulses.value[i*2+1]=impulse?.power||0
      }
    }
    const dive=name==='Black Hole'?passage(u.age.value,fx.dive):0
    if(background&&fx.distortion&&(name==='Black Hole'||name==='Event Horizon')){
      const m=c.getTransform(),sx=background.canvas.width/width,sy=background.canvas.height/height
      const focus=m.transformPoint({x:r*u.origin.value.x,y:-r*u.origin.value.y})
      const hole=name==='Black Hole',beat=u.hit.value*fx.boom
      lens(background,focus.x*sx,focus.y*sy,Math.hypot(m.a,m.b)*sx*r*(.21+.21*fx.gravity),
        fx.distortion*(1-dive)*(hole?1.34+.32*beat:1),hole?1.6+.3*Math.sin(clock)+beat:0)
    }
    function paint(style,opacity){
      if(!opacity)return
      const {scene,update}=scenes.get(style)||build(style)
      update(t,fx,rhythm,cover,colors,mobile,c,r)
      // Keep the original spiral paths behind the 3D shadow and the fine
      // orbital filaments in front. All three layers share one moving focus.
      const field=style==='Black Hole'?{
        clock,fx,palette:colors,bands:u.bands.value,r,mobile,starScale,
        core:.21+.21*fx.gravity,boom:u.hit.value*fx.boom,px:x*power,py:y*power,
        density:fx.particles*(mobile?.62:Math.min(1,r/280)),
        extent:Math.hypot(width,height)/r,opacity:opacity*c.globalAlpha
      }:null
      function layer(part){
        c.save()
        c.scale(r,r)
        c.translate(u.origin.value.x,-u.origin.value.y)
        blackHole(c,field,t,rhythm.hits,part)
        c.restore()
      }
      if(field)layer('field')
      renderer.render(scene,camera)
      c.save()
      c.globalAlpha*=opacity
      c.drawImage(canvas,-width/2,-height/2,width,height)
      c.restore()
      if(field)layer('lanes')
    }
    paint(name,1-dive)
    if(dive)paint('Wormhole',dive)
    return true
  }
  return draw
}
