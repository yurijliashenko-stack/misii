const V='missions-v4';
const SHELL=['./','index.html','config.js?v=3','manifest.webmanifest','icon-192.png',
 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css',
 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=='GET'||u.hostname.includes('firebase')||u.hostname.includes('nominatim'))return;
  if(u.hostname.includes('tile.openstreetmap.org')){
    e.respondWith(caches.open(V+'-tiles').then(async c=>{const r=await c.match(e.request);if(r)return r;const n=await fetch(e.request);if(n.ok)c.put(e.request,n.clone());return n}));return}
  e.respondWith(fetch(u.origin===location.origin?new Request(e.request,{cache:'no-cache'}):e.request).then(r=>{if(r.ok&&(u.origin===location.origin||u.hostname.includes('cdnjs')||u.hostname.includes('fonts'))){const cp=r.clone();caches.open(V).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
