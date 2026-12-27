// An edition activates only after its complete shell is fetched and old tabs close.
const CACHE='genesis-shell-v8';
const assets=[
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./research/RELEASE-CANDIDATE.md",
  "./research/assets/OFL.txt",
  "./research/assets/bold.woff",
  "./research/assets/devanagari.woff",
  "./research/assets/greek.woff",
  "./research/assets/hebrew.woff",
  "./research/assets/italic.woff",
  "./research/assets/mark.svg",
  "./research/assets/regular.woff",
  "./research/assets/serif.woff",
  "./research/e8-harmonics.json",
  "./research/e8-roots.json",
  "./research/field.js",
  "./research/genesis-register.json",
  "./research/models.js",
  "./research/observatory.css",
  "./research/sound-of-creation-original-sources.zip",
  "./research/source-manifest.json",
  "./research/verification.json",
  "./research/verify-sources.py",
  "./research/voice.js",
  "./research/voice-lab.js",
  "./research/word-study.js"
];
const urls=new Set(assets.map(path=>new URL(path,self.registration.scope).href));
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(CACHE);
  await cache.addAll([...urls].map(url=>new Request(url,{cache:'reload'})));
})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  const old=(await caches.keys()).filter(name=>/^genesis-shell-v\d+$/.test(name)&&name!==CACHE);
  await Promise.all(old.map(name=>caches.delete(name)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const u=new URL(event.request.url);
  u.search='';u.hash='';
  if(!urls.has(u.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    return await cache.match(u.href)||fetch(event.request);
  })());
});
