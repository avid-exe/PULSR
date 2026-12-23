import {settings} from '../visualizer/effects.js'

export function editor(box,change) {
  const names={shock:'Shockwaves',particles:'Particle bursts',glow:'Glow',punch:'Camera punch',trails:'Peak trails'}
  box.innerHTML=Object.entries(names).map(([k,title])=>
    '<label>'+title+'<input type="range" min="0" max="1" step=".05" id="'+k+'"><output for="'+k+'"></output></label>'
  ).join('')+'<fieldset class="choices"><legend>Twin Peaks count</legend><div>'+
    [0,2,3,4].map(n=>'<label><input type="radio" name="peaks" value="'+n+'"><span>'+(n||'Auto')+'</span></label>').join('')+'</div></fieldset>'
  function read(){
    const result={peaks:Number(box.querySelector(':checked').value)}
    for(const k in names) result[k]=box.querySelector('#'+k).valueAsNumber
    return result
  }
  function set(values){
    const fx=settings(values)
    for(const k in names){
      const slider=box.querySelector('#'+k)
      slider.value=fx[k]
      slider.nextSibling.value=Math.round(fx[k]*100)+'%'
      slider.style.setProperty('--progress',slider.nextSibling.value)
    }
    box.querySelector('[name=peaks][value="'+fx.peaks+'"]').checked=true
  }
  const twinControls=[box.querySelector('#trails').parentElement,box.querySelector('fieldset')]
  function setStyle(style){
    for(const control of twinControls) control.hidden=style!=='Twin Peaks'
  }
  function reset(){
    set({})
    change(read())
  }
  set({})
  box.oninput=()=>{const fx=read();set(fx);change(fx)}
  return {read,set,setStyle,reset}
}
