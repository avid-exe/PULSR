import {attach} from '../api/live.js'
import http from 'node:http'
import {readFile} from 'node:fs/promises'

const port = Number(process.env.PORT || 4180)
const types = {html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'}
types.woff2='font/woff2'
types.txt='text/plain; charset=utf-8'
attach(http.createServer(async (req, res) => {
  const path = req.url.split('?')[0]
  const file = path === '/' ? '/index.html' : path
  if (/^\/((watch|about|developers)\.html|pulsr\.js|app\.webmanifest|sw\.js|(192|512)\.png|index\.html|icon\.svg|src\/[a-z-]+\.(js|css)|fonts\/[a-z-]+\.woff2|font-licenses\.txt)$/.test(file)) {
    try {
      const data = await readFile(new URL('../dist' + file, import.meta.url))
      res.writeHead(200, {'Content-Type': types[file.split('.').pop()] + '; charset=utf-8'})
      return res.end(data)
    } catch {}
  }
  res.writeHead(404).end('Not found')
})).listen(port,'127.0.0.1',()=>console.log('PULSR  http://127.0.0.1:' + port))
