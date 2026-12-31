/* The atlas reads the immutable revision and companion tables on this origin.
   Only saved record IDs are stored locally. User input never becomes markup. */
(() => {
'use strict'
const $ = id => document.getElementById(id)
const glyphs = {
  archive:'M3 4h18v5H3z M5 9v11h14V9 M9 13h6',
  wave:'M2 12h4l2-7 4 14 4-14 2 7h4',
  book:'M12 6Q8 3 2 5v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',
  arrow:'M4 12h16m-6-6 6 6-6 6',
  search:'M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0m-2.4 5.6 6 6',
  field:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
  evidence:'M3 6h7m5 0h6M3 18h11m5 0h2M3 12h2m5 0h11M10 4h5v4h-5zM5 10h5v4H5zm9 6h5v4h-5z',
  bookmark:'M5 3h14v18l-7-4-7 4z',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  link:'m10 14 4-4M9 8l3-3a5 5 0 0 1 7 7l-3 3m-1 1-3 3a5 5 0 0 1-7-7l3-3',
  out:'M6 18 18 6M7 6h11v11',
  next:'m9 6 6 6-6 6',
  orbit:'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M5 11C-4 22 13 18 20 11S20 1 12 6',
  pyramid:'m12 3 10 16H2zM12 3l3 16m-13 0 13-4',
  nodes:'M7 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0m15 1a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0m-7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M7 7l10 1M6 9l5 7m3 0 4-6',
  molecule:'m12 2 9 5v10l-9 5-9-5V7zm-6 7 6-3m6 3v6m-6 3-6-3',
  spectral:'M3 9v6m4-9v12m5-15v18m4-13v8m5-11v14'
}
const svgIcon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+glyphs[name]+'"/></svg>'
const icon = name => '<i data-icon="'+name+'">'+svgIcon(name)+'</i>'
document.querySelectorAll('i[data-icon]').forEach(i=>i.innerHTML=svgIcon(i.dataset.icon))
const esc = s => String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const label = s=> s[0].toUpperCase()+s.slice(1).replaceAll('-',' ')
const num = n=>n.toLocaleString('en-US')
const ink='#85e0d1',gold='#f0c681'
const mobile=matchMedia('(max-width:800px)')
const folder='https://github.com/kaibuzz0/the-sound-of-creation/blob/8eabb832f6f5f948815076de1483749d755bd43e/catalog/'
const archiveURL='../sounds-to-matter.json'
const topPicks=['PKT-09','ECH-02','CAP-02','PLN-05','WEB-G18','RYL-05','LEV-01','MUO-02','QUAD-02','TTV-09','FRA-02','RNG-01','VIB-KEY','ORI-09','CLK-11','STM-002']
const seriesTitles=['E8 graph geometry','E8 plane stability','E8 probes','Stiff strings','Viscoelasticity','Rayleigh waves','Echo paths','Window calibration','Ripple spacing','Ripple interference']
const newSeries=new Set()
const palette={
  physics:['wave',ink],geometry:['pyramid',gold],mathematics:['spectral',gold],astronomy:['orbit','#bbaffc'],
  geophysics:['pyramid','#f2ad86'],chemistry:['molecule','#a7cefa'],website:['nodes','#a9b7ff'],spectroscopy:['spectral','#fad18b']
}
const pageSize=16, savedKey='soc-atlas-bookmarks-v1'
let db, roots, matches=[], page=0, current, savedOnly=false, saved=new Set(), timeout, lastScroll=0
const census=new Map()
const getCensus=(p,echo=false)=>{
  const key=p+'-'+echo
  if(!census.has(key)) census.set(key,SoundLab.census(roots,p,8,Number(echo)))
  return census.get(key)
}
function flash(text){
  $('notice').textContent=text
  $('notice').hidden=false
  clearTimeout(timeout)
  timeout=setTimeout(()=>$('notice').hidden=true,3300)
}
function download(name,data){
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  const a=document.createElement('a')
  a.href=url
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(url),5000)
}
const recordHash = id=>'#record/'+encodeURIComponent(id)
const chip=id=>'<a href="'+recordHash(id)+'" title="'+esc(db.byId.get(id).title)+'">'+esc(id)+'</a>'
const idLinks=ids=>'<div class="chips">'+ids.map(chip).join('')+'</div>'
const external=(url,name)=>{
  if(!/^https:\/\/[^\s]+$/.test(url))return ''
  return '<a class="sourcelink" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(name)+icon('out')+'</a>'
}
const chapterUrl=c=>'../index.html#'+c.anchor
const toolUrl=t=>t.url.startsWith('https://')?t.url:folder+t.url
const act=(id,name,symbol)=>'<button class="icon" id="'+id+'" aria-label="'+name+'" title="'+name+'">'+icon(symbol)+'</button>'

// Two families of tapered sinusoidal lines form a decorative engraving.
function engraving(){
  const layers=[]
  for(let band=0;band<2;band++){
    const color=band?gold:ink
    const count=band?23:48
    for(let r=0;r<count;r++){
      const v=r/(count-1),pts=[]
      for(let j=0;j<=240;j++){
        const x=j/240,t=x*2*Math.PI
        const env=Math.sin(Math.PI*x)**1.1
        const a=band? 2.24*t+1.92*v+1.85 : 2.15*t-2.8*v+0.32
        const y=112+env*(Math.sin(a)*(band?46:71)+Math.cos(4.8*t+3*v)*7+(v-.5)*(band?48:77))
        pts.push((x*800).toFixed(1)+','+y.toFixed(1))
      }
      layers.push('<polyline points="'+pts.join(' ')+'" stroke="'+color+'" opacity="'+(.21+.36*v).toFixed(2)+'" stroke-width=".85"/>')
    }
  }
  const marks=[.21,.34,.47,.60,.73,.86].map((x,i)=>{
    const a=x*800,y=[65,118,54,150,96,85][i]
    return '<path d="M'+a+' 25V195" stroke="#589598" stroke-width=".7" opacity=".48" stroke-dasharray="2 5"/><circle cx="'+a+'" cy="'+y+'" r="8" fill="'+gold+'" opacity=".1"/><circle cx="'+a+'" cy="'+y+'" r="2.9" fill="'+gold+'"/>'
  })
  document.querySelector('.art').innerHTML='<svg viewBox="0 0 800 220" preserveAspectRatio="none" fill="none"><defs><linearGradient id="fade"><stop stop-color="white" stop-opacity="0"/><stop offset=".24" stop-color="white"/><stop offset=".88" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></linearGradient><mask id="taper"><rect width="800" height="220" fill="url(#fade)"/></mask></defs><g mask="url(#taper)"><path d="M0 110H800" stroke="#2f6068"/>'+layers.join('')+marks.join('')+'</g></svg>'
}
engraving()

function populate(id,key){
  const options=[...new Set(db.records.map(r=>r[key]))].sort()
  for(const name of options) $(id).add(new Option(label(name),name))
}
function hit(r){
  const [symbol,hue]=palette[r.domain]||['book',ink]
  return '<a class="hit" href="'+recordHash(r.id)+'" data-id="'+esc(r.id)+'" style="--hue:'+hue+'"'+(current===r?' aria-current="true"':'')+'>'+
    '<span class="hiticon">'+icon(symbol)+'</span><span><span class="tag">'+esc(r.id)+' <span> · '+esc(r.domain)+'</span></span><span class="topic">'+esc(r.title)+'</span></span>'+
    '<span class="ind">'+icon(saved.has(r.id)?'bookmark':'next')+'</span></a>'
}
function drawList(){
  const start=page*pageSize,N=matches.length
  $('total').textContent=num(N)+(N===1?' record':' records')
  $('results').innerHTML=N?matches.slice(start,start+pageSize).map(hit).join(''):
    '<div class="empty"><h3>'+(savedOnly&&!saved.size?'No saved records yet':'No matching records')+'</h3><p>'+(savedOnly&&!saved.size?'Select a bookmark on a record to keep it on this device.':'Try a shorter phrase, a record ID, or remove a filter.')+'</p><button class="line" id="emptyReset">Show all records</button></div>'
  $('results').scrollTop=0
  $('pager').hidden=N<=pageSize
  if(N>pageSize){
    $('pager').innerHTML=act('prev','Previous page','arrow')+'<span>'+num(start+1)+'–'+num(Math.min(start+pageSize,N))+' of '+num(N)+'</span>'+act('next','Next page','arrow')
    $('prev').classList.add('prev')
    $('prev').disabled=!page
    $('next').disabled=start+pageSize>=N
    for(const [id,dir] of [['prev',-1],['next',1]]) $(id).onclick=()=>{
      page+=dir
      if(!mobile.matches) showRecord(matches[page*pageSize])
      drawList()
      if(mobile.matches) $('total').scrollIntoView({block:'start'})
      $(id).focus({preventScroll:true})
    }
  }
  if($('emptyReset')) $('emptyReset').onclick=reset
}
function refresh(fromLink=false){
  const q=$('query').value, domain=$('domain').value, evidence=$('evidence').value
  const series=$('series').value
  const active=Boolean(q||domain||evidence||savedOnly||series)
  $('saved').setAttribute('aria-pressed',String(savedOnly))
  $('saved').setAttribute('aria-label',savedOnly?'Show all records':'Show saved records')
  $('reset').hidden=!active
  matches=db.search(q,domain,evidence).filter(r=>!savedOnly||saved.has(r.id))
  if(series)matches=matches.filter(r=>series==='new'?newSeries.has(r.section):r.section===series)
  const order=$('order').value
  if(order==='featured'){
    const rank=r=>topPicks.includes(r.id)?topPicks.indexOf(r.id):Infinity
    matches.sort((a,b)=>rank(a)-rank(b))
  }else if(order!=='original'){
    const compare=new Intl.Collator('en',{numeric:true}).compare
    matches.sort((a,b)=>compare(a[order],b[order]))
  }
  page=0
  if(location.hash.startsWith('#record/')||(fromLink!==true&&location.hash.startsWith('#search/')))history.replaceState(null,'','#archive')
  document.body.classList.remove('reading')
  showRecord(matches[0])
  drawList()
}
function reset(term=''){
  for(const id of ['query','domain','evidence','series']) $(id).value=''
  if(typeof term==='string')$('query').value=term
  $('order').value='featured'
  savedOnly=false
  refresh(typeof term==='string'&&!!term)
}
function mark(){
  const id=current.id
  if(saved.has(id))saved.delete(id)
  else saved.add(id)
  try{
    localStorage.setItem(savedKey,JSON.stringify([...saved]))
    flash(saved.has(id)?'Saved on this device':'Removed from saved records')
  }catch{flash('Bookmarks will last for this visit only.')}
  if(savedOnly&&!saved.has(id)&&!mobile.matches){refresh();return}
  if(savedOnly) matches=matches.filter(r=>saved.has(r.id))
  page=Math.min(page,Math.max(0,Math.ceil(matches.length/pageSize)-1))
  $('mark').setAttribute('aria-pressed',String(saved.has(id)))
  const scroll=$('results').scrollTop
  drawList()
  $('results').scrollTop=scroll
}

// Plot actual samples and leave individual measurements visible.
function waveform(series,description){
  const W=600,H=178,n=series[0].values.length
  const peak=Math.max(...series.flatMap(s=>s.values.map(Math.abs)),1)
  const x=j=>18+564*j/(n-1),y=v=>H/2-70*v/peak
  let out='<svg class="chart" viewBox="0 0 600 210" role="img" aria-label="'+esc(description)+'">'
  for(const v of [-1,-.5,0,.5,1]) out+='<path d="M18 '+y(peak*v)+'H582" stroke="'+(v?'#1a3844':'#41616b')+'"/>'
  for(let j=0;j<n;j++){
    if(n<=16||j%4===0) out+='<path d="M'+x(j)+' 12V168" stroke="#203f4b" stroke-dasharray="3 4"/>'
    if(j%Math.ceil(n/8)===0 || (j===n-1&&n===16)) out+='<text x="'+x(j)+'" y="198" fill="#aac3c8" font-size="17" text-anchor="middle">'+j+'</text>'
  }
  for(const {values,color,dashed} of series){
    out+='<polyline points="'+values.map((v,j)=>x(j)+','+y(v)).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2.65" stroke-linejoin="round" '+(dashed?'stroke-dasharray="7 5"':'')+'/>'
    if(n<30) out+=values.map((v,j)=>'<circle cx="'+x(j)+'" cy="'+y(v)+'" r="4" stroke="'+color+'" stroke-width="2" fill="#0a222b"><title>Sample '+j+' · '+v.toFixed(4)+'</title></circle>').join('')
  }
  return out+'</svg>'
}
function comparison(){
  const pilots=[0,5,6,7]
  return '<figure class="plot"><div class="row"><span class="eyetitle">Distinguishable groups</span><a href="#lab">Try the signal lab '+icon('out')+'</a></div><div class="bars">'+pilots.map(k=>{
    const value=getCensus(k).classes
    return '<div><span>'+(k?k*108+' Hz':'No pilot')+'</span><div><div style="width:'+value/2.4+'%;background:'+(value===240?ink:gold)+'"></div></div><strong>'+value+'</strong></div>'
  }).join('')+'</div><figcaption>Recomputed from 240 roots and 16 possible start positions. A pilot is an extra tone that marks timing.</figcaption></figure>'
}
function table(columns,rows){
  if(!Array.isArray(rows)||!Array.isArray(columns)||!columns.length||!rows.length||!rows.every(Array.isArray))return ''
  return '<div class="tablewrap" role="region" aria-label="Numerical values" tabindex="0"><table><thead><tr>'+columns.map(c=>'<th>'+esc(c).replaceAll('_',' ')+'</th>').join('')+'</tr></thead><tbody>'+
    rows.slice(0,100).map(row=>'<tr>'+row.map(v=>'<td>'+esc(typeof v==='object'?JSON.stringify(v):v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'+
    (rows.length>100?'<p class="small">Showing the first 100 rows. See the full record below for all values.</p>':'')
}
function references(r){
  const v=r.value
  const refs=[v.url,v.source,...(Array.isArray(v.sources)?v.sources:[])]
  const links=new Set(refs.filter(x=>typeof x==='string'&&/^https:\/\//.test(x)))
  if(r.source)links.delete(r.source.url)
  return (r.source?external(r.source.url,r.source.title)+'<p>'+esc(r.source.note)+'</p>':'')+
    [...links].map((url,i)=>external(url,'Source '+(i+1)+' · '+url.split('/')[2])).join('')+
    r.chapters.map(c=>'<a class="sourcelink" href="'+chapterUrl(c)+'">'+esc(c.title)+icon('arrow')+'</a>').join('')+
    r.tools.map(t=>external(toolUrl(t),t.name)).join('')+
    r.questions.map(q=>'<a class="sourcelink" href="#guide/questions/'+q.number+'">Question '+q.number+' · '+esc(q.question)+'</a>').join('')
}
function related(links){
  const groups=new Map()
  for(const e of links){
    if(!groups.has(e.id)) groups.set(e.id,[])
    groups.get(e.id).push(e)
  }
  return '<div class="related">'+[...groups].map(([id,edges])=>{
    const label=edges.map(e=>e.guide?'Guide · '+e.reason:'Archive · '+e.relation.replaceAll('-',' ')).join(' / ')
    return '<a href="'+recordHash(id)+'"><span class="micro">'+esc(id)+'</span><span>'+esc(db.byId.get(id).title)+'<small>'+esc(label)+'</small></span>'+icon('next')+'</a>'
  }).join('')+'</div>'
}
function findPath(e){
  e.preventDefault()
  const input=$('target').value
  const ids=db.path(current.id,input,$('original').checked)
  let html=''
  if(!db.lookup(input))html='Enter an existing ID, such as G04, PKT-09 or TTV-09.'
  else if(!ids)html='The original archive has no route here. Include guide links to connect these groups.'
  else if(ids.length===1)html='This is the current record.'
  else{
    html='<div class="chips">'+ids.map((id,i)=>{
      if(!i)return chip(id)
      const edge=db.byId.get(ids[i-1]).links.find(l=>l.id===id)
      return '<span class="muted">'+(edge.guide?'Guide':'Archive')+' · '+esc(edge.relation)+'</span>'+icon('next')+chip(id)
    }).join('')+'</div>'
  }
  $('routeResult').innerHTML=html
}
function showRecord(r,origin){
  current=r
  const el=$('record')
  if(!r){el.replaceChildren();return}
  const v=r.value,extras=references(r)
  const method=v.method||v.recipe||v.derivation
  const limit=v.limits||v.limitations||v.limit||v.limitation
  const write=(title,body)=>typeof body==='string'&&body!==r.summary?'<div class="area"><h3>'+title+'</h3><p>'+esc(body)+'</p></div>':''
  const preview=/^PKT-0[789]$/.test(r.id)?comparison():
    r.id==='ECH-02'?'<div class="controls"><a class="btn" href="#lab/echo">Test the half-cycle echo '+icon('arrow')+'</a></div>':
    /^(CAP|PAT)-/.test(r.id)?'<div class="controls"><a class="btn" href="#lab/ripples">Open the ripple tank '+icon('arrow')+'</a></div>':
    r.id.startsWith('PKT-')?'<div class="controls"><a class="btn" href="#lab">Test the timing model '+icon('arrow')+'</a></div>':
    r.id.startsWith('QUAD-')||['WEB-G02','WEB-G03','WEB-G05'].includes(r.id)?'<div class="controls"><a class="btn" href="#lab/sampling">Try channel recovery '+icon('arrow')+'</a></div>':''
  const chapter=r.chapters.find(c=>c.anchor===origin)
  el.innerHTML=(chapter?'<a class="back prev chapterback" href="#guide/chapter/'+esc(chapter.anchor)+'">'+icon('arrow')+' Back to chapter studies</a>':
    '<a class="back prev" href="#archive">'+icon('arrow')+' Back to results</a>')+
    '<div class="topline"><div class="tags"><span class="id">'+esc(r.id)+'</span><span class="tag">'+esc(r.domain)+'</span><span class="badge">'+esc(label(r.evidence))+'</span></div>'+
    '<div class="actions">'+act('mark','Bookmark this record','bookmark')+act('copy','Copy record link','link')+act('export','Download this record','download')+'</div></div>'+
    '<h2>'+esc(r.title)+'</h2><p class="lead">'+esc(r.summary)+'</p>'+preview+
    '<a class="text" id="record-map" href="#map/'+esc(r.id)+'">'+icon('nodes')+' Locate in 3D map '+icon('arrow')+'</a>'+
    (r.alias?'<div class="controls"><a class="btn" id="registerLink" href="../index.html?finding='+esc(r.alias)+'#harmonic-mathematics">Open '+esc(r.alias)+' in the research register '+icon('arrow')+'</a></div>':'')+
    write('How it works',method)+write('What to watch for',limit)+write('Control',v.control)+
    (newSeries.has(r.section)?'<details class="measurements"><summary>Numerical results</summary>'+
      table(['Quantity','Model output'],Object.entries(v.results).map(([k,x])=>[k.replaceAll('_',' '),x]))+
      '<p class="small">Reproduce with '+esc(v.replay)+' in the revision 83 source files.</p></details>':'')+
    (v.columns&&v.rows?table(v.columns,v.rows):'')+
    '<div class="area"><h3>Related records</h3><p class="muted">Follow a topic in either direction. Guide links add reading suggestions to the archive.</p>'+related(r.links)+'</div>'+
    '<details id="walk"><summary>Trace a path to another record</summary><form id="routeForm" class="controls"><input type="text" aria-label="Destination record ID" placeholder="Try TTV-09" required id="target" maxlength="80"><button class="solid">Find path</button><label><input type="checkbox" id="original">Original links only</label></form><div id="routeResult" class="small" role="status"></div></details>'+
    (extras?'<div class="area"><h3>Sources &amp; further study</h3>'+extras+'</div>':'')+
    '<details id="raw"><summary>Full record &amp; provenance</summary><p>Revision 83 · '+esc(r.path.join(' / '))+'<br>Original evidence label · '+esc(r.evidence)+'</p><pre tabindex="0"></pre></details>'
  $('routeForm').onsubmit=findPath
  $('raw').ontoggle=()=>{if($('raw')?.open&&r===current)$('raw').querySelector('pre').textContent=JSON.stringify(r.value,null,2)}
  $('mark').setAttribute('aria-pressed',String(saved.has(r.id)))
  $('mark').onclick=mark
  $('export').onclick=()=>download('sounds-'+r.id+'.json',{revision:83,id:r.id,path:r.path,evidence:r.evidence,value:r.value,links:r.links})
  $('copy').onclick=async()=>{
    const url=new URL(recordHash(r.id),location.href).href
    try{await navigator.clipboard.writeText(url);flash('Record link copied')}
    catch{window.prompt('Copy this record link',url)}
  }
}
function chapterStudies(chapter){
  activate('collections','chapters')
  document.title=chapter.title+' · Study guide · The Sound of Creation'
  const links=chapter.records.map(id=>{
    const r=db.byId.get(id)
    return '<a class="studyrow" href="'+recordHash(id)+'/'+esc(chapter.anchor)+'">'+
      '<span class="micro">'+esc(id)+'</span><span>'+esc(r.title)+'<small>'+esc(label(r.evidence))+'</small></span>'+icon('next')+'</a>'
  }).join('')
  $('guideBody').innerHTML='<article class="panel studyfocus"><span class="eyetitle">'+esc(chapter.context)+'</span>'+
    '<h2>'+esc(chapter.title)+'</h2><p class="lead">'+esc(chapter.question)+'</p>'+
    '<div class="controls"><a class="btn" href="'+chapterUrl(chapter)+'">Open chapter '+icon('arrow')+'</a>'+
    '<a href="#guide">All chapters</a></div>'+
    '<div class="area"><h3>Related studies</h3>'+links+'</div></article>'
}
function guide(view,number){
  if(view==='chapter'){
    const chapter=db.chapters.find(c=>c.anchor===number)
    if(chapter)return chapterStudies(chapter)
    flash('Chapter not found. Showing all chapters.')
  }
  const groups={
    chapters:['Start with a question, then open a chapter in the observatory.',db.chapters],
    questions:['The research queue and the next check for each question.',db.questions],
    tools:['Checked tools have local test coverage. Reviewed tools were inspected. Leads await evaluation.',db.tools],
    sources:['Identity checks for the original bibliography. Each finding requires its own evidence.',db.sources]
  }
  if(!Object.hasOwn(groups,view))view='chapters'
  const [intro,items]=groups[view]
  activate('collections',view)
  const filters=view==='tools'?'<div class="toolsearch"><label class="search">'+icon('search')+
    '<input type="search" id="findTool" aria-label="Find a tool" placeholder="Search tools by name, use or record ID"></label>'+
    '<label class="select"><select id="toolState" aria-label="Tool status"><option value="">All tools</option><option value="checked">Checked</option><option value="reviewed">Reviewed</option><option value="lead">Leads</option></select></label>'+
    '<span id="toolCount" role="status" class="muted"></span></div>':''
  $('guideBody').innerHTML='<p>'+intro+'</p>'+filters+'<div class="cards">'+items.map((x,i)=>{
    const source=view==='sources'
    const type=source?x.id+' · '+x.check:x.context||(x.id||'Q'+(i+1))+' · '+x.state
    const url=source?external(x.url,'View source'):x.name?external(toolUrl(x),'Open project file'):
      x.anchor?'<a class="out" href="'+chapterUrl(x)+'">Open chapter '+icon('arrow')+'</a>'+
        '<a class="out" href="#guide/chapter/'+esc(x.anchor)+'">Related studies '+icon('next')+'</a>':''
    return '<article id="entry-'+(i+1)+'" tabindex="-1"><span class="micro">'+esc(type)+'</span><h3>'+esc(x.title||x.name||x.question)+'</h3><p>'+
      esc(x.next||x.purpose||x.note||x.question)+'</p>'+url+idLinks(source?[x.id]:x.records)+'</article>'
  }).join('')+'</div>'
  if(view==='tools'){
    const cards=[...$('guideBody').querySelectorAll('.cards article')]
    const showTools=()=>{
      const terms=$('findTool').value.trim().toLowerCase().split(/\s+/)
      const state=$('toolState').value
      let count=0
      items.forEach((t,i)=>{
        const body=[t.name,t.purpose,t.id,t.url,...t.records].join(' ').toLowerCase()
        cards[i].hidden=Boolean(state&&t.state!==state)||!terms.every(term=>body.includes(term))
        if(!cards[i].hidden)count++
      })
      $('toolCount').textContent=count?count+' of '+items.length+' tools':'No matches'
    }
    $('findTool').oninput=$('toolState').onchange=showTools
    showTools()
  }
  if(number&&$('entry-'+number))$('entry-'+number).focus()
}

// Synthetic experiments use the same archived coordinates as the offline replay.
const selector=(id,prompt,choices,value,display=String)=>'<label>'+prompt+'<select id="'+id+'">'+choices.map(n=>'<option value="'+n+'"'+(value===n?' selected':'')+'>'+display(n)+'</option>').join('')+'</select></label>'
const resultButton='<button id="trialDownload" class="btn">'+icon('download')+' Save trial JSON</button>'
const metric=(n,title)=>'<span><b class="number">'+esc(n)+'</b>'+esc(title)+'</span>'
const shell=(title,lead,controls,extra)=>'<h2>'+title+'</h2><p class="lead">'+lead+'</p><div class="labgrid"><figure class="plot" id="figure"></figure><div class="pane">'+controls+'</div></div><div id="readouts" class="readouts" aria-live="polite"></div><p id="why" class="labnote"></p>'+extra+'<div class="controls">'+resultButton+'</div>'
const range=n=>Array.from({length:n},(_,i)=>i+1)
const graphCaption='<figcaption>Horizontal axis · sample number &nbsp; / &nbsp; Vertical axis · relative amplitude</figcaption>'
function timing(preset=false,selected=1){
  $('experiment').innerHTML=shell('Can you identify a root by sound?',
    'Each of 240 E8 roots gives four pairs of signed coefficients. These drive tones at 108, 216, 324 and 432 Hz. Shift the start of a cycle and try adding a timing reference.',
    '<div><label class="eyetitle" for="root">Root number</label><div class="filtersmall">'+selector('root','',range(240),selected,n=>'Root '+n)+'</div></div>'+
    '<div><span class="eyetitle" id="pilots">Timing reference</span><div class="switch" role="group" aria-labelledby="pilots">'+[0,5,6,7].map(n=>'<button data-pilot="'+n+'">'+(n?n*108+' Hz':'None')+'</button>').join('')+'</div></div>'+
    '<label>Start offset · <output id="offset"></output> samples<input type="range" id="delay" min="0" max="15" step="1" value="4"></label>'+
    '<label class="echo"><input type="checkbox" id="echo"> Add an equal half-cycle echo</label><div id="coordinates" class="muted"></div>',
    '<div id="candidates" class="chips"></div><p class="small">Select a candidate above to inspect its signal. The model compares all 16 integer rotations of a single noiseless cycle. Timing references add bandwidth and power. A real microphone would require a separate test.</p>'+
    '<div class="controls"><a id="rootGeometry" class="btn"></a></div><p class="small">The observatory uses the same root coordinates. Its mixer maps them to twelve signed amplitudes. This timing test uses four sine and cosine pairs.</p>'+
    idLinks(['PKT-01','PKT-07','PKT-08','PKT-09','PKT-10','ECH-02']))
  $('echo').checked=preset
  let pilot=preset?5:0
  function update(){
    const root=Number($('root').value),delay=Number($('delay').value)
    $('offset').textContent=delay
    const echo=$('echo').checked
    const {classes,groups}=getCensus(pilot,echo)
    const matches=groups[root-1]
    const values=SoundLab.signal(roots[root-1],pilot,delay,8,Number(echo))
    const aligned=SoundLab.signal(roots[root-1],pilot,0,8,Number(echo))
    document.querySelectorAll('[data-pilot]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.pilot)===pilot)))
    $('coordinates').textContent='Root coordinates · '+roots[root-1].join(', ')
    $('rootGeometry').href='../index.html?root='+root+'#geometry'
    $('rootGeometry').textContent='See root '+root+' in the E8 observatory ↗'
    $('figure').innerHTML='<div class="legend"><span>Aligned</span><span style="--color:'+ink+'">Shifted by '+delay+'</span></div>'+
      waveform([{values:aligned,color:gold,dashed:true},{values,color:ink}],'Aligned and shifted synthetic samples for root '+root)+graphCaption
    $('readouts').innerHTML=metric(classes+' / 240','Distinct timing groups')+metric(matches.length,'Compatible labels')+metric(pilot?pilot*108+' Hz':'None','Pilot tone')
    $('why').textContent=echo?'A copy delayed by 8 of 16 samples cancels the odd harmonics, including any 540 or 756 Hz pilot. Even harmonics double. Turn off the echo to compare with the direct signal.':
      !pilot?'Four labels can produce this same signal at different start times. The offset changes the samples, but it leaves the size of the group unchanged.':
      pilot===6?'A half-cycle delay leaves the sixth harmonic unchanged. For this particular signal, '+(matches.length===1?'only one label fits.':'two labels still fit.'):
      'The reference distinguishes all 16 possible starting positions. Each label now has its own group.'
    $('candidates').innerHTML=matches.map(n=>'<button data-root="'+n+'" aria-pressed="'+(n===root)+'">Root '+n+'</button>').join('')
    $('trialDownload').onclick=()=>download('e8-timing.json',{record:echo?'ECH-02':'PKT-09',revision:83,model:'noiseless circular shifts',baseHz:108,root,coordinates:roots[root-1],pilotHarmonic:pilot,pilotCoefficient:pilot ? 0.25 : 0,echoDelay:8,echoGain:Number(echo),delay,classes,candidates:matches,aligned,values})
  }
  $('delay').oninput=$('root').onchange=$('echo').onchange=update
  $('candidates').onclick=e=>{
    if(e.target.dataset.root){$('root').value=e.target.dataset.root;update();$('root').focus({preventScroll:true})}
  }
  document.querySelectorAll('[data-pilot]').forEach(b=>b.onclick=()=>{pilot=Number(b.dataset.pilot);update()})
  update()
  calibrationPanel()
}
// Keep the follow-up opt-in. Nothing here changes ECH-02 or its download.
function calibrationPanel(){
  $('experiment').insertAdjacentHTML('beforeend',`
    <details id="calibration">
      <summary>What if the echo gets weaker?</summary>
      <p>In this separate simulation, four tones carry a label. The receiver expects an echo as strong as the original. Change the echo, then match the receiver to it.</p>
      <div class="switch" role="group" aria-label="Simulated echo">
        <button data-copy="equal">Equal</button><button data-copy="weaker">5% weaker</button><button data-copy="later">A little later</button>
      </div>
      <label class="echo"><input type="checkbox" id="match-echo"> Match the receiver to the echo</label>
      <p id="echo-score" role="status"></p>
      <div id="echo-labels" aria-hidden="true"></div>
      <p class="small">Each dot is one correctly read label. A cross marks an error. Labels run from 1 to 240 in rows of 24.</p>
      <p id="echo-example"></p>
      <details><summary>How this test works</summary>
        <p>We rotate the same 240 points before encoding them. There is no timing tone or noise. We compare the second harmonic squared times the complex conjugate of the fourth with a table of expected values. This combination removes the unknown start time.</p>
        <p>The fixed table assumes a delay of 8 out of 16 samples and equal strength. The weaker echo has 95% of the original amplitude. The later echo arrives at 8.25 samples. We give the matched table the exact delay and strength. The receiver does not estimate them here.</p>
        <a href="https://github.com/kaibuzz0/the-sound-of-creation/blob/1842767c61db3a7cc3c2063987c358950f584034/packets/ECHO.md">Read the proof and failure cases ↗</a>
      </details>
      <button id="save-calibration" class="btn">${icon('download')} Save comparison JSON</button>
    </details>`)
  let comparison
  const choices = document.querySelectorAll('#calibration [data-copy]')
  function draw(){
    const matched = $('match-echo').checked
    const result = matched ? comparison.calibrated : comparison.fixed
    $('echo-score').textContent = result.correct+' of 240 correct · '+(240-result.correct)+' errors'
    $('echo-labels').innerHTML = result.guesses.map((v,i)=>v===i+1?'<i></i>':'<b>×</b>').join('')
    const miss = result.guesses.findIndex((v,i)=>v!==i+1)
    $('echo-example').textContent = miss<0 ? 'All labels match in this ideal test.' :
      'For example, the receiver reads label '+(miss+1)+' as '+result.guesses[miss]+'.'
    $('save-calibration').onclick = () => download('echo-comparison.json',{...comparison,view:matched?'calibrated':'fixed'})
  }
  function select(which){
    comparison = SoundLab.echoCalibration(roots,which)
    choices.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.copy===which)))
    draw()
  }
  const panel = $('calibration')
  panel.ontoggle = () => { if (panel.isConnected && panel.open && !comparison) select('weaker') }
  choices.forEach(b=>b.onclick=()=>select(b.dataset.copy))
  $('match-echo').onchange=draw
}
function sampling(){
  $('experiment').innerHTML=shell('When does a channel disappear?',
    'Twelve harmonics carry different amplitudes and phases. Compare a reader that measures only sine components with one that also measures cosine. Try 24 samples in one cycle, then 25.',
    '<div class="filtersmall">'+selector('base','Base frequency',[100,108,216],108,n=>n+' Hz')+selector('samples','Samples',[24,25,64],64)+
    selector('fraction','Window',[1,.85],1,n=>n===1?'Full cycle':'85% of a cycle')+'</div><p class="muted" id="rate"></p><p class="small">The two readers project the same waveform onto their basis functions. Error is the largest absolute difference across 24 signed coefficients.</p>',
    '<div id="levels"></div><p class="small">The table shows amplitudes. Phase errors can also affect the coefficients. The sine reader treats all unmeasured cosine components as zero.</p>'+idLinks(['QUAD-02','WEB-G02','WEB-G03','WEB-G05']))
  function update(){
    const result=SoundLab.sampleTrial(...['base','samples','fraction'].map(id=>Number($(id).value)))
    const {samples,fraction,rate,signal,channels,sineError,quadratureError,gramError}=result
    const fmt=x=>x<1e-12?'\u003c 10⁻¹²':x.toFixed(4)
    $('figure').innerHTML='<span class="eyetitle">Synthetic input · '+samples+' samples</span>'+waveform([{values:signal,color:ink}],'Twelve harmonics sampled '+samples+' times')+graphCaption
    $('rate').textContent='Sample rate · '+rate.toFixed(2)+' samples/s'
    $('readouts').innerHTML=metric(fmt(sineError),'Sine error')+metric(fmt(quadratureError),'Sine + cosine error')+metric(fmt(gramError),'Basis deviation')
    $('why').textContent=fraction!==1?'The shorter window breaks orthogonality. Direct projection no longer separates the components exactly. This test does not rule out other fitting methods.':
      samples===24?'At 24 samples the twelfth sine is zero at every sample. Even the combined reader misses that coefficient.':
      'The combined reader recovers all coefficients to numerical precision. The sine-only reader loses the cosine components, including harmonics 4 and 10.'
    $('levels').innerHTML=table(['Harmonic','Hz','Input','Sine','Sine + cosine'],channels.map(c=>[c.n,c.hz,...[c.expected,c.sine,c.quadrature].map(x=>x.toFixed(4))]))
    $('trialDownload').onclick=()=>download('channel-recovery.json',{revision:83,record:'QUAD-02',model:'normalized transpose projection',...result})
  }
  for(const id of ['base','samples','fraction']) $(id).onchange=update
  update()
}

// Every pixel represents a point on a fixed 12 × 7.5 mm patch of the surface.
function renderField(trial){
  const canvas=$('tank'),ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height
  const output=ctx.createImageData(w,h),pixels=output.data
  const stops=[[5,16,34],[15,53,80],[21,110,131],[92,193,182],[228,224,163],[255,184,94]]
  const colors=Array.from({length:256},(_,i)=>{
    const t=i*(stops.length-1)/255,j=Math.min(Math.floor(t),stops.length-2)
    return stops[j].map((c,d)=>Math.round(c+(t-j)*(stops[j+1][d]-c)))
  })
  const field=SoundLab.rippleField(trial)
  let at=0
  for(let y=0;y<h;y++){
    const mmY=(.5-(y+.5)/h)*trial.heightMm
    for(let x=0;x<w;x++){
      const rms=field(((x+.5)/w-.5)*trial.widthMm,mmY)
      const color=colors[Math.min(255,Math.round(255*Math.SQRT2*rms))]
      pixels[at++]=color[0]
      pixels[at++]=color[1]
      pixels[at++]=color[2]
      pixels[at++]=255
    }
  }
  ctx.putImageData(output,0,0)
  canvas.setAttribute('aria-label','RMS displacement over a 12 by 7.5 millimetre area. Two waves of wavelength '+
    trial.wavelengthMm.toFixed(3)+' millimetres cross at '+trial.angleDeg+' degrees with a phase lag of '+trial.phaseDeg+' degrees.')
}
// Sonify the imposed drive and the candidate response with separate pure
// tones. No recordings or microphone. Do not play during navigation or edits.
let tankAudio, tankSource, tankRequest=0
function stopTank(){
  tankRequest++
  if(tankSource){
    tankSource.onended=null
    tankSource.stop()
    tankSource.disconnect()
    tankSource=null
  }
  if($('tank-stop')){
    $('tank-stop').disabled=true
    $('tank-status').textContent=''
  }
}
window.addEventListener('pagehide',stopTank)
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTank()})
async function playTank(hz){
  stopTank()
  const request=tankRequest
  $('tank-stop').disabled=false
  try{
    tankAudio??=new AudioContext()
    await tankAudio.resume()
    if(request!==tankRequest)return
    const rate=tankAudio.sampleRate, buffer=tankAudio.createBuffer(1,rate*2,rate)
    const y=buffer.getChannelData(0)
    for(let i=0;i<y.length;i++){
      const gain=.045*Math.min(1,i/(.035*rate),(y.length-i-1)/(.06*rate))
      y[i]=gain*Math.sin(2*Math.PI*hz*i/rate)
    }
    const source=tankAudio.createBufferSource()
    source.buffer=buffer
    source.connect(tankAudio.destination)
    source.onended=()=>{if(request===tankRequest)stopTank()}
    source.start()
    tankSource=source
    $('tank-status').textContent='Playing '+hz+' Hz.'
  }catch{
    if(request!==tankRequest)return
    stopTank()
    $('tank-status').textContent='Audio unavailable. The model still works.'
  }
}
function ripples(){
  const preset=SoundLab.ripplePreset(location.hash)

  $('experiment').innerHTML=shell('One drive, two ripple patterns',
    'Play the drive tone. Choose Half frequency and play the surface tone. Watch the ripples spread out. These are generated tones for a simulation.',
    '<div class="tankselect filtersmall">'+selector('drive','Drive',[54,108,216,324,432],preset[0],n=>n+' Hz')+
    selector('depth','Depth',[.25,.5,1,2,5,20],preset[2],n=>n+' mm')+'</div>'+
    '<div><span id="modes" class="eyetitle">Surface response</span><div class="switch" role="group" aria-labelledby="modes">'+
    '<button data-divisor="1">Same frequency</button><button data-divisor="2">Half frequency</button></div></div>'+
    '<div class="tank-audio"><button id="hear-drive" class="btn"></button><button id="hear-surface" class="btn"></button>'+
    '<button class="btn" id="tank-stop" disabled>■ Stop</button><small id="tank-status" role="status"></small></div>'+
    '<label>Crossing angle · <output id="angleValue"></output><input id="angle" type="range" min="15" max="90" step="5" value="90"></label>'+
    '<label>Phase lag · <output id="phaseValue"></output><input id="phase" type="range" min="0" max="180" step="5" value="0"></label>',
    '<details><summary>How the tank works</summary><p>Colors show root mean square (RMS) height over one cycle. The two waves each have peak amplitude 0.5. The same scale is used for every setting. Dark areas move least. Each wave on its own has nodes half a wavelength apart.</p>'+
    '<p>The solver finds the positive wavenumber k for (2πf)² = (gk + σk³/ρ) tanh(kh). It assumes small waves, density 1,000 kg/m³, surface tension 0.072 N/m and gravity 9.81 m/s². It omits walls, viscosity and the onset of instability. Both responses are hypotheses.</p></details>'+
    idLinks(['CAP-01','CAP-02','CAP-03','PAT-01','PAT-02','PAT-03','PAT-10']))
  $('figure').innerHTML='<div class="row"><span class="eyetitle">RMS height</span><span class="muted">12 × 7.5 mm</span></div>'+
    '<canvas id="tank" role="img" width="640" height="400"></canvas>'+
    '<figcaption><div class="scale">0<span></span>0.707</div><span id="response"></span></figcaption>'
  let divisor=preset[1]
  $('angle').value=preset[3]
  $('phase').value=preset[4]
  $('tank-stop').onclick=stopTank
  function update(){
    stopTank()
    const trial=SoundLab.ripple(Number($('drive').value),divisor,Number($('depth').value),Number($('angle').value),Number($('phase').value))
    const {surfaceHz,angleDeg,phaseDeg,wavelengthMm,nodeSpacingMm,directMm,halfMm}=trial
    $('hear-drive').textContent='▶ Drive · '+trial.driveHz+' Hz'
    $('hear-surface').textContent='▶ Surface · '+surfaceHz+' Hz'
    $('hear-drive').onclick=()=>playTank(trial.driveHz)
    $('hear-surface').onclick=()=>playTank(surfaceHz)
    $('angleValue').textContent=angleDeg+'°'
    $('phaseValue').textContent=phaseDeg+'°'
    for(const button of document.querySelectorAll('[data-divisor]'))button.setAttribute('aria-pressed',String(Number(button.dataset.divisor)===divisor))
    $('response').textContent=surfaceHz+' Hz surface wave'
    renderField(trial)
    $('readouts').innerHTML=metric(wavelengthMm.toFixed(3)+' mm','Wavelength')+metric(nodeSpacingMm.toFixed(3)+' mm','Single-wave node spacing')+
      metric('+'+((halfMm/directMm-1)*100).toFixed(1)+'%','Wavelength change at half frequency')
    $('why').textContent='At this depth, the model gives '+directMm.toFixed(3)+' mm at the drive frequency and '+halfMm.toFixed(3)+' mm at half frequency. '+
      (phaseDeg===0||phaseDeg===180?'The waves cancel along dark lines. Try a phase lag of 90° to isolate the crossings.':'Only points where both individual waves have a node stay still throughout the cycle.')
    $('trialDownload').onclick=()=>download('ripple-tank.json',{revision:83,record:'CAP-02',model:'inviscid gravity-capillary waves',...trial,
      amplitudes:[.5,.5],grid:[640,400],origin:'center, x right and y up, pixel centers in mm',centerRms:SoundLab.rippleField(trial)(0,0)})
  }
  function saveSettings(){
    const state=[$('drive').value,divisor,$('depth').value,$('angle').value,$('phase').value]
    history.replaceState(history.state,'','#lab/ripples/'+state.join('/'))
  }
  for(const id of ['drive','depth']) $(id).onchange=()=>{update();saveSettings()}
  for(const id of ['angle','phase']) $(id).onchange=saveSettings
  for(const id of ['angle','phase']) $(id).oninput=update
  document.querySelectorAll('[data-divisor]').forEach(b=>b.onclick=()=>{divisor=Number(b.dataset.divisor);update();saveSettings()})
  update()
}

function activate(group,view){
  for(const a of $(group).querySelectorAll('a')) {
    if(a.dataset.view===view)a.setAttribute('aria-current','page')
    else a.removeAttribute('aria-current')
  }
}
let mapView
function route(){
  stopTank()
  const [part,arg,n,mode]=location.hash.slice(1).split('/')
  const tab=['guide','lab','map'].includes(part)?part:'archive'
  const id=part==='record'?db.lookup(arg):null
  if(part==='record'&&!id)flash('Record not found. Showing the archive.')
  const previous=document.body.classList.contains('reading')
  document.body.classList.toggle('reading',!!id)
  const wasMap=!$('map').hidden
  document.body.classList.toggle('mapping',tab==='map')
  if(tab!=='map')mapView?.close()
  for(const key of ['archive','map','lab','guide']){
    $(key).hidden=key!==tab
    if(key===tab)$('tab-'+key).setAttribute('aria-current','page')
    else $('tab-'+key).removeAttribute('aria-current')
  }
  const [title,desc]={
    archive:['Research <em>atlas</em>','1,000 records <b>·</b> 13 fields <b>·</b> 1,903 archive links'],
    map:['3D research <em>map</em>','Drag to rotate <b>·</b> Select a point to explore'],
    lab:['Signal <em>lab</em>','Explore timing, reconstruction and surface waves.'],
    guide:['Study <em>guide</em>','Browse chapters, open questions, tools and sources.']
  }[tab]
  $('pageTitle').innerHTML=title
  $('description').innerHTML=desc
  document.title=(id?id+' · ':'' )+$('pageTitle').textContent+' · The Sound of Creation'
  if(tab==='map'){
    if(!mapView)mapView=SoundMapUI.create(db,{esc,icon,num,label})
    mapView.open(arg,n,mode)
    if(!wasMap)scrollTo(0,0)
    return
  }
  if(tab==='archive'&&id){
    if(!previous)lastScroll=scrollY
    showRecord(db.byId.get(id),n)
    document.querySelectorAll('.hit').forEach(a=>{
      if(a.dataset.id===id)a.setAttribute('aria-current','true')
      else a.removeAttribute('aria-current')
    })
    if(mobile.matches)scrollTo(0,0)
    else if($('record').getBoundingClientRect().top<0)$('record').scrollIntoView({block:'start'})
    $('record').focus({preventScroll:true})
    return
  }
  if(tab==='lab'){
    activate('experiments',['sampling','ripples'].includes(arg)?arg:'timing')
    if(arg==='sampling')sampling()
    else if(arg==='ripples')ripples()
    else{
      const valid=/^[1-9]\d{0,2}$/.test(n)&&Number(n)<=roots.length
      if(n&&!valid)flash('Choose a root from 1 to 240. Showing root 1.')
      timing(arg==='echo',valid?Number(n):1)
      if(arg==='calibration'){
        const panel=$('calibration')
        panel.open=true
        panel.querySelector('summary').focus({preventScroll:true})
        panel.scrollIntoView()
        return
      }
    }
  }
  if(part==='search'){
    let term=''
    try{term=decodeURIComponent(arg||'').slice(0,160)}
    catch{flash('Check the search term and try again.')}
    reset(term)
    $('query').focus({preventScroll:true})
    scrollTo(0,0)
    return
  }
  if(tab==='archive'&&previous){
    if(!matches.includes(current))showRecord(matches[0])
    const position=$('results').scrollTop
    drawList()
    $('results').scrollTop=position
    if(mobile.matches){scrollTo(0,lastScroll);return}
  }
  scrollTo(0,0)
  if(tab==='guide')guide(arg,n)
}
async function boot(){
  const paths=[archiveURL,'../catalog/navigation.json','../catalog/chapters.json','../catalog/tools.json']
  const embedded=$('archive-payload')
  let data
  if(embedded){
    data=JSON.parse(embedded.textContent).map(s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)
    $('download').href=URL.createObjectURL(new Blob([data[0]],{type:'application/json'}))
  }else{
    data=await Promise.all(paths.map(async path=>{
      const response=await fetch(path)
      if(!response.ok)throw new Error('Archive file unavailable')
      return response.arrayBuffer()
    }))
  }
  const [archive,nav,chapters,tools]=data.map(bytes=>JSON.parse(new TextDecoder().decode(bytes)))
  if(window.crypto?.subtle){
    const digest=await crypto.subtle.digest('SHA-256',data[0])
    const actual=Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')
    if(actual!==nav.archive_sha256)throw new Error('Archive checksum mismatch')
    $('integrity').textContent='Revision 83 · Archive checksum matched'
  }
  db=SoundData.build(archive,nav,chapters,tools)
  roots=archive.e8_reproduction.roots
  archive.extension_83.sections.forEach((section,i)=>{
    newSeries.add(section)
    $('series').add(new Option(seriesTitles[i]+' · 10',section))
  })
  try{
    const list=JSON.parse(localStorage.getItem(savedKey)||'[]')
    if(Array.isArray(list))saved=new Set(list.filter(id=>db.byId.has(id)))
  }catch{}
  populate('domain','domain')
  populate('evidence','evidence')
  $('query').oninput=refresh
  for(const id of ['domain','evidence','order','series']) $(id).onchange=refresh
  $('reset').onclick=reset
  $('saved').onclick=()=>{savedOnly=!savedOnly;refresh()}
  window.addEventListener('keydown',e=>{
    if(e.key==='/'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)&&!$('archive').hidden&&$('query').offsetWidth){
      e.preventDefault();$('query').focus()
    }
  })
  window.addEventListener('hashchange',route)
  $('loading').hidden=true
  matches=db.records.slice()
  const featured=topPicks.map(id=>db.byId.get(id))
  matches=[...featured,...matches.filter(r=>!topPicks.includes(r.id))]
  showRecord(matches[0])
  drawList()
  route()
}
boot().catch(err=>{
  console.error(err)
  $('loading').hidden=false
  $('loading').innerHTML='The archive could not be checked. Reload a complete edition, or serve the extracted ZIP from a local web server. <a href="../index.html#offline">Offline instructions</a>'
})
})()
