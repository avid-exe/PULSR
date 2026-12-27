import * as T from 'three'

const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending}
const center=`
  uniform vec2 origin;
  vec2 center(){return origin;}
`

function singularity(scene,material,u,hole){
  const core=new T.Mesh(new T.SphereGeometry(1,72,48),new T.MeshBasicMaterial({color:0x010106}))
  scene.add(core)
  // Fold the far side around the shadow. Bass moves the gas, leaving the core steady.
  if(hole){
    const disk=material(center+`
      varying vec2 tex;
      void main(){
        float theta=uv.x*tau;
        float core=.21+.21*gravity;
        float r=core*1.13+uv.y*1.66;
        float depth=r*sin(theta);
        float farSide=smoothstep(0.,core,-depth);
        float wave=0.;
        for(int i=0;i<3;i++){
          float offset=(impulses[i].x-.085-.24*uv.y)/.085;
          float envelope=max(0.,1.-offset*offset);
          wave=max(wave,impulses[i].y*envelope*envelope);
        }
        float lift=boom*hit*(1.-uv.y)*(1.-uv.y);
        float orbit=r+core*(.16*lift+.19*wave*boom);
        depth=orbit*sin(theta);
        float x=orbit*cos(theta);
        float y=-depth*(.18-.1*pointer.y+.09*drift*cos(clock*.67))
          *(1.+boom*(.2*bands[int(uv.y*11.)]+.16*wave));
        float arc=core*1.55*warp*exp(-x*x/(core*core*1.6));
        y+=farSide*(1.+.13*lift)*arc*abs(sin(theta));
        vec2 pos=turn(.16-.35*pointer.x-.21*drift*sin(clock*.43))*vec2(x,y);
        vec3 p=vec3(pos+center(),depth*.4);
        tex=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,`
      varying vec2 tex;
      void main(){
        float x=tex.x*tau,y=tex.y;
        float radius=(.21+.21*gravity)*1.13+y*1.66;
        float rot=x-clock*.55/(radius*sqrt(radius));
        float grain=sin(rot*5.+sin(12.*x+clock)+y*64.);
        float gas=.83+.34*cos(133.*y+grain*2.)+.22*sin(301.*y+rot*3.);
        float bright=exp(-y*3.2)*(.84+.34*sin(rot*2.+grain))*(1.+boom*hit*1.8);
        vec3 tint=mix(d,mix(a,b,.5+.48*sin(8.*y+rot)),smoothstep(.0,.22,y));
        vec3 col=tint*(.32+gas*.88)+vec3(.69)*exp(-y*22.);
        float wave=exp(-pow(abs(y-fract(max(0.,age)*1.3)) * 19.,2.))*step(0.,age)*step(age,.77);
        gl_FragColor=vec4(col,.24*clamp((bright+.42*wave)*(.9+.54*glow)*(1.-y),0.,1.));
      }`,{...additive,side:T.DoubleSide,forceSinglePass:true})
    scene.add(new T.Mesh(new T.PlaneGeometry(1,1,192,64),disk))
  }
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
  if(!hole)scene.add(new T.Mesh(new T.PlaneGeometry(2,2),rim))
  return ()=>{
    core.position.set(u.origin.value.x,u.origin.value.y,0)
    core.scale.setScalar((.21+.21*u.gravity.value)*(hole?1+.14*u.hit.value*u.boom.value:1))
  }
}

function dust(scene,material,name){
  const mode=['Black Hole','Supernova','Event Horizon','Nebula','Cosmic Ocean'].indexOf(name)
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
      if(MODE==1){
        float elapsed=max(0.,age);
        float blast=step(0.,age)*smoothstep(.16,.51,elapsed)*exp(-max(0.,elapsed-.8)*.64);
        float h=z*2.-1.;
        float radius=(.27+.35*q+.13*bass)*(1.-step(0.,age)*.73*(1.-smoothstep(.1,.27,elapsed)))+blast*(.4+2.2*gravity)*q;
        theta+=clock*.17+sin(clock+q*12.)*warp*.38;
        p=vec3(cos(theta)*sqrt(1.-h*h),h,sin(theta)*sqrt(1.-h*h))*radius;
        size*=1.3+blast;
      }else if(MODE==2){
        float s=fract(z+clock*(.09+.16*gravity));
        theta+=s*s*.55*gravity;
        float r=.2+q*3.;
        p=vec3(cos(theta)*r,sin(theta)*r,s*9.-5.3);
        opacity*=sin(s*3.14159);
        size*=1.+warp*(5.+s*20.+bass*8.);
      }else if(MODE==3){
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
      if(MODE==2)p=vec2(dot(axis,p),dot(vec2(-axis.y,axis.x),p)*(1.+warp*9.));
      float intensity=max(0.,1.-length(p));
      gl_FragColor=vec4(mix(a,b,tint),intensity*opacity*(.5+glow));
    }`,{...additive,defines:{MODE:mode}})
  const points=new T.Points(geo,shader)
  points.frustumCulled=false
  scene.add(points)
  return density=>geo.setDrawRange(0,Math.floor((mode===4?560:6200)*density))
}

export function space({name,scene,material,u}){
  if(!['Black Hole','Event Horizon','Supernova','Nebula','Cosmic Ocean'].includes(name))return
  const update=name==='Black Hole'?null:dust(scene,material,name)
  const core=['Black Hole','Event Horizon'].includes(name)?singularity(scene,material,u,name==='Black Hole'):null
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
    scene.add(new T.Mesh(new T.PlaneGeometry(36,21,162,144),waves))
  }
  if(name==='Nebula'||name==='Supernova'){
    const nebula=name==='Nebula'
    scene.add(new T.Mesh(new T.PlaneGeometry(12,7),material(`
      varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,`
      varying vec2 p;
      void main(){
        vec2 uv=p-.17*pointer;
        float energy=0.;
        if(CLOUD==1){
          for(int i=0;i<12;i++){
            float z=float(i)*.19;
            vec3 q=vec3(uv*1.86,z+clock*.13);
            q.xy=turn(q.z*.46+drift*sin(clock*.26))*q.xy;
            for(int j=0;j<3;j++)q+=sin(q.zxy*2.2+clock*.15)*(.27+.23*warp);
            energy+=exp(-abs(q.y)*3.-dot(uv,uv)*.5)*(.055+.13*gravity)*(.7+bands[i]);
          }
        }else energy=exp(-length(uv)*4.)*(1.2+bass);
        gl_FragColor=vec4(mix(a,b,.5+.5*sin(uv.x*3.+energy)),energy*(.33+glow*.65));
      }`,{...additive,defines:{CLOUD:nebula?1:0}})))
  }
  return (t,fx)=>{core?.();update?.(fx.particles)}
}
