const cache='pulsr-__REV__'
const files=['/','/index.html','/src/app.js','/src/demo-worker.js','/src/capture.js','/src/style.css','/src/controls.css','/icon.svg','/192.png','/512.png','/app.webmanifest']
const modules=__MODULES__
files.push(...__FONTS__)
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const next=await caches.open(cache)
  await Promise.all([next.addAll(files),...modules.map(async path=>{
    const previous=await caches.match(path)
    if(previous) await next.put(path,previous)
    else await next.add(path)
  })])
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys()) if(key.startsWith('pulsr-') && key!==cache) await caches.delete(key)
  await clients.claim()
})()))
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url)
  if(url.origin!==location.origin || event.request.method!=='GET') return
  if(modules.includes(url.pathname+url.search)){
    event.respondWith(caches.match(event.request,{cacheName:cache}).then(hit=>hit || fetch(event.request)))
    return
  }
  if(!files.includes(url.pathname)) return
  event.respondWith((async()=>{
    try {
      const response=await fetch(event.request)
      if(response.ok) return response
    } catch {}
    return await caches.match(url.pathname,{cacheName:cache}) || Response.error()
  })())
})
