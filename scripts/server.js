import {attach} from '../api/live.js'
import http from 'node:http'
import {readFile,stat} from 'node:fs/promises'
import {createReadStream} from 'node:fs'


const port = Number(process.env.PORT || 4180)
const config = JSON.parse(await readFile(new URL('../vercel.json',import.meta.url),'utf8'))
const types = {html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'}
types.woff2='font/woff2'
types.txt='text/plain; charset=utf-8'
attach(http.createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  const file = path === '/' ? '/index.html' : path
  for(const rule of config.headers){
    if(rule.source!=='/(.*)' && rule.source!==file) continue
    for(const {key,value} of rule.headers){
      const local=value.replace('wss://pulsr-visualizer.vercel.app',`ws://127.0.0.1:${port} ws://localhost:${port}`)
      res.setHeader(key,local)
    }
  }
  if(file==='/pulsr-film.mp4'||file==='/film-preview.mp4'){
    const url=new URL('../dist'+file,import.meta.url)
    const info=await stat(url).catch(()=>null)
    if(!info) return res.writeHead(404).end()
    const {size}=info
    const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
    const start=range?Number(range[1]):0
    const end=range?.[2]?Math.min(Number(range[2]),size-1):size-1
    if(start>end) return res.writeHead(416,{'Content-Range':'bytes */'+size}).end()
    if(range) res.setHeader('Content-Range',`bytes ${start}-${end}/${size}`)
    res.writeHead(range?206:200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1})
    if(req.method==='HEAD') return res.end()
    const stream=createReadStream(url,{start,end})
    res.on('close',()=>stream.destroy())
    return stream.on('error',()=>res.destroy()).pipe(res)
  }
  if(file==='/film-preview.jpg'){
    const preview=await readFile(new URL('../dist/film-preview.jpg',import.meta.url)).catch(()=>null)
    if(preview) return res.writeHead(200,{'Content-Type':'image/jpeg'}).end(preview)
  }
  if (/^\/((watch|about|developers)\.html|(pulsr|react)\.js|app\.webmanifest|sw\.js|(192|512)\.png|index\.html|icon\.svg|src\/[a-z-]+\.(js|css)|fonts\/[a-z-]+\.woff2|font-licenses\.txt|(encoder|metadata)-notices\.txt)$/.test(file)) {
    try {
      const data = await readFile(new URL('../dist' + file, import.meta.url))
      res.writeHead(200, {'Content-Type': types[file.split('.').pop()] + '; charset=utf-8'})
      return res.end(data)
    } catch {}
  }
  res.writeHead(404).end('Not found')
})).listen(port,'127.0.0.1',()=>console.log('PULSR  http://127.0.0.1:' + port))
