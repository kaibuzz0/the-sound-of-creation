const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const s=fs.readFileSync('index.html','utf8'),ids=[...s.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length,'Duplicate IDs');
for(const m of s.matchAll(/\$\('([^']+)'\)/g))assert.ok(ids.includes(m[1]),'Missing element '+m[1]);
for(const m of s.matchAll(/href="#([^"]+)"/g))assert.ok(ids.includes(m[1]),'Broken anchor '+m[1]);
const scripts=[...s.matchAll(/<script>([\s\S]*?)<\/script>/g)];
assert.ok(scripts.length>0);
scripts.forEach((m,i)=>new vm.Script(m[1],{filename:'inline-'+i+'.js'}));
new vm.Script(fs.readFileSync('sw.js','utf8'));
console.log('PASS: '+ids.length+' IDs, '+scripts.length+' inline scripts, service worker syntax, literal references and anchors');


const geo=JSON.parse(fs.readFileSync('research/e8-roots.json','utf8')).roots;
const harm=JSON.parse(fs.readFileSync('research/e8-harmonics.json','utf8'));
assert.equal(geo.length,240);assert.equal(harm.roots.length,240);
assert.equal(new Set(geo.map(r=>r.coordinates.join(','))).size,240);
assert.deepEqual(harm.frequencies,Array.from({length:12},(_,i)=>108*(i+1)));
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
for(let i=0;i<240;i++){
 const r=geo[i],h=harm.roots[i];
 assert.equal(r.id,i+1);assert.equal(h.id,r.id);
 assert.equal(r.coordinates.length,8);assert.equal(h.channels.length,12);
 assert.equal(dot(r.coordinates,r.coordinates),2);
 assert.deepEqual(geo[r.opposite-1].coordinates,r.coordinates.map(v=>v===0?0:-v));
 assert.deepEqual(r.neighbors,geo.flatMap((q,j)=>dot(r.coordinates,q.coordinates)===1?[j+1]:[]));
 assert.equal(r.neighbors.length,56);
 for(let k=0;k<12;k+=3)assert.ok(Math.abs(h.channels[k]+h.channels[k+1]+h.channels[k+2])<1e-12);
 for(let j=0;j<240;j++)assert.ok(Math.abs(dot(h.channels,harm.roots[j].channels)-dot(r.coordinates,geo[j].coordinates))<1e-12);
}
console.log('PASS: E8 and harmonic catalogue invariants, 57600 inner products');

require('./models.cjs')
require('./listen.cjs')
require('../catalog/projection-echo.cjs')
require('./voice.cjs')
require('./word-study.cjs')
require('./lab.cjs')
require('./explore-data.cjs')
require('./map.cjs')
const publicLink=require('../explore/share.js')
const qr=require('../explore/qr.js')
const origin='https://kaibuzz0.github.io/the-sound-of-creation/'
for(const [local,atlas,path] of [
 ['file:///private/Atlas.html#map/PKT-09/LEV-08/archive-only',true,'explore/#map/PKT-09/LEV-08/archive-only'],
 ['http://localhost:8080/?unrelated=value#top',false,''],
 ['http://localhost:8080/?root=240#geometry',false,'?root=240#geometry'],
 ['https://example.com/?finding=G18#harmonic-mathematics',false,'?finding=G18#harmonic-mathematics'],
 ['file:///folder/my.html#record/STM-009',true,'explore/#record/STM-009']
]){
 const link=publicLink(new URL(local),atlas)
 assert.equal(link,origin+path)
 const matrix=qr(link)
 assert.ok(matrix.length>=21 && matrix.every(row=>row.length===matrix.length && row.every(x=>typeof x==='boolean')))
}
console.log('PASS local QR encoding and public share URLs')

const {execFileSync}=require('node:child_process')
const {createHash}=require('node:crypto')
const manifest=JSON.parse(fs.readFileSync('manifest.webmanifest'))
assert.equal(manifest.start_url,'./')
const chapters=[...s.matchAll(/<section id="([^"]+)"/g)].map(t=>t[1]).sort()
assert.deepEqual(chapters,'scripture library language-nexus geometry atlas command-lab hex-lab prediction harmonic-mathematics sound phase-lab audio-export recovery collision-lab ear-lab voice-lab geometry-studio prayer research offline'.split(' ').sort())
const sw=fs.readFileSync('sw.js','utf8')
const paths=JSON.parse(sw.match(/const assets=(\[[\s\S]+?\]);/)[1])
const version=sw.match(/const CACHE='([^']+)'/)[1]
assert.deepEqual(JSON.parse(s.match(/paths=(\[.*?\]);const version/)[1]),paths)
assert.ok(s.includes("version='"+version+"'"))
const jsonFiles=['sounds-to-matter.json','catalog/chapters.json','catalog/navigation.json','catalog/tools.json']
const [library,,navigation]=jsonFiles.map(file=>JSON.parse(fs.readFileSync(file,'utf8')))
assert.equal(library.revision,navigation.archive_revision)
assert.equal(createHash('sha256').update(fs.readFileSync(jsonFiles[0])).digest('hex'),navigation.archive_sha256)
const publicFiles=['research','explore'].flatMap(dir=>fs.readdirSync(dir,{recursive:true})
 .map(file=>dir+'/'+file.replaceAll('\\','/')).filter(file=>fs.statSync(file).isFile()))
assert.ok(publicFiles.includes('explore/index.html'),'Missing explorer entry point')
assert.deepEqual(paths.slice().sort(),['./','./index.html','./manifest.webmanifest','./icon.svg',
 ...[...publicFiles,...jsonFiles].map(f=>'./'+f)].sort())
for(const name of paths.slice(1))assert.ok(fs.statSync(name).size>0,name)
const explorer=fs.readFileSync('explore/index.html','utf8')
for(const [,source] of explorer.matchAll(/(?:src|href)="([^"#]+)(?:#[^"]*)?"/g)){
 const file=require('node:path').posix.join('explore',source)
 assert.ok(paths.includes('./'+file),'Uncached explorer reference '+source)
 if(file.endsWith('.js'))new vm.Script(fs.readFileSync(file,'utf8'),{filename:file})
}
const modules = [...s.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m=>m[1])
assert.deepEqual(modules,['research/entry.js','research/models.js','research/voice.js','research/voice-lab.js','research/word-study.js','research/field.js'])
for(const file of modules){
 assert.ok(paths.includes('./'+file))
 new vm.Script(fs.readFileSync(file,'utf8'),{filename:file})
}
const assets=fs.readFileSync('research/observatory.css','utf8')
for(const m of assets.matchAll(/url\(([^)]+)\)/g))assert.ok(paths.includes('./research/'+m[1]),m[1])
for(const r of require('../research/genesis-register.json').entries)assert.ok(chapters.includes(r.demo)||['sampling','sequence','sync','memory','cut'].includes(r.demo),r.id)
const meta=require('../research/source-manifest.json'),archive=fs.readFileSync('research/'+meta.archive)
assert.equal(archive.length,meta.archiveBytes)
assert.equal(createHash('sha256').update(archive).digest('hex'),meta.archiveSHA256)
execFileSync('python3',['research/verify-sources.py'],{stdio:'inherit'})
console.log('PASS',chapters.length,'chapters, manifest, edition cache and',paths.length,'offline resources')
// Branch-based Pages can publish after the Actions deployment. Both paths need this file.
execFileSync('python3',['tests/portable-check.py','sound-of-creation-offline.zip'],{stdio:'inherit'})
execFileSync('python3',['-B','-m','studies.release'],{stdio:'inherit'})
execFileSync('python3',['-B','-m','unittest','discover','-s','studies'],{stdio:'inherit'})
execFileSync('python3',['-B','catalog/test_index.py','-q'],{stdio:'inherit'})
execFileSync('python3',['-B','packets/echo_check.py'],{stdio:'inherit'})
