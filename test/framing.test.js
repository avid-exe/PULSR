import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Matrix4,Vector3} from 'three'
import {camera} from '../src/visualizer/camera.js'
import {frameCamera} from '../src/visualizer/three/render.js'
import {threeStyles} from '../src/visualizer/styles.js'

test('the original Canvas scenes stay active after a WebGL scene loads',()=>{
  for(const name of ['Infinite City','Black Hole','Supernova','3D Vinyl']){
    assert.equal(threeStyles.has(name),false,name)
  }
})

test('full-frame projection matches Canvas camera motion in portrait, landscape and square exports',()=>{
  const framing=new Matrix4()
  for(const [w,h] of [[390,844],[844,390],[1080,1080],[2160,3840]]){
    const cam=new PerspectiveCamera(45,w/h,.025,125)
    for(const preset of ['Still','Drift','Dolly','Roll']){
      const {x,y,angle,scale}=camera(preset,3.8,.8)
      const a=scale*Math.cos(angle),b=scale*Math.sin(angle)
      const m={a,b,c:-b,d:a,e:w*(.5+x),f:h*(.5+y)}
      cam.updateProjectionMatrix()
      const point=new Vector3(.42,-.61,-3)
      const p=point.clone().applyMatrix4(cam.projectionMatrix)
      const px=p.x*w/2,py=-p.y*h/2
      frameCamera(cam,framing,m,w,h)
      const projected=point.clone().applyMatrix4(cam.projectionMatrix)
      assert.ok(Math.abs((1+projected.x)*w/2-(a*px-b*py+m.e))<1e-8)
      assert.ok(Math.abs((1-projected.y)*h/2-(b*px+a*py+m.f))<1e-8)
      assert.ok(projected.applyMatrix4(cam.projectionMatrixInverse).distanceTo(point)<1e-8)
    }
  }
})
