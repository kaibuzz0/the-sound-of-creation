/* A single canvas and a parallel, keyboard-accessible record browser. */
(() => {
'use strict'
function create(db,{esc,icon,num,label}){
  const $ = id=>document.getElementById('map-'+id)
  const M = window.SoundMap, graph = M.build(db), canvas = $('canvas')
  const ctx = canvas.getContext('2d'), query = $('query'), hits = $('hits')
  const state = {selected:'PLT-09',theme:'',hover:null,path:null,guides:true}
  const pointers = new Map()
  let view = M.camera(), points = [], active = false, orbit = false, frame = 0, previous = 0
  let destination = '', tracing = false, pending = '', dragged = false
  let matches = [], hitCount = 0
  const name = id=>M.names[graph.byId.get(id).theme]
  const color = id=>M.colors[graph.byId.get(id).theme]
  const small = matchMedia('(max-width:800px)')
  const notice = message=>{$('notice').textContent=message}
  const locationOf = (id,end='')=>'#map/'+id+(end?'/'+end+(state.guides?'':'/archive-only'):'')
  function schedule(){
    if(active && !document.hidden && !frame) frame=requestAnimationFrame(draw)
  }
  function draw(now){
    frame=0
    if(!active || document.hidden || !ctx) return
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w || !h) return
    const dpr=Math.min(2,devicePixelRatio||1)
    if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
      canvas.width=Math.round(w*dpr)
      canvas.height=Math.round(h*dpr)
    }
    ctx.setTransform(dpr,0,0,dpr,0,0)
    if(orbit){
      if(previous) view.yaw+=Math.min(100,now-previous)*.00018
      previous=now
      schedule()
    }
    points=M.paint(ctx,graph,view,w,h,state)
  }
  function spin(enabled){
    orbit=enabled
    previous=0
    $('orbit').setAttribute('aria-pressed',String(orbit))
    schedule()
  }
  function unhover(){
    if(state.hover){state.hover=null;schedule()}
    $('tooltip').hidden=true
    canvas.style.cursor=''
  }
  function reset(){
    spin(false)
    unhover()
    view=M.camera()
    if(state.theme){
      view.target=M.centers[state.theme]
      view.zoom=1.79
    }
    schedule()
  }
  function center(){
    spin(false)
    view.target=graph.byId.get(state.selected)
    view.zoom=Math.max(2.25,view.zoom)
    schedule()
  }
  function zoom(factor){
    const z=Math.max(.62,Math.min(6,view.zoom*factor))
    if(z>1.2 && view.zoom<=1.2 && !state.theme && !destination) view.target=graph.byId.get(state.selected)
    if(z<=1.2 && !state.theme) view.target=M.camera().target
    view.zoom=z
    unhover()
    schedule()
  }
  function rotate(dx,dy){
    view.yaw+=dx
    view.pitch=Math.max(-Math.PI/2,Math.min(Math.PI/2,view.pitch+dy))
    schedule()
  }
  $('out').onclick=()=>zoom(1/1.28)
  $('in').onclick=()=>zoom(1.28)
  $('reset').onclick=reset
  $('focus').onclick=center
  $('orbit').onclick=()=>spin(!orbit)
  if(!ctx) notice('Canvas is unavailable. Use search and the connection list to explore all records.')
  if('ResizeObserver' in window) new ResizeObserver(schedule).observe(canvas)
  window.addEventListener('resize',schedule)
  document.fonts?.ready.then(schedule)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden) spin(false)
    else schedule()
  })

  // A tap preserves the orientation, search centers a record, and a path
  // always starts in a view that includes both endpoints.
  function go(id,source='list'){
    const start=tracing?state.selected:id, end=tracing?id:''
    const hash=locationOf(start,end)
    pending=source
    if(location.hash===hash) open(start,end,state.guides?'':'archive-only')
    else location.hash=hash
  }
  function locate(e){
    const rect=canvas.getBoundingClientRect()
    return M.pick(points,e.clientX-rect.left,e.clientY-rect.top,e.pointerType==='touch'?17:10)
  }
  function separation(){
    const [a,b]=pointers.values()
    return Math.hypot(a.x-b.x,a.y-b.y)
  }
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0) return
    unhover()
    spin(false)
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    dragged=pointers.size>1
  })
  canvas.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId)
    if(!old){
      if(e.pointerType!=='mouse'||orbit||pointers.size) return
      const p=locate(e)
      if(!p){unhover();return}
      if(state.hover!==p.id){
        state.hover=p.id
        const tip=$('tooltip')
        tip.textContent=p.id+' · '+db.byId.get(p.id).title
        tip.hidden=false
        tip.style.left=Math.max(5,Math.min(canvas.clientWidth-tip.offsetWidth-5,p.x-tip.offsetWidth/2))+'px'
        tip.style.top=Math.max(4,p.y>tip.offsetHeight+20?p.y-tip.offsetHeight-16:p.y+16)+'px'
        canvas.style.cursor='pointer'
        schedule()
      }
      return
    }
    const dx=e.clientX-old.x,dy=e.clientY-old.y
    if(!dragged && Math.hypot(dx,dy)<5) return
    dragged=true
    const distance=pointers.size===2?separation():0
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(distance>1) zoom(separation()/distance)
    else if(pointers.size===1) rotate(dx*.008,dy*.008)
  })
  canvas.addEventListener('pointerup',e=>{
    if(!pointers.delete(e.pointerId)||dragged) return
    const p=locate(e)
    if(p) go(p.id,'point')
  })
  for(const type of ['lostpointercapture','pointercancel']) canvas.addEventListener(type,e=>pointers.delete(e.pointerId))
  canvas.addEventListener('pointerleave',unhover)
  canvas.addEventListener('wheel',e=>{
    if(e.ctrlKey || e.metaKey) return
    e.preventDefault()
    zoom(Math.exp(-Math.max(-120,Math.min(120,e.deltaY))*.002))
  },{passive:false})
  canvas.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey) return
    const action={
      ArrowLeft:()=>rotate(-.15,0), ArrowRight:()=>rotate(.15,0),
      ArrowUp:()=>rotate(0,-.15), ArrowDown:()=>rotate(0,.15),
      '+':()=>zoom(1.28),'=':()=>zoom(1.28),'-':()=>zoom(1/1.28),
      Home:reset,Enter:()=>{location.hash='#record/'+state.selected}
    }[e.key]
    if(typeof action==='function'){e.preventDefault();spin(false);action()}
  })

  function hideHits(){
    hits.hidden=true
    query.value=''
  }
  function item(id,detail=''){
    const r=db.byId.get(id)
    return '<button data-node="'+esc(id)+'" style="--tone:'+color(id)+'"><span>'+esc(id)+' · '+name(id)+
      '</span>'+esc(r.title)+(detail?'<small>'+detail+'</small>':'')+'</button>'
  }
  function showHits(more=false){
    if(!more){
      matches=db.search(query.value.trim())
      hitCount=0
      hits.innerHTML='<p role="status">'+(matches.length?num(matches.length)+' matching '+(matches.length===1?'record':'records'):'No match. Try a topic or record ID.')+'</p>'
      hits.scrollTop=0
    }
    const first=hitCount
    hitCount=Math.min(hitCount+20,matches.length)
    hits.insertAdjacentHTML('beforeend',matches.slice(first,hitCount).map(r=>item(r.id)).join('')+
      (hitCount<matches.length?'<button id="map-more">More results</button>':''))
    hits.hidden=false
    if(more) hits.querySelectorAll('[data-node]')[first]?.focus()
  }
  hits.onclick=e=>{
    if(e.target.closest('#map-more')){
      $('more').remove()
      showHits(true)
      return
    }
    const button=e.target.closest('[data-node]')
    if(button) go(button.dataset.node,'search')
  }
  query.oninput=()=>showHits()
  query.onfocus=()=>showHits()
  query.onclick=()=>{if(hits.hidden) showHits()}
  query.onkeydown=e=>{
    if(e.key==='Enter' && !e.isComposing && !hits.hidden && matches.length){
      e.preventDefault()
      go(matches[0].id,'search')
    }
    if(e.key==='ArrowDown' && !hits.hidden){
      e.preventDefault()
      hits.querySelector('button')?.focus()
    }
  }
  document.addEventListener('pointerdown',e=>{
    if(active&&!e.target.closest('.map-find')) hideHits()
  })
  document.addEventListener('focusin',e=>{
    if(active&&!e.target.closest('.map-find')) hideHits()
  })
  document.addEventListener('keydown',e=>{
    if(!active) return
    if(e.key==='/' && !e.ctrlKey && !e.altKey && !e.metaKey && e.target!==query){
      e.preventDefault()
      query.focus()
      showHits()
    }
    if(e.key==='Escape'){
      hideHits()
      spin(false)
      setTrace(false)
      canvas.focus({preventScroll:true})
    }
  })
  function setTrace(on){
    tracing=on
    query.placeholder=on?'Choose a destination':'Find a topic or record ID'
    query.setAttribute('aria-label',on?'Choose a destination by topic or ID':'Find a map record by topic or ID')
    $('trace').setAttribute('aria-pressed',String(on))
    $('trace').querySelector('span').textContent=on?'Cancel path search':'Trace a path from here'
    if(on){
      query.focus()
      query.scrollIntoView({block:'nearest'})
      showHits()
    }
  }
  $('trace').onclick=()=>setTrace(!tracing)

  $('themes').innerHTML=['',...Object.keys(M.centers)].map(key=>
    '<button data-theme="'+key+'" style="--tone:'+(M.colors[key]||'#eef7f4')+'">'+
    (M.names[key]||'All')+' <span>'+num(key?graph.counts[key]:graph.nodes.length)+'</span></button>').join('')
  function layer(){
    for(const b of $('themes').children) b.setAttribute('aria-pressed',String(b.dataset.theme===state.theme))
    let archive=0,guides=0
    for(const e of graph.edges){
      if(state.theme && [e.from,e.to].some(id=>graph.byId.get(id).theme!==state.theme)) continue
      if(e.guide) guides++
      else archive++
    }
    $('archive-count').textContent=num(archive)
    $('guide-count').textContent=num(guides)
    for(const a of document.querySelectorAll('.map-walks a')){
      const [,start,end]=a.hash.split('/')
      a.setAttribute('href',locationOf(start,end))
    }
  }
  $('themes').onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn) return
    state.theme=btn.dataset.theme
    const id=state.theme && graph.byId.get(state.selected).theme!==state.theme?
      {sound:'STM-009',geometry:'PLT-09',matter:'LEV-08'}[state.theme]:state.selected
    setTrace(false)
    go(id,'theme')
  }
  $('guides').onchange=()=>{
    state.guides=$('guides').checked
    // Preserve an archive-only result (including a disconnected pair) on
    // reload or copy without adding a browser history entry for each toggle.
    if(destination) history.replaceState(history.state,'',locationOf(state.selected,destination))
    layer()
    inspect()
    schedule()
  }
  function relationship(link){
    return (link.guide?'Guide':'Archive')+' · '+esc(link.relation.replaceAll('-',' '))+
      ' · '+esc(link.from)+' → '+esc(link.to)+(link.reason?'<br>'+esc(link.reason):'')
  }
  function inspect(){
    const id=state.selected, r=db.byId.get(id)
    $('selection').style.setProperty('--tone',color(id))
    $('selected-id').textContent=id
    $('tag').textContent=name(id)
    $('title').textContent=r.title
    $('summary').textContent=r.summary
    $('status').textContent=label(r.domain)+' · '+label(r.evidence)
    $('open').href='#record/'+id
    $('path').hidden=!destination
    $('neighbors').hidden=!!destination
    $('trace').hidden=!!destination
    const path=destination?db.path(id,destination,!state.guides):null
    state.path=path
    state.disconnected=destination&&!path?[id,destination]:null
    if(destination){
      const heading=path?path.length===1?'Same record':(path.length-1)+' link'+(path.length===2?'':'s'):'No archive path'
      let html='<div class="map-row"><strong>'+heading+'</strong><a id="map-clear" href="'+locationOf(id)+'">Clear path</a></div>'
      if(!path) html+='<p>'+esc(id)+' to '+esc(destination)+' needs a reading guide. Turn on guides to connect them.</p>'
      else html+='<ol>'+path.map((key,i)=>{
        const links=i?db.byId.get(path[i-1]).links.filter(e=>e.id===key):[]
        return '<li>'+links.map(e=>'<small>'+relationship(e)+'</small>').join('')+
          '<a href="#record/'+esc(key)+'" style="--tone:'+color(key)+'"><span>'+name(key)+' · '+esc(key)+'</span>'+esc(db.byId.get(key).title)+'</a></li>'
      }).join('')+'</ol>'
      $('path').innerHTML=html
      $('path').scrollTop=0
    }else{
      const links=new Map()
      for(const e of r.links){
        if(!state.guides&&e.guide) continue
        if(!links.has(e.id)) links.set(e.id,[])
        links.get(e.id).push(relationship(e))
      }
      $('neighbors').innerHTML='<div class="map-row"><strong>Connected records · '+links.size+'</strong></div>'+
        (links.size?[...links].map(([id,details])=>item(id,details.join('<br>'))).join(''):
          '<p>No archive links here. Turn on guides to see reading suggestions.</p>')
      $('neighbors').scrollTop=0
    }
  }
  $('neighbors').onclick=e=>{
    const button=e.target.closest('[data-node]')
    if(button) go(button.dataset.node)
  }
  function open(arg,end,mode){
    const source=pending
    pending=''
    const entering=!active
    active=true
    unhover()
    hideHits()
    setTrace(false)
    const a=arg&&db.lookup(arg),b=end&&db.lookup(end)
    state.selected=a||'PLT-09'
    destination=a&&b||''
    if(destination) state.guides=mode!=='archive-only'
    $('guides').checked=state.guides
    notice((arg&&!a)||(end&&!b)?'Unknown record ID. Showing a single record.':'')
    if(source!=='theme' && (source!=='point'||destination)) state.theme=''
    if(source!=='point'||destination) reset()
    else spin(false)
    layer()
    inspect()
    if(source==='search'&&!destination) center()
    if(source==='search'||source==='list') canvas.focus({preventScroll:true})
    if(!entering && source!=='point' && source!=='theme'){
      const stage=document.querySelector('.map-stage')
      if(small.matches || stage.getBoundingClientRect().top<0) stage.scrollIntoView({block:'start'})
    }
    schedule()
  }
  function close(){
    active=false
    spin(false)
    pointers.clear()
    cancelAnimationFrame(frame)
    frame=0
    hideHits()
  }
  return {open,close}
}
window.SoundMapUI={create}
})()
