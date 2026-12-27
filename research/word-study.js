'use strict';
// The cue assignments are KAI's reading. Counting them as coordinates is a new experiment.
(function (host, build) {
  if (typeof module === 'object' && module.exports) module.exports = build()
  else host.GenesisReading = build()
})(globalThis, () => {
  'use strict'
  const cues = {
    NA:'Sacred Stillness', HA:'Living Breath', GE:'Sacred Form', OR:'Unveiling Light',
    RI:'Turning Alignment', VO:'Sounded Truth', EL:'Seal and Witness', AM:'Embodiment'
  }
  const names = Object.keys(cues)
  const verse = [
    ['vayomer','וַיֹּאמֶר','Vayomer','And he said','The narrator introduces speech. The next word names the speaker.',
      ['VO','EL'],'What makes a promise worth trusting?'],
    ['elohim','אֱלֹהִים','Elohim','God','The subject of “said” comes after the verb. Read the two words together.',
      ['NA','OR','EL'],'What might become clear if I paused before speaking?'],
    ['yehi','יְהִי','Yehi','Let there be','A jussive form of the verb “to be” expresses a command here. Compare vayehi, two words later.',
      ['RI','VO'],'What good intention am I ready to put into words?'],
    ['or-command','אוֹר','Or','Light','The first “light” belongs to the command. Select word 6 and watch what stays the same.',
      ['OR'],'Where am I asking for light today?'],
    ['vayehi','וַיְהִי','Vayehi','And there was','The narrator returns to report what happened. The verb shares its root with yehi.',
      ['EL','AM'],'Which of my words needs an action to follow it?'],
    ['or-result','אוֹר','Or','Light','The second “light” belongs to the report. Its single cue is identical to word 4. The surrounding verb gives it a different role.',
      ['OR'],'Where have I seen a prayer answered in someone’s care?']
  ].map(([id,hebrew,reading,gloss,context,order,reflection],i)=>
    ({position:i+1,id,hebrew,reading,gloss,context,order,reflection}))
  const sources = {
    text:'https://www.sefaria.org/Genesis.1.3',
    grammar:'https://classic.net.bible.org/passage.php?mode=print&passage=Gen+1%3A1-3',
    assignments:'KAI, Genesis Chapter 1 Decoded, p. 8. Devotional interpretation.',
    cueNames:'Project brief §19, The HIVE Root Language',
    model:'Modern count experiment, using the G08 encoding and G10 recovery rule'
  }
  const counts = order => names.map(c=>order.filter(k=>k===c).length)
  const match = (x,index) => index.has(x.join()) ? index.get(x.join())+1 : null
  function census(index) {
    const pairs = []
    for (const a of names) for (const b of names) {
      const x = counts([a,b])
      pairs.push({order:[a,b],counts:x,root:match(x,index)})
    }
    const distinct = new Map(pairs.map(p=>[p.counts.join(),p]))
    return {ordered:pairs.length, unique:distinct.size,
      roots:[...distinct.values()].filter(p=>p.root!==null).length, pairs}
  }
  // The four blocks have orthonormal columns. Their transposes invert the encoding.
  function decode(y) {
    return Array.from({length:4},(_,i)=>{
      const [a,b,c] = y.slice(i*3,i*3+3)
      return [(2*a-b-c)/Math.sqrt(6),(b-c)/Math.sqrt(2)]
    }).flat()
  }
  const difference = (a,b) => Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
  function recover(y,i) {
    const copy = y.slice()
    copy[i] = null
    const first = i-i%3
    const other = [first,first+1,first+2].filter(k=>k!==i)
    const value = -copy[other[0]]-copy[other[1]]
    const received = copy.slice()
    copy[i] = value
    return {channel:i+1,received,from:other.map(k=>k+1),value,reconstructed:decode(copy)}
  }
  function study(word,reverse,channel,encode,index) {
    const order = reverse ? word.order.slice().reverse() : word.order.slice()
    const x = counts(order), y = encode(x), original = encode(counts(word.order))
    const lost = channel ?? y.findIndex(v=>Math.abs(v)>.00001)
    const recovery = recover(y,lost)
    return {word,order,counts:x,root:match(x,index),sumOfSquares:x.reduce((s,v)=>s+v*v,0),
      channels:y,slots:order.map(c=>encode(counts([c]))),recovery,
      channelError:Math.abs(recovery.value-y[lost]),countError:difference(recovery.reconstructed,x),
      changeFromWrittenOrder:difference(original,y)}
  }
  // One period per plotted trace. Playback uses 108 periods/s for two seconds.
  function tone(vector) {
    const scale = Math.max(1,vector.reduce((s,v)=>s+Math.abs(v),0))
    const active = vector.flatMap((v,i)=>v ? [[v/scale,i+1]] : [])
    return theta=>active.reduce((s,[a,n])=>s+a*Math.sin(n*theta),0)
  }
  function sequence(slots) {
    const sounds = slots.map(tone)
    return theta=>{
      const time = theta/(2*Math.PI*108)
      const length = 2/slots.length
      const slot = Math.floor(time/length)
      if (!sounds[slot]) return 0
      const local = time-slot*length
      return sounds[slot](2*Math.PI*108*local)*Math.min(1,local/.025,(length-local)/.025)
    }
  }
  return {cues,names,verse,sources,counts,census,decode,recover,study,tone,sequence}
})

function initWordStudy(R,{encode,index,hear,hush,save,openRoot,compareVoice}) {
  const el = id=>document.getElementById(id)
  const show = (id,value)=>{ el(id).textContent = value }
  const scan = R.census(index)
  const query = new URLSearchParams(location.search).get('word')
  const direct = R.verse.find(w=>w.id===query)
  let word = direct || R.verse[2], reverse = false, data
  const order = list=>list.join(' → ')
  const fmt = v=>Math.abs(v)<1e-10 ? '0' : v.toFixed(3).replace('-','−')
  const err = v=>v===0 ? '0' : v.toExponential(2)
  const buttons = R.verse.map(w=>{
    const button = document.createElement('button')
    button.type = 'button'
    button.innerHTML = '<small>'+w.position+'</small><bdi lang="he" dir="rtl">'+w.hebrew+'</bdi><span dir="ltr">'+w.reading+'</span>'
    button.onclick = ()=>select(w)
    el('ws-words').append(button)
    return button
  })
  const bars = Array.from({length:12},(_,i)=>{
    const button = document.createElement('button')
    button.type = 'button'
    button.innerHTML = '<span>H'+(i+1)+'</span><i></i><span></span>'
    button.onclick = ()=>measure(i)
    el('ws-channels').append(button)
    return button
  })
  function measure(i) {
    data = R.study(word,reverse,i,encode,index)
    const r = data.recovery
    bars.forEach((button,k)=>{
      const v = data.channels[k], active = k+1===r.channel
      button.setAttribute('aria-pressed',String(active))
      button.setAttribute('aria-label','Erase H'+(k+1)+', '+(k+1)*108+' Hz, coefficient '+fmt(v))
      button.lastChild.textContent = active ? '?' : fmt(v)
      const line = button.querySelector('i')
      line.style.setProperty('--amount',(active ? 0 : Math.abs(v)*40)+'%')
      line.classList.toggle('negative',v<0)
    })
    show('ws-equation','H'+r.channel+' = −H'+r.from[0]+' − H'+r.from[1]+' = '+fmt(r.value))
    show('ws-check','Recovered H'+r.channel+' at '+r.channel*108+' Hz. Original coefficient '+fmt(data.channels[r.channel-1])+
      '. Maximum error across the eight counts is '+err(data.countError)+'.')
    show('ws-notice','')
  }
  function trace(name,vector) {
    const box = document.createElement('div')
    const signal = R.tone(vector)
    const points = Array.from({length:241},(_,j)=>j+','+(28-26*signal(Math.PI*j/120)).toFixed(2))
    box.innerHTML = '<strong>'+name+'</strong><svg aria-hidden="true" viewBox="0 0 240 56" preserveAspectRatio="none"><path d="M0 28H240"/><polyline points="'+points.join(' ')+'"/></svg>'
    return box
  }
  function stop() {
    if (!el('ws-stop').disabled) hush()
  }
  function select(next,flip=false) {
    stop()
    word = next
    reverse = flip
    el('sc-phrase').value = Math.floor((word.position-1)/2)
    el('sc-phrase').onchange()
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===word.position-1)))
    show('ws-title',word.position+' · '+word.reading+' — '+word.gloss)
    show('ws-context',word.context)
    show('ws-reflection',word.reflection)
    show('ws-cues',order(word.order.map(c=>c+' · '+R.cues[c])))
    el('ws-link').href = '?word='+word.id+'#scripture'
    el('ws-voice').hidden = ![3,4,6].includes(word.position)
    show('ws-voice','Compare readings of '+word.reading.toLowerCase())
    el('ws-reverse').hidden = word.order.length<2
    el('ws-sequence').hidden = word.order.length<2
    el('ws-reverse').setAttribute('aria-pressed',String(reverse))
    show('ws-reverse',reverse?'Restore cue order':'Reverse cues')
    measure(data?.word===word ? data.recovery.channel-1 : null)
    show('ws-playback','')
    const {slots,channels,counts,root,sumOfSquares,changeFromWrittenOrder} = data
    const single = slots.length===1
    show('ws-combined',single?'Hear cue':'Hear together')
    el('ws-steps').hidden = single
    el('ws-steps').replaceChildren(...slots.map((s,i)=>trace(data.order[i],s)))
    el('ws-mix').replaceChildren(trace(single?data.order[0]:'Together',channels))
    show('ws-loss',single ? 'Words 4 and 6 give exactly the same sound here. Can you tell which one you heard without the verb?' :
      (reverse ? 'Reversed trial · '+order(data.order)+'. The timing changed. Maximum change in the twelve coefficients is '+err(changeFromWrittenOrder)+'.' :
       'Try reversing the cues. Listen in order, then together. Which version remembers what came first?'))
    el('ws-counts').replaceChildren(...R.names.map((c,i)=>{
      const item = document.createElement('div')
      item.innerHTML = c+'<strong>'+counts[i]+'</strong>'
      item.classList.toggle('used',!!counts[i])
      return item
    }))
    show('ws-root-result','Squared length '+sumOfSquares+' · '+(root ?
      'These eight counts match E8 root '+root+'. Every pair of different cues gives a root under this rule.' :
      'No matching E8 root. Every root has squared length 2. We can still encode and recover these counts.'))
    el('ws-root').hidden = !root
    show('ws-root','Inspect root '+root)
  }
  function play(ordered) {
    const label = ordered ? order(data.order) : 'Combined counts'
    hear(ordered ? R.sequence(data.slots) : R.tone(data.channels),108,false,status=>{
      el('ws-stop').disabled = status!=='Playing'
      show('ws-playback',label+' · '+status)
    })
  }
  show('ws-census',scan.ordered+' ordered pairs give '+scan.unique+' distinct count vectors. '+
    scan.roots+' match E8 roots. The '+(scan.unique-scan.roots)+' repeated pairs each put 2 in one slot, giving squared length 4.')
  el('ws-key').replaceChildren(...R.names.map(c=>{
    const row = document.createElement('div')
    row.innerHTML = '<strong>'+c+'</strong> · '+R.cues[c]
    return row
  }))
  el('sc-phrase').addEventListener('change',()=>select(R.verse[2*Number(el('sc-phrase').value)]))
  el('ws-reverse').onclick = ()=>select(word,!reverse)
  el('ws-sequence').onclick = ()=>play(true)
  el('ws-combined').onclick = ()=>play(false)
  el('ws-stop').onclick = stop
  el('ws-root').onclick = ()=>{ stop(); openRoot(data.root-1) }
  el('ws-voice').onclick = ()=>{ stop(); compareVoice(word.id==='yehi' ? 0 : 1) }
  el('ws-save').onclick = ()=>{
    save('word-'+word.id,{passage:'Genesis 1:3',sources:R.sources,cues:R.cues,coordinateOrder:R.names,
      baseHz:108,rule:'Count each cue, encode each coordinate pair as a zero-sum triple. Slots keep the temporal order.',
      example:data,pairCensus:scan})
    show('ws-notice','JSON download requested with all pairs and the current trial.')
  }
  el('ws-note').onclick = ()=>{
    const journal = el('journal')
    const lines = ['Genesis 1:3 · word '+word.position+' · '+word.hebrew+' · '+word.reading+' · '+word.gloss,
      'Devotional cues · '+order(word.order),
      'Count experiment · '+order(data.order)+' · ['+data.counts.join(', ')+'] · '+(data.root?'root '+data.root:'no E8 root'),
      el('ws-equation').textContent+' · maximum count error '+err(data.countError),word.reflection]
    journal.value += (journal.value?'\n\n':'')+lines.join('\n')
    journal.dispatchEvent(new Event('input'))
    show('ws-notice','Added to your journal. Open it and choose Save locally to keep the note.')
    el('ws-open').hidden = false
  }
  el('ws-open').onclick = ()=>el('pw-open-journal').click()
  select(word)
  if (direct && location.hash==='#scripture') {
    window.addEventListener('load',()=>requestAnimationFrame(()=>{
      if (location.hash!=='#scripture' || word!==direct) return
      el('word-study').scrollIntoView()
      buttons[word.position-1].focus({preventScroll:true})
    }),{once:true})
  }
}
