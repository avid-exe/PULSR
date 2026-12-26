import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
const {headers}=JSON.parse(read('vercel.json'))
const value=(path,key)=>headers.find(rule=>rule.source===path).headers.find(h=>h.key===key)?.value

test('pages restrict framing and script execution while the public widget supports CORS',()=>{
  const csp=value('/(.*)','Content-Security-Policy').split(';').map(s=>s.trim())
  assert.ok(csp.includes("frame-ancestors 'self'"))
  assert.ok(csp.includes("script-src 'self' 'wasm-unsafe-eval'"))
  assert.ok(csp.includes("style-src 'self'"))
  assert.equal(value('/(.*)','X-Frame-Options'),'SAMEORIGIN')
  assert.equal(value('/pulsr.js','Access-Control-Allow-Origin'),'*')
})

test('only public widget modules permit arbitrary origins',()=>{
  const restricted=headers.find(rule=>rule.source.startsWith('/((?!'))
  const matcher=new RegExp('^'+restricted.source+'$')
  assert.equal(value(restricted.source,'Access-Control-Allow-Origin'),'https://pulsr-visualizer.vercel.app')
  for(const path of ['/','/index.html','/about.html','/developers.html','/watch.html','/src/app.js','/api/live','/pulsr.js.map']){
    assert.ok(matcher.test(path),path)
  }
  for(const path of ['/pulsr.js','/react.js']){
    assert.ok(!matcher.test(path))
    assert.equal(value(path,'Access-Control-Allow-Origin'),'*')
  }
})

test('page templates and shared fragments use external scripts and styles',()=>{
  for(const path of ['player/index.html','live/watch.html','site/about.html','site/developers.html','site/brands.svg','site/footer.html']){
    assert.doesNotMatch(read('src/'+path),/<style\b|<script\b(?![^>]*\bsrc=)|\s(?:style|on\w+)\s*=/i,path)
  }
})
