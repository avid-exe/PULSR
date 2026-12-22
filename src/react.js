import {createElement,useEffect,useRef} from 'react'
import {createPulsr} from './pulsr.js'

export function Pulsr({analyser,cover,sensitivity=1,effects,palette,variant='Orbit',size=160,...props}) {
  const canvas=useRef(null)
  useEffect(()=>{
    const ring=createPulsr(canvas.current,{analyser,sensitivity,effects,palette,variant})
    if(cover) ring.setCover(cover).catch(()=>{})
    return ()=>ring.destroy()
  },[analyser,cover,sensitivity,effects,palette,variant])
  return createElement('canvas',{'aria-label':'Music spectrum',...props,ref:canvas.current,
    style:{width:size,height:size,...props.style}})
}
