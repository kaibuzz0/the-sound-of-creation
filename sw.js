// An edition activates only after its complete shell is fetched and old tabs close.
const CACHE='genesis-shell-v15';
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
  "./research/entry.js",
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
  "./research/word-study.js",
  "./sounds-to-matter.json",
  "./catalog/chapters.json",
  "./catalog/navigation.json",
  "./catalog/tools.json",
  "./explore/app.js",
  "./explore/data.js",
  "./explore/index.html",
  "./explore/lab.js",
  "./explore/map-ui.js",
  "./explore/map.js",
  "./explore/qr.js",
  "./explore/share.css",
  "./explore/share.js",
  "./explore/style.css",
  "./explore/themes.js"
];
const urls=new Set(assets.map(path=>new URL(path,self.registration.scope).href));
const explorer=new URL('./explore/',self.registration.scope);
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
  // Keep relative links correct even for a bare /explore request on a nested Pages site.
  if(event.request.mode==='navigate'&&u.origin===explorer.origin&&u.pathname+'/'===explorer.pathname){
    u.pathname=explorer.pathname;
    event.respondWith(Response.redirect(u.href,302));
    return;
  }
  u.search='';u.hash='';
  if(u.href===explorer.href)u.pathname+='index.html';
  if(!urls.has(u.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    return await cache.match(u.href)||fetch(event.request);
  })());
});
