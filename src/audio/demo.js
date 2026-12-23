// A 16-bar original loop. Render PCM locally so play, pause and seek
// follow exactly the same path as a dropped file.
export function makeDemo() {
  const rate = 24000, beat = .6, count = 64*beat*rate
  const bytes = new ArrayBuffer(44+count*2)
  const view = new DataView(bytes)
  const word = (i,n) => view.setUint16(i,n,true)
  const size = (i,n) => view.setUint32(i,n,true)
  const tag = (i,s) => [...s].forEach((c,j)=>view.setUint8(i+j,c.charCodeAt(0)))
  tag(0,'RIFF')
  size(4,36+count*2)
  tag(8,'WAVEfmt ')
  size(16,16)
  word(20,1)
  word(22,1)
  size(24,rate)
  size(28,rate*2)
  word(32,2)
  word(34,16)
  tag(36,'data')
  size(40,count*2)
  const tau = Math.PI*2
  const chords = [[110,165,220,262,330],[87.31,131,220,262,330],[131,196,247,294,392],[98,147,196,247,330]]
  let seed = 42
  let last = 0
  for(let i=0;i<count;i++) {
    const b=i/(rate*beat), t=b*beat, u=(b%1)*beat, h=(b%.5)*beat
    const chord=chords[Math.floor(b/4)%4]
    const kick=.56*Math.sin(tau*49*u+10*(1-Math.exp(-42*u)))*Math.exp(-10*u)
    const bass=.21*Math.sin(tau*chord[0]/2*u)*Math.sin(Math.PI*u/beat)**2
    const pad=.065*Math.sin(Math.PI*(b%4)/4)**.6 *
      (Math.sin(tau*chord[1]*t)+Math.sin(tau*chord[2]*t)+Math.sin(tau*chord[3]*t))
    const note=chord[[2,4,3,1,4,2,3,4][Math.floor(b*2)%8]]
    const keys=.15*Math.sin(tau*note*2*h+1.4*Math.sin(tau*note*h))*
      Math.exp(-10*h)*Math.min(1,h*100)*Math.min(1,(.3-h)*50)
    seed = (seed*16807)%2147483647
    const noise=seed/2147483647-.5
    const hats=(noise-last)*.14*Math.exp(-52*h)
    last=noise
    const snare=(b%2>=1 ? .23*noise*Math.exp(-17*u) : 0)
    word(44+i*2,Math.round(26000*(kick+bass+pad+keys+hats+snare)))
  }
  return new Blob([bytes],{type:'audio/wav'})
}
