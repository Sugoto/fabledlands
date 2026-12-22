// Only cache this reader. Other projects share the same github.io origin.
const prefix='fl-reader:'+self.registration.scope+':'
const cacheName=prefix+'5d73c7c1f2447de4'
const base=new URL(self.registration.scope)
const assets=['index.html','manifest.webmanifest','icons/fabled-192.png','icons/fabled-512.png','icons/fabled-maskable-512.png','icons/fabled-mono-512.png']
const urls=assets.map(path=>new URL(path,base).href)
self.addEventListener('install',event=>{
 event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(urls.map(url=>new Request(url,{cache:'reload'})))
 })())
})
// The page asks before replacing a running reader.
self.addEventListener('message',event=>{if(event.data==='activate')self.skipWaiting()})
self.addEventListener('activate',event=>{
 event.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(prefix)&&name!==cacheName)await caches.delete(name)
  await self.clients.claim()
 })())
})
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return
 const url=new URL(event.request.url)
 url.search='';url.hash=''
 const key=url.href===base.href?urls[0]:url.href
 if(!urls.includes(key))return
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const saved=await cache.match(key)
  if(saved)return saved
  const response=await fetch(event.request)
  if(response.ok&&response.type==='basic')await cache.put(key,response.clone())
  return response
 })())
})
