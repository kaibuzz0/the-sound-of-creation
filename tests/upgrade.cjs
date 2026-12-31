// Exercise an actual waiting worker on an extracted, nested copy served by the CI test server.
const {execFileSync}=require('node:child_process')
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
module.exports=async function upgrade(browser){
 await require('./atlas-file.cjs')(browser)
 const stage=fs.mkdtempSync(path.join(process.cwd(),'test-edition-'))
 const url='http://127.0.0.1:8080/'+path.basename(stage)+'/'
 const ctx=await browser.newContext({viewport:{width:390,height:844}})
 const errors=[]
 const watch=p=>p.on('pageerror',err=>errors.push(err.message))
 ctx.on('page',watch)
 ctx.setDefaultTimeout(12000)
 try{
  execFileSync('python3',['tests/portable-check.py','--stage',stage],{stdio:'inherit'})
  const worker=path.join(stage,'sw.js'),actual=fs.readFileSync(worker,'utf8')
  const current=actual.match(/const CACHE='([^']+)'/)[1]
  const previous='genesis-shell-v14'
  // The previous edition already contained the QR encoder and dialog.
  const shareFiles=['./explore/qr.js','./explore/share.js','./explore/share.css']
  const assets=actual.match(/const assets=(\[[\s\S]+?\]);/)[1]
  const priorAssets=JSON.parse(assets).filter(file=>file!=='./research/entry.js')
  assert.equal(priorAssets.length,42)
  assert.ok(shareFiles.every(file=>priorAssets.includes(file)))
  fs.writeFileSync(worker,actual.replace(current,previous).replace(assets,JSON.stringify(priorAssets)))
  // SimpleHTTPServer honors If-Modified-Since with one-second resolution.
  // Model two distinct publication times even when the disk writes are milliseconds apart.
  const older=new Date(Date.now()-60000)
  fs.utimesSync(worker,older,older)
  const first=await ctx.newPage()
  await first.goto(url)
  await first.evaluate(async()=>{
   localStorage.setItem('hive-reflection','Saved before the upgrade')
   await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'})
   await navigator.serviceWorker.ready
  })
  await first.waitForFunction(()=>navigator.serviceWorker.controller!==null)
  const before=await first.evaluate(()=>caches.keys())
  assert.ok(before.includes(previous)&&!before.includes(current))
  fs.writeFileSync(worker,actual)
  await first.evaluate(async()=>{const r=await navigator.serviceWorker.ready;await r.update()})
  // Read from the worker's scope and wait for both the newly installed
  // worker and its completed cache transaction. Opening a cache by name
  // before installation can create an empty cache and hide a missing one.
  const ready=await first.evaluate(async ({current,previous,shareFiles})=>{
   const reg=await navigator.serviceWorker.ready
   const deadline=performance.now()+11000
   let snapshot
   do{
    const keys=await caches.keys()
    const files=await Promise.all(shareFiles.map(file=>caches.match(
      new URL(file,reg.scope).href,{cacheName:current})))
    const count=keys.includes(current)?(await (await caches.open(current)).keys()).length:0
    snapshot={state:reg.waiting?.state,old:keys.includes(previous),count,files:files.map(r=>r?.ok)}
    if(snapshot.state==='installed'&&count===43&&snapshot.files.every(Boolean))break
    await new Promise(resolve=>setTimeout(resolve,75))
   }while(performance.now()<deadline)
   return snapshot
  },{current,previous,shareFiles})
  assert.deepEqual(ready,{state:'installed',old:true,count:43,files:[true,true,true]})
  // No skipWaiting. The old edition remains usable until the last client closes.
  // Observe from a same-origin page outside the nested worker's scope. Reopening
  // the app during client teardown can give the old worker another active tab.
  const next=await ctx.newPage()
  await next.goto(new URL('/icon.svg',url).href)
  await next.evaluate(async scope=>{
   if(navigator.serviceWorker.controller)throw Error('Observer inside worker scope')
   const reg=await navigator.serviceWorker.getRegistration(scope)
   if(!reg?.waiting)throw Error('Missing waiting worker before close')
   window.pendingEdition=reg.waiting
  },url)
  await first.close()
  await next.evaluate(async old=>{
   const worker=window.pendingEdition
   const deadline=performance.now()+11000
   while(worker.state!=='activated'){
    if(performance.now()>deadline)throw Error('New worker state after close: '+worker.state)
    await new Promise(resolve=>setTimeout(resolve,75))
   }
   if(await caches.has(old))throw Error('Previous cache survived activation')
  },previous)
  await ctx.setOffline(true)
  const opened=await next.goto(url+'#offline')
  assert.ok(opened.ok()&&opened.fromServiceWorker(),'First offline navigation after update')
  await next.waitForFunction(()=>navigator.serviceWorker.controller!==null)
  await next.reload()
  await next.locator('#of-check').click()
  await next.waitForFunction(()=>document.querySelector('#offline-status').textContent.includes('Ready for offline test.'))
  assert.equal(await next.locator('#journal').inputValue(),'Saved before the upgrade')
  await next.locator('.brand').click()
  await next.locator('[data-harmonic="2"]').click()
  assert.equal(await next.locator('#tone-hz').textContent(),'216 Hz')
  await next.locator('#quiet').click()
  await next.locator('.chapter-tools select').selectOption('harmonic-mathematics')
  await next.locator('#tab-cut').click()
  assert.match(await next.locator('#cut-result').textContent(),/Exact 37/)
  // Serve the archive and map under a nested project prefix without a network fallback.
  const explorer=fs.readFileSync(path.join(stage,'explore/index.html'))
  const external=[]
  next.on('request',request=>{
   if(/^https?:/.test(request.url())&&!request.url().startsWith(url))external.push(request.url())
  })
  for(const [entry,hash] of [['explore',''],['explore/index.html','#map'],['explore/','#map/AST-Earth']]){
   const response=await next.goto(url+entry+'?offline-test=1'+hash)
   assert.ok(response.ok()&&response.fromServiceWorker(),entry)
   assert.deepEqual(await response.body(),explorer,entry)
   assert.equal(new URL(next.url()).pathname,new URL(entry==='explore'?'explore/':entry,url).pathname)
   if(hash)await next.waitForSelector('#map')
   else await next.waitForFunction(()=>document.querySelector('#record')?.textContent.trim().length>0)
  }
  await next.waitForFunction(()=>document.querySelector('#map-selected-id')?.textContent==='AST-Earth')
  const fetched=await next.evaluate(async()=>{
   const files=['sounds-to-matter.json','catalog/chapters.json','catalog/navigation.json','catalog/tools.json']
   return Promise.all(files.map(async file=>{
    const response=await fetch('../'+file)
    return response.ok&&!!(await response.json())
   }))
  })
  assert.deepEqual(fetched,[true,true,true,true])
  assert.deepEqual(external,[])
  assert.deepEqual(errors,[])
  console.log('PASS extracted edition, waiting worker activation, offline map deep link, experiments and journal migration')
 }finally{
  await ctx.close()
  fs.rmSync(stage,{recursive:true,force:true})
 }
}
