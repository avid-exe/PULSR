import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises'
import {bundledFonts} from './src/fonts.js'
await mkdir('dist/src',{recursive:true})
await mkdir('dist/fonts',{recursive:true})
const fontLicenses=await Promise.all(bundledFonts.map(async ([id,name,weight])=>{
  const pkg='node_modules/@fontsource/'+id
  await copyFile(pkg+'/files/'+id+'-latin-'+weight+'-normal.woff2','dist/fonts/'+id+'.woff2')
  return name+'\n'+await readFile(pkg+'/LICENSE','utf8')
}))
await writeFile('dist/font-licenses.txt',fontLicenses.join('\n\n'))
const options={bundle:true,format:'esm',minify:true,legalComments:'inline'}
await build({...options,entryPoints:['lib/metadata.js'],outfile:'src/metadata.js'})
await build({...options,entryPoints:['src/embed.js'],outfile:'dist/pulsr.js'})
await build({...options,entryPoints:['src/demo-worker.js'],outfile:'dist/src/demo-worker.js'})
await build({...options,entryPoints:['src/encode.js'],outfile:'dist/src/encode.js'})
await build({...options,entryPoints:['src/lyricsfile.js'],outfile:'dist/src/lyricsfile.js',
  banner:{js:'/*! '+await readFile('node_modules/yaml/LICENSE','utf8')+' */'}})
const modules={}
for(const [name,path] of [['encode','dist/src/encode.js'],['metadata','src/metadata.js']]){
  const hash=createHash('sha256').update(await readFile(path)).digest('hex').slice(0,16)
  modules['./'+name+'.js']='/src/'+name+'.js?v='+hash
}
await build({...options,entryPoints:['src/app.js'],outfile:'dist/src/app.js',plugins:[{
  name:'version-local-modules',
  setup(build){
    build.onResolve({filter:/^\.\/lyricsfile\.js$/},()=>({path:'/src/lyricsfile.js',external:true}))
    build.onResolve({filter:/^\.\/(encode|metadata)\.js$/},args=>({path:modules[args.path],external:true}))
  }
}]})
await build({...options,entryPoints:['src/watch.js'],outfile:'dist/src/watch.js'})
await build({...options,entryPoints:['src/pages.js'],external:['/pulsr.js'],outfile:'dist/src/pages.js'})
await copyFile('src/theme.js','dist/src/theme.js')
const footer=await readFile('src/footer.html','utf8')
for(const page of ['about.html','developers.html']){
  const html=await readFile(page,'utf8')
  await writeFile('dist/'+page,html.replace('<!-- site footer -->',footer))
}
for(const path of ['src/capture.js','src/controls.css','src/footer.css','src/pages.css','src/sleeve.css','app.webmanifest','watch.html','index.html','icon.svg','src/style.css','src/metadata.js']) {
  await copyFile(path,'dist/'+path)
}

for(const px of [192,512]) {
  await sharp('icon.svg',{density:1600}).resize(px,px,{fit:'contain',background:'#0a0a0a'}).flatten({background:'#0a0a0a'}).png().toFile('dist/'+px+'.png')
}
await writeFile('dist/sw.js',(await readFile('sw.js','utf8')).replace('__REV__',process.env.VERCEL_GIT_COMMIT_SHA || Date.now())
  .replace('__FONTS__',JSON.stringify(bundledFonts.map(([id])=>'/fonts/'+id+'.woff2')))
  .replace('__MODULES__',JSON.stringify(Object.values(modules))))
await copyFile('src/react.js','dist/react.js')
const notices=['mediabunny/LICENSE','@mediabunny/aac-encoder/README.md',
  '@mediabunny/aac-encoder/licenses/ffmpeg/LICENSE.md','@mediabunny/aac-encoder/licenses/ffmpeg/COPYING.LGPLv2.1']
await writeFile('dist/encoder-notices.txt',[
  'Mediabunny and AAC encoder sources: https://github.com/Vanilagy/mediabunny/tree/v1.66.8',
  ...await Promise.all(notices.map(file=>readFile('node_modules/'+file,'utf8')))
].join('\n\n'))
const {name,version,description,author,repository,homepage}=JSON.parse(await readFile('package.json'))
await mkdir('package',{recursive:true})
await writeFile('package/package.json',JSON.stringify({
  name,version,description,author,repository,homepage,type:'module',sideEffects:false,
  exports:{'.':'./pulsr.js','./react':'./react.js'},files:['pulsr.js','react.js'],
  peerDependencies:{react:'>=18'},peerDependenciesMeta:{react:{optional:true}}
},null,2))
for(const file of ['pulsr.js','react.js']) await copyFile('dist/'+file,'package/'+file)
await copyFile('README.md','package/README.md')
