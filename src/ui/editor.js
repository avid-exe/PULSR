import {cinemaStyles,cosmicStyles} from '../visualizer/styles.js'
import {settings,waveRate,waveSpan} from '../visualizer/effects.js'

export function editor(box,change) {
  const tunnelNames={waveSpeed:'Wave speed',waveWidth:'Wave width',twist:'Tunnel twist'}
  const space={gravity:'Gravity',travelSpeed:'Travel speed',distortion:'Distortion',drift:'Camera motion',dive:'Dive on drops'}
  const cuts={pace:'Cut frequency',blend:'Transition time'}
  const names={...cuts,...space,shock:'Shockwaves',...tunnelNames,particles:'Particle bursts',glow:'Glow',punch:'Camera punch',trails:'Peak trails'}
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
      const percent=Math.round(fx[k]*100)+'%'
      const scale=k==='waveSpeed'?waveRate:k==='waveWidth'?waveSpan:null
      slider.disabled=Boolean(scale && !fx.shock)
      slider.nextSibling.value=scale?scale(fx[k]).toFixed(2)+'\u00d7':percent
      slider.setAttribute('aria-valuetext',slider.nextSibling.value)
      slider.style.setProperty('--progress',percent)
    }
    box.querySelector('[name=peaks][value="'+fx.peaks+'"]').checked=true
  }
  const twinControls=[box.querySelector('#trails').parentElement,box.querySelector('fieldset')]
  function setStyle(style){
    const director=style==='Director Mode'
    const cinematic=cinemaStyles.includes(style)
    const cosmic=cosmicStyles.includes(style)||cinematic
    for(const key in cuts) box.querySelector('#'+key).parentElement.hidden=!director
    const tunnel=style==='Inside the Bass'
    const labels={
      'Infinite City':['Tower height','Street width'],
      Ferrofluid:['Spike height','Spikes'],
      'Cover Burst':['Scatter','Swirl'],
      'Director Mode':['Intensity','Distortion'],
      Wormhole:['Bend','Warp'],
      'Black Hole':['Gravity','Lensing'],
      Supernova:['Blast radius','Turbulence'],
      'Event Horizon':['Gravity','Star stretch'],
      'Cosmic Ocean':['Wave height','Choppiness'],
      Nebula:['Cloud depth','Turbulence']
    }
    for(const key in space){
      const row=box.querySelector('#'+key).parentElement
      row.hidden=!cosmic || (key==='dive' && style!=='Black Hole')
      if(key==='travelSpeed') row.firstChild.nodeValue=style==='Cover Burst'?'Particle speed':space.travelSpeed
      if(key==='drift') row.firstChild.nodeValue=style==='Cover Burst'?'Parallax':space.drift
      if(cosmic && key==='gravity') row.firstChild.nodeValue=labels[style][0]
      if(cosmic && key==='distortion') row.firstChild.nodeValue=labels[style][1]
    }
    for(const key of ['shock','punch']) box.querySelector('#'+key).parentElement.hidden=cosmic
    for(const key in tunnelNames) box.querySelector('#'+key).parentElement.hidden=!tunnel
    for(const [key,label] of Object.entries({shock:'Wave strength',particles:'Particles',glow:'Ambient glow'})){
      box.querySelector('#'+key).parentElement.firstChild.nodeValue=tunnel?label:cosmic && key==='particles'?'Particles':names[key]
    }
    for(const control of twinControls) control.hidden=style!=='Twin Peaks'
  }
  function reset(){
    set({})
    change(read())
  }
  set({})
  setStyle()
  box.oninput=()=>{const fx=read();set(fx);change(fx)}
  return {read,set,setStyle,reset}
}
