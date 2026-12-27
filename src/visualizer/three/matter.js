import * as T from 'three'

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
}
