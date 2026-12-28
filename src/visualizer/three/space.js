import * as T from 'three'

const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const center=`
  uniform vec2 origin;
  vec2 center(){return origin;}
`

function singularity(scene,material,u){
  const core=new T.Mesh(new T.SphereGeometry(1,72,48),new T.MeshBasicMaterial({color:0x010106}))
  scene.add(core)
  const rim=material(center+`
    varying vec2 p;
    void main(){
      p=position.xy;
      gl_Position=projectionMatrix*viewMatrix*vec4(p+center(),.015,1.);
    }`,`
    varying vec2 p;
    void main(){
      float core=.21+.21*gravity;
      float distance=abs(length(p)-core);
      float edge=exp(-distance*114.);
      float flux=exp(-distance*17.)*glow*(.46+.4*hit*boom);
      gl_FragColor=vec4(mix(b,vec3(1.),edge),edge+flux);
    }`,additive)
  scene.add(new T.Mesh(new T.PlaneGeometry(2,2),rim))
  return ()=>{
    core.position.set(u.origin.value.x,u.origin.value.y,0)
    core.scale.setScalar(.21+.21*u.gravity.value)
  }
}

function dust(scene,material,name){
  const mode=['Event Horizon','Nebula','Cosmic Ocean'].indexOf(name)
  const coords=new Float32Array(6200*3)
  let seed=177
  for(let i=0;i<coords.length;i++)coords[i]=(seed=Math.imul(seed,16807)>>>0)/4294967296
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(coords,3))
  const shader=material(center+`
    varying float opacity,tint;
    varying vec2 axis;
    void main(){
      float theta=position.x*tau;
      float q=position.y;
      float z=position.z;
      vec3 p;
      opacity=.74;
      tint=q;
      float size=1.2+q*2.;
      if(MODE==0){
        float s=fract(z+clock*(.09+.16*gravity));
        theta+=s*s*.55*gravity;
        float r=.2+q*3.;
        p=vec3(cos(theta)*r,sin(theta)*r,s*9.-5.3);
        opacity*=sin(s*3.14159);
        size*=1.+warp*(5.+s*20.+bass*8.);
      }else if(MODE==1){
        theta+=clock*.064+q*3.+warp*sin(6.*q+clock*.25);
        p=vec3(cos(theta)*q*2.8,sin(theta)*q*1.24+sin(z*17.)*.17,sin(theta)*gravity+(z-.5)*2.);
        size=position.x<.32?92.+70.*bass:2.;
        opacity=position.x<.32?.026:.57;
      }else{
        p=vec3((q-.5)*9.,.09+z*.7,fract(position.x+clock*.018)*5.-2.);
        opacity=.36;
      }
      p.xy=p.xy*starScale+center();
      vec4 mv=viewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mv;
      axis=normalize(vec2(p.x,-p.y)+vec2(.0001));
      gl_PointSize=clamp(size*pixels*.009/(-mv.z),1.25,140.);
    }`,`
    varying float opacity,tint;varying vec2 axis;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      if(MODE==0)p=vec2(dot(axis,p),dot(vec2(-axis.y,axis.x),p)*(1.+warp*9.));
      float intensity=max(0.,1.-length(p));
      gl_FragColor=vec4(mix(a,b,tint),intensity*opacity*(.5+glow));
    }`,{...additive,defines:{MODE:mode}})
  const points=new T.Points(geo,shader)
  points.frustumCulled=false
  scene.add(points)
  return density=>geo.setDrawRange(0,Math.floor((mode===2?560:6200)*density))
}

export function space({name,scene,material,u}){
  if(!['Event Horizon','Nebula','Cosmic Ocean'].includes(name))return
  const update=dust(scene,material,name)
  const core=name==='Event Horizon'?singularity(scene,material,u):null
  if(name==='Cosmic Ocean'){
    const sunset=material(`
      varying vec2 uvp;
      void main(){
        uvp=position.xy;
        gl_Position=projectionMatrix*viewMatrix*vec4(uvp,-9.,1.);
      }
    `,`
      varying vec2 uvp;
      void main(){
        float r=length(uvp-vec2(1.4+drift*sin(clock),.75));
        float disk=1.-smoothstep(.52,.54,r);
        gl_FragColor=vec4(mix(a,vec3(1.),disk*.76),disk*.7+exp(-r*.7)*glow*.8);
      }
    `,additive)
    scene.add(new T.Mesh(new T.PlaneGeometry(32,24),sunset))
    const waves=material(`
      varying vec3 pos,slope;
      void main(){
        vec3 p=position;
        slope=vec3(0.,1.,0.);
        p.z=p.y-7.;
        p.x+=pointer.x*.4;
        p.y=-.35+.1*pointer.y;
        for(int i=0;i<8;i++){
          float k=float(i)+1.;
          float w=(p.x*sin(k*12.)+p.z)*k*(.67+warp*.6)+clock*sqrt(k);
          float wave=w+warp*sin(w*.52);
          float size=(.024+.11*gravity)*(.44+bands[i]);
          p.y+=sin(wave)*size/k;
          slope.xz-=vec2(sin(k*12.),1.)*cos(wave)*size*(.67+warp*.6)*(1.+warp*.52*cos(w*.52));
        }
        pos=p;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,`
      varying vec3 pos,slope;
      void main(){
        float ripple=sin(pos.z*51.+clock*2.+sin(pos.x*17.))*.034;
        vec3 normal=normalize(slope+vec3(ripple,0.,ripple*.7));
        vec3 ray=reflect(normalize(pos-cameraPosition),normal);
        float shimmer=pow(max(0.,dot(ray,normalize(vec3(.15+.16*drift*sin(clock),.24,-1.)))),48.);
        vec3 tint=mix(a,b,.5+.5*sin(ray.x*8.+ray.y*3.));
        vec3 col=tint*(.014+abs(ray.y)*.19)+shimmer*(.36+glow)*mix(d,vec3(1.),.42);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,{side:T.DoubleSide})
    scene.add(new T.Mesh(new T.PlaneGeometry(36,23,162,158),waves))
  }
  if(name==='Nebula'){
    scene.add(new T.Mesh(new T.PlaneGeometry(16,16),material(`
      varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,`
      varying vec2 p;
      void main(){
        vec2 uv=p-.17*pointer;
        float energy=0.;
        for(int i=0;i<12;i++){
          float z=float(i)*.19;
          vec3 q=vec3(uv*1.86,z+clock*.13);
          q.xy=turn(q.z*.46+drift*sin(clock*.26))*q.xy;
          for(int j=0;j<3;j++)q+=sin(q.zxy*2.2+clock*.15)*(.27+.23*warp);
          energy+=exp(-abs(q.y)*3.-dot(uv,uv)*.5)*(.055+.13*gravity)*(.7+bands[i]);
        }
        gl_FragColor=vec4(mix(a,b,.5+.5*sin(uv.x*3.+energy)),energy*(.33+glow*.65));
      }`,additive)))
  }
  return (t,fx)=>{core?.();update(fx.particles)}
}
