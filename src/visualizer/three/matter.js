import * as T from 'three'
import {label} from '../ring.js'

const studio=`
  varying vec3 v,N;
  void main(){
    vec3 n=normalize(N);
    vec3 eye=normalize(cameraPosition-v);
    vec3 ray=reflect(-eye,n);
    float rim=pow(1.-abs(dot(n,eye)),3.);
    float strip=dot(ray,normalize(vec3(.24,.95,.26)));
    float key=exp(-abs(strip-.22)*17.)+.54*exp(-abs(strip+.56)*23.);
    float soft=smoothstep(-.32,.83,ray.y)*.35;
    vec3 tint=mix(a,b,.5+.5*ray.x);
    vec3 col=vec3(.006,.009,.015)+soft*mix(tint,vec3(1.),.42)+key*vec3(1.45)
      +tint*(.18+.48*glow)*pow(abs(ray.x),5.)+rim*(d*.47+.12);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`

export function matter({name,scene,material,u}){
  if(name==='Liquid Chrome'||name==='Ferrofluid'){
    const ferro=name==='Ferrofluid'
    const vert=`
      varying vec3 v,N;
      vec3 surface(vec3 p){
        float t=${ferro?'clock':'time'}+seed;
        vec3 q=p;
        q.xz=turn(t*.46+pointer.x)*q.xz;
        q.xy=turn(.46*sin(t*.8)+pointer.y)*q.xy;
        float noise=sin(q.x*5.+t)*sin(q.y*4.2-t)*cos(q.z*4.8+t*.6);
        float bump=exp(-7.*dot(p.xy-pointer*.93,p.xy-pointer*.93));
        float radius=.69+.068*bass+.04*hit+(.095+.1*bass)*noise+.085*bump;
        ${ferro?`
          float f=6.+warp*13.;
          vec3 cell=fract(q*f*.5)-.5;
          float spike=pow(max(0.,1.-length(cell)*1.48),3.);
          radius=.55+.05*noise+.051*bass+spike*(.14+gravity*(.34+.19*hit))+.09*bump;
        `:''}
        return p*radius;
      }
      void main(){
        vec3 p=normalize(position);
        vec3 h=normalize(cross(p,abs(p.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.)));
        vec3 k=cross(p,h);
        v=surface(p);
        N=normalize(cross(surface(normalize(p+h*.003))-v,surface(normalize(p+k*.003))-v));
        v.xy+=drift*.04*vec2(sin(time),cos(time*.7));
        gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
      }`
    const blob=new T.Mesh(new T.IcosahedronGeometry(1,ferro?54:28),material(vert,studio))
    scene.add(blob)
    if(ferro){
      const motes=new T.InstancedMesh(new T.SphereGeometry(1,8,6),
        new T.MeshStandardMaterial({metalness:.5,roughness:.26}),180)
      const light=new T.DirectionalLight(0xffffff,4)
      light.position.set(-1,3,2)
      scene.add(light,motes)
      const dummy=new T.Object3D()
      return (t,fx)=>{
        motes.count=Math.round(fx.particles*180)
        motes.material.color.copy(u.b.value)
        for(let i=0;i<motes.count;i++){
          const angle=i*2.4+u.clock.value*.38
          const r=.82+.32*Math.sin(i*25)**2
          dummy.position.set(r*Math.cos(angle),r*Math.sin(angle),Math.sin(i+angle))
          dummy.scale.setScalar(.004+.016*Math.sin(i*78)**4)
          dummy.updateMatrix();motes.setMatrixAt(i,dummy.matrix)
        }
        motes.instanceMatrix.needsUpdate=true
      }
    }
    return ()=>{}
  }
  if(name!=='3D Vinyl')return
  const deck=new T.Group()
  scene.add(deck)
  const face=material(`
    varying vec2 p;
    void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,`
    varying vec2 p;
    void main(){
      float r=length(p),theta=atan(p.y,p.x);
      float light=theta+.43+pointer.x+.12*sin(time*3.49);
      float reflection=pow(abs(cos(light)),8.)+.22*pow(abs(sin(light*2.)),6.);
      float grooves=sin(755.*r)*.095+.77+.085*cos(54.*r);
      vec3 col=(vec3(.012)+vec3(.43,.45,.5)*reflection)*grooves;
      if(r>.963)col+=a*.21;
      float ticks=fract((theta-time*3.49)*96./tau);
      int bin=int(mod(floor((theta-time*3.49)*96./tau),12.));
      if(r>.884&&r<.897+.04*bands[bin]&&ticks<.38)col+=mix(a,vec3(1.),.33);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`)
  const record=new T.Mesh(new T.CircleGeometry(.98,160),face)
  record.position.z=.036
  const side=new T.Mesh(new T.CylinderGeometry(.98,.98,.07,160),new T.MeshBasicMaterial({color:0x282935}))
  side.rotation.x=Math.PI/2
  const art=document.createElement('canvas')
  art.width=art.height=512
  const ctx=art.getContext('2d')
  const map=new T.CanvasTexture(art)
  map.colorSpace=T.SRGBColorSpace
  const sticker=new T.Mesh(new T.CircleGeometry(.38,96),new T.MeshBasicMaterial({map}))
  sticker.position.z=.039
  const pin=new T.Mesh(new T.SphereGeometry(.037,24,12),new T.MeshNormalMaterial())
  pin.position.z=.045
  deck.add(record,side,sticker,pin)
  let last,key
  return (t,fx,rhythm,cover,colors)=>{
    const palette=cover?'':colors.join()
    if(cover!==last||palette!==key){
      ctx.save();ctx.translate(256,256);label(ctx,256,colors,cover);ctx.restore()
      map.needsUpdate=true;last=cover;key=palette
    }
    deck.rotation.set(-.67+.31*u.pointer.value.y+.06*Math.sin(t*.71),u.pointer.value.x*.37,.19)
    sticker.rotation.z=-t*3.49066
  }
}
