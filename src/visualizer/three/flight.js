import * as T from 'three'
import {travel,tunnelWave} from '../tunnel.js'

export function flight({name,scene,material,u}){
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
