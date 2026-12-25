import {lifetime} from './effects.js'

// Deform texture coordinates, never the colour or opacity of the scene.
// The broad leading push and smaller return motion travel away from the record.
export function waveField(t,hits,strength,w,h,y) {
  if(!strength || !hits.length || !w || !h) return
  const side=Math.min(w,h),reach=Math.hypot(w/2,Math.max(y,h-y))
  const waves=[]
  for(let i=hits.length-1;i>=Math.max(0,hits.length-3);i--){
    const hit=hits[i],u=(t-hit.start)/lifetime
    if(u<=0 || u>=1) continue
    const retire=hits[i+2] ? Math.max(0,1-(t-hits[i+2].start)/.13) : 1
    const power=strength*Math.sqrt(hit.power)*Math.min(1,u*22)*(1-u*u)*retire
    if(power>.001) waves.push({radius:side*.12+reach*u*(1.55-.55*u),power})
  }
  if(!waves.length) return
  return (x,py)=>{
    const dx=x-w/2,dy=py-y,d=Math.sqrt(dx*dx+dy*dy)
    let offset=0
    for(const wave of waves){
      const phase=(d-wave.radius)/(side*.27)
      if(Math.abs(phase)<1) offset+=wave.power*Math.sin(phase*4.8)*(1-phase*phase)**2
    }
    // Ease to zero at the frame boundary so sampling cannot smear edge pixels.
    const edge=Math.min(1,Math.min(x,w-x,py,h-py)/(side*.09))
    return edge*side*.051*offset/Math.max(d,side*.15)
  }
}

const surfaces=new WeakMap()
export function releaseRipple(c){
  const surface=surfaces.get(c)
  if(surface){
    surface.dispose()
    surfaces.delete(c)
  }
}

export function ripple(c,t,hits,strength,centerY){
  const {width:w,height:h}=c.canvas
  const field=waveField(t,hits,strength,w,h,centerY)
  if(field) refract(c,field,w/2,centerY)
}

// Inverse radial mapping of the background behind the accretion disk.
export function lens(c,x,y,r,strength,twist=0){
  if(!strength || !r) return
  const {width:w,height:h}=c.canvas
  refract(c,(px,py)=>{
    const d2=((px-x)**2+(py-y)**2)/(r*r)
    return -strength*Math.min(1,1.25/(.25+d2))*Math.max(0,1-d2/36)**2
  },x,y,twist)
}

function refract(c,field,centerX,centerY,twist=0){
  const {width:w,height:h}=c.canvas
  let surface=surfaces.get(c)
  if(!surface || surface.w!==w || surface.h!==h){
    releaseRipple(c)
    const cols=Math.min(160,Math.ceil(w/Math.max(6,Math.min(w,h)/64)))
    const rows=Math.min(160,Math.ceil(h/Math.max(6,Math.min(w,h)/64)))
    const vertices=new Float32Array((cols+1)*(rows+1)*4)
    for(let j=0,k=0;j<=rows;j++) for(let i=0;i<=cols;i++,k+=4){
      vertices[k]=i/cols
      vertices[k+1]=j/rows
    }
    surface={w,h,cols,rows,vertices,...renderer(w,h,cols,rows)}
    surfaces.set(c,surface)
  }
  const v=surface.vertices
  for(let k=0;k<v.length;k+=4){
    const x=v[k],y=v[k+1],shift=field(x*w,y*h)
    const dx=x-centerX/w,dy=y-centerY/h
    if(twist && shift){
      // Rotate texture coordinates in pixel space so the warp stays round
      // in portrait exports. Keep the outer boundary pinned to the frame.
      const edge=Math.min(1,Math.min(x,1-x,y,1-y)*12)
      const a=twist*shift*edge
      const co=Math.cos(a)*(1+shift),si=Math.sin(a)*(1+shift)
      v[k+2]=Math.max(0,Math.min(.999999,centerX/w+dx*co-dy*si*h/w))
      v[k+3]=Math.max(0,Math.min(.999999,centerY/h+dy*co+dx*si*w/h))
    }else{
      v[k+2]=x+dx*shift
      v[k+3]=y+dy*shift
    }
  }
  surface.draw(c,v)
}

// Reuse a single indexed mesh and texture for every frame of this surface.
function renderer(w,h,cols,rows){
  const layer=document.createElement('canvas')
  layer.width=w
  layer.height=h
  const gl=layer.getContext('webgl',{antialias:false,depth:false,stencil:false})
  if(!gl || Math.max(w,h)>gl.getParameter(gl.MAX_TEXTURE_SIZE)) return software(w,h,cols,rows)
  const program=gl.createProgram()
  function shader(type,source){
    const s=gl.createShader(type)
    gl.shaderSource(s,source)
    gl.compileShader(s)
    gl.attachShader(program,s)
    gl.deleteShader(s)
  }
  shader(gl.VERTEX_SHADER,`
    attribute vec4 point;
    varying vec2 uv;
    void main(){
      gl_Position=vec4(point.xy*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
      uv=point.zw;
    }`)
  shader(gl.FRAGMENT_SHADER,`
    precision mediump float;
    uniform sampler2D image;
    varying vec2 uv;
    void main(){ gl_FragColor=texture2D(image,uv); }`)
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return software(w,h,cols,rows)
  gl.useProgram(program)
  const indices=new Uint16Array(cols*rows*6)
  for(let j=0,k=0;j<rows;j++) for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i,b=a+cols+1
    indices[k++]=a;indices[k++]=b;indices[k++]=a+1
    indices[k++]=a+1;indices[k++]=b;indices[k++]=b+1
  }
  const elements=gl.createBuffer(),points=gl.createBuffer(),texture=gl.createTexture()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,elements)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
  gl.bindBuffer(gl.ARRAY_BUFFER,points)
  gl.bufferData(gl.ARRAY_BUFFER,(cols+1)*(rows+1)*16,gl.DYNAMIC_DRAW)
  const loc=gl.getAttribLocation(program,'point')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0)
  const target=gl.TEXTURE_2D
  gl.bindTexture(target,texture)
  gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
  gl.texImage2D(target,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
  return {
    draw(c,v){
      if(gl.isContextLost()){releaseRipple(c);return}
      gl.bufferSubData(gl.ARRAY_BUFFER,0,v)
      gl.texSubImage2D(target,0,0,0,gl.RGBA,gl.UNSIGNED_BYTE,c.canvas)
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
      c.save()
      c.setTransform(1,0,0,1,0,0)
      c.globalCompositeOperation='copy'
      c.drawImage(layer,0,0)
      c.restore()
    },
    dispose(){
      gl.deleteTexture(texture)
      gl.deleteBuffer(points)
      gl.deleteBuffer(elements)
      gl.deleteProgram(program)
      layer.width=layer.height=0
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

// Without WebGL, interpolate the same mesh one scanline at a time.
function software(w,h,cols,rows){
  const output=new ImageData(w,h),pixels=new Uint32Array(output.data.buffer)
  return {dispose(){},draw(c,v){
    const source=new Uint32Array(c.getImageData(0,0,w,h).data.buffer)
    const stride=(cols+1)*4
    for(let y=0;y<h;y++){
      const row=(y+.5)*rows/h,j=Math.floor(row),f=row-j
      for(let i=0;i<cols;i++){
        const a=j*stride+i*4+2,b=a+stride
        const x0=(v[a]*(1-f)+v[b]*f)*w,y0=(v[a+1]*(1-f)+v[b+1]*f)*h
        const dx=((v[a+4]*(1-f)+v[b+4]*f)*w-x0)*cols/w
        const dy=((v[a+5]*(1-f)+v[b+5]*f)*h-y0)*cols/w
        const left=i*w/cols,right=(i+1)*w/cols
        for(let x=Math.round(left);x<Math.round(right);x++){
          const t=x+.5-left
          pixels[y*w+x]=source[Math.floor(y0+dy*t)*w+Math.floor(x0+dx*t)]
        }
      }
    }
    c.putImageData(output,0,0)
  }}
}
