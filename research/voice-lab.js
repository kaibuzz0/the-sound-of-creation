'use strict'
// Bind to the existing library, audio player and journal. Files stay in memory.
function initVoiceLab(V, {words, selected, hear, hush, save}) {
  const el = id => document.getElementById(id)
  const show = (id, value) => { el(id).textContent = value }
  const sides = ['a','b']
  const clips = [null, null], generation = [0,0]
  const basis = el('vc-base'), solo = el('vc-solo')
  let kind, channel = 3, playing = false, pinned = null
  const hz = value => Number.isFinite(value) ? value.toFixed(1)+' Hz' : 'no pitch'
  const percent = value => value > 0 && value < .0005 ? '<0.1%' : (100*value).toFixed(1)+'%'
  const pitchOffset = (hz,median) => 12*Math.log2(hz/median)
  const prompt = side => words[el('vc-word-'+side).value]
  const caption = side => {
    const entry = prompt(side)
    show('vc-gloss-'+side,entry ? entry[1]+' · '+entry[2] : '')
  }
  function stopSound() {
    if (playing) hush()
  }
  function clearNotice() {
    show('vc-export-status','')
    show('vc-playback','')
  }
  const guidance = {
    pair:'A starts at 108 Hz and B at 144 Hz. Both contain H1, H3, H5 and H8 in the same proportions. Compare H3, then change the reference to 108 Hz and look at H4.',
    missing:'B has no fifth harmonic. Listen to each rebuilt sound, then select H5 alone. Try changing the reference before deciding whether a component is missing.',
    contour:'Both pitches rise and fall. Move the frame sliders, then compare the two curves in semitones below.',
    files:'Pick a frame in each clip where the vowel sounds steady. Try following the pitch first, then compare both recordings against a fixed reference.',
    empty:'Choose a synthetic control above or open two recordings from your device.'
  }
  const sources = {
    pair:'Synthetic · matching proportions', missing:'Synthetic · H5 removed in B',
    contour:'Synthetic · changing pitch', files:'Local recordings', empty:'No clips'
  }
  function setKind(id) {
    if (id==='empty' || (id==='files')!==(kind==='files')) pinned = null
    kind = id
    show('vc-source',sources[id])
    show('vc-guide',guidance[id])
    for (const [button,name] of [['voice-reset','pair'],['vc-missing','missing'],['vc-contour','contour']]) {
      el(button).setAttribute('aria-pressed',String(id===name))
    }
  }

  // Each channel is a real button with the two numeric readings in its accessible name.
  const bars = Array.from({length:12},(_,i) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.innerHTML = '<span><i></i><i></i></span>H'+(i+1)
    button.onclick = () => { channel = i+1; compare() }
    el('vc-bars').append(button)
    return button
  })
  function analyze(k) {
    const clip = clips[k]
    if (!clip) return
    const slider = el('vc-frame-'+sides[k])
    const index = +slider.value
    const base = basis.value === 'follow' ? clip.pitches[index] : +basis.value
    const fit = V.fit(V.frame(clip.samples,index),base)
    clip.current = {index, centerSeconds:V.time(index), pitchHz:clip.pitches[index], fit}
    slider.setAttribute('aria-valuetext',V.time(index).toFixed(4)+' seconds, '+hz(clip.pitches[index]))
  }
  function install(k, samples, pitches) {
    const slider = el('vc-frame-'+sides[k])
    const middle = Math.floor(pitches.length/2)
    let best = -1
    pitches.forEach((v,i) => {
      if (v !== null && (best < 0 || Math.abs(i-middle) < Math.abs(best-middle))) best = i
    })
    const accepted = pitches.filter(Number.isFinite)
    clips[k] = {samples, pitches, median:V.median(pitches), count:accepted.length,
      range:accepted.length ? hz(Math.min(...accepted))+' – '+hz(Math.max(...accepted)) : 'unavailable'}
    slider.max = pitches.length-1
    slider.value = best < 0 ? middle : best
    slider.disabled = pitches.length < 2
    analyze(k)
  }
  function clearSide(k, clearInput) {
    generation[k]++
    clips[k] = null
    const side = sides[k], slider = el('vc-frame-'+side)
    slider.disabled = true
    slider.max = 0
    slider.value = 0
    slider.removeAttribute('aria-valuetext')
    if (clearInput) el('voice-'+side).value = ''
    show('vc-status-'+side,'No recording')
  }
  function reset(id) {
    stopSound()
    setKind(id)
    basis.value = 'follow'
    channel = id === 'missing' ? 5 : 3
    solo.value = 'all'
    sides.forEach((side,k) => {
      clearSide(k,true)
      if (id === 'empty') {
        el('vc-word-'+side).value = ''
        caption(side)
        return
      }
      const samples = V.example(id,k)
      const pitches = Array.from({length:V.frameCount(samples)},(_,i) => V.pitch(V.frame(samples,i)))
      install(k,samples,pitches)
      show('vc-status-'+side,'Synthetic example · no speech')
    })
    draw()
  }
  async function load(file,k) {
    if (!file) return
    const side = sides[k], status = message => show('vc-status-'+side,message)
    if (kind !== 'files') clearSide(1-k,true)
    clearSide(k,false)
    setKind('files')
    draw()
    const ticket = generation[k]
    if (file.size > 12000000) { status('File exceeds 12 MB. Choose a shorter clip.'); return }
    status('Analyzing locally…')
    try {
      // Use the browser's resampler. Do not open a microphone or an audio output.
      const bytes = await file.arrayBuffer()
      if (generation[k] !== ticket) return
      const decoder = new OfflineAudioContext(1,1,V.rate)
      const decoded = await decoder.decodeAudioData(bytes)
      if (generation[k] !== ticket) return
      if (decoded.sampleRate !== V.rate) throw Error('Sample rate unavailable')
      const samples = decoded.getChannelData(0).slice(0,V.limit)
      const count = V.frameCount(samples), pitches = []
      if (!count) { status('Clip shorter than 50 ms. Choose a longer recording.'); return }
      for (let i = 0; i < count; i++) {
        if (i && i % 40 === 0) await new Promise(resolve=>setTimeout(resolve,0))
        if (generation[k] !== ticket) return
        pitches.push(V.pitch(V.frame(samples,i)))
      }
      install(k,samples,pitches)
      status('Analysis complete · '+(samples.length/V.rate).toFixed(2)+' s'+
        (decoded.length > V.limit ? ' · trimmed to 15 s' : '')+
        (clips[k].count ? '' : ' · no reliable pitch'))
      draw()
    } catch {
      if (generation[k] === ticket) status('Cannot decode this clip. Try a short PCM WAV file.')
    }
  }

  // Only measurements survive pinning. Recompute both distances against the same current A.
  function profile(k) {
    const c = clips[k]?.current
    if (basis.value!=='follow' || !c?.fit || !c.pitchHz) return null
    const unit = V.profile(c.fit)
    if (!unit) return null
    return {source:kind,prompt:kind==='files'?prompt(sides[k])?.[0] ?? null:null,
      centerSeconds:c.centerSeconds,pitchHz:c.pitchHz,error:c.fit.error,unit}
  }
  function trial() {
    const reference = profile(0), current = profile(1)
    return {method:'Euclidean distance between unit-length H1–H12 amplitude vectors at each estimated pitch',
      reference,pinned,current,
      pinnedDistance:V.distance(reference?.unit,pinned?.unit),
      currentDistance:V.distance(reference?.unit,current?.unit)}
  }
  function repeat() {
    const {reference,current,pinnedDistance,currentDistance} = trial()
    el('vc-pin').disabled = !current
    el('vc-drop').disabled = !pinned
    show('vc-pin',pinned?'Replace pinned B':'Pin B')
    for (const [id,frame,distance] of [['prior',pinned,pinnedDistance],['now',current,currentDistance]]) {
      show('vc-'+id,distance===null?'—':distance.toFixed(4))
      show('vc-'+id+'-info',frame ? [frame.prompt || sources[frame.source],hz(frame.pitchHz),
        frame.centerSeconds.toFixed(4)+' s','fit error '+percent(frame.error)].join(' · ') :
        id==='prior'?'No measurement pinned':'No pitch profile')
    }
    show('vc-dist-hint',basis.value!=='follow' ? 'Switch to Follow each pitch to compare proportions.' :
      !reference ? 'Choose a steady voiced frame for A.' :
      !current ? 'Choose a steady voiced frame for B.' :
      !pinned ? 'Pin B to compare another reading against the same A.' :
      'Reference A · '+hz(reference.pitchHz)+' at '+reference.centerSeconds.toFixed(4)+' s. Moving A updates both distances.')
  }
  el('vc-pin').onclick = ()=>{ pinned = profile(1); repeat(); show('vc-export-status','') }
  el('vc-drop').onclick = ()=>{ pinned = null; repeat(); show('vc-export-status','') }

  function compare() {
    repeat()
    stopSound()
    clearNotice()
    const models = clips.map(clip => clip?.current.fit)
    const scale = Math.max(0,...models.flatMap(m => m ? m.bins.map(b=>b.amplitude) : []))
    const summary = []
    sides.forEach((side,k) => {
      const c = clips[k]?.current, fit = c?.fit, bin = fit?.bins[channel-1]
      const time = c ? c.centerSeconds.toFixed(4)+' s' : ''
      show('vc-hz-'+side, c ? hz(c.pitchHz) : 'No clip')
      show('vc-read-'+side,c ? time+' · '+(fit ? 'error '+percent(fit.error) :
        basis.value==='follow' && !c.pitchHz ? 'try another frame or a fixed reference' : 'too quiet') : 'Waiting for audio')
      if (c) summary.push(side.toUpperCase()+' · '+(bin ?
        hz(bin.hz)+' at amplitude '+bin.amplitude.toFixed(4) : 'no fit'))
      el('vc-play-'+side).disabled = !fit || (solo.value==='one' ?
        bin.amplitude : Math.max(...fit.bins.map(b=>b.amplitude))) < .0001
    })
    bars.forEach((button,i) => {
      const names = ['H'+(i+1)]
      models.forEach((m,k) => {
        const b = m?.bins[i]
        button.querySelectorAll('i')[k].style.height = (scale && b ? 100*b.amplitude/scale : 0)+'%'
        names.push((k?'B ':'A ')+(b ? hz(b.hz)+', amplitude '+b.amplitude.toFixed(4) : 'unavailable'))
      })
      button.setAttribute('aria-label',names.join('. '))
      button.setAttribute('aria-pressed',String(channel===i+1))
      button.title = names.join(' · ')
    })
    const detail = el('vc-inspect')
    detail.replaceChildren()
    if (summary.length) {
      const label = document.createElement('strong')
      label.textContent = 'H'+channel
      detail.append(label)
      for (const text of summary) {
        const row = document.createElement('span')
        row.textContent = text
        detail.append(row)
      }
    } else detail.textContent = 'No frames selected.'
    el('vc-switch').hidden = kind !== 'pair'
    show('vc-switch',basis.value==='108' && channel===4 ? 'Follow H3 again' : 'Find 432 Hz on the 108 Hz grid')
    show('vc-change',kind==='pair' && basis.value==='108' && channel===4 && models[1] ?
      'B still has a component near 432 Hz. Now it falls at H4. The fixed grid misses much of B, with '+percent(models[1].error)+' relative error.' : '')
    show('vc-scale',(scale ? 'Full height = '+scale.toFixed(4)+' digital amplitude. ' : 'No measurable components. ')+
      (basis.value==='follow' ? 'Each frame uses its own estimated pitch.' : 'Both use multiples of '+basis.value+' Hz. Read the errors above.'))
    if (solo.value === 'one' && models.some(m=>m && m.bins[channel-1].amplitude < .0001)) {
      show('vc-playback','Selected components below 0.0001 amplitude are silent. Their play buttons are disabled.')
    }
    for (const id of ['vc-export','vc-json','vc-journal']) el(id).disabled = !clips.some(Boolean)
  }

  function plot() {
    const canvas = el('voice-chart')
    const width = canvas.clientWidth
    if (!width) return
    // Keep axes in readable CSS pixels when a chapter changes columns or becomes visible.
    const height = Math.max(214, Math.round(width*.37))
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const left = 40, right = width-16, top = 30, bottom = height-39
    canvas.width = Math.round(width*ratio)
    canvas.height = Math.round(height*ratio)
    const g = canvas.getContext('2d')
    g.scale(ratio,ratio)
    const rel = el('voice-mode').value === 'relative', norm = el('vc-axis').value === 'normalized'
    const end = Math.max(.05,...clips.map(c=>c ? c.samples.length/V.rate : 0))
    const lo = rel ? -32 : 70, hi = rel ? 32 : 400
    const y = v => top+(hi-v)/(hi-lo)*(bottom-top)
    g.font = (width<460 ? '13px' : '16px')+' monospace'
    g.fillStyle = '#bbd6d9'
    for (const v of rel ? [-32,-16,0,16,32] : [70,150,230,310,400]) {
      g.fillText(v,5,y(v)+4)
      g.fillStyle = '#294c56';g.fillRect(left,y(v),right-left,1);g.fillStyle = '#bbd6d9'
    }
    g.fillText(rel ? 'semitones' : 'Hz',left,18)
    g.fillText('0',left,height-12)
    const axis = width<410 ? (norm?'duration':'seconds') : (norm?'normalized duration':'elapsed seconds')
    g.textAlign = 'center'
    g.fillText(axis,(left+right)/2-10,height-12)
    g.textAlign = 'right'
    g.fillText(norm ? '100%' : end.toFixed(3),right,height-12)
    g.textAlign = 'left'
    clips.forEach((clip,k)=>{
      if (!clip?.count) return
      const {pitches,median,current} = clip
      const x = i => left+(right-left)*(norm ? (pitches.length>1 ? i/(pitches.length-1) : .5) : V.time(i)/end)
      const value = v => y(rel ? pitchOffset(v,median) : v)
      g.strokeStyle = g.fillStyle = k ? '#ebc384' : '#80dac7'
      g.setLineDash(k ? [8,5] : []);g.lineWidth = width<460 ? 2 : 3;g.beginPath()
      pitches.forEach((v,i)=>{
        if (v === null) return
        if (pitches[i-1] == null) {
          g.moveTo(x(i),value(v))
          if (pitches[i+1] == null) g.fillRect(x(i)-2,value(v)-2,4,4)
        } else g.lineTo(x(i),value(v))
      })
      g.stroke();g.setLineDash([])
      if (current.pitchHz) {
        g.beginPath();g.arc(x(current.index),value(current.pitchHz),k?4:8,0,2*Math.PI)
        if (k) g.fill()
        else g.stroke()
      }
    })
    const description = clips.map((clip,i) => (i?'B':'A')+' · '+(clip ?
      hz(clip.median)+' median · '+clip.count+'/'+clip.pitches.length+' frames accepted' : 'no clip')).join('\n')
    show('voice-info',description)
    canvas.setAttribute('aria-label','Pitch by '+(norm?'normalized duration':'time')+' in '+(rel?'semitones':'Hz')+'. '+description)
  }
  function draw() {
    compare()
    plot()
    el('vc-stats').replaceChildren(...clips.map((c,k)=>{
      const box = document.createElement('div')
      box.className = 'vc-sample'
      box.textContent = (k?'B':'A')+(c ? ' · Range '+c.range+' · '+percent(c.count/c.pitches.length)+' accepted' : ' · No clip')
      return box
    }))
  }

  function play(k) {
    const model = clips[k]?.current.fit
    if (!model) return
    const n = solo.value === 'one' ? channel : 0
    const divisor = Math.max(1,model.bins.reduce((sum,b)=>sum+(!n||n===b.n?b.amplitude:0),0))
    const label = (k?'B':'A')+(n ? ' · H'+n : ' · rebuilt frame')
    hear(theta=>V.synth(model,theta/(2*Math.PI*model.base),n)/divisor,model.base,false,status=>{
      playing = status === 'Playing'
      el('vc-stop').disabled = !playing
      show('vc-playback',label+' · '+status)
    })
  }
  function report() {
    return {method:'Genesis voice comparison v1', comparison:trial(), source:kind, sampleRate:V.rate, samplesPerFrame:V.size,
      hop:V.hop, reference:basis.value, channel, phaseOrigin:'first sample of frame',
      error:'residual RMS / mean-centered input RMS',
      clips:clips.map((c,k)=>c && ({sample:k?'B':'A',prompt:kind==='files' ? prompt(sides[k])?.[0] ?? null : null,
        frames:c.pitches.length,accepted:c.count,medianHz:c.median,...c.current}))}
  }
  el('vc-json').onclick = () => {
    save('voice-frames',report())
    show('vc-export-status','JSON download requested. Audio and filenames omitted.')
  }
  el('vc-export').onclick = () => {
    const lines = ['sample,frame,time_seconds,pitch_hz,relative_semitones']
    clips.forEach((c,k)=>c?.pitches.forEach((v,i)=>lines.push([k?'B':'A',i,V.time(i).toFixed(4),
      v===null ? '' : v.toFixed(6),v===null ? '' : pitchOffset(v,c.median).toFixed(6)].join(','))))
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv'}))
    link.download = 'genesis-voice-pitch.csv'
    link.click()
    setTimeout(()=>URL.revokeObjectURL(link.href),1500)
    show('vc-export-status','CSV download requested. Audio and filenames omitted.')
  }
  el('vc-journal').onclick = () => {
    const j = el('journal')
    const lines = ['Voice study · '+sources[kind]+' · '+basis.selectedOptions[0].textContent]
    for (const c of report().clips) if (c) {
      const b = c.fit?.bins[channel-1]
      lines.push([c.sample,c.prompt,c.centerSeconds.toFixed(4)+' s','Pitch '+hz(c.pitchHz),
        b ? 'H'+channel+' at '+hz(b.hz)+' · amplitude '+b.amplitude.toFixed(4)+' · error '+percent(c.fit.error) : 'No fit'].filter(Boolean).join(' · '))
    }
    const t = trial()
    if (t.currentDistance!==null) lines.push('A to B · amplitude distance '+t.currentDistance.toFixed(4))
    if (pinned) lines.push(['Pinned B',pinned.prompt||sources[pinned.source],pinned.centerSeconds.toFixed(4)+' s',
      hz(pinned.pitchHz),'error '+percent(pinned.error),t.pinnedDistance===null ? 'distance unavailable' :
      'distance from A '+t.pinnedDistance.toFixed(4)].join(' · '))
    j.value += (j.value?'\n\n':'')+lines.join('\n')
    j.dispatchEvent(new Event('input'))
    show('vc-export-status','Added to journal. Open it and choose Save locally to keep the entry.')
  }
  el('vc-open').onclick = () => el('pw-open-journal').click()
  sides.forEach((side,k)=>{
    el('voice-'+side).onchange = e => load(e.target.files[0],k)
    el('vc-play-'+side).onclick = () => play(k)
    el('vc-frame-'+side).oninput = () => { analyze(k); compare(); plot() }
    const picker = el('vc-word-'+side)
    picker.add(new Option('No word selected',''))
    words.forEach((w,i)=>picker.add(new Option(w[0],i)))
    picker.onchange = () => {caption(side);repeat();show('vc-export-status','')}
  })
  function fromWord(word) {
    if (!word) return
    let kept = false
    for (const side of sides) {
      if (kind==='files' && el('voice-'+side).files.length) { kept = true; continue }
      el('vc-word-'+side).value = words.indexOf(word)
      caption(side)
    }
    el('vc-inputs').open = true
    show('vc-guide',kept?'Selected '+word[0]+'. Existing files keep their labels. Choose prompts manually to relabel them.':guidance[kind])
    show('vc-export-status','')
    location.hash = 'voice-lab'
  }
  el('lib-voice').onclick = () => fromWord(selected())
  el('vc-yehi').onclick = () => fromWord(words[0])
  el('vc-switch').onclick = () => {
    const follow = basis.value==='108' && channel===4
    basis.value = follow ? 'follow' : '108'
    channel = follow ? 3 : 4
    basis.dispatchEvent(new Event('change'))
  }
  if ('ResizeObserver' in window) {
    // Observe the card rather than its canvas. Drawing changes intrinsic canvas height.
    let lastWidth = 0
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width === lastWidth) return
      lastWidth = entry.contentRect.width
      plot()
    })
    observer.observe(el('voice-chart').parentElement)
  } else {
    window.addEventListener('resize',plot)
    window.addEventListener('hashchange',plot)
  }
  el('vc-stop').disabled = true
  el('vc-stop').onclick = stopSound
  basis.onchange = () => { analyze(0); analyze(1); compare() }
  solo.onchange = compare
  el('voice-mode').onchange = el('vc-axis').onchange = plot
  el('voice-reset').onclick = () => reset('pair')
  el('vc-missing').onclick = () => reset('missing')
  el('vc-contour').onclick = () => reset('contour')
  el('vc-clear').onclick = () => reset('empty')
  reset('pair')
  return i=>fromWord(words[i])
}
