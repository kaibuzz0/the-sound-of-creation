/* Spatial index for the atlas. Angles in radians. Positions are for browsing.
   The only edges rendered are those in the validated archive and guide. */
(() => {
  'use strict'
  const themes = typeof module !== 'undefined' && module.exports ? require('./themes.js') : window.SoundThemes
  const centers = {
    sound:{x:-.94,y:-.43,z:.02}, geometry:{x:.94,y:-.43,z:-.02}, matter:{x:0,y:.68,z:0}
  }
  const colors = {sound:'#6af1d8',geometry:'#ffd182',matter:'#baacff'}
  const names = {sound:'Sound',geometry:'Geometry',matter:'Matter'}
  const origin = {x:0,y:0,z:0}
  const tau = Math.PI*2
  function camera(){
    return {yaw:0,pitch:0,zoom:1,target:origin}
  }

  // Spread sections through each volume on a golden-angle spiral. Use the
  // same construction locally so even records with no archive edges have a
  // stable address. Cross-theme links never influence the classification.
  function offset(i,length){
    const h = (i+.5)*2/length-1
    const angle = i*2.399963229728653
    const r = Math.sqrt(1-h*h)
    const radius = Math.cbrt(.09+.91*((.41+i*.7548776662466927)%1))
    return {x:Math.cos(angle)*r*radius,y:h*radius,z:Math.sin(angle)*r*radius}
  }
  function build(db){
    const nodes = [], edges = [], byId = new Map(), counts = {}
    const groups = new Map()
    for(const r of db.records){
      const theme = themes.theme(r), key = theme+'/'+r.section
      const node = {id:r.id,theme,degree:0}
      nodes.push(node)
      byId.set(r.id,node)
      counts[theme] = (counts[theme]||0)+1
      if(!groups.has(key)) groups.set(key,[])
      groups.get(key).push(node)
      for(const e of r.links){
        if(!e.guide) node.degree++
        if(e.from===r.id) edges.push({from:e.from,to:e.to,relation:e.relation,guide:e.guide,status:e.status,reason:e.reason})
      }
    }
    for(const [theme,center] of Object.entries(centers)){
      const sections = [...groups.values()].filter(s=>s[0].theme===theme)
      sections.forEach((section,i)=>{
        const a = offset(i,sections.length)
        section.forEach((node,j)=>{
          const b = offset(j,section.length)
          const dx = .72*a.x+.43*b.x, dy = .72*a.y+.43*b.y
          const lower = theme==='matter'
          node.x = center.x+dx*(lower?1.12:.85)
          node.y = center.y+dy*(lower?.63:.67)+(lower?0:dx*(theme==='sound'?.14:-.14))
          node.z = center.z+.65*a.z+.42*b.z
        })
      })
    }
    return {nodes,edges,byId,counts}
  }

  // Orbit about the focus, then project through a camera 6 units away.
  // The portrait viewport has additional vertical space for the lower field.
  function projection(view,w,h){
    const {yaw,pitch,zoom,target} = view
    const c = Math.cos(yaw),s = Math.sin(yaw),cp = Math.cos(pitch),sp = Math.sin(pitch)
    const stretch = Math.min(1.48,Math.max(1,1.18*h/w))
    const fit = zoom*Math.min(w/3.89,h/(3.14*stretch))
    return point=>{
      const x = point.x-target.x,y = point.y-target.y,z = point.z-target.z
      const rx = c*x+s*z,rz = c*z-s*x
      const ry = cp*y-sp*rz,depth = cp*rz+sp*y
      const scale = 6/(6-depth)
      return {x:w*.5+fit*scale*rx,y:h*.5+fit*scale*ry*stretch,z:depth,scale}
    }
  }
  function project(point,view,w,h){return projection(view,w,h)(point)}
  function pick(points,x,y,radius){
    let closest = null, best = radius*radius
    for(const p of points){
      const d = (p.x-x)**2+(p.y-y)**2
      if(d<best || (d===best && (!closest || p.z>closest.z))){
        closest = p
        best = d
      }
    }
    return closest
  }

  function paint(ctx,graph,view,w,h,state){
    const projectPoint = projection(view,w,h)
    const {selected,hover,theme,guides,path,disconnected} = state
    const pathIds = new Set(path||disconnected||[]), near = new Set(), hot = []
    const points = [], screen = new Map()
    const small = w<500
    const focus = hover||selected
    for(const node of graph.nodes){
      if(theme && node.theme!==theme) continue
      const point = {...projectPoint(node),node,id:node.id}
      points.push(point)
      screen.set(node.id,point)
    }
    points.sort((a,b)=>a.z-b.z)
    ctx.clearRect(0,0,w,h)
    function glow(x,y,r,color,strength){
      const g = ctx.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,color)
      g.addColorStop(1,color+'00')
      ctx.globalAlpha = strength
      ctx.fillStyle = g
      ctx.fillRect(x-r,y-r,r*2,r*2)
    }
    function circle(p,r,fill){
      ctx.beginPath()
      ctx.arc(p.x,p.y,r,0,tau)
      if(fill) ctx.fill()
      else ctx.stroke()
    }
    const centers2d = {}
    for(const [key,center] of Object.entries(centers)){
      if(theme && key!==theme) continue
      const p = centers2d[key] = projectPoint(center)
      const r = Math.min(w*.305,h*.39)*p.scale*Math.min(1.5,view.zoom)
      glow(p.x,p.y,r,colors[key],.108)
    }
    // Parallel relationships share a line. Each retains its type and source
    // direction in the inspector. Trace and hover are drawn above the network.
    ctx.lineWidth = small?.63:.79
    for(const e of graph.edges){
      if(e.guide&&!guides) continue
      const a = screen.get(e.from), b = screen.get(e.to)
      if(!a||!b) continue
      const trace = path && pathIds.has(a.id)&&pathIds.has(b.id)
      if(trace || (!pathIds.size && (a.id===focus || b.id===focus))){
        near.add(a.id)
        near.add(b.id)
        hot.push({a,b,guide:e.guide})
        continue
      }
      const same = a.node.theme===b.node.theme
      ctx.strokeStyle = e.guide?'#ffcd88':same?colors[a.node.theme]:'#afd7e9'
      ctx.globalAlpha = (pathIds.size ? .22 : 1)*(e.guide ? .44 : same ? .21 : .105)
      if(e.guide) ctx.setLineDash([4,5])
      ctx.beginPath()
      ctx.moveTo(a.x,a.y)
      ctx.lineTo(b.x,b.y)
      ctx.stroke()
      if(e.guide) ctx.setLineDash([])
    }
    function draw(p){
      if(p.x < -14 || p.x>w+14 || p.y < -14 || p.y>h+14) return
      const color = colors[p.node.theme]
      const bright = near.has(p.id)||pathIds.has(p.id)||p.id===focus||p.id===selected
      const power = Math.min(1,Math.log2(p.node.degree+1)*.18)
      const r = bright?(small?3.5:4.2):(.75+power*2.35)*p.scale*p.scale*(small?.71:1)*Math.min(1.55,Math.sqrt(view.zoom))
      if(bright || (!pathIds.size && power>.45)) glow(p.x,p.y,r*(bright?5:4),color,bright ? .62 : .23)
      ctx.globalAlpha = bright ? 1 : pathIds.size ? .28 : Math.min(1,.78+.36*p.z+power*.24)
      ctx.fillStyle = color
      circle(p,r,true)
      if(bright||power>.67){
        ctx.fillStyle = '#fffbed'
        circle(p,r*.59,true)
      }
    }
    for(const p of points) if(!near.has(p.id)&&!pathIds.has(p.id)) draw(p)
    for(const {a,b,guide} of hot){
      ctx.globalAlpha = path?1:.8
      ctx.strokeStyle = guide?'#ffc96e':'#e7fcff'
      ctx.lineWidth = path?2.3:1.25
      ctx.setLineDash(guide?[5,4]:[])
      ctx.beginPath()
      ctx.moveTo(a.x,a.y)
      ctx.lineTo(b.x,b.y)
      ctx.stroke()
    }
    ctx.setLineDash([])
    for(const p of points) if(near.has(p.id)||pathIds.has(p.id)) draw(p)
    ctx.globalAlpha = 1
    for(const id of new Set([selected,hover,...pathIds])){
      const p = screen.get(id)
      if(!p) continue
      ctx.strokeStyle = '#041a26'
      ctx.lineWidth = 3.5
      circle(p,9,false)
      ctx.strokeStyle = id===hover?'white':colors[p.node.theme]
      ctx.lineWidth = 1.8
      circle(p,9,false)
      if(id===selected){
        ctx.globalAlpha = .6
        ctx.lineWidth = .85
        circle(p,13,false)
        ctx.globalAlpha = 1
      }
    }
    // The anchored labels appear on the wide view, never over a close-up.
    if(!theme && view.zoom<=1.15 && Math.abs(Math.sin(view.yaw))<.74 &&
      Math.abs(Math.sin(view.pitch))<.54){
      const size = small?15:20
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font = 'italic '+size+'px Display, Georgia, serif'
      ctx.lineJoin = 'round'
      for(const [key,p] of Object.entries(centers2d)){
        const direction = p.y>h/2?1:-1
        const y = Math.max(15,Math.min(h-14,p.y+direction*Math.min(h*.238,w*.235)*view.zoom))
        const x = Math.max(40,Math.min(w-40,p.x))
        ctx.strokeStyle = '#071927'
        ctx.lineWidth = 5
        ctx.strokeText(names[key],x,y)
        ctx.fillStyle = colors[key]
        ctx.fillText(names[key],x,y)
      }
    }
    return points
  }
  const api = {build,project,pick,centers,colors,names,paint,camera}
  if(typeof window !== 'undefined') window.SoundMap = api
  if(typeof module !== 'undefined' && module.exports) module.exports = api
})()
