(()=>{
'use strict'
const M=GenesisModels,el=id=>document.getElementById(id),n=id=>+el(id).value,T=2*Math.PI,arr=(k,f)=>Array.from({length:k},(_,i)=>f(i))
const gold='#edc681',teal='#64d8c3',muted='#aec9cd',line='#29505a'
const btn=(id,t)=>`<button type="button" id="${id}">${t}</button>`
const options=(list,i)=>list.map((v,j)=>`<option ${j===i?'selected':''} value="${Array.isArray(v)?v[0]:v}">${Array.isArray(v)?v[1]:v}</option>`).join('')
const select=(id,t,a,i=0)=>`<label>${t}<select id="${id}">${options(a,i)}</select></label>`
const seed=id=>`<label>Seed<input type="number" id="${id}" value="73" min="0" max="4294967295"></label>`
const range=(id,t,m,v,step=1)=>`<label>${t}<input type="range" min="0" max="${m}" step="${step}" value="${v}" id="${id}"></label>`
const chart=(id,l,h=240)=>`<canvas id="${id}" width="780" height="${h}" role="img" aria-label="${l}"></canvas>`
const live=id=>`<p class="metrics" id="${id}" role="status"></p>`
const on=(id,fn,t='click')=>el(id).addEventListener(t,fn),set=(id,t)=>el(id).textContent=t
const watch=(ids,fn,event='change')=>ids.split(' ').forEach(id=>on(id,fn,event))
function save(name,obj){
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}))
 link.download='genesis-'+name+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2500)
}
function axes(id,curves,lo,hi,end,caption){
 const c=el(id),g=c.getContext('2d'),w=c.width,h=c.height
 g.clearRect(0,0,w,h);g.font='18px monospace';g.fillStyle=muted
 const y=v=>14+(hi-v)/(hi-lo||1)*(h-56)
 for(const v of [lo,(lo+hi)/2,hi]){
  const Y=y(v);g.strokeStyle=line;g.lineWidth=1;g.beginPath();g.moveTo(88,Y);g.lineTo(w-18,Y);g.stroke();g.fillText(v.toFixed(2),5,Y+6)
 }
 g.fillText('0',88,h-10);g.fillText(caption,315,h-10);g.fillText(String(end),w-80,h-10)
 curves.forEach((row,k)=>{
  g.strokeStyle=k?teal:gold;g.setLineDash(k?[8,5]:[]);g.lineWidth=k?2.8:4;g.beginPath()
  row.forEach((v,j)=>g[j?'lineTo':'moveTo'](88+j*(w-106)/Math.max(1,row.length-1),y(v)))
  g.stroke();g.setLineDash([])
 })
}
const p=el('harmonic-mathematics'),[series,sample,related,alignment,discovery,implications]=p.querySelectorAll('.hm-card')
const panel=title=>{const d=document.createElement('article');d.className='hm-card';d.innerHTML='<h3>'+title+'</h3>';p.append(d);return d}
const scene=panel('Recall a damaged pattern'),optimizer=panel('Find a large graph cut')
const list=[['sequence','Sequence',series],['sampling','Recovery',sample],['sync','Synchrony',alignment],['memory','Memory',scene],['cut','Max-Cut',optimizer],['findings','22 findings',discovery]]
const menu=document.createElement('div');menu.className='tabs';menu.setAttribute('role','group');menu.setAttribute('aria-label','Mathematics workspaces')
p.insertBefore(menu,series)
const tuning=el('hm-base').parentElement
menu.after(tuning)
tuning.append(' Hz · Applies to Sequence and Recovery')
tuning.classList.add('tuning')
const more=document.createElement('details');more.innerHTML='<summary>Connections and assumptions</summary>';more.append(related,implications);p.append(more)
function pane(id,focus=false){
 tuning.hidden=!['sequence','sampling'].includes(id)
 for(const [key,title,card] of list){
  card.hidden=id!==key;el('tab-'+key).setAttribute('aria-pressed',String(!card.hidden))
 }
 if(focus){menu.scrollIntoView({block:'start'});el('tab-'+id).focus({preventScroll:true})}
}
list.forEach(([key,title,card])=>{
 card.id='model-'+key;menu.insertAdjacentHTML('beforeend',btn('tab-'+key,title))
 el('tab-'+key).setAttribute('aria-controls',card.id);on('tab-'+key,()=>pane(key))
})
pane('sequence')
function openStudy(id){
 location.hash='harmonic-mathematics'
 requestAnimationFrame(()=>{if(p.hidden){const s=document.querySelector('.chapter-tools select');s.value=p.id;s.dispatchEvent(new Event('change'))}pane(id,true)})
}
const refs=['1','2','3','4–5','6–8','9–10','11–13','14–19','20–23','24–25','26–27','28–31']
const assignments=['Initialization','Input and uncertainty','Extraction','Separation','Constraints','Aggregation','Construction','Sequencing','Alternatives','Feasibility','Assumptions and human impact','Integration']
const harmonic=arr(12,i=>[i+1,'H'+(i+1)]),table=series.querySelector('.hm-table')
const meta=document.createElement('details');meta.innerHTML='<summary>All twelve assignments at 108 Hz</summary>'
table.querySelector('thead tr').cells[2].textContent='Interpretation'
table.querySelector('thead tr').insertAdjacentHTML('beforeend','<th>Genesis</th>')
table.querySelectorAll('tbody tr').forEach((r,i)=>{r.cells[2].textContent=assignments[i];r.insertAdjacentHTML('beforeend','<td>1:'+refs[i]+'</td>')})
meta.append(table,el('hm-wave'),el('hm-period'))
series.querySelector('h3').textContent='From two tones to a spectrum'
series.insertAdjacentHTML('beforeend',`<p>Choose a base f₀. Carrier n has frequency nf₀ and advances n cycles in 1/f₀ seconds. At t = j/(Mf₀), the angle 2πnf₀t reduces to 2πnj/M. The plot stretches in milliseconds when you retune, while samples taken at the same fraction of a cycle keep their values.</p><p>The same word, <bdi lang="he">יְהִי</bdi> (yehi), appears in Genesis 1:3, 1:6 and 1:14. Our grouping assigns H3, H5 and H8. The sum comes from that grouping. The Hebrew text specifies no frequency. <a href="#voice-lab">Test the pitches of a recording</a>.</p>
<div class="rack">${select('seq-p','First',harmonic,2)}${select('seq-q','Second',harmonic,4)}${select('seq-mode','Operation',[['add','Add waves'],['product','Multiply × 2']])}</div>
${live('seq-ratio')}${chart('seq-trace','Signal amplitude over one base period')}<p class="caption">Wave height over one period · Gold shows the result.</p>
<div class="action-row">${btn('seq-first','Hear first')}${btn('seq-second','Hear second')}${btn('seq-play','Hear result')}${btn('seq-stop','Stop')}${btn('seq-file','Save measurements')}</div>
<div id="seq-math" class="mathline"></div>
<div id="signed-bins" class="signed-bins"></div>
<p class="caption">The center line means zero. Right is positive and left is negative. A negative cosine coefficient flips a wave. Its frequency stays positive. Addition retains the input tones. Multiplication produces the difference and sum.</p>
<details><summary>Is the sum unusual?</summary><p>Under this chart ten written forms occur in exactly three groups. Only yehi has the additive relation. Move the eleven cuts among the thirty verse boundaries, keeping these three verses separate. The sum survives in 8,492,928 of 40,959,555 choices (20.7%). This tests sensitivity to a design decision after finding a pattern.</p><p>See the Genesis Harmonics report, pages 4–7 and 13, in the source archive. Compare Job 3:4, where the same verb introduces darkness.</p></details>`)
// Move the verse boundaries and recompute exactly. No pitch is read out of a text.
const sensitivity=series.querySelector('details'),census=M.grouping()
sensitivity.insertAdjacentHTML('beforeend',`<p>Move one cut at a time. Each number marks the last verse of a group. The groups for verses 3, 6 and 14 update as you move the boundaries.</p><div class="cut-grid" id="verse-cuts"></div>${live('verse-out')}<div class="action-row">${btn('verse-default','Original grouping')}${btn('verse-shift','Move a boundary')}${btn('verse-mix','Test this pair')}</div>
<p>Among ${census.triples} unordered triples of different channel numbers, ${census.sums} give a sum. This is a different question from counting ways to group verses.</p>
<details><summary>How to repeat the count</summary><p>The four intervals around the three verses contain 2, 3, 8 and 17 gaps. Place a, b, c and d cuts in them. Require a + b + c + d = 11 with b and c positive so the verses stay apart. Their group numbers are 1 + a, 1 + a + b and 1 + a + b + c. The first two add to the third exactly when c = 1 + a.</p><p>For each allowed choice add C(2,a) C(3,b) C(8,c) C(17,d), where C counts ways of choosing gaps. The browser gets ${census.hits.toLocaleString()} matches out of ${census.total.toLocaleString()}. This says how sensitive the result is to grouping. It cannot establish intent.</p></details>`)
const ends=[1,2,3,5,8,10,13,19,23,25,27]
let cuts=ends.slice()
function boundaries(){
 const [x,y,z]=M.groupAt(cuts)
 const separate=x<y&&y<z
 const text=!separate?'Two verses now share a group.':x+y===z?'The sum holds.':'The sum breaks.'
 set('verse-out',`H${x} + H${y} → ${x+y} · third verse H${z}. ${text}`)
 el('verse-mix').disabled=!separate
 cuts.forEach((v,i)=>{
    const b=el('end-'+i)
    b.replaceChildren(...arr((cuts[i+1]||31)-(cuts[i-1]||0)-1,j=>{
      const val=(cuts[i-1]||0)+j+1
      return new Option(val,val,false,val===v)
    }))
 })
}
ends.forEach((v,i)=>{
 el('verse-cuts').insertAdjacentHTML('beforeend',select('end-'+i,'H'+(i+1)+' ends',[v]))
 on('end-'+i,()=>{cuts[i]=n('end-'+i);boundaries()},'change')
})
on('verse-default',()=>{cuts=ends.slice();boundaries()})
on('verse-shift',()=>{cuts=ends.slice();cuts[6]=14;boundaries()})
on('verse-mix',()=>{
 const [x,y]=M.groupAt(cuts)
 el('seq-p').value=x;el('seq-q').value=y;el('seq-mode').value='product'
 sequence();pane('sequence',true)
})
boundaries()


series.append(meta)
let seqData,ac,player,voiceStatus,nonce=0
function sequence(){
 const a=n('seq-p'),b=n('seq-q'),f=n('hm-base'),mul=el('seq-mode').value==='product'
 seqData=M.mix(a,b,mul,f)
 const gcd=(x,y)=>y?gcd(y,x%y):x,d=gcd(a,b)
 set('seq-ratio',a*f+' Hz and '+b*f+' Hz · ratio '+a/d+' : '+b/d+' · base period '+(1000/f).toFixed(3)+' ms')
 axes('seq-trace',[seqData.y.concat(seqData.y[0])],-2,2,(1000/f).toFixed(2),'Time (ms)')
 const num=x=>Math.abs(x)<1e-10?'0':x.toFixed(4)
 const axis=Math.max(1,...seqData.bins.map(b=>Math.round(b.magnitude)))
 el('signed-bins').replaceChildren(...seqData.bins.map(b=>{
   const v=mul?b.v:b.u
   const div=document.createElement('div'),line=document.createElement('span')
   const bar=document.createElement('i')
   bar.style.width=(Math.abs(v)/axis*50)+'%'
   bar.className=v<0?'left':'right'
   line.append(bar)
   div.append((b.k?'H'+b.k:'DC')+' · '+b.hz+' Hz',line,(v>0?'+':'−')+Math.abs(v).toFixed(2)+' '+(mul?'cos':'sin'))
   return div
 }))
 set('seq-math',(mul?'2 sin(pθ) sin(qθ) = cos((p−q)θ) − cos((p+q)θ)':'sin(pθ) + sin(qθ)')+'\n'+seqData.bins.map(t=>(t.k?'H'+t.k:'DC')+' · '+t.hz+' Hz · sine '+num(t.u)+' · cosine '+num(t.v)).join('\n')+(a===b&&mul?'\nDC is removed in playback.':''))
}
function hush(event){
 nonce++
 if(voiceStatus){
   voiceStatus(typeof event==='string'?event:'Stopped')
   voiceStatus=null
 }
 if(player){try{player.stop();player.disconnect()}catch{}player=null}
 el('front-play').removeAttribute('data-playing');set('front-play','Hear the tone')
}
async function hear(fn,f,front=false,notify=null){
 beginPlayback(hush)
 const token=nonce
 voiceStatus=notify
 if(notify)notify('Playing')
 if(front){el('front-play').setAttribute('data-playing','');set('front-play','Stop '+(active+1)*108+' Hz')}
 try{
  ac??=new AudioContext();await ac.resume();if(token!==nonce)return
  const sr=ac.sampleRate,L=2*sr,buf=ac.createBuffer(1,L,sr),data=buf.getChannelData(0)
  for(let i=0;i<L;i++)data[i]=.045*fn(T*i*f/sr)*Math.min(1,i/(sr*.035),(L-i-1)/(sr*.06))
  player=ac.createBufferSource();player.buffer=buf;player.connect(ac.destination)
  player.onended=()=>{if(token===nonce)hush('Finished')};player.start()
 }catch{if(token!==nonce)return;hush('Audio unavailable');if(notify)return;set('front-play','Audio unavailable');set('seq-ratio','The browser could not start audio. The plot and spectrum remain available.')}
}
on('seq-play',()=>{const {p,q,base,product}=seqData;hear(t=>product?2*Math.sin(p*t)*Math.sin(q*t)-(p===q?1:0):Math.sin(p*t)+Math.sin(q*t),base)})
on('seq-first',()=>{const k=n('seq-p');hear(t=>Math.sin(k*t),n('hm-base'))})
on('seq-second',()=>{const k=n('seq-q');hear(t=>Math.sin(k*t),n('hm-base'))})
on('seq-stop',hush);on('seq-file',()=>save('sequence',seqData))
watch('hm-base seq-p seq-q seq-mode',()=>{hush();sequence()})
document.addEventListener('visibilitychange',()=>{if(document.hidden)hush()});sequence()
sample.querySelector('h3').textContent='Recover both parts of a wave'
el('hm-samples').insertAdjacentHTML('beforeend','<option value="24">24 · Nyquist counterexample</option>')
el('hm-run').insertAdjacentHTML('beforebegin',`<div class="rack">${select('sample-window','Observed cycles',[1,.85,1.15])}${seed('sample-seed')}</div><p id="noise-label"></p>`)
el('hm-run').insertAdjacentHTML('afterend',btn('sample-save','Save run')+live('sample-report')+chart('sample-plot','Expected and reconstructed waveform in model units')+'<p class="caption">Gold is the clean signal. The dashed line is the reconstruction. Gram error is the largest entry of |BᵀB/M − I| for the 24 decoder columns. The decoder assumes one cycle. At 24 samples H12 reaches Nyquist and loses its sine component. Under independent uniform noise on [−d,d], matched coefficient variance is d²/(3M). One trial need not improve as M increases.</p>')
let run
function recover(){
 const noise=n('hm-noise'),phase=n('hm-phase')
 run=M.samples({base:n('hm-base'),M:n('hm-samples'),cycles:n('sample-window'),phase,seed:n('sample-seed')>>>0,noise})
 set('noise-label','Uniform noise ±'+noise.toFixed(2)+' · predicted matched variance '+(noise**2/(3*run.M)).toExponential(2))
 const g=M.gram(run.M)
 const db=run.snr===null?(run.noisePower===0?'no noise':'undefined'):run.snr.toFixed(2)+' dB'
 set('sample-report',`${run.M} samples · ${run.rate.toFixed(1)} Hz sample rate · decoder Gram error ${g.toExponential(2)} · input SNR ${db} · maximum coefficient error ${run.coefficientError.toExponential(2)} · clean waveform error ${run.cleanError.toExponential(2)}${run.nyquist?'':' · Nyquist condition fails'}`)
 const peak=Math.max(1,...run.clean.map(Math.abs),...run.rebuilt.map(Math.abs))
 axes('sample-plot',[run.clean,run.rebuilt],-peak,peak,run.M-1,'Sample index')
 set('hm-result','Maximum amplitude error: '+run.amplitudeError.toExponential(3)+'\n'+run.bins.map((r,i)=>`H${i+1} | expected ${run.amp[i].toFixed(6)} | sine ${r.u.toFixed(6)} | quadrature ${r.magnitude.toFixed(6)} | phase ${r.phase===null?'undefined':(r.phase*180/Math.PI).toFixed(2)+'°'} | cosine ${r.v.toFixed(6)}`).join('\n'))
}
el('hm-run').onclick=recover
watch('hm-samples hm-phase hm-noise sample-window sample-seed hm-base',recover,'input')
on('sample-save',()=>save('decoder',run));recover()



alignment.querySelector('h3').textContent='Do phases align?'
el('hm-sync').insertAdjacentHTML('beforebegin',`<div class="rack">${select('sync-N','Oscillators',[6,12,24,48],1)}${select('sync-start','Initial phases',['scattered','balanced','aligned'])}${select('sync-spread','Spread (rad/τ)',[0,.25,1,2])}${seed('sync-seed')}</div>`)
el('hm-sync-chart').insertAdjacentHTML('beforebegin',`${btn('sync-default','Reset')}${btn('sync-file','Save history')}<div class="simrow">${chart('sync-ring','Oscillator phases and mean vector',400)}<div>${range('sync-time','Step through time',1000,1000)}${live('sync-time-text')}<p class="caption">Each dot is a phase. The gold line is the vector average. Natural frequency offsets range evenly from minus to plus the chosen spread.</p></div></div><h4>Order parameter R</h4>`)
el('hm-sync-result').insertAdjacentHTML('afterend',`<h4>Energy V</h4>${chart('sync-energy','Gradient flow energy')}<p id="sync-limit"></p><p>For identical continuous oscillators in a rotating frame with fixed K, V = −KNR²/2 and dV/dτ = −Σᵢ(dθᵢ/dτ)². Euler steps approximate that flow. Try a balanced ring or detuning. Phase alignment cannot establish truth or spiritual communication.</p>`)
let simulation
function clock(){
 const {history,N}=simulation,frame=history[n('sync-time')],g=el('sync-ring').getContext('2d')
 g.clearRect(0,0,780,400)
 const point=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,T);g.fill()}
 g.strokeStyle=line;g.lineWidth=3;g.beginPath();g.arc(390,200,170,0,T);g.stroke()
 let x=0,y=0
 frame.phases.forEach((a,i)=>{x+=Math.cos(a);y+=Math.sin(a);const r=170-i%3*10;point(390+r*Math.cos(a),200-r*Math.sin(a),9,teal)})
 g.lineWidth=5;g.strokeStyle=gold;g.beginPath();g.moveTo(390,200);g.lineTo(390+170*x/N,200-170*y/N);g.stroke();point(390,200,5,gold)
 set('sync-time-text',`τ = ${frame.time.toFixed(2)} · R = ${frame.r.toFixed(6)} · V = ${frame.energy===null?'outside assumptions':frame.energy.toFixed(4)}`)
}
function simulate(){
 simulation=M.sync({N:n('sync-N'),K:n('hm-k'),spread:n('sync-spread'),start:el('sync-start').value,seed:n('sync-seed')>>>0})
 const {N,K,history:h,spread}=simulation
 el('sync-time').value=1000;clock()
 axes('hm-sync-chart',[h.map(x=>x.r),h.map(x=>x.control)],0,1,10,'Time τ')
 set('hm-sync-result',`Gold K=${K} final R = ${h.at(-1).r.toFixed(6)}\nDashed K=0 control: ${h.at(-1).control.toFixed(6)}\nInitial R = ${h[0].r.toFixed(6)} · ${N} oscillators · Δτ = 0.01`)
 el('sync-energy').hidden=!!spread
 if(!spread)axes('sync-energy',[h.map(x=>x.energy)],-Math.max(1,K*N/2),0,10,'Time τ')
 set('sync-limit',spread?'Natural frequencies differ. This potential no longer describes the full flow.':'Positive energy steps above 10⁻¹⁰: '+h.filter((x,i)=>i&&x.energy>h[i-1].energy+1e-10).length+'. A balanced ring can stay balanced under positive coupling.')
}
el('hm-sync').onclick=simulate;on('sync-time',clock,'input')
on('sync-default',()=>{for(const [k,v] of Object.entries({'hm-k':1,'sync-N':12,'sync-start':'scattered','sync-spread':0,'sync-seed':73}))el(k).value=v;simulate()})
watch('hm-k sync-N sync-spread sync-start sync-seed',simulate);on('sync-file',()=>save('synchrony',simulation));simulate()
scene.insertAdjacentHTML('beforeend',`<p>Each grid stores twenty-five signs. Edit a memory, damage a copy and let the network settle. Can it recover the intended pattern?</p>
<div class="rack">${select('mem-target','Target',[[0,'Cross'],[1,'Frame'],[2,'Diagonals']])}${select('mem-size','Stored patterns',[1,2,3])}${seed('mem-seed')}</div>
${range('mem-noise','Corruption (%)',100,20,4)}<p id="mem-note"></p>
<div class="bits"><div>Stored pattern<div id="mem-ideal"></div></div><div>Edited cue<div id="mem-cue"></div></div><div>Settled state<div id="mem-output"></div></div></div>
<div class="action-row">${btn('mem-corrupt','Apply noise')}${btn('mem-run','Recall')}${btn('mem-fail','Try reversed cue')}${btn('mem-reset','Reset patterns')}${btn('mem-save','Save run')}</div>${live('mem-result')}
${chart('mem-energy','Energy by asynchronous sweep')}
<details><summary>Iteration history and learning rule</summary><pre id="mem-steps"></pre><p>Store p ∈ {−1,+1}²⁵ with Wᵢⱼ = Σ pᵢpⱼ and Wᵢᵢ = 0. Each seeded sweep visits cells in shuffled order, applying sign(Wx) to the current state and keeping ties. A flip decreases E = −Σᵢ&lt;ⱼ Wᵢⱼ xᵢ xⱼ. Stop at an unchanged sweep or 100 sweeps.</p>
<p>Cells light up for +1. Editing a stored cell retrains the weights. Compare one pattern with three. Cross-talk can change the result. A stable state can differ from every stored pattern. This finite model does not establish how human consciousness works.</p></details>`)
const patterns=()=>[arr(25,i=>i%5===2||Math.floor(i/5)===2?1:-1),arr(25,i=>i<5||i>=20||i%5===0||i%5===4?1:-1),arr(25,i=>i%6===0||i%4===0?1:-1)]
let bank=patterns(),cue,memory
function showBits(id,bits,editable){
 const host=el(id)
 if(!host.childElementCount)bits.forEach((x,i)=>{
  const b=document.createElement(editable?'button':'span')
  if(editable)b.onclick=()=>{const target=id==='mem-ideal'?bank[n('mem-target')]:cue;target[i]*=-1;recall()}
  host.append(b)
 })
 bits.forEach((x,i)=>{const b=host.children[i];b.className=x>0?'lit':'';if(editable){b.setAttribute('aria-pressed',x>0);b.setAttribute('aria-label',(id==='mem-ideal'?'Stored':'Cue')+' row '+(1+Math.floor(i/5))+' column '+(i%5+1))}})
}
function recall(){
 const i=n('mem-target')
 memory=M.recall(bank.slice(0,n('mem-size')),cue,i,n('mem-seed')>>>0)
 const h=memory.history
 showBits('mem-ideal',bank[i],true);showBits('mem-cue',cue,true);showBits('mem-output',h.at(-1).state,false)
 el('mem-output').setAttribute('role','img')
 el('mem-output').setAttribute('aria-label','Settled pattern by row, 1 positive and 0 negative. '+arr(5,j=>h.at(-1).state.slice(j*5,j*5+5).map(x=>+(x===1)).join('')).join(', '))
 set('mem-note','Requested '+n('mem-noise')+'% · actual difference '+4*h[0].mistakes+'% · '+h[0].mistakes+' of 25 cells. Edit either input grid to run again.')
 set('mem-result',memory.result+' · '+h.at(-1).mistakes+' differences after '+(h.length-1)+' sweeps. Initial distances to stored patterns: '+memory.initialDistances.join(', '))
 set('mem-steps',h.map((s,k)=>`Sweep ${k} · E = ${s.energy} · ${s.changes} flips · ${s.mistakes} different`).join('\n'))
 axes('mem-energy',[h.map(s=>s.energy)],Math.min(...h.map(s=>s.energy))-1,Math.max(...h.map(s=>s.energy))+1,h.length-1,'Sweep')
}
function damage(){cue=M.corrupt(bank[n('mem-target')],n('mem-noise'),n('mem-seed')>>>0);recall()}
on('mem-target',()=>{el('mem-size').value=Math.max(n('mem-size'),n('mem-target')+1);damage()},'change')
on('mem-size',()=>{el('mem-target').value=Math.min(n('mem-size')-1,n('mem-target'));damage()},'change')
on('mem-noise',damage,'input');on('mem-seed',damage,'change');on('mem-corrupt',damage);on('mem-run',recall)
on('mem-fail',()=>{el('mem-noise').value=100;damage()})
on('mem-reset',()=>{bank=patterns();el('mem-target').value=0;el('mem-size').value=1;el('mem-noise').value=20;el('mem-seed').value=73;damage()})
on('mem-save',()=>save('recall',memory));damage()
optimizer.insertAdjacentHTML('beforeend',`<p>Separate endpoints of heavy edges into opposite groups. Compare three strategies against all possible cuts.</p>
<div class="rack">${select('cut-n','Vertices',arr(14,i=>i+3),5)}${select('cut-shape','Edges',['weighted','ring','full'])}${select('cut-trials','Trials',[1,4,8,16,32],2)}${seed('cut-seed')}</div>
${btn('cut-run','Compare solutions')}${btn('cut-save','Save trials')}${live('cut-result')}
<div class="rack"><label>Trial<select id="cut-pick"></select></label>${select('cut-method','Show partition',[['partition','Phase'],['initial','Random'],['greedyPartition','Greedy'],['exact','Exact']])}</div>
${chart('cut-graph','Graph with colored groups and bright crossing edges',440)}
<p id="cut-key" class="caption"></p>
<div class="hm-table"><table><thead><tr><th>Trial</th><th>Random</th><th>Greedy</th><th>Phase</th><th>Gap</th></tr></thead><tbody id="cut-table"></tbody></table></div>
<details><summary>Edges, descent and limits</summary><p id="cut-edges"></p>
<p>F(x) = Σᵢ&lt;ⱼ wᵢⱼ (1 − xᵢxⱼ)/2. Relax the signs to phases. Minimize Σ (wᵢⱼ/D) cos(φᵢ−φⱼ) − λΣ cos(2φᵢ), with D the maximum weighted degree or 1, whichever is larger.</p>
<p class="mathline">Velocity = −Σⱼ (wᵢⱼ/D) sin(φⱼ−φᵢ) − 2λ sin(2φᵢ)</p>
<p>Each trial rounds the same seeded starting phases to get the random partition and starting point for greedy best single-vertex flips. Phase descent takes 240 simultaneous steps of 0.05 as λ rises from 0.25 to 2. Round by the sign of cosine. Budgets differ. Time includes graph generation and exact search. Fix one vertex to remove duplicate complements and test all 2ⁿ⁻¹ remaining partitions. Only that last comparison certifies optimality here.</p></details>`)
let graphData
function graphView(){
 const g=graphData,selected=g.results[n('cut-pick')],key=el('cut-method').value
 const v=key==='exact'?g.optimum.partition:selected[key],ctx=el('cut-graph').getContext('2d')
 const pt=arr(g.n,i=>[390+192*Math.sin(i*T/g.n),220-188*Math.cos(i*T/g.n)])
 ctx.clearRect(0,0,780,440);ctx.font='bold 19px sans-serif';ctx.textAlign='center'
 for(const [i,j,w] of g.edges){
  ctx.strokeStyle=v[i]===v[j]?'#335259':teal;ctx.lineWidth=.9+w*.55
  ctx.beginPath();ctx.moveTo(...pt[i]);ctx.lineTo(...pt[j]);ctx.stroke()
 }
 pt.forEach(([x,y],i)=>{ctx.fillStyle=v[i]===1?gold:teal;ctx.beginPath();ctx.arc(x,y,19,0,T);ctx.fill();ctx.fillStyle='#041c23';ctx.fillText(i+1,x,y+6)})
 set('cut-key','Gold group '+(v.flatMap((x,i)=>x===1?[i+1]:[]).join(', ')||'empty')+'. Teal group '+(v.flatMap((x,i)=>x===-1?[i+1]:[]).join(', ')||'empty')+'. Bright edges cross. Weight '+M.score(g.edges,v)+' of '+g.optimum.best+' possible.')
}
function runCut(){
 const start=performance.now(),g=graphData=M.cut({n:n('cut-n'),shape:el('cut-shape').value,trials:n('cut-trials'),seed:n('cut-seed')>>>0})
 const best=Math.max(...g.results.map(t=>t.harmonic)),miss=g.results.filter(t=>t.gap>0).length
 g.elapsedMs=performance.now()-start
 set('cut-result',`Exact ${g.optimum.best} from ${g.optimum.count.toLocaleString()} partitions · best phase ${best} · gap ${g.optimum.best-best} · ${miss}/${g.trials} phase trials missed · seed ${g.seed} · ${g.elapsedMs.toFixed(1)} ms total`)
 el('cut-pick').innerHTML=options(g.results.map((s,i)=>[i,s.trial]),g.results.findIndex(s=>s.harmonic===best))
 el('cut-table').innerHTML=g.results.map(t=>'<tr>'+[t.trial,t.random,t.greedy,t.harmonic,t.gap].map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')
 set('cut-edges','D = '+g.D+' · links with weights '+g.edges.map(([i,j,w])=>(i+1)+'–'+(j+1)+' ('+w+')').join(', '));graphView()
}
on('cut-pick',graphView,'change');on('cut-method',graphView,'change');on('cut-run',runCut);on('cut-save',()=>save('graph',graphData))
watch('cut-seed cut-shape cut-n cut-trials',runCut);runCut()



// The register is read locally, without creating a second copy of the findings.
discovery.innerHTML=`<h3>Research discovery register</h3><p>Follow a claim from the definition to a test that could break it. A measurement below concerns this model and its stated inputs.</p>
<div class="rack"><label>Find a result<input id="finding-search" type="search" placeholder="Try phase, G14, erasure"></label><label>Finding<select id="finding-list"></select></label></div>
<div id="finding-body" class="finding"></div>
<div class="action-row">${btn('finding-run','Open demonstration')}${btn('finding-save','Save finding')}${btn('run-audit','Run full census')}</div>
<div id="audit-summary" role="status"></div><div class="action-row">${btn('audit-save','Save my results')}<a href="research/verification.json" download>Reference run</a><a href="research/genesis-register.json" download>Full register</a></div>`
el('audit-save').disabled=true
const permalink=document.createElement('a')
permalink.textContent='Link to this finding'
const evidenceLink=document.createElement('a')
evidenceLink.id='finding-record'
evidenceLink.hidden=permalink.hidden=true
el('finding-save').after(evidenceLink,permalink)
let entries=[],auditData,currentEntry
function finding(){
 const e=currentEntry=entries.find(k=>k.id===el('finding-list').value)
 el('finding-run').disabled=el('finding-save').disabled=!e
 permalink.hidden=!e;if(e)permalink.href='?finding='+e.id+'#harmonic-mathematics'
 evidenceLink.hidden=!e
 if(e){
  evidenceLink.href='explore/index.html#record/WEB-'+e.id
  evidenceLink.textContent='Trace '+e.id+' in the atlas ↗'
 }
 const host=el('finding-body');host.replaceChildren()
 if(!e){host.textContent='No results. Clear the search to see all findings.';return}
 for(const [label,key] of [['Evidence','evidence'],['What it says','explanation'],['Definition','definition'],['Why it works','derivation'],['Repeat it','reproduce'],['Counterexample','control'],['Use and limits','implications'],['Source','source']]){
  const dt=document.createElement('h4'),dd=document.createElement('p')
  dt.textContent=label;dd.textContent=e[key];host.append(dt,dd)
 }
}
function populate(id){
 const q=el('finding-search').value.toLowerCase().trim()
 const items=entries.filter(e=>[e.id,e.definition,e.explanation,e.finding,e.control].join(' ').toLowerCase().includes(q))
 const list=el('finding-list');list.replaceChildren(...items.map(e=>new Option(e.id+' · '+e.finding,e.id)))
 if(typeof id==='string'&&items.some(e=>e.id===id))list.value=id
 finding()
}
on('finding-search',populate,'input');on('finding-list',finding,'change')
on('finding-save',()=>save(currentEntry.id,currentEntry))
on('finding-run',()=>{const id=currentEntry.demo;
 if(currentEntry.id==='G04'){el('from-yehi').click();return}
 if(currentEntry.id==='G20'){el('hm-noise').value=.3;el('hm-samples').value=25;el('sample-window').value=1;recover()}
 if(list.some(([k])=>k===id))pane(id,true);else location.hash=id})
on('run-audit',()=>{
 set('audit-summary','Checking every root and the sampling grid…')
 el('run-audit').disabled=true
 setTimeout(()=>{
  try{
   const v=auditData=M.audit(roots)
   set('audit-summary',`${v.roots} roots · ${v.neighbors.join(', ')} neighbors · ${v.links} edges (${v.hidden} hidden) · ${v.checks} reflection pairs · ${v.erasures} erasures · ${v.hexagons} hexagons (${v.collapsed} collapsed) · ${v.orbits} orbits · ${v.predictions} predictions · ${v.subsets.length}/${v.combinations} identifying sets · ${v.quad} fresh quadrature runs · max amplitude error ${v.ampError.toExponential(2)}`)
   el('audit-save').disabled=false
  }finally{el('run-audit').disabled=false}
 },30)
})
on('audit-save',()=>save('census',auditData))
const queryFinding=new URLSearchParams(location.search).get('finding')
let wanted=/^G(0[1-9]|1[0-9]|2[0-2])$/.test(queryFinding)?queryFinding:'G04'
if(queryFinding===wanted&&location.hash==='#harmonic-mathematics')pane('findings')
function openFinding(id){wanted=id;el('finding-search').value='';if(entries.length)populate(id);openStudy('findings')}
fetch('./research/genesis-register.json').then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{entries=data.entries;populate(wanted)}).catch(()=>{set('finding-body','Open via the installed site or the offline local server to search the register. The JSON download also works directly.')})
el('research').querySelector('.atlas-launch').insertAdjacentHTML('afterend',`<div class="research-links"><p><strong>Follow a finding</strong> · 22 entries with evidence, limits and repeatable checks.</p><div class="tabs">${[['G04','3 · 5 · 8'],['G10','Erasure'],['G14','Hexagons'],['G17','Identification'],['G19','Synchrony'],['G21','Recall'],['G22','Optimization']].map(([id,label])=>btn('link-'+id,label)).join('')}</div><a href="research/sound-of-creation-original-sources.zip" download>Four original sources (ZIP)</a> · <a href="research/source-manifest.json">Fingerprints</a> · <a href="research/verification.json" download>Reference results</a></div>`)
for(const b of document.querySelectorAll('.research-links button'))b.onclick=()=>openFinding(b.id.slice(5))

// Channel cards and the article use the same base and the same signed mixer.
const notes=[
 ['בְּרֵאשִׁית','Bereshit','In the beginning','What is the first thing you notice?'],
 ['רוּחַ','Ruaḥ','Wind, breath or spirit','Compare this word with Psalm 33:6. Which reading fits each context?'],
 ['יְהִי אוֹר','Yehi or','Let there be light','Listen for the difference between a request and the account of its fulfillment.'],
 ['יוֹם','Yom','Day','What changes when light and darkness receive names?'],
 ['רָקִיעַ','Raqia','Expanse','Notice the separation of waters above and below.'],
 ['יַמִּים','Yammim','Seas','How does the passage move from gathering to naming?'],
 ['זֶרַע','Zera','Seed','Notice how reproduction becomes part of the description.'],
 ['מְאֹרֹת','Me’orot','Lights','How do the lights mark time? Compare the earlier mention of light.'],
 ['נֶפֶשׁ חַיָּה','Nefesh ḥayyah','Living creature','Follow the blessing from the waters to the sky.'],
 ['אֶרֶץ','Eretz','Earth or land','Which kinds of creatures does the land bring forth?'],
 ['צֶלֶם','Tselem','Image','What responsibility might follow from the idea of an image?'],
 ['בְּרָכָה','Berakhah','Blessing','This is a related noun. The passage uses a verb for blessing. What will you care for today?']
]
let active=2
const deck=el('front-bank')
notes.forEach((note,i)=>{
 const button=document.createElement('button');button.type='button'
 const path=arr(131,j=>(j?'L':'M')+(j*.6).toFixed(2)+' '+(18-14*Math.sin(T*(i+1)*j/130)*Math.sin(Math.PI*j/130)**.45).toFixed(2)).join('')
 button.innerHTML=`<span>H${i+1}</span><svg viewBox="0 0 78 36" aria-hidden="true"><path d="${path}" stroke="currentColor" fill="none" stroke-width="1.5"/></svg><b>${108*(i+1)}</b><span>Hz</span>`
 button.setAttribute('aria-label',`H${i+1} · ${names[i]} · ${(i+1)*108} Hz`)
 button.onclick=()=>selectCard(i);deck.append(button)
})
function selectCard(i){
 active=i;hush()
 Array.from(deck.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 const [he,trans,name,q]=notes[i]
 el('front-detail').innerHTML=`<div><small><a href="https://www.sefaria.org/Genesis.1.${refs[i].replace('–','-')}">Genesis 1:${refs[i]}</a> · ${assignments[i]}</small><strong><bdi dir="rtl" lang="he">${he}</bdi> ${trans} · ${name}</strong></div><p>${q}</p>`
}
selectCard(active)
on('front-play',()=>{if(el('front-play').hasAttribute('data-playing')){hush();return}const k=active+1;hear(t=>Math.sin(t*k),108,true)})
on('front-mix',()=>{hush();el('base').value=108;el('base').dispatchEvent(new Event('change'));a.fill(0);a[active]=1;mode='sine';controls();location.hash='sound'})
on('front-evidence',()=>openFinding('G04'))
on('front-sequence',()=>{el('seq-p').value=active+1;el('hm-base').value=108;el('hm-base').dispatchEvent(new Event('change'));recover();openStudy('sequence')})
on('front-register',()=>openFinding('G01'))

// The three keys are a small view of the same Genesis soundboard. Use one
// signal for the graph and the audio. The E8 drawing is a separate projection.
function startListening(){
 const keys = [...document.querySelectorAll('#listen [data-harmonic]')]
 const echo = el('add-echo'), plot = el('tone-plot'), stop = el('quiet')
 const note = message => set('tone-note',message)
 let selected = 3
 function preview(){
  const tone = M.listeningTone(selected,echo.checked)
  for (const key of keys) key.setAttribute('aria-pressed', String(+key.dataset.harmonic === selected))
  set('tone-hz',tone.hz+' Hz')
  el('to-water').href = 'explore/index.html#lab/ripples/'+tone.hz
  el('to-water').setAttribute('aria-label','Make ripples with a '+tone.hz+' Hz drive')
  plot.setAttribute('aria-label',tone.hz+' Hz. '+(tone.gain ? selected+' waves. '+(tone.gain===2?'Double height.':'') : 'Flat line. Silence.'))
  el('tone-trace').setAttribute('d',arr(321,i=>
    (i?'L':'M')+i+' '+(39-17*tone.sample(T*i/320)).toFixed(2)).join(' '))
  return tone
 }
 function explainTone(tone){
  if (tone.gain===0) return 'Silence. The echo cancels Mid. Try High.'
  if (tone.gain===2) return 'The echo doubles the wave height. Try Mid.'
  return ['Two waves. Try High.','Three waves. Try adding an echo.','Four waves. Twice as many as Low.'][selected-2]
 }
 function reset(){
  plot.classList.remove('playing')
  stop.disabled = true
 }
 function play(k){
  if (tour) {
   tour.echo = echo.checked
   currentStop?.()
  }
  selected = k
  const tone = preview()
  hear(tone.sample,108,false,state=>{
   if (state==='Playing'){
    stop.disabled = false
    if (tone.gain) plot.classList.add('playing')
    note(explainTone(tone))
   } else {
    reset()
    if (state==='Audio unavailable') note('Sound is unavailable. You can still compare the waves.')
    else if (state==='Stopped') note('Stopped.')
   }
  })
 }
 for (const key of keys) key.onclick = () => play(+key.dataset.harmonic)
 echo.onchange = () => {
  const value = echo.checked
  if (tour) tour.key = selected
  currentStop?.()
  echo.checked = value
  note(echo.checked ? explainTone(preview()) : 'Echo off. Tap a tone to play it.')
  if (!echo.checked) preview()
 }
 stop.onclick = () => currentStop?.()
 document.addEventListener('visibilitychange',()=>{ if (document.hidden && !stop.disabled) currentStop?.() })
 preview()

 // Walk through the controls with real tones. One request at a time. A manual
 // key, switch, Stop or route change takes over even during an audio resume.
 const demo = el('show-demo')
 const steps = [
  [2,false,'Low. Two waves.'],
  [4,false,'High. Four waves.'],
  [3,false,'Mid. Listen to this tone.'],
  [3,true,'Silence. The echo cancels Mid.'],
  [4,true,'High. The echo doubles the wave height.']
 ]
 let tour = null
 function endTour(restore){
  if (!tour) return
  const prior = tour
  tour = null
  clearTimeout(prior.timer)
  demo.removeAttribute('data-running')
  demo.lastChild.textContent=' Show me'
  demo.setAttribute('aria-label','Show me how the tones work')
  if (restore) {
   echo.checked = prior.echo
   selected = prior.key
   preview()
  }
  reset()
 }
 function advance(run, i){
  if (run!==tour) return
  if (i===steps.length) {
   endTour(true)
   note(echo.checked ? 'Your turn. Try Mid.' : 'Your turn. Turn on the echo and try Mid.')
   return
  }
  const [key, reflected, caption] = steps[i]
  echo.checked = reflected
  selected = key
  const tone = preview()
  const next = ()=>advance(run,i+1)
  function silentStop(){
   if (tour!==run) return
   endTour(true)
   note('Stopped.')
  }
  hear(tone.sample,108,false,state=>{
   if (tour!==run) return
   if (state==='Playing'){
    stop.disabled=false
    plot.classList.toggle('playing',!!tone.gain)
    note((i+1)+' / '+steps.length+' · '+caption)
   } else if (state==='Finished'){
    plot.classList.remove('playing')
    queueMicrotask(next)
   } else if (state==='Audio unavailable'){
    plot.classList.remove('playing')
    note('No audio. '+caption)
    // No device audio. Keep showing the steps and retain a real stop action.
    currentStop = silentStop
    run.timer = setTimeout(()=>{ if (tour===run) { currentStop=null; next() } },2000)
   } else silentStop()
  })
 }
 demo.onclick = ()=>{
  if (tour) { currentStop?.(); return }
  currentStop?.()
  tour = {key:selected,echo:echo.checked}
  demo.dataset.running=''
  demo.lastChild.textContent=' End demo'
  demo.setAttribute('aria-label','End demo')
  advance(tour,0)
 }
 // Short, authored instructions only. Never read inputs or personal notes.
 const prompts = {
  scripture:'Choose a Hebrew word. Try Hear in order, then Hear together.',
  library:'Choose a language. Tap a word to see its meaning.',
  'language-nexus':'Choose Explore words. Search for light. Find the verse under each word.',
  geometry:'Choose a point. Press Apply R to move it around the circle.',
  atlas:'Press Reflect to move a point. Press Undo to bring it back.',
  'command-lab':'Choose a command, press Load command, then Run.',
  'hex-lab':'Swap A and B. See what changes in the six steps.',
  prediction:'Press Predict 22 to fill in the rest of the circle.',
  'harmonic-mathematics':'Choose Sequence. Listen to each tone, then try both together.',
  sound:'Press Play mixture. Move one slider and play it again.',
  'phase-lab':'Try the sine and cosine buttons. Watch where the wave begins.',
  'audio-export':'Choose addition, then multiplication. Watch the peaks move.',
  recovery:'Press Recover selected root to fill in the missing numbers.',
  'collision-lab':'Choose All channels. Then clear them and see how many points could match.',
  'ear-lab':'Choose a sound and press Replay. Try the blind test when you are ready.',
  'voice-lab':'Try Hear A and Hear B. You can use the examples without recording your voice.',
  'geometry-studio':'Choose a shape. Move a slider and watch the drawing change.',
  prayer:'Choose a theme. Press Compose prayer to put the words in your journal.',
  research:'Type echo in the search box. Press Search atlas to find studies.',
  offline:'While online, enable offline access. Reload this page and check the saved files.'
 }
 const tips=[]
 for (const [id,text] of Object.entries(prompts)){
  const heading=el(id).querySelector('h2')
  const box=document.createElement('div')
  box.className='first-step'
  const button=document.createElement('button')
  button.type='button'
  button.hidden=true
  button.innerHTML=el('explain').innerHTML
  const feedback=document.createElement('span')
  feedback.setAttribute('role','status')
  feedback.className='speech-status'
  box.append(button,document.createTextNode(text),feedback)
  heading.after(box)
  tips.push({button,text})
 }
 const help = el('explain')
 let speech, voice, speaking
 try { speech = window.speechSynthesis } catch { return }
 if (!speech || !window.SpeechSynthesisUtterance) return
 function voices(){
  try { voice = speech.getVoices().find(v=>v.localService && /^en(-|_|$)/i.test(v.lang)) }
  catch { voice = null }
  if (!voice && speaking) currentStop?.()
  for (const {button} of tips) button.hidden = !voice
  help.hidden = !voice
 }
 voices()
 speech.addEventListener?.('voiceschanged',voices)
 function read(button,text){
  if (!voice) return
  if (speaking===button) { currentStop?.(); return }
  beginPlayback(endGuide)
  speaking = button
  const home = button===help
  const feedback = button.parentElement.querySelector('.speech-status')
  if (feedback) feedback.textContent=''
  const label = button.querySelector('span')
  label.textContent='Stop'
  if (home) { stop.disabled=false; note('Playing instructions…') }
  function finish(message){
   if (speaking!==button || currentStop!==endGuide) return
   speaking = null
   label.textContent='Hear how'
   if (home) { reset(); note(message) }
   else if (message.startsWith('Guide unavailable')) feedback.textContent='Voice unavailable.'
  }
  function endGuide(){
   if (!speaking) return
   finish('Stopped.')
   speech.cancel()
  }
  try {
   const line = new SpeechSynthesisUtterance(text)
   line.voice = voice
   line.lang = voice.lang
   line.rate = .92
   line.onend = () => finish('Try Low, then High.')
   line.onerror = () => finish('Guide unavailable. Tap Low, then High.')
   speech.speak(line)
  } catch { finish('Guide unavailable. Tap Low, then High.') }
 }
 help.onclick = () => read(help,'Tap low, then high. Listen to the pitch change. Turn on add echo. Tap mid. The two waves cancel, so you hear silence. Now try high. Tap stop at any time.')
 for (const {button,text} of tips) button.onclick = ()=>read(button,text)
 document.addEventListener('visibilitychange',()=>{ if (document.hidden && speaking) currentStop?.() })

}

// Each panel uses the same fixed axes and time window. These are special
// catalogue examples with exactly one surviving cosine, not arbitrary roots.
function dotLesson(){
 const pair = el('dot-pair'), stop = el('dot-stop'), note = text=>set('dot-note',text)
 const spots = [...new Set(roots.map(r=>r.slice(0,2).join(',')))].map(s=>s.split(',').map(Number))
 const markers = spots.map(([x,y])=>`<circle cx="${80+51*x}" cy="${68-51*y}" r="3"/>`).join('')
 const scale = 19/(2*Math.SQRT2)
 function show(same){
  currentStop?.()
  el('same-place').setAttribute('aria-pressed',String(same))
  el('same-wave').setAttribute('aria-pressed',String(!same))
  const tried = new Set()
  note('Play A and B to compare.')
  el('dot-water').parentElement.hidden=true
  pair.replaceChildren(...[8,same?24:6].map((id,i)=>{
   const key = i?'B':'A', model = M.dotEcho(roots[id-1])
   const hz = (roots[id-1][2] ? 216 : 432)
   const wave = arr(161,j=>(j?'L':'M')+j+' '+(23-scale*model.sample(T*j/160)).toFixed(2)).join(' ')
   const button = document.createElement('button')
   button.type='button'
   button.setAttribute('aria-label',`Play ${key}, point ${id}, ${model.x<0?'left':'right'}`)
   button.innerHTML = `<strong>▶ Play ${key}</strong>
    <svg viewBox="0 0 160 136" aria-hidden="true"><path d="M8 68H152 M80 5V131" stroke="#41606c"/>
     <g fill="#6c959d">${markers}</g>
     <circle cx="${80+51*model.x}" cy="${68-51*model.y}" r="9" fill="currentColor"/></svg>
    <svg viewBox="0 0 160 46" aria-hidden="true"><path d="${wave}" fill="none" stroke="currentColor" stroke-width="2.5"/></svg>
    <span>Point ${id}</span>`
   button.onclick = ()=>{
    tried.add(id)
    const link=el('dot-water')
    link.href='explore/index.html#lab/ripples/'+hz
    link.textContent='Make ripples at '+hz+' Hz →'
    link.parentElement.hidden=false
    const hint = tried.size<2 ? 'Try '+(i?'A.':'B.') :
     same ? 'Same spot. B is higher.' : 'Different spots. Same sound.'
    hear(model.sample,108,false,state=>{
     const playing = state==='Playing'
     button.classList.toggle('active',playing)
     stop.disabled = !playing
     if (playing) note(key+' · '+hz+' Hz. '+hint)
     if (state==='Audio unavailable') note('Sound unavailable. Compare the waves. '+hint)
     if (state==='Stopped') note('Stopped. '+hint)
    })
   }
   return button
  }))
 }
 on('same-place',()=>show(true))
 on('same-wave',()=>show(false))
 stop.onclick = ()=>currentStop?.()
 show(true)
}
dotLesson()

// Project the full catalogue into the eigenplane of the eight simple reflections.
const plane=M.plane(roots),indexed=new Map(roots.map((r,i)=>[r.join(),i]))
const edges=[]
roots.forEach((v,i)=>{for(let j=0;j<i;j++)if(M.dot(roots[j],v)===1)edges.push([j,i])})
function constellation(canvas,selected=-1,all=false){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,cx=w/2,cy=h/2
 const R=Math.min(w,h)*.435,scale=R/Math.max(...plane.rings)
 const pts=plane.points.map(([x,y])=>[cx+scale*x,cy-scale*y])
 g.clearRect(0,0,w,h)
 function circle(x,y,r,color,fill=false,stroke=1){
  g.beginPath();g.arc(x,y,r,0,T);g.lineWidth=stroke
  if(fill){g.fillStyle=color;g.fill()}else{g.strokeStyle=color;g.stroke()}
 }
 const lighting=g.createRadialGradient(cx,cy,0,cx,cy,R*1.15)
 lighting.addColorStop(0,'#67dee320');lighting.addColorStop(.68,'#35aca211');lighting.addColorStop(1,'#15303700')
 g.fillStyle=lighting;g.fillRect(0,0,w,h)
 const rand=M.random(431)
 for(let i=0;i<400;i++)circle(rand()*w,rand()*h,rand()*1.45,'#dfedcf61',true)
 for(let j=0;j<180;j++){
  const t=T*j/180;g.beginPath()
  for(const f of [1.046,j%15===0?1.112:j%3===0?1.084:1.061])g.lineTo(cx+R*f*Math.cos(t),cy+R*f*Math.sin(t))
  g.lineWidth=1.4;g.strokeStyle=j%3===0?'#e9c285b5':'#7aaaa981';g.stroke()
 }
 circle(cx,cy,R*1.043,'#dbb275aa');circle(cx,cy,R*1.09,'#b9965d52')
 plane.rings.forEach(v=>circle(cx,cy,v*scale,'#90b9b342'))
 for(const [i,j] of edges){
  const ri=plane.index[i],rj=plane.index[j],hit=i===selected||j===selected
  if(!hit&&!all&&ri!==rj&&Math.abs(ri-rj)>1)continue
  g.strokeStyle=hit?'#fff4beba':ri===rj?(ri%2?'#eab76f99':'#79d7cd88'):all?'#76c1b925':'#5acac543'
  g.lineWidth=hit?2.4:ri===rj?1.55:1.1;g.beginPath();g.moveTo(...pts[i]);g.lineTo(...pts[j]);g.stroke()
 }
 pts.forEach(([x,y],i)=>{
  const color=plane.index[i]%2===1?'#f8ca7e':'#91e5d6'
  circle(x,y,8.5,color+'26',true);circle(x,y,4.4,color,true);circle(x,y,1.9,'#fff7d4',true)
 })
 if(selected>=0)circle(...pts[selected],13,'#fff2af',false,3)
 circle(cx,cy,9,gold,true);circle(cx,cy,15,gold)
 canvas.onclick=e=>{
  const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*w/r.width,y=(e.clientY-r.top)*h/r.height
  const d=pts.map(([a,b])=>Math.hypot(a-x,b-y)),closest=Math.min(...d)
  if(closest<40){chooseRoot(d.indexOf(closest));location.hash='geometry'}
 }
}
const hero=el('front-geometry')
const redraw=()=>constellation(hero,n('root'),el('front-all').checked)
el('geometry').querySelector('h2').insertAdjacentHTML('afterend',`<div class="lab-pair"><div>${chart('plane-view','Coxeter plane with selected root and its neighbors',710)}</div><div><h3>One root, two projections</h3><p>The Coxeter plane keeps all 240 roots distinct. The coordinate plot below merges some of them. Choose a point or a root number, then apply one step.</p>
${live('plane-readout')}<div class="action-row">${btn('plane-step','Apply R')}${btn('plane-atlas','Inspect in atlas')}${btn('plane-tone','Mix this root')}</div><p class="caption">Gold and teal alternate by radius. Bright lines show 56 neighbors. The coordinate plot labels the number of roots sharing each point.</p></div></div>`)
const echoLink=document.createElement('a')
echoLink.id='plane-echo'
echoLink.className='atlas-entry'
el('plane-tone').after(echoLink)
const originalDraw=rootdraw
rootdraw=function(){
 originalDraw()
 const i=n('root')
 echoLink.href='explore/index.html#lab/echo/'+(i+1)
 echoLink.textContent='Test root '+(i+1)+' with an echo ↗'
 redraw()
 constellation(el('plane-view'),i,true)
 set('plane-readout','Root '+(i+1)+' · ring '+(plane.index[i]+1)+' of 8 · '+plane.points[i].map(x=>x.toFixed(4)).join(', '))
}
const proposedRoot=new URLSearchParams(location.search).get('root')
if(location.hash==='#geometry' && /^[1-9]\d{0,2}$/.test(proposedRoot) && Number(proposedRoot)<=roots.length)
 el('root').value=Number(proposedRoot)-1
rootdraw();on('front-all',redraw,'change')
on('plane-step',()=>chooseRoot(indexed.get(M.rotate(roots[n('root')]).join())))
on('plane-atlas',()=>{el('atlas-root').value=n('root');el('atlas-root').dispatchEvent(new Event('change'));location.hash='atlas'})
on('plane-tone',()=>{el('encode').click();location.hash='sound'})
el('root').onchange=rootdraw
el('geometry').querySelector('.lab-pair').insertAdjacentHTML('afterend',`<details><summary>Why eight rings appear</summary>
<p>Apply the eight simple reflections in order to obtain R. In this plane one application turns a point through 12 degrees. Start with the first coordinate axis e₁, take its thirty iterates Rᵏe₁, and sum them twice using weights cos(2πk/30) and sin(2πk/30). Normalize these two perpendicular sums. A root’s coordinates here are its dot products with these axes.</p>
<p>Each point returns after thirty steps. Roots in one orbit share a radius. Counting the radii to eight decimal places gives ${plane.rings.length} rings. The coordinate view below uses a different pair of axes, so visually overlapping points can have different coordinates in space.</p>
<a href="#prediction">Check the eight-term rule</a> · <a href="#command-lab">Step through reflections</a></details>`)


// Distinguish a projection collision from the lossless embedding.
const compare=document.createElement('div')
compare.className='eo-card'
compare.innerHTML=`<h3>Two roots in the same place</h3>
<p>A drawing only shows two numbers at a time. The gold and dashed curves use all eight coordinates. Listen for a change in tone color while the first two coordinates stay fixed.</p>
${live('shadow-info')}${chart('shadow-plot','Two roots sharing their first two coordinates, encoded as different waveforms')}
<div class="action-row">${btn('shadow-a','Hear A')}${btn('shadow-b','Hear B')}${btn('shadow-stop','Stop')}${btn('shadow-next','Another pair')}${btn('shadow-report','Use PDF example')}${btn('shadow-triplets','Recover B')}</div>
<p class="caption">One 108 Hz period in milliseconds. Gold shows A and the dashed curve shows B. Playback applies the same gain to both. Recover B takes its four triples to the erasure experiment.</p>
<details><summary>Follow the eight numbers into twelve</summary>
<p>Compare by coordinates. The PDF on page 9 calls the positive vectors 005 and 013. This catalogue numbers those same vectors 008 and 016. Its roots 005 and 013 are their negatives. Both choices illustrate the same overlap.</p><pre id="shadow-data"></pre>
<p>The first and second columns of the pair map are (√(2/3), −1/√6, −1/√6) and (0, 1/√2, −1/√2). Each has squared length 1. Their dot product is 0 and each column sums to zero. Four copies preserve every inner product, so two different inputs remain different.</p><p>For a triple (a,b,c), u = √(3/2)a and v = (b−c)/√2. If c alone is missing, use c = −a−b first. If b and c are both unknown, the sum alone leaves v free. Redundancy has a precise limit.</p></details>`
el('geometry').querySelector('.eo-grid').after(compare)
const pairs=[]
roots.forEach((r,i)=>{
 const j=roots.findIndex((s,j)=>j>i&&r[0]===s[0]&&r[1]===s[1])
 if(j!==-1)pairs.push([i,j])
})
let pair=[4,12],idx=0
function listenCurve(i){
 const coeff=M.encode(roots[i])
 return t=>coeff.reduce((s,c,k)=>s+c*Math.sin((k+1)*t),0)
}
function shadows(){
 const lines=pair.map(i=>{const y=listenCurve(i);return arr(481,j=>y(T*j/480))})
 const scale=Math.max(...lines.flat().map(Math.abs))
 axes('shadow-plot',lines,-scale,scale,'9.26','Time (ms)')
 const [u,v]=pair.map(i=>roots[i])
 const distance=Math.hypot(...u.map((x,i)=>x-v[i]))
 set('shadow-info',`A · root ${pair[0]+1} and B · root ${pair[1]+1} both project to (${u.slice(0,2).join(', ')}). Their distance in 8D is ${distance.toFixed(4)}. In this plot of two coordinates it is zero.`)
 set('shadow-data',pair.map((i,k)=>{
  const a=M.encode(roots[i])
  return (k?'B':'A')+' · ('+roots[i].join(', ')+')\n'+arr(4,j=>a.slice(3*j,3*j+3).map(c=>c.toFixed(4)).join('   ')).join('\n')
 }).join('\n\n'))
}
on('shadow-report',()=>{hush();pair=[7,15];shadows()})
on('shadow-next',()=>{hush();pair=pairs[idx++%pairs.length];shadows()})
on('shadow-triplets',()=>{hush();chooseRoot(pair[1]);el('rc-load').click();location.hash='recovery'})
for(const [j,id] of ['shadow-a','shadow-b'].entries())on(id,()=>{const curve=listenCurve(pair[j]);hear(t=>curve(t)/3,108)})
on('shadow-stop',hush);shadows()


// Keep the original twenty destinations, saved journal, bookmark and pathway controls.
const chapters=Array.from(document.querySelectorAll('#study-grid > section'))
const titles=['Scripture','Language library','Language Nexus','E8 observatory','Root atlas','Reflections','Hexagons','Prediction','Harmonic mathematics','Sound studio','Phase lab','Spectrum & WAV','Recovery','Identification','Listening','Voice study','Geometry studio','Prayer','Research','Offline']
const journal=el('journal')
chapters.forEach((section,i)=>{
 const title=section.querySelector('h2')
 const label=section.querySelector(':scope > small')
 if(label)label.textContent=String(i+1).padStart(2,'0')+' / '+label.textContent.split('/').at(-1).trim()
 title.tabIndex=-1
 const links=document.createElement('div');links.className='steps'
 const next=chapters[(i+1)%20]
 links.innerHTML=`<a href="#paths">All paths</a><a href="#${next.id}">Next · ${titles[(i+1)%20]}</a>`
 const studies=document.createElement('a')
 studies.href='explore/index.html#guide/chapter/'+section.id
 studies.className='chapter-studies'
 studies.textContent='Related studies ↗'
 studies.setAttribute('aria-label','Related studies for '+titles[i])
 links.firstElementChild.after(studies)
 section.append(links)
})
// Search terms stay in the local URL fragment. No form data is sent to the host.
el('atlas-search').addEventListener('submit',event=>{
 event.preventDefault()
 const q=el('atlas-term').value.trim()
 location.href='explore/index.html'+(q?'#search/'+encodeURIComponent(q):'#archive')
})
// Keep the visible spectrum current after presets, root encoding or signed edits.
const originalMixerDraw=draw
draw=function(){originalMixerDraw();el('measure-spectrum').click()}
el('measure-spectrum').click()
for(const [id,info] of Object.entries({
 wave:'One cycle · time from zero to 1/f₀. Height is normalized to the current peak.',
 roots:'First coordinate runs horizontally and the second vertically by default. Labels count coincident roots.',
 'phase-wave':'Time from 0 to 1/f₀ · amplitude normalized to the peak when above one.',
 'sp-chart':'Horizontal axis H1–H12 · vertical axis magnitude relative to the largest component or 1.',
 'ph-interference':'One period, left to right. Each input has amplitude 1. The sum ranges between −2 and 2.'
})){el(id)?.insertAdjacentHTML('afterend','<p class="caption">'+info+'</p>')}
el('prayer').querySelector('h2').insertAdjacentHTML('afterend',`<div class="reading-line"><bdi lang="he">יהוה · ישוע</bdi><p>Read slowly. Put your concern into your own words, then name one act of care you can offer today.</p></div>`)
journal.addEventListener('input',()=>{set('saved','Edited locally. Select Save locally to keep this journal.')})
el('scripture').querySelector('[data-sc-panel="reading"]').insertAdjacentHTML('beforeend',`
<details class="reading-guide"><summary>Read the command in three settings</summary>
<p>Read <bdi lang="he">יְהִי אוֹר</bdi> (yehi or) before <bdi lang="he">וַיְהִי־אוֹר</bdi> (vayehi or). The noun stays the same. The verb moves from a wish or command to a report. The first “light” ends the major break, the second closes the verse.</p>
<div class="script-strips">${[['יְהִ֣י','3','Munah','light'],['יְהִ֥י','6','Merkha','expanse'],['יְהִ֤י','14','Mahapakh','lights']].map(([w,v,a,b])=>`<div><bdi lang="he">${w}</bdi><a href="https://www.sefaria.org/Genesis.1.${v}">1:${v} · ${b}</a><small>${a}</small></div>`).join('')}</div>
<p>Yehi is a reading aid. The marks guide phrasing and chant within a tradition. They supply no absolute pitch. In the <a href="https://www.die-bibel.de/en/bible/LXX%2CVUL/GEN.1">Greek translation</a>, Γενηθήτω becomes plural Γενηθήτωσαν in verse 14. Compare the same Hebrew verb with the request for darkness in <a href="https://www.sefaria.org/Job.3.4">Job 3:4</a>.</p>
${btn('from-yehi','Test H3, H5 and H8')}${btn('vc-yehi','Compare two readings of yehi')}</details>`)
on('from-yehi',()=>{el('seq-p').value=3;el('seq-q').value=5;el('seq-mode').value='product';el('hm-base').value=108;el('hm-base').dispatchEvent(new Event('change'));recover();openStudy('sequence')})
// A reading aid connects the selected original word to its passage and the other studies.
const gloss=[
 ['Genesis 1:3','Yehi expresses a command or wish. Compare the result reported by vayehi.','Genesis.1.3'],
 ['Genesis 1:3','The two occurrences of light have different places in the sentence.','Genesis.1.3'],
 ['Psalm 33:6','The noun for word is paired with breath in a parallel line.','Psalms.33.6'],
 ['Genesis 1:2','Translators must decide how wind, breath and spirit fit this setting.','Genesis.1.2'],
 ['Isaiah 60:1','A feminine singular imperative addressed to Zion. Compare the Aramaic call to rise.','Isaiah.60.1'],
 ['Mark 5:41','Mark preserves an Aramaic expression in Greek letters and gives the sense in Greek.','https://bible.usccb.org/bible/mark/5'],
 ['John 1:1–14','John develops a theological account of the Word. The verb “said” in Genesis 1:3 is a different grammatical form.','https://bible.usccb.org/bible/john/1'],
 ['John 1:4–5','Read the image of light in the surrounding lines on life and darkness.','https://bible.usccb.org/bible/john/1']
]
const oldSelect=selectWord
selectWord=function(w){
 oldSelect(w);const entry=gloss[words.indexOf(w)]
 if(entry){
 const anchor=document.createElement('a');anchor.textContent=entry[0];anchor.href=entry[2].startsWith('https:')?entry[2]:'https://www.sefaria.org/'+entry[2]
 el('lib-context').replaceChildren(anchor,' · '+entry[1])
 }
}
if(selectedWord)selectWord(selectedWord)
const compareVoice=initVoiceLab(GenesisVoice,{words,selected:()=>selectedWord,hear,hush,save})
initWordStudy(GenesisReading,{encode:M.encode,index:indexed,hear,hush,save,compareVoice,
 openRoot:i=>{chooseRoot(i);location.hash='geometry'}})
el('library').querySelector('h2').insertAdjacentHTML('afterend','<p class="caption">Search the original spelling or a reading aid without accents. Transliteration helps identify letters. It cannot recover a historic speaker’s pitch.</p>')
for(const node of document.querySelectorAll('canvas:not([aria-label])'))node.setAttribute('aria-label',node.closest('section')?.querySelector('h2')?.textContent||'Sound diagram')
for(const c of document.querySelectorAll('button:not([type])'))c.type='button'
for(const c of document.querySelectorAll('canvas'))c.setAttribute('role','img')
const sourceNotes=document.createElement('details')
sourceNotes.innerHTML=`<summary>Source key and what is missing</summary><p>PDF refers to <em>Genesis Harmonics</em>. Guide refers to <em>The Yogananden Dialect</em>. Research report refers to the opening numbered study in the project brief. Listening Lab refers to the original HTML instrument. The Gateway and Engine are project definitions.</p>
<p>The archive contains these four originals. The full historical quadrature inputs, original trial seeds and independent chant recordings were unavailable. The 108 tests here cover 100, 108 and 216 Hz at 25, 96 and 192 samples with twelve deterministic phase rotations. The results describe this new grid.</p>
<a href="research/sound-of-creation-original-sources.zip" download>Read the original sources</a></details>`
discovery.append(sourceNotes)
startListening()
if (el('install-genesis-status') && el('of-install')) {
const liveInstall=el('install-genesis-status').cloneNode(false)
liveInstall.id='of-install-status'
el('of-install').after(liveInstall)
new MutationObserver(()=>{liveInstall.textContent=el('install-genesis-status').textContent}).observe(el('install-genesis-status'),{childList:true,subtree:true})
}
})()
