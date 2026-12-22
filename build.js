import {build} from 'esbuild'
import sharp from 'sharp'
import {mkdir,copyFile,readFile,writeFile} from 'node:fs/promises'
await mkdir('dist/src',{recursive:true})
const options={bundle:true,format:'esm',minify:true,legalComments:'inline'}
await build({...options,entryPoints:['lib/metadata.js'],outfile:'src/metadata.js'})
await build({...options,entryPoints:['src/embed.js'],outfile:'dist/pulsr.js'})
await build({...options,entryPoints:['src/demo-worker.js'],outfile:'dist/src/demo-worker.js'})
await build({...options,entryPoints:['src/app.js'],external:['./metadata.js','./encode.js'],outfile:'dist/src/app.js'})
await build({...options,entryPoints:['src/encode.js'],outfile:'dist/src/encode.js'})
await build({...options,entryPoints:['src/watch.js'],outfile:'dist/src/watch.js'})
await build({...options,entryPoints:['src/pages.js'],external:['/pulsr.js'],outfile:'dist/src/pages.js'})
for(const path of ['src/capture.js','src/controls.css','about.html','developers.html','src/pages.css','src/sleeve.css','app.webmanifest','watch.html','index.html','icon.svg','src/style.css','src/metadata.js']) {
  await copyFile(path,'dist/'+path)
}

for(const px of [192,512]) {
  await sharp('icon.svg',{density:1600}).resize(px,px,{fit:'contain',background:'#0a0a0a'}).flatten({background:'#0a0a0a'}).png().toFile('dist/'+px+'.png')
}
await writeFile('dist/sw.js',(await readFile('sw.js','utf8')).replace('__REV__',process.env.VERCEL_GIT_COMMIT_SHA || Date.now()))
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
