// A single lazy WebGL2 surface feeds the existing 2D compositor, including
// the recorder. Never take ownership of the host canvas or its context.
const vertex=`#version 300 es
precision highp float;
uniform vec4 motion;
uniform vec4 shape;
uniform vec2 pointer;
uniform float side;
out vec3 position;
out vec2 uv;
const float tau=6.2831853;
float hash(vec2 p){return fract(sin(dot(p,vec2(47.3,81.7)))*25463.7);}
mat2 rot(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
  float t=motion.x;
#ifdef COVER
  int n=int(shape.x);
  uv=(vec2(gl_VertexID%n,gl_VertexID/n)+.5)/float(n);
  vec2 p=uv*2.-1.;
  float seed=hash(uv);
  float a=seed*tau+.3*t;
  float flight=shape.y*(.27+.87*hash(uv.yx));
  p+=flight*(p*1.37+vec2(sin(a),cos(a))*.8);
  p=rot(flight*shape.z*3.5)*p+pointer*seed*shape.w*.37;
  gl_Position=vec4(p*vec2(.42,-.42),seed*.5,1.);
  gl_PointSize=max(1.,side*.42/float(n)*(1.14-.48*shape.y));
  position=vec3(p,seed);
#else
  int n=int(shape.x);
  int quad=gl_VertexID/6;
  int corner=gl_VertexID%6;
  int u=quad%n+((corner==1||corner==4||corner==5)?1:0);
  int v=quad/n+((corner==2||corner==3||corner==5)?1:0);
  vec2 a=vec2(float(u)/float(n),float(v)/float(n)-.25)*tau;
  vec3 p=vec3(cos(a.y)*cos(a.x),sin(a.y),cos(a.y)*sin(a.x));
  vec3 q=p;
  q.xz=rot(.45*t)*q.xz;
  q.xy=rot(.28*t)*q.xy;
  float freq=5.+shape.y*12.;
  vec3 field=cos(q*freq+vec3(sin(t),cos(t*.7),sin(t*.3)));
  float peaks=pow(max(0.,dot(field,field)/3.),5.);
  vec2 diff=p.xy-pointer;
  float pull=shape.z*exp(-dot(diff,diff)*5.)*max(0.,p.z);
  float radius=.47+.064*motion.y+.023*sin(5.*q.x+t)*cos(6.*q.y-t)
    +shape.w*(.19+.18*motion.y+.36*motion.z)*peaks+.19*pull;
  position=p*min(radius,.98);
  gl_Position=vec4(position.xy,-position.z*.7,1.);
  uv=vec2(0.);
#endif
}`
const fragment=`#version 300 es
precision highp float;
uniform sampler2D art;
uniform vec3 tint[3];
uniform vec4 motion;
in vec3 position;
in vec2 uv;
out vec4 color;
void main(){
#ifdef COVER
  color=texture(art,uv);
  color.rgb*=1.+motion.w*.34*position.z;
#else
  vec3 normal=normalize(cross(dFdx(position),dFdy(position)));
  vec3 ray=reflect(vec3(0.,0.,-1.),normal);
  float edge=pow(1.-abs(normal.z),3.);
  float strip=pow(max(0.,1.-abs(ray.y-.28*sin(ray.x*4.)-.25)),9.);
  float shine=pow(max(0.,dot(ray,normalize(vec3(-.55,.64,.47)))),24.);
  vec3 base=mix(tint[0],tint[2],.5+.5*ray.x);
  vec3 metal=vec3(.024,.03,.045)+base*(.04+.31*max(0.,ray.y))
    +tint[1]*(strip*.85+edge*.85)+base*pow(abs(ray.y),8.)
    +vec3(shine+strip*.32+edge*.25);
  color=vec4(metal*(.84+.35*motion.w),1.);
#endif
}`
let device
function create(){
  const surface=document.createElement('canvas')
  const gl=surface.getContext('webgl2',{antialias:false,alpha:true,premultipliedAlpha:false})
  if(!gl) return null
  surface.addEventListener('webglcontextlost',e=>e.preventDefault())
  const programs=new Map()
  let texture,source
  surface.addEventListener('webglcontextrestored',()=>{
    programs.clear()
    texture=source=null
  })
  function program(cover){
    if(programs.has(cover)) return programs.get(cover)
    const p=gl.createProgram()
    for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,cover?code.replace('300 es','300 es\n#define COVER'):code)
      gl.compileShader(shader)
      gl.attachShader(p,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
      gl.deleteProgram(p)
      programs.set(cover,null)
      return null
    }
    const locations={p}
    for(const key of ['side','shape','motion','pointer','tint[0]']) locations[key]=gl.getUniformLocation(p,key)
    programs.set(cover,locations)
    return locations
  }
  return (c,r,mobile,palette,image,shape,motion,pointer)=>{
    if(gl.isContextLost()) return false
    const u=program(Boolean(image))
    if(!u) return false
    const size=Math.min(mobile?512:1536,Math.max(96,Math.ceil(2*r)))
    if(surface.width!==size || surface.height!==size) surface.width=surface.height=size
    gl.viewport(0,0,size,size)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.useProgram(u.p)
    gl.uniform1f(u.side,size)
    gl.uniform4fv(u.shape,shape)
    gl.uniform4fv(u.motion,motion)
    gl.uniform2fv(u.pointer,pointer)
    const n=shape[0]
    if(image){
      if(!texture){
        texture=gl.createTexture()
        gl.bindTexture(gl.TEXTURE_2D,texture)
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
      }
      if(source!==image){
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
        source=image
      }
      gl.disable(gl.DEPTH_TEST)
      gl.drawArrays(gl.POINTS,0,n*n)
    }else{
      gl.enable(gl.DEPTH_TEST)
      gl.uniform3fv(u['tint[0]'],palette.flatMap(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)))
      gl.drawArrays(gl.TRIANGLES,0,3*n*n)
    }
    if(gl.isContextLost()) return false
    c.drawImage(surface,-r,-r,2*r,2*r)
    return true
  }
}

export function accelerated(...args){
  try{
    if(device===undefined) device=create()
    return device?.(...args)??false
  }catch{
    device=null
    return false
  }
}
