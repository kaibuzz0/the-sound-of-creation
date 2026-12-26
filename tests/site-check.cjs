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
