import {surfaceHover} from '../visualizer/hover.js'
import {settings} from '../visualizer/effects.js'
import {createMeter,createImpact} from '../audio/spectrum.js'
import {scene} from '../visualizer/scenes.js'
import {releaseRipple} from '../visualizer/ripple.js'
import {palettes} from '../visualizer/ring.js'
import {artwork} from '../audio/cover.js'

export {createMeter, palettes}

// The caller owns the audio graph. This widget only reads FFT data or levels.
export function createPulsr(canvas,{analyser, variant="Orbit", sensitivity=1, palette=palettes[0], effects}={}) {
  const fx=settings(effects)
  const c=canvas.getContext('2d')
  if(!c) throw new Error('PULSR needs a 2D canvas')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const samples=analyser && variant==='Waveform' ? new Float32Array(512) : null
  const levels=new Float32Array(12)
  const detectImpact=createImpact()
  let impact=0
  const bins=analyser && new Float32Array(analyser.frequencyBinCount)
  const meter=analyser && createMeter(analyser.context.sampleRate,analyser.fftSize)
  let colors=palette, cover, revision=0, disposed=false, visible=true
  let frame=0, last=0, received=-Infinity, clock=0, pending=false

  const hover=surfaceHover(canvas,()=>variant,motion,()=>{if(!frame && visible) draw()})
  function draw() {
    fx.hover=hover.sample()
    if(canvas.width && canvas.height) scene(c,levels,colors,sensitivity,clock,cover,variant,1,samples,motion.matches?0:impact,fx)
  }
  function schedule() {
    if(!disposed && visible && !document.hidden && !frame)
      frame=requestAnimationFrame(tick)
  }
  function tick(now) {
    frame=0
    const dt=(now-last)/1000
    if(dt>=(motion.matches ? .2 : 1/60-.001)) {
      last=now
      if(analyser) {
        analyser.getFloatFrequencyData(bins)
        if(samples) analyser.getFloatTimeDomainData(samples)
        levels.set(meter(bins,dt))
      } else if(!pending && now-received>90) {
        for(let i=0;i<12;i++) levels[i]*=Math.exp(-dt/.12)
      }
      pending=false
      impact=detectImpact(levels,dt)
      const energy=Math.max(...levels)
      if(!motion.matches) clock+=Math.min(.06,dt)
      draw()
      if(!analyser && energy<.002) return
    }
    schedule()
  }
  const size=new ResizeObserver(()=>{
    const ratio=Math.min(devicePixelRatio,2)
    canvas.width=Math.round(canvas.clientWidth*ratio)
    canvas.height=Math.round(canvas.clientHeight*ratio)
    draw()
  })
  const intersection=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    if(visible) schedule()
  })
  size.observe(canvas)
  intersection.observe(canvas)
  document.addEventListener('visibilitychange',schedule)
  schedule()

  return {
    tune(gain,effects){
      if(disposed) return
      sensitivity=gain
      Object.assign(fx,settings(effects))
      if(!analyser) schedule()
    },
    push(values) {
      if(disposed) return
      if(analyser) throw new Error('Choose either an analyser or push()')
      if(values.length!==12) throw new RangeError('Expected twelve levels')
      const scale=values instanceof Uint8Array ? 255 : 1
      for(let i=0;i<12;i++) levels[i]=Math.min(1,Math.max(0,values[i]/scale || 0))
      received=performance.now()
      pending=true
      schedule()
    },
    async setCover(source) {
      if(disposed) return
      const id=++revision
      let result
      if(source) {
        let blob=source
        if(!(source instanceof Blob)) {
          const res=await fetch(source)
          if(!res.ok) throw new Error('Cover unavailable')
          blob=await res.blob()
        }
        result=await artwork(blob)
      }
      if(disposed || revision!==id) return
      cover=result?.cover
      colors=result?.palette || palette
      draw()
    },
    destroy() {
      disposed=true
      hover.destroy()
      releaseRipple(c)
      cancelAnimationFrame(frame)
      size.disconnect()
      intersection.disconnect()
      document.removeEventListener('visibilitychange',schedule)
      c.clearRect(0,0,canvas.width,canvas.height)
    }
  }
}
