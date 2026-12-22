import {parseBlob,selectCover} from 'music-metadata'

// Share the most recent read between the player and the queue without
// retaining removed files or an entire playlist of full-size images.
let recent
export function embeddedCover(file){
  if(!recent?.has(file)) recent=new WeakMap([[file,read(file)]])
  return recent.get(file)
}

async function read(file) {
  const {common,format} = await parseBlob(file,{duration:false,skipPostHeaders:true})
  const cover=selectCover(common.picture)
  if(cover) return {duration:format.duration,blob:new Blob([cover.data],{type:cover.format})}
  return {duration:format.duration,artist:common.artist,title:common.title,album:common.album}
}
