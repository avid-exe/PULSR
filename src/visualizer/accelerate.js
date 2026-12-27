import {immersiveStyles} from './styles.js'
import {enableThree} from './scenes.js'

const supported=new Set([...immersiveStyles,'3D Vinyl','Cassette','Liquid Chrome'])
let loading
export function prepareThree(style,redraw){
  if(loading||!supported.has(style))return
  loading=import('./three/render.js').then(({createRenderer})=>{
    const draw=createRenderer()
    if(!draw)return
    enableThree(draw)
    redraw?.()
  }).catch(error=>console.warn('Using Canvas rendering',error))
}
