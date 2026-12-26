const CACHE='genesis-shell-v5';
const assets=['./','./index.html','./research/e8-roots.json','./research/e8-harmonics.json','./research/source-manifest.json','./research/genesis-register.json','./manifest.webmanifest','./icon.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(assets))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('genesis-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||url.origin!==self.location.origin)return;
 const research=assets.slice(2).some(p=>new URL(p,self.registration.scope).href===url.href);
 if(e.request.mode!=='navigate'&&!research)return;
 e.respondWith(fetch(e.request).then(async r=>{if(r.ok){const c=await caches.open(CACHE);await c.put(e.request,r.clone())}return r}).catch(async()=>await caches.match(e.request)||(research?Response.error():await caches.match('./index.html')||Response.error())));
});
