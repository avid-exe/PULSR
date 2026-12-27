import {threeStyles} from './styles.js'
import {enableThree} from './scenes.js'

let loading
export function prepareThree(style,redraw){
  if(loading||!threeStyles.has(style))return
  loading=import('./three/render.js').then(({createRenderer})=>{
    const draw=createRenderer()
    if(!draw)return
    enableThree(draw)
    redraw?.()
  }).catch(error=>console.warn('Using Canvas rendering',error))
}
