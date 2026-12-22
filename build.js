import {build} from 'esbuild'
import {mkdir,copyFile} from 'node:fs/promises'
await mkdir('dist/src',{recursive:true})
const options={bundle:true,format:'esm',minify:true,legalComments:'inline'}
await build({...options,entryPoints:['lib/metadata.js'],outfile:'src/metadata.js'})
await build({...options,entryPoints:['src/embed.js'],outfile:'dist/pulsr.js'})
await build({...options,entryPoints:['src/app.js'],external:['./metadata.js'],outfile:'dist/src/app.js'})
await build({...options,entryPoints:['src/watch.js'],outfile:'dist/src/watch.js'})
for(const path of ['watch.html','index.html','icon.svg','src/style.css','src/metadata.js']) {
  await copyFile(path,'dist/'+path)
}
