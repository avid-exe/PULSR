import * as T from 'three'
import {travel,tunnelWave} from '../tunnel.js'

function city(scene,material){
  const haze=new T.Mesh(new T.PlaneGeometry(54,32),material(`
    varying vec2 uvp;
    void main(){uvp=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(position.xy,-38.,1.);}
  `,`
    varying vec2 uvp;
    void main(){
      float haze=exp(-.17*length(uvp));
      gl_FragColor=vec4(mix(a,b,.5+.5*sin(uvp.x*.27)),haze*(.24+.61*glow));
    }
  `,{transparent:true,depthWrite:false}))
  scene.add(haze)
  const towers=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material(`
    varying vec3 local;varying float light,dist;
    void main(){
      float i=float(gl_InstanceID);
      float side=mod(i,2.)*2.-1.;
      float lane=mod(floor(i/2.),2.);
      float block=floor(i/4.);
      float z=mod(block-clock*2.,40.);
      float id=block+40.*floor((clock*2.+40.-block)/40.)+mod(i,4.)*13.;
      float q=fract(sin(id*7.13)*7123.61);
      light=bands[int(mod(id,12.))];
      float h=(.9+3.9*q)*(gravity+.5)+light*.86;
      vec3 p=position*vec3(.93,h,.89);
      p.x+=side*(1.03+warp+lane*1.1)+pointer.x*.27;
      p.z+=4.-z;
      p.y+=h*.5-.94+.18*drift*sin(clock*.62)+pointer.y*.37;
      local=position*vec3(1.,h,1.)+vec3(0.,h*.5,0.);
      dist=z;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,`
    varying vec3 local;varying float light,dist;
    void main(){
      vec2 uv=vec2(local.x+local.z,local.y)*vec2(9.,14.);
      vec2 cell=fract(uv);
      float windows=step(.27,cell.x)*step(.42,cell.y);
      float lit=step(.57-density*.27,fract(sin(dot(floor(uv),vec2(54.,31.)))*7614.77));
      vec3 tint=mix(a,b,.5+.5*sin(dist*.37+local.y));
      float edge=smoothstep(.487,.499,min(abs(local.x),abs(local.z)));
      vec3 col=tint*(.021+.17*edge+windows*lit*(.16+light*.86)*(.5+glow));
      gl_FragColor=vec4(mix(col,b*.36*glow,1.-exp(-dist*.065)),1.);
      #include <colorspace_fragment>
    }`),160)
  towers.frustumCulled=false
  scene.add(towers)
  const road=material(`
    varying vec2 p;
    void main(){
      p=position.xy;
      gl_Position=projectionMatrix*viewMatrix*vec4(p.x,-.95+.18*drift*sin(clock*.62)+pointer.y*.37,p.y-16.,1.);
    }`,`
    varying vec2 p;
    void main(){
      float x=abs(p.x),z=p.y-clock*2.;
      float rail=abs(x-(.52+warp));
      float spec=pow(abs(sin(81.*p.x+sin(33.*z)*.32)),9.);
      vec3 col=mix(a,b,step(0.,p.x))*(.018+.05*spec+(.26+glow)*exp(-rail*7.)*(.21+spec)+exp(-rail*97.));
      col+=vec3(.58)*step(x,.013)*step(.59,fract(z));
      gl_FragColor=vec4(mix(col,b*.31*glow,smoothstep(4.,32.,16.-p.y)),1.);
      #include <colorspace_fragment>
    }`,{side:T.DoubleSide})
  scene.add(new T.Mesh(new T.PlaneGeometry(12,40),road))
  return ()=>{}
}

export function flight({name,scene,material,u}){
  if(name==='Infinite City')return city(scene,material)
  if(name==='Inside the Bass'){
    const geometry=new T.BufferGeometry()
    const positions=new T.BufferAttribute(new Float32Array(54*120*6),3)
    const colors=new T.BufferAttribute(new Float32Array(positions.array.length),3)
    geometry.setAttribute('position',positions);geometry.setAttribute('color',colors)
    const bars=new T.LineSegments(geometry,new T.LineBasicMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending}))
    bars.frustumCulled=false;scene.add(bars)
    const palette=[new T.Color(),new T.Color(),new T.Color()]
    return (t,fx,rhythm,cover,tints,mobile)=>{
      palette.forEach((col,i)=>col.set(tints[i]))
      const wave=tunnelWave(t,rhythm.hits,fx)
      const distance=travel(t,rhythm.hits,fx.punch)
      const rows=mobile?39:54,columns=64+Math.round(fx.particles*56)
      let n=0
      for(let z=0;z<rows;z++){
        const depth=(z+1.2-distance%1)*.53
        const bend=depth*.047
        const x=bend*Math.sin(t*.65+depth*.17),y=bend*.7*Math.cos(t*.78+depth*.18)
        const radius=wave?.(4/depth)??1
        for(let j=0;j<columns;j++){
          const angle=j*Math.PI*2/columns+fx.twist*(depth*.18+t*.67)
          const level=u.bands.value[j%12]
          const r=radius*(1+Math.sin(angle*5+t)*.084+.16*level)
          const light=(.5+level*.55+fx.glow*.55)*Math.min(1,6/depth)
          const tint=palette[(z+Math.floor(distance))%3]
          for(let k=0;k<2;k++){
            const q=r+k*(.047+.15*level)
            positions.setXYZ(n,x+q*Math.cos(angle),y+q*Math.sin(angle),4-depth)
            colors.setXYZ(n++,light*tint.r,light*tint.g,light*tint.b)
          }
        }
      }
      geometry.setDrawRange(0,n);positions.needsUpdate=colors.needsUpdate=true
    }
  }
  if(name!=='Wormhole')return
  const tube=material(`
    varying vec2 tex;
    void main(){
      tex=uv;
      float depth=.4+uv.y*39.;
      float theta=uv.x*tau+.12*depth+.16*clock;
      float radius=1.7+.1*warp*sin(8.*theta+depth-clock*3.)+.19*bass*sin(depth*1.2-clock*4.);
      vec2 p=radius*vec2(cos(theta),sin(theta));
      float bend=gravity*min(depth*.28,3.7);
      p+=bend*vec2(sin(clock*.54+depth*.31),cos(clock*.23+depth*.34));
      p+=pointer*.53+drift*.17*vec2(cos(clock),sin(clock));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,4.-depth,1.);
    }`,`
    varying vec2 tex;
    void main(){
      float s=tex.x*tau,z=tex.y;
      float wave=warp*sin(7.*s+z*9.+clock);
      float flow=z*24.+clock*2.4+2.*(1.-exp(-max(0.,age)*2.));
      float stripe=pow(.5+.5*cos(s*62.+wave),11.);
      float ring=pow(.5+.5*cos(flow*tau+wave),21.);
      float flare=pow(.5+.5*cos(flow*1.4),13.);
      vec3 col=mix(a,b,.5+.5*sin(3.*s-clock+z*5.));
      col*=.014+stripe*(.1+flare*.5)+ring*(.05+bass*.18)+glow*flare*.08;
      float spark=pow(max(0.,cos(s*89.+wave)),36.)*pow(max(0.,sin(flow*1.7+s*4.)),18.);
      col+=d*density*spark;
      gl_FragColor=vec4(col*(1.-smoothstep(.67,1.,z)),1.);
      #include <colorspace_fragment>
    }`,{side:T.DoubleSide})
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1,128,144),tube)
  mesh.frustumCulled=false;scene.add(mesh)
  return ()=>{}
}
