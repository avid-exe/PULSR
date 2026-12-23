import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fontError,canvasFont,bundledFonts} from '../src/lyrics/fonts.js'
import {layoutCaption} from '../src/lyrics/captions.js'

test('each bundled face has a unique ID, a WOFF2 asset and license',async()=>{
  assert.equal(new Set(bundledFonts.map(([id])=>id)).size,9)
  for(const [id,,weight] of bundledFonts){
    const root='node_modules/@fontsource/'+id
    const bytes=await readFile(root+'/files/'+id+'-latin-'+weight+'-normal.woff2')
    assert.equal(bytes.toString('ascii',0,4),'wOF2')
    assert.ok((await readFile(root+'/LICENSE','utf8')).length>100)
  }
})

test('font import checks supported formats, empty files and size',()=>{
  for(const ext of ['ttf','OTF','woff','WOFF2'])
    assert.equal(fontError({name:'My Font.'+ext,size:20*1024*1024}),'')
  assert.match(fontError({name:'fake.ttf.txt',size:100}),/TTF/)
  assert.match(fontError({name:'empty.ttf',size:0}),/empty/)
  assert.match(fontError({name:'large.otf',size:20*1024*1024+1}),/20 MB/)
})

test('custom and bundled faces use their own metrics for caption layout',()=>{
  for(const id of ['custom-1','pacifico','space-grotesk']){
    const c={canvas:{width:1280,height:720},measureText(text){
      assert.ok(this.font.includes('"Pulsr-'+id+'"'))
      return {width:text.length*21}
    }}
    const layout=layoutCaption(c,'Test text',{size:100,x:50,y:89,font:id})
    assert.equal(layout.font,canvasFont(id,layout.px))
    assert.match(layout.font,/^400 /)
  }
})
