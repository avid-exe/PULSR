export const bundledFonts=[
  ['anton','Anton',400],
  ['bebas-neue','Bebas Neue',400],
  ['fredoka','Fredoka',700],
  ['orbitron','Orbitron',700],
  ['pacifico','Pacifico',400],
  ['permanent-marker','Permanent Marker',400],
  ['playfair-display','Playfair Display',700],
  ['rye','Rye',400],
  ['space-grotesk','Space Grotesk',700]
]

const system=new Map([['sans','system-ui, sans-serif'],['serif','Georgia, serif'],['mono','Consolas, monospace']])

// Only generated IDs reach the canvas font string. File names are display text.
export function canvasFont(id,px){
  const family=system.get(id)
  return family ? '750 '+px+'px '+family : '400 '+px+'px "Pulsr-'+id+'", system-ui, sans-serif'
}

export function fontError(file){
  if(!/\.(ttf|otf|woff2?)$/i.test(file.name)) return 'Choose a TTF, OTF, WOFF or WOFF2 file.'
  if(!file.size) return 'This font file is empty.'
  if(file.size>20*1024*1024) return 'Choose a font up to 20 MB.'
  return ''
}

export function setupFonts(el,update){
  const select=el('captionFont'),file=el('fontFile'),status=el('fontStatus')
  const add=el('addFont'),remove=el('removeFont')
  const faces=new Map()
  let active='sans',serial=0,version=0,pending=false,locked=false
  for(const [id,name] of bundledFonts) select.add(new Option(name,id))

  function show(message='',error=false){
    status.textContent=message
    status.toggleAttribute('data-error',error)
    add.disabled=remove.disabled=locked || pending
    select.disabled=locked
    remove.hidden=!isCustom(active)
  }
  function choose(id){
    version++
    pending=false
    active=id
    select.value=id
    show(isCustom(id) ? 'Stored in this tab only' : '')
    update()
  }
  function isCustom(id){return id.startsWith('custom-')}
  async function load(id,local){
    const token=++version
    pending=true
    show('Loading font...')
    let face
    try{
      const source=local ? await local.arrayBuffer() : 'url("/fonts/'+id+'.woff2")'
      if(token!==version) return
      face=await new FontFace('Pulsr-'+id,source).load()
      if(token!==version) return
      document.fonts.add(face)
    }catch{
      if(token!==version) return
      pending=false
      select.value=active
      show(local?'Could not read this font. Try another file.':'Font unavailable. Try again or choose another font.',true)
      return
    }
    faces.set(id,face)
    if(local) select.add(new Option(local.name,id))
    choose(id)
  }
  select.onchange=()=>{
    const id=select.value
    if(system.has(id) || faces.has(id)) choose(id)
    else load(id)
  }
  add.onclick=()=>file.click()
  file.onchange=()=>{
    const local=file.files[0]
    file.value=''
    if(!local || locked) return
    const error=fontError(local)
    if(error) return show(error,true)
    load('custom-'+(++serial),local)
  }
  remove.onclick=()=>{
    if(!isCustom(active) || locked || pending) return
    document.fonts.delete(faces.get(active))
    faces.delete(active)
    select.remove(select.selectedIndex)
    choose('sans')
  }
  return {
    get value(){return active},
    reset(){choose('sans')},
    ready(){
      if(pending){
        select.focus()
        show('Wait for the font to load before recording.')
      }
      return !pending
    },
    lock(value){
      locked=value
      if(locked && pending) choose(active)
      else show(status.textContent,status.hasAttribute('data-error'))
    }
  }
}
