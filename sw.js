const cache='pulsr-__REV__'
const files=['/','/index.html','/src/app.js','/src/demo-worker.js','/src/encode.js','/src/capture.js','/src/style.css','/src/controls.css','/src/metadata.js','/icon.svg','/192.png','/512.png','/app.webmanifest']
self.addEventListener('install',event=>event.waitUntil(caches.open(cache).then(c=>c.addAll(files))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith('pulsr-') && key!==cache) await caches.delete(key)
  await clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(url.origin!==location.origin || event.request.method!=='GET' || !files.includes(url.pathname)) return
  event.respondWith((async()=>{
    try {
      const response=await fetch(event.request)
      if(response.ok) return response
    } catch {}
    return await caches.match(url.pathname,{cacheName:cache}) || Response.error()
  })())
})
