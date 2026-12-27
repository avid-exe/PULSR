import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises'
import {bundledFonts} from '../src/lyrics/fonts.js'
await mkdir('dist/src',{recursive:true})
await mkdir('dist/fonts',{recursive:true})
const fontLicenses=await Promise.all(bundledFonts.map(async ([id,name,weight])=>{
  const pkg='node_modules/@fontsource/'+id
  await copyFile(pkg+'/files/'+id+'-latin-'+weight+'-normal.woff2','dist/fonts/'+id+'.woff2')
  return name+'\n'+await readFile(pkg+'/LICENSE','utf8')
}))
await writeFile('dist/font-licenses.txt',fontLicenses.join('\n\n'))
const options={bundle:true,format:'esm',minify:true,legalComments:'inline'}
const metadata=await build({...options,entryPoints:['src/audio/metadata.js'],outfile:'dist/src/metadata.js',metafile:true})
// Include the licences for transitive packages that actually ship in the metadata reader.
const packages=new Set(Object.keys(metadata.metafile.inputs)
  .map(path=>path.match(/^.*node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0]).filter(Boolean))
const metadataLicenses=await Promise.all([...packages].sort().map(async dir=>{
  const {name,version}=JSON.parse(await readFile(dir+'/package.json','utf8'))
  const text=await readFile(dir+'/LICENSE','utf8').catch(error=>{
    if(error.code!=='ENOENT') throw error
    return readFile(dir+'/LICENSE.txt','utf8')
  })
  return name+' '+version+'\n'+text
}))
await writeFile('dist/metadata-notices.txt',metadataLicenses.join('\n\n'))
const licenseBanner='/*! PULSR\n'+(await readFile('LICENSE','utf8')).trim()+'\n*/\n'
await build({...options,entryPoints:['src/embed/embed.js'],outfile:'dist/pulsr.js',banner:{js:licenseBanner}})
await build({...options,entryPoints:['src/audio/demo-worker.js'],outfile:'dist/src/demo-worker.js'})
await build({...options,entryPoints:['src/export/encode.js'],outfile:'dist/src/encode.js'})
await build({...options,entryPoints:['src/lyrics/lyricsfile.js'],outfile:'dist/src/lyricsfile.js',
  banner:{js:'/*! '+await readFile('node_modules/yaml/LICENSE','utf8')+' */'}})
await build({...options,entryPoints:['src/visualizer/three/render.js'],outfile:'dist/src/three.js',
  banner:{js:'/*! '+await readFile('node_modules/three/LICENSE','utf8')+' */'}})
const modules={}
for(const name of ['encode','metadata','three']){
  const url='/src/'+name+'.js'
  const hash=createHash('sha256').update(await readFile('dist'+url)).digest('hex').slice(0,16)
  modules[name]=url+'?v='+hash
}
const plugins=[{
  name:'version-local-modules',
  setup(build){
    build.onResolve({filter:/^\.\/three\/render\.js$/},()=>({path:modules.three,external:true}))
    build.onResolve({filter:/^\.\/lyricsfile\.js$/},()=>({path:'/src/lyricsfile.js',external:true}))
    build.onResolve({filter:/^\.\/encode\.js$/},()=>({path:modules.encode,external:true}))
    build.onResolve({filter:/^\.\.\/audio\/metadata\.js$/},()=>({path:modules.metadata,external:true}))
  }
}]
await build({...options,plugins,entryPoints:['src/player/app.js'],outfile:'dist/src/app.js'})
await build({...options,plugins,entryPoints:['src/live/watch.js'],outfile:'dist/src/watch.js'})
await build({...options,entryPoints:['src/site/pages.js'],external:['/pulsr.js'],outfile:'dist/src/pages.js'})

const footer=await readFile('src/site/footer.html','utf8')
const brands=await readFile('src/site/brands.svg','utf8')
for(const page of ['about.html','developers.html']){
  const html=await readFile('src/site/'+page,'utf8')
  await writeFile('dist/'+page,html.replace('<!-- site footer -->',footer).replace('<!-- brand icons -->',brands))
}
// Preserve the public URLs used by HTML, workers and the offline cache.
for(const [directory,files] of Object.entries({
  public:['app.webmanifest','icon.svg','film-preview.jpg','film-preview.mp4','pulsr-film.mp4'],
  'src/player':['index.html','style.css'],
  'src/live':['watch.html','watch.css'],
  'src/export':['capture.js'],
  'src/ui':['controls.css'],
  'src/site':['footer.css','pages.css','sleeve.css','theme.js']
})){
  for(const file of files){
    const dest=/\.(css|js)$/.test(file)?'dist/src/':'dist/'
    await copyFile(directory+'/'+file,dest+file)
  }
}

for(const px of [192,512]) {
  await sharp('public/icon.svg',{density:1600}).resize(px,px,{fit:'contain',background:'#0a0a0a'}).flatten({background:'#0a0a0a'}).png().toFile('dist/'+px+'.png')
}
await writeFile('dist/sw.js',(await readFile('public/sw.js','utf8')).replace('__REV__',process.env.VERCEL_GIT_COMMIT_SHA || Date.now())
  .replace('__FONTS__',JSON.stringify(bundledFonts.map(([id])=>'/fonts/'+id+'.woff2')))
  .replace('__MODULES__',JSON.stringify(Object.values(modules))))
await writeFile('dist/react.js',licenseBanner+await readFile('src/embed/react.js','utf8'))
const notices=['mediabunny/LICENSE','@mediabunny/aac-encoder/README.md',
  '@mediabunny/aac-encoder/licenses/ffmpeg/LICENSE.md','@mediabunny/aac-encoder/licenses/ffmpeg/COPYING.LGPLv2.1']
await writeFile('dist/encoder-notices.txt',[
  'Mediabunny and AAC encoder sources: https://github.com/Vanilagy/mediabunny/tree/v1.66.8',
  ...await Promise.all(notices.map(file=>readFile('node_modules/'+file,'utf8')))
].join('\n\n'))
const {name,version,description,author,repository,homepage,license,bugs}=JSON.parse(await readFile('package.json'))
await mkdir('package',{recursive:true})
await writeFile('package/package.json',JSON.stringify({
  name,version,description,author,repository,homepage,license,bugs,type:'module',sideEffects:false,
  exports:{'.':'./pulsr.js','./react':'./react.js'},files:['pulsr.js','react.js'],
  peerDependencies:{react:'>=18'},peerDependenciesMeta:{react:{optional:true}}
},null,2))
for(const file of ['pulsr.js','react.js']) await copyFile('dist/'+file,'package/'+file)
await copyFile('README.md','package/README.md')
await copyFile('LICENSE','package/LICENSE')
