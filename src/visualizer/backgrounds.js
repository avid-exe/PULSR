// Percentage controls are relative to the responsive canvas dimensions.
export const backgrounds={
  Grid:[
    ['gridSize','Square size',40,240,5,100,'size'],
    ['gridOpacity','Line opacity',0,100,1,12,'opacity']
  ],
  'Liquid silk':[
    ['silkFolds','Folds',2,8,1,4,'folds'],
    ['silkFlow','Flow speed',0,250,5,100,'speed'],
    ['silkOpacity','Silk opacity',0,100,1,32,'opacity']
  ],
  Topography:[
    ['topoSpacing','Line spacing',50,220,5,100,'spacing'],
    ['topoMotion','Drift speed',0,250,5,80,'speed'],
    ['topoOpacity','Line opacity',0,100,1,23,'opacity']
  ],
  'Dot matrix':[
    ['dotSpacing','Dot spacing',65,220,5,100,'spacing'],
    ['dotSize','Dot size',40,240,5,100,'size'],
    ['dotOpacity','Dot opacity',0,100,1,34,'opacity']
  ]
}

export function patternSettings(name,read){
  const controls=backgrounds[name]
  if(!controls) return
  const settings={name}
  for(const [id,,,,,initial,key] of controls){
    const value=read?.(id) ?? initial
    settings[key]=key==='folds' ? value : value/100
  }
  return settings
}

export function setupPatterns(box,select,preference,render){
  const inputs=[],groups=new Map()
  for(const [name,controls] of Object.entries(backgrounds)){
    const group=document.createElement('div')
    group.className='patternControls'
    group.hidden=true
    const sliders=[]
    for(const [id,title,min,max,step,value,key] of controls){
      const label=document.createElement('label')
      const input=document.createElement('input')
      const output=document.createElement('output')
      Object.assign(input,{type:'range',id,min,max,step,defaultValue:String(value)})
      input.dataset.unit=key==='folds'?'':'%'
      output.htmlFor.add(id)
      label.append(title,input,output)
      group.append(label)
      preference(input)
      input.addEventListener('input',refresh)
      inputs.push(input)
      sliders.push(input)
    }
    const bar=document.createElement('div')
    bar.className='bar'
    const reset=document.createElement('button')
    reset.type='button'
    reset.textContent='Reset '+name.toLowerCase()
    reset.onclick=()=>{
      resetting=true
      for(const input of sliders){
        input.value=input.defaultValue
        input.dispatchEvent(new Event('input',{bubbles:true}))
      }
      resetting=false
      refresh()
    }
    bar.append(reset)
    group.append(bar)
    groups.set(name,group)
    box.append(group)
  }
  let settings,resetting=false
  function sync(){
    for(const [name,group] of groups) group.hidden=select.value!==name
    settings=patternSettings(select.value,id=>document.getElementById(id).valueAsNumber)
  }
  function refresh(){
    if(resetting) return
    sync()
    render()
  }
  return {inputs,sync,get settings(){return settings}}
}
