// Fa aprire l'app anche senza internet. Prima prova la rete, così resta sempre aggiornata.
const NOME='misteri-robot-e-scoperte-sottopassaggio-',CACHE=NOME+'dfae17ecad',FILE=["./", "app.webmanifest", "babylon.js", "icona-192.png", "icona-512.png", "icona-mela.png", "icona-piena.png", "index.html"];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILE)))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(NOME)&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;e.respondWith(fetch(e.request).then(r=>{if(r.ok&&r.status===200){const k=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,k)))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||Response.error())))});
