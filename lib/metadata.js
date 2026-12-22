import {parseBlob,selectCover} from 'music-metadata'

export async function embeddedCover(file) {
  const {common,format} = await parseBlob(file,{duration:false,skipPostHeaders:true})
  const cover=selectCover(common.picture)
  if(cover) return {duration:format.duration,blob:new Blob([cover.data],{type:cover.format})}
  return {duration:format.duration,artist:common.artist,title:common.title,album:common.album}
}
