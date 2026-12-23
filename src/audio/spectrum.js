// Same twelve bands as the desktop meter. Edges are expressed in Hz.
const edges = [22,65,108,172,280,452,732,1184,1916,3101,5017,8118,16538]

export function createMeter(sampleRate, fftSize) {
  const bins = edges.map(hz => Math.min(fftSize/2, Math.round(hz * fftSize / sampleRate)))
  const peaks = new Float32Array(12)
  const levels = new Float32Array(12)
  return (db, dt = 1/60) => {
    for (let i=0; i<12; i++) {
      let power = 0
      for (let j=bins[i]; j<bins[i+1]; j++) power += 10 ** (db[j]/10)
      const signal = Math.sqrt(power)
      peaks[i] = Math.max(.005, signal, peaks[i] * Math.exp(-dt/2.6))
      levels[i] = Math.max(signal / peaks[i], levels[i] * Math.exp(-dt/.13))
    }
    return levels
  }
}

// Smooth interpolation, mirrored about the vertical axis.
export function bandPosition(angle) {
  const index = Math.abs(Math.atan2(Math.cos(angle),Math.sin(angle))) * 11 / Math.PI
  const lo = Math.floor(index)
  const blend = .5 - .5 * Math.cos(Math.PI * (index-lo))
  return lo+blend
}
export function sampleBand(bands,position){
  const lo=Math.floor(position),blend=position-lo
  return bands[lo]*(1-blend) + bands[Math.min(11,lo+1)]*blend
}
export function contour(bands,angle){
  return sampleBand(bands,bandPosition(angle))
}
// Track rising low-frequency energy independently so a held bass note
// doesn't mask the next kick in a neighbouring band.
export function createImpact() {
  const previous=new Float32Array(3)
  let punch=0
  return (levels,dt,amount=1)=>{
    let rise=0,low=0
    for(let i=0;i<3;i++) {
      const weight=[1,.95,.65][i]
      low=Math.max(low,levels[i]*weight)
      rise=Math.max(rise,(levels[i]-previous[i])*weight)
      previous[i]=levels[i]
    }
    punch=Math.max(punch*Math.exp(-dt/.105),Math.min(1,Math.max(0,rise-.035)*2.5))
    return Math.min(1,amount*(.28*low*low+.72*punch))
  }
}

