// Estúdio 4D: guarda o programa para abrir sem internet. Não guarda IFC nem dados de projeto.
const CACHE='estudio4d-pbr-3b'
const FILES=['./','./index.html','./studio.js?v=pbr3b','./materiais.css?v=3b','./grafite.css?v=2','./studio.css','./pasta.js','./Diagrama-ATHIS.html','./manifest.json','./icon.svg']
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));self.skipWaiting()})
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('estudio4d-')&&k!==CACHE).map(k=>caches.delete(k)))));self.clients.claim()})
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(e.request.method!=='GET'||u.origin!==location.origin)return
 e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(CACHE).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.match(e.request)))
})
