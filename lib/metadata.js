import {parseBlob,selectCover} from 'music-metadata'

export async function embeddedCover(file) {
  const {common} = await parseBlob(file,{duration:false,skipPostHeaders:true})
  const cover=selectCover(common.picture)
  if(cover) return {blob:new Blob([cover.data],{type:cover.format})}
  return {artist:common.artist,title:common.title,album:common.album}
}
