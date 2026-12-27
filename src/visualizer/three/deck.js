import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {cassette,mapTapeKeys} from '../analog.js'

function canvasMap(w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const ctx=canvas.getContext('2d')
  ctx.translate(w/2,h/2)
  return {ctx,map}
}
export function deck({name,scene,u}){
  if(name!=='Cassette')return
  const body=new T.Group()
  body.scale.setScalar(1/530)
  scene.add(body)
  const dark=new T.MeshStandardMaterial({color:0x292a33,roughness:.35})
  const steel=new T.MeshStandardMaterial({color:0xccccdb,metalness:.54,roughness:.29})
  const white=new T.MeshStandardMaterial({color:0xfff8e3})
  const light=new T.DirectionalLight(0xffffff,2.8)
  light.position.set(-3,5,3)
  scene.add(light,new T.HemisphereLight(0xffffff,0x8086a0,1.7))
  function add(parent,geo,mat,x,y,z){
    const obj=new T.Mesh(geo,mat)
    obj.position.set(x,y,z);parent.add(obj);return obj
  }
  add(body,new RoundedBoxGeometry(971,635,92,5,36),dark,0,0,-36)
  const {ctx,map}=canvasMap(960,628)
  map.generateMipmaps=false;map.minFilter=T.LinearFilter
  add(body,new T.PlaneGeometry(960,628),new T.MeshBasicMaterial({map,alphaTest:.5}),0,0,11)
  const reels=[-280,280].map(x=>{
    const reel=new T.Group()
    body.add(reel);reel.position.set(x,-18,12)
    add(reel,new T.TorusGeometry(63,9,12,64),steel,0,0,0)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3
      add(reel,new T.BoxGeometry(17,23,13),white,48*Math.sin(a),48*Math.cos(a),3).rotation.z=-a
    }
    return reel
  })
  const keys=['◀◀','Ⅱ','▶','■','▶▶'].map((icon,i)=>{
    const {ctx,map}=canvasMap(128,80)
    ctx.font='bold 32px sans-serif';ctx.textAlign='center'
    ctx.fillStyle='white';ctx.fillText(icon,0,11)
    const key=add(body,new RoundedBoxGeometry(105,71,33,3,7),new T.MeshStandardMaterial(),(i-2)*116,-237,27)
    add(key,new T.PlaneGeometry(99,60),new T.MeshBasicMaterial({map,transparent:true}),0,0,17)
    return key
  })
  return (t,fx,rhythm,cover,colors,mobile,c,r)=>{
    const active=fx.tapeKey??0
    ctx.clearRect(-480,-314,960,628)
    cassette(ctx,510,t,colors,i=>u.bands.value[i],active,true)
    map.needsUpdate=true
    body.rotation.set(.17-.17*u.pointer.value.y,.26*u.pointer.value.x-.14,.035)
    reels[0].rotation.z=-t*2.5;reels[1].rotation.z=-t*2.1
    keys.forEach((key,i)=>{
      key.position.z=i===active+2?15:29
      key.material.color.set(i===active+2?colors[0]:0x474955)
    })
    // Undo both the player's camera transform and perspective on the key plane.
    const matrix=c.getTransform().inverse()
    const inverse=body.quaternion.clone().invert()
    mapTapeKeys(c,{transformPoint(point){
      const p=matrix.transformPoint(point)
      const origin=new T.Vector3(0,0,4).applyQuaternion(inverse)
      const ray=new T.Vector3(p.x/r,-p.y/r,-4).applyQuaternion(inverse)
      origin.addScaledVector(ray,(42/530-origin.z)/ray.z)
      return {x:origin.x*530,y:-origin.y*530}
    }})
  }
}
