'use strict'
const fs=require('node:fs'),assert=require('node:assert/strict')
const M=require('../research/models.js')
const X=require('../research/e8-roots.json').roots.map(r=>r.coordinates)
const Y=require('../research/e8-harmonics.json').roots.map(r=>r.channels)
const a=M.audit(X)
for(const [k,v] of Object.entries({roots:240,unitLength:240,neighbors:[56],links:6720,hidden:1680,
 positions:13,checks:57600,erasures:19440,six:6720,hexagons:1120,collapsed:80,periods:240,orbits:8,
 predictions:5280,combinations:495,magnitudes:40,three:137,quad:108}))assert.deepEqual(a[k],v,k)
assert.equal(a.subsets.length,16)
for(let i=0;i<X.length;i++)M.encode(X[i]).forEach((v,k)=>assert.ok(Math.abs(v-Y[i][k])<1e-12))
assert.ok(Math.max(a.ampError,a.ipError,a.erasureError)<1e-12)
const p=M.plane(X)
assert.equal(new Set(p.points.map(x=>x.map(v=>v.toFixed(7)).join())).size,240)
assert.equal(p.rings.length,8)
for(let j=0;j<8;j++)assert.equal(p.index.filter(i=>i===j).length,30)
const bad=M.samples({M:24}),short=M.samples({cycles:.85})
assert.ok(bad.coefficientError>.9&&short.coefficientError>.1)
let noiseGrid=[]
for(const count of [25,96,192]){
 let variance=0
 for(let seed=0;seed<48;seed++){
  const q=M.samples({seed,M:count,noise:.3})
  variance+=q.coeff.reduce((s,v,i)=>s+(v-(i<12?(i+1)/12:0))**2,0)/24
 }
 noiseGrid.push({samples:count,empirical:variance/48,theory:.03/count})
}
assert.ok(noiseGrid[0].empirical>noiseGrid[2].empirical)
assert.deepEqual(M.samples({noise:.1}),M.samples({noise:.1}))
const prod=M.mix(3,5,true).bins
assert.deepEqual(prod.map(r=>r.k),[2,8])
assert.ok(Math.abs(prod[0].v-1)<1e-12&&Math.abs(prod[1].v+1)<1e-12)
assert.deepEqual(M.mix(3,5).bins.map(r=>r.k),[3,5])
for(let i=1;i<=12;i++)for(let j=i;j<=12;j++){
 const terms=M.mix(i,j,true).bins
 assert.equal(terms.length,2)
 assert.ok(Math.abs(terms[0].v-1)<1e-12&&Math.abs(terms[1].v+1)<1e-12)
}
const sync=M.sync({K:2}).history
assert.ok(sync.at(-1).r>.999)
assert.ok(sync.every((s,k)=>!k||s.energy<=sync[k-1].energy+1e-10))
assert.ok(M.sync({K:0}).history.every(s=>s.r===s.control))
assert.ok(M.sync({K:1,start:'balanced'}).history.at(-1).r<1e-8)
assert.equal(M.sync({spread:1}).history[0].energy,null)
const pattern=Array.from({length:25},(_,i)=>i%2?1:-1),other=pattern.map(x=>-x)
const success=M.recall([pattern],M.corrupt(pattern,24,7)),failure=M.recall([pattern],other)
assert.deepEqual(success.history.at(-1).state,pattern)
assert.ok(success.history.every((s,k)=>!k||s.energy<=success.history[k-1].energy))
assert.equal(failure.result,'Spurious fixed point')
const cuts=[]
for(const n of [3,7,8,12,16]){
 const q=M.cut({n,trials:5,shape:'ring'})
 assert.equal(q.optimum.best,n-n%2)
 assert.equal(q.optimum.count,2**(n-1))
 assert.ok(q.results.every(x=>x.gap>=0&&x.greedy>=x.random))
 const z=M.cut({n,trials:5,shape:'weighted'})
 assert.equal(z.optimum.best,M.score(z.edges,z.optimum.partition))
 cuts.push({n,optimum:z.optimum.best,random:z.results.map(r=>r.random),greedy:z.results.map(r=>r.greedy),harmonic:z.results.map(r=>r.harmonic)})
}
const q=M.cut({n:6}),angles=q.results[0].start
const potential=p=>q.edges.reduce((s,[i,j,w])=>s+w/q.D*Math.cos(p[i]-p[j]),0)-p.reduce((s,x)=>s+.75*Math.cos(2*x),0)
M.field(angles,q.edges,q.D,.75).forEach((v,i)=>{
 const at=d=>potential(angles.map((x,j)=>x+(j===i?d:0)))
 assert.ok(Math.abs((at(1e-5)-at(-1e-5))/2e-5+v)<1e-7)
})
assert.ok(cuts.some(q=>q.harmonic.some(s=>s<q.optimum)))
const reg=require('../research/genesis-register.json')
assert.equal(reg.entries.length,22)
reg.entries.forEach((r,i)=>{
 assert.equal(r.id,'G'+String(i+1).padStart(2,'0'))
 for(const k of ['finding','definition','derivation','reproduce','explanation','evidence','control','implications','limitations','source','demo','laboratory'])assert.ok(r[k]?.length,k)
})
const result={method:'node tests/models.cjs --write · IEEE 754 · tolerance 1e-12 for recovery. Ordered input/normal pairs include opposite normals. Signed keys rounded to 9 decimals.',quadratureGrid:'Fresh 3 bases × 3 counts (25, 96, 192) × 12 deterministic phase rolls. No historical seeds supplied.',...a,
 samplingControls:{nyquistError:bad.coefficientError,shortWindowError:short.coefficientError,noiseGrid},
 oscillators:{initial:sync[0].r,coupled:sync.at(-1).r,uncoupled:sync.at(-1).control},
 memory:{success:success.result,counterexample:failure.result},cuts,cutSettings:'weighted graph, seed 73, 5 trials, 240 steps, λ 0.25 to 2, dt 0.05'}
if(process.argv.includes('--write'))fs.writeFileSync('research/verification.json',JSON.stringify(result,null,2)+'\n')
else {
 const saved=require('../research/verification.json')
 const compare=(x,y)=>{if(typeof x==='number'){assert.ok(Math.abs(x-y)<1e-10);return}
 if(x&&typeof x==='object'){assert.deepEqual(Object.keys(x),Object.keys(y));for(const k in x)compare(x[k],y[k])}
 else assert.equal(x,y)}
 compare(result,saved)
}
console.log('PASS geometry, 108 quadrature cases, 78 products, seeded noise, balanced phases, recall, spurious attractor, finite difference gradients and exact cuts')


// Combinatorics of the AFTER-OBSERVATION sensitivity check in the report, page 13.
assert.deepEqual(M.grouping(),{total:40959555,hits:8492928,triples:220,sums:30})
assert.deepEqual(M.groupAt([1,2,3,5,8,10,13,19,23,25,27]),[3,5,8])
assert.deepEqual(M.groupAt([1,2,3,5,8,10,14,19,23,25,27]),[3,5,7])
for(const n of [25,96,192])assert.ok(M.gram(n)<1e-12)
assert.ok(M.gram(24)>.99)
assert.deepEqual(X[4].slice(0,2),X[12].slice(0,2))
assert.notDeepEqual(Y[4],Y[12])
assert.equal(a.subsets.filter(k=>[3,5,8].every(v=>k.includes(v))).length,2)
for(let i=0;i<240;i++){
 const j=X.findIndex(y=>y.join()===M.rotate(X[i]).join())
 const [u,v]=p.points[i], [w,z]=p.points[j]
 assert.ok(Math.abs((u*w+v*z)/(u*u+v*v)-Math.cos(Math.PI/15))<1e-10)
}
console.log('PASS grouping sensitivity, Gram identity, projection collision and 12-degree Coxeter rotation')

