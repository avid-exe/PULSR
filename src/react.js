import {createElement,useEffect,useRef} from 'react'
import {createPulsr} from './pulsr.js'

export function Pulsr({analyser,cover,sensitivity=1,palette,variant='Orbit',size=160,...props}) {
  const canvas=useRef(null)
  useEffect(()=>{
    const ring=createPulsr(canvas.current,{analyser,sensitivity,palette,variant})
    if(cover) ring.setCover(cover).catch(()=>{})
    return ()=>ring.destroy()
  },[analyser,cover,sensitivity,palette,variant])
  return createElement('canvas',{'aria-label':'Music spectrum',...props,ref:canvas.current,
    style:{width:size,height:size,...props.style}})
}
