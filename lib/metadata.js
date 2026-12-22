import {parseBlob,selectCover} from 'music-metadata'

export async function embeddedCover(file) {
  const {common} = await parseBlob(file,{duration:false,skipPostHeaders:true})
  const cover=selectCover(common.picture)
  if(cover) return new Blob([cover.data],{type:cover.format})
}
