/* The Sound of Creation. One implementation for the browser and the verification CLI.
   All angles in radians, zero-based arrays, public channel labels H1–H12. */
(function (root, build) {
  const api = build()
  if (typeof module==='object' && module.exports) module.exports=api
  else root.GenesisModels=api
})(globalThis, function() {
'use strict'
const {sin,cos,hypot,sqrt,PI,abs,max}=Math, T=2*PI
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
const sum=x=>x.reduce((v,a)=>v+a,0),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const err=(a,b)=>max(...a.map((v,i)=>abs(v-b[i])))
const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
function samples({M=96,base=108,phase=0,noise=0,cycles=1,seed=73,amp=seq(12,i=>(i+1)/12)}={}){
  const rand=random(seed), freq=base*12, phaseAt=i=>Array.isArray(phase)?phase[i]:phase
  const B=seq(M,j=>seq(24,i=>Math.SQRT2*(i<12?sin:cos)(T*(i%12+1)*j/M)))
  const expected=seq(24,i=>amp[i%12]*(i<12?cos:sin)(phaseAt(i%12)))
  const clean=seq(M,j=>{
    const t=j*cycles/(M*base)
    return sum(amp.map((v,n)=>Math.SQRT2*v*sin(T*(n+1)*base*t+phaseAt(n))))
  })
  const y=clean.map(v=>v+noise*(2*rand()-1))
  const coeff=seq(24,n=>sum(B.map((row,j)=>row[n]*y[j]))/M)
  const bins=seq(12,i=>{
    const u=coeff[i],v=coeff[i+12], magnitude=hypot(u,v)
    return {channel:i+1,hz:(i+1)*base,u,v,magnitude,phase:magnitude<1e-12?null:Math.atan2(v,u)}
  })
  const rebuilt=B.map(r=>dot(r,coeff))
  const noisePower=sum(y.map((v,i)=>(v-clean[i])**2))/M
  const signalPower=dot(clean,clean)/M
  return {base,M,cycles,seed,noise,phase,amp,clean,y,rebuilt,bins,coeff,rate:M*base/cycles,
    nyquist:M*base/cycles>2*freq,noisePower,signalPower,
    snr:noisePower&&signalPower?10*Math.log10(signalPower/noisePower):null,
    coefficientError:err(coeff,expected),amplitudeError:err(bins.map(b=>b.magnitude),amp.map(abs)),
    cleanError:err(rebuilt,clean),residual:err(rebuilt,y)}
}
function mix(p,q,product=false,base=108){
  const y=seq(480,j=>{const a=sin(T*p*j/480),b=sin(T*q*j/480);return product?2*a*b:a+b})
  const bins=seq(25,k=>{
    const norm=k?240:480
    const u=sum(y.map((v,j)=>v*sin(T*k*j/480)))/norm,v=sum(y.map((v,j)=>v*cos(T*k*j/480)))/norm
    return {k,hz:base*k,u,v,magnitude:hypot(u,v)}
  }).filter(b=>b.magnitude>1e-9)
  return {p,q,product,base,y,bins}
}
function coherence(p){
  const c=sum(p.map(cos))/p.length,s=sum(p.map(sin))/p.length
  return {c,s,r:hypot(c,s)}
}
function sync({N=12,K=1,seed=73,start='scattered',spread=0,dt=.01,steps=1000}={}){
  const rand=random(seed)
  const initial=seq(N,i=>start==='balanced'?T*i/N:start==='aligned'?0:T*rand())
  const omega=seq(N,i=>spread*(2*i/(N-1)-1))
  let p=initial.slice(),q=p.slice()
  const history=[]
  for(let k=0;k<=steps;k++){
    const {c,s,r}=coherence(p)
    const velocity=p.map((x,i)=>omega[i]+K*(s*cos(x)-c*sin(x)))
    history.push({time:k*dt,r,control:coherence(q).r,energy:spread===0?-K*N*r*r/2:null,
      dissipation:spread===0?-dot(velocity,velocity):null,phases:p})
    p=p.map((x,i)=>(x+dt*velocity[i])%T)
    q=q.map((x,i)=>(x+dt*omega[i])%T)
  }
  return {N,K,seed,start,omega,spread,dt,steps,history}
}
function corrupt(pattern,percent,seed){
  const r=random(seed),deck=seq(pattern.length,i=>i),out=pattern.slice()
  for(let i=deck.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
  for(const k of deck.slice(0,Math.round(percent*deck.length/100)))out[k]*=-1
  return out
}
function recall(patterns,input,target=0,seed=73){
  const n=input.length,rand=random(seed),x=input.slice()
  const W=seq(n,i=>seq(n,j=>i===j?0:sum(patterns.map(p=>p[i]*p[j]))))
  const energy=()=>-sum(W.map((row,i)=>x[i]*dot(row,x)))/2
  const distance=p=>sum(p.map((v,i)=>+(v!==x[i])))
  const frame=changes=>({state:x.slice(),energy:energy(),mistakes:distance(patterns[target]),changes})
  const history=[frame(0)],initialDistances=patterns.map(distance)
  let stable=false
  for(let pass=1;pass<=100;pass++){
    const order=seq(n,i=>i)
    for(let i=n-1;i>0;i--){const j=Math.floor(rand()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
    let changes=0
    for(const i of order){
      const field=dot(x,W[i])
      if(x[i]*field<0){x[i]*=-1;changes++}
    }
    history.push(frame(changes))
    if(!changes){stable=true;break}
  }
  const matches=patterns.map(distance)
  const result=!stable?'Step limit':!matches[target]?'Target recalled':matches.includes(0)?'Different stored pattern':'Spurious fixed point'
  return {patterns,input,target,seed,initialDistances,history,result,stable,matches,weights:W}
}
function graph(n,shape,seed){
 const r=random(seed),edges=[]
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
   const onRing=j===i+1||j-i===n-1
   if(shape==='ring'?onRing:shape==='full'||onRing||r()<.38)edges.push([i,j,shape==='weighted'?1+Math.floor(5*r()):1])
 }
 return edges
}
function score(edges,x){return edges.reduce((s,[i,j,w])=>s+(x[i]===x[j]?0:w),0)}
function exact(n,edges){
 if(n>16||n<2)throw RangeError('Exact enumeration supports 2–16 vertices')
 let best=-1,partition
 const count=2**(n-1)
 for(let k=0;k<count;k++){
  let v=0
  for(const [i,j,w] of edges)if(((k>>i)^(k>>j))&1)v+=w
  if(v>best){best=v;partition=seq(n,j=>(k>>j)&1?1:-1)}
 }
 return {best,partition,count}
}
function field(p,edges,D,lambda){
 const vel=p.map(x=>-2*lambda*sin(2*x))
 for(const [i,j,w] of edges){const q=(w/D)*sin(p[j]-p[i]);vel[i]-=q;vel[j]+=q}
 return vel
}
function cut({n=8,shape='weighted',seed=73,trials=8,steps=240,edges=graph(n,shape,seed)}={}){
 if(n>16||n<3||steps<2||trials<1||trials>32)throw RangeError('Outside supported trial budget')
 const deg=seq(n,()=>0)
 for(const [i,j,w] of edges){deg[i]+=w;deg[j]+=w}
 const D=max(1,...deg),rng=random(seed+915)
 const round=p=>p.map(t=>cos(t)>=0?1:-1)
 const t0=performance.now(),optimum=exact(n,edges),exactMs=performance.now()-t0
 const results=seq(trials,trial=>{
  const before=performance.now()
  let p=seq(n,()=>T*rng())
  const start=p.slice(),initial=round(p),randomScore=score(edges,initial),local=initial.slice()
  let greedy=randomScore,flips=0
  for(;;){
   let v=-1,next=greedy
   for(let i=0;i<n;i++){local[i]*=-1;const s=score(edges,local);local[i]*=-1;if(s>next){next=s;v=i}}
   if(v<0)break
   local[v]*=-1;greedy=next;flips++
  }
  const mid=performance.now()
  for(let step=0;step<steps;step++){
   const lambda=.25+1.75*step/(steps-1)
   const vel=field(p,edges,D,lambda)
   p=p.map((v,i)=>v+.05*vel[i])
  }
  const partition=round(p),harmonic=score(edges,partition)
  return {trial:trial+1,start,initial,partition,greedyPartition:local,random:randomScore,greedy,flips,harmonic,
   gap:optimum.best-harmonic,classicalMs:mid-before,phaseMs:performance.now()-mid}
 })
 return {n,shape,seed,steps,trials,dt:.05,edges,D,optimum,exactMs,results}
}
const unit=i=>seq(8,j=>+(i===j))
const sub=(a,b)=>a.map((v,i)=>v-b[i])
const mirrors=[[.5,-.5,-.5,-.5,-.5,-.5,-.5,.5],[1,1,0,0,0,0,0,0],...seq(6,i=>sub(unit(i+1),unit(i)))]
const reflect=(x,r)=>x.map((v,i)=>v-dot(x,r)*r[i])
const rotate=x=>mirrors.reduce(reflect,x)
const encode=x=>seq(4,i=>{const u=x[2*i],v=x[2*i+1];return [sqrt(2/3)*u,-u/sqrt(6)+v/sqrt(2),-u/sqrt(6)-v/sqrt(2)]}).flat()
function plane(X){
 let v=unit(0),P=seq(8,()=>0),Q=P.slice()
 for(let i=0;i<30;i++){
   for(let k=0;k<8;k++){P[k]+=v[k]*cos(T*i/30);Q[k]+=v[k]*sin(T*i/30)}
   v=rotate(v)
 }
 const project=r=>[dot(r,P)/hypot(...P),dot(r,Q)/hypot(...Q)]
 const points=X.map(project),radii=points.map(r=>+hypot(...r).toFixed(8)),rings=[...new Set(radii)].sort((a,b)=>a-b)
 return {points,rings,index:radii.map(r=>rings.indexOf(r))}
}
function audit(X){
 const A=X.map(encode),idx=new Map(X.map((v,i)=>[v.join(),i]))
 const hex=new Set(),flat=new Set(),locations=new Set(),seen=new Set(),neighbors=[]
 let links=0,hidden=0,checks=0,ipError=0,erasures=0,erasureError=0,predictions=0,periods=0,six=0
 X.forEach((x,i)=>{
  locations.add(x.slice(0,2).join())
  let k=0
  X.forEach((y,j)=>{
    const s=dot(x,y)
    ipError=max(ipError,abs(dot(A[i],A[j])-s))
    const q=reflect(x,y)
    if(idx.has(q.join())&&err(reflect(q,y),x)===0)checks++
    if(s!==1)return
    k++
    if(j<=i)return
    links++
    if(!err(x.slice(0,2),y.slice(0,2)))hidden++
    const h=[x,y]
    for(let l=2;l<8;l++)h.push(sub(h[l-1],h[l-2]))
    const ids=h.slice(0,6).map(z=>idx.get(z.join()))
    if(ids.includes(undefined)||new Set(ids).size!==6||err(h[6],x)||err(h[7],y))return
    six++
    const key=ids.sort((a,b)=>a-b).join()
    hex.add(key)
    if(h.every(v=>v[0]===0&&v[1]===0))flat.add(key)
  })
  neighbors.push(k)
  for(let m=0;m<81;m++){
    const copy=A[i].slice()
    for(let j=0;j<4;j++){
      const l=3*j,t=Math.floor(m/3**j)%3
      copy[l+t]=-copy[l+(t+1)%3]-copy[l+(t+2)%3]
    }
    const diff=err(copy,A[i]);erasureError=max(erasureError,diff)
    if(diff<1e-12)erasures++
  }
  const order=[x]
  for(let k=0;k<30;k++)order.push(rotate(order.at(-1)))
  if(!err(order[15],x.map(v=>-v))&&!err(order[30],x)&&new Set(order.map(v=>v.join())).size===30&&order.every(v=>idx.has(v.join())))periods++
  seen.add(order.slice(0,30).map(v=>idx.get(v.join())).sort((a,b)=>a-b).join())
  const predicted=order.slice(0,8)
  for(let k=0;k<22;k++){
    const p=x.map((_,j)=>-predicted[k][j]-predicted[k+1][j]+predicted[k+3][j]+predicted[k+4][j]+predicted[k+5][j]-predicted[k+7][j])
    predicted.push(p)
    if(!err(p,order[k+8]))predictions++
  }
 })
 const distinct=(mask,magnitude=false)=>new Set(A.map(a=>mask.map(j=>Math.round((magnitude?abs(a[j-1]):a[j-1])*1e9)).join())).size
 const subsets=[];let combinations=0
 for(let a=1;a<10;a++)for(let b=a+1;b<11;b++)for(let c=b+1;c<12;c++)for(let d=c+1;d<=12;d++){
  const mask=[a,b,c,d];combinations++;if(distinct(mask)===X.length)subsets.push(mask)
 }
 let quad=0,ampError=0
 for(const base of [100,108,216])for(const M of [25,96,192])for(let i=0;i<12;i++){
  const z=samples({base,M,phase:seq(12,k=>T*((k*5+i)%12)/12)})
  ampError=max(ampError,z.amplitudeError)
  if(z.coefficientError<1e-12&&z.cleanError<1e-12)quad++
 }
 return {roots:idx.size,unitLength:X.filter(x=>dot(x,x)===2).length,neighbors:[...new Set(neighbors)],links,hidden,
 positions:locations.size,checks,ipError,erasures,erasureError,six,hexagons:hex.size,collapsed:flat.size,periods,orbits:seen.size,
 predictions,combinations,subsets,magnitudes:distinct(seq(12,i=>i+1),true),three:distinct([3,5,8]),quad,ampError}
}
// Count 11 cuts among the 30 internal boundaries of Genesis 1.
// The three verses must be in distinct groups, so b,c >= 1.
function grouping(){
 const choose=(n,k)=>{
   if(k<0||k>n)return 0
   let v=1
   for(let i=1;i<=k;i++)v=v*(n+1-i)/i
   return v
 }
 let total=0,hits=0,triples=0,sums=0
 for(let a=0;a<=2;a++)for(let b=1;b<=3;b++)for(let c=1;c<=8;c++){
   const weight=choose(2,a)*choose(3,b)*choose(8,c)*choose(17,11-a-b-c)
   total+=weight
   if(1+a===c)hits+=weight
 }
 for(let x=1;x<11;x++)for(let y=x+1;y<12;y++)for(let z=y+1;z<=12;z++){
   triples++
   if(x+y===z)sums++
 }
 return {total,hits,triples,sums}
}
function groupAt(cuts){
 return [3,6,14].map(v=>1+cuts.filter(i=>i<v).length)
}
function gram(M){
 const vectors=seq(24,i=>seq(M,j=>Math.SQRT2*(i<12?sin:cos)(T*(i%12+1)*j/M)))
 let mismatch=0
 for(let i=0;i<24;i++)for(let j=0;j<24;j++)mismatch=max(mismatch,abs(dot(vectors[i],vectors[j])/M-Number(i===j)))
 return mismatch
}


// Equal copy delayed 1/216 s. At 108*k Hz it lags by k*pi radians.
// Evaluate the sign exactly, including a truly silent odd harmonic.
function listeningTone(k, echo) {
 if (![2,3,4].includes(k)) throw new RangeError('Unknown listening key')
 const gain = echo ? (k%2 ? 0 : 2) : 1
 return {hz:108*k, gain, sample:phase=>gain*sin(k*phase)}
}

// ECH-02 with a known zero start. Odd pairs and the 540 Hz pilot cancel.
// Evaluate the surviving sinusoids at the device rate for listening.
function dotEcho(root) {
 if (!Array.isArray(root) || root.length!==8 || !root.every(Number.isFinite))
   throw new TypeError('Expected eight finite coordinates')
 const [x,y,c2,s2,c4,s4] = [root[0],root[1],root[2],root[3],root[6],root[7]]
 const sample = t => 2*Math.SQRT2*(c2*cos(2*t)+s2*sin(2*t)+c4*cos(4*t)+s4*sin(4*t))
 return {x,y,sample}
}

return {dotEcho,listeningTone,grouping,groupAt,gram,random,samples,mix,sync,recall,corrupt,graph,cut,score,field,exact,encode,reflect,rotate,plane,audit,dot}
})
