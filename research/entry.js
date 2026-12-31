/* The homepage, a chapter, a path and the full collection are separate views.
   Keep the original section nodes alive so switching views preserves edits. */
(() => {
  'use strict'
  const get = id => document.getElementById(id)
  const paths = [
    ['words', 'Scripture and language', 'Read the text and compare words in context.',
      ['scripture', 'library', 'language-nexus']],
    ['shapes', 'Geometry and transformation', 'Pick a point and follow its reflections and rotations.',
      ['geometry', 'atlas', 'command-lab', 'hex-lab', 'prediction']],
    ['signals', 'Harmonic signal and recovery', 'Mix a sound, measure it and try to recover missing information.',
      ['harmonic-mathematics', 'sound', 'phase-lab', 'audio-export', 'recovery', 'collision-lab']],
    ['practice', 'Listening and visual practice', 'Compare pitches, voices and shapes.',
      ['ear-lab', 'voice-lab', 'geometry-studio']],
    ['reflect', 'Prayer and research', 'Reflect, save notes and explore the research.',
      ['prayer', 'research', 'offline']]
  ]
  const bar = get('chooser'), picker = bar.querySelector('select'), grid = get('study-grid')
  const contents = get('contents'), search = get('chapter-search'), menu = get('shortcuts')
  const sheet = get('side-sheet'), narrow = matchMedia('(max-width: 1099px)')
  const chapters = paths.flatMap(path => path[3]).map(get)
  const status = get('bookmark-status')
  const pathButtons = paths.map(([key, title]) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = title
    button.onclick = () => go('path-' + key)
    get('path-buttons').append(button)
    return button
  })
  for (const chapter of chapters) {
    grid.append(chapter)
    picker.add(new Option(chapter.querySelector('h2').textContent, chapter.id))
  }
  picker.add(new Option('All 20 chapters', 'all'))
  picker.onchange = () => go(picker.value || 'top')
  function savedChapter() {
    try {
      const id = localStorage.getItem('genesis-bookmark')
      return chapters.find(node => node.id === id)
    } catch { return undefined }
  }
  function refreshResume() {
    get('resume').hidden = !savedChapter()
  }
  refreshResume()
  window.addEventListener('storage', refreshResume)
  window.addEventListener('pageshow', refreshResume)
  get('bookmark').onclick = () => {
    const level = bar.getBoundingClientRect().bottom + 40
    const distance = node => {
      const rect = node.getBoundingClientRect()
      return Math.max(0, rect.top - level, level - rect.bottom)
    }
    const nearest = chapters.filter(node => !node.hidden).sort((a,b) => distance(a) - distance(b))[0]
    if (!nearest) return
    try {
      localStorage.setItem('genesis-bookmark', nearest.id)
      refreshResume()
      status.textContent = 'Saved · ' + String(chapters.indexOf(nearest) + 1).padStart(2, '0')
    } catch { status.textContent = 'Storage unavailable' }
  }
  get('resume').onclick = () => {
    const saved = savedChapter()
    if (saved) go(saved.id)
    else refreshResume()
  }

  // Move one set of links between the left rail and a native modal on small screens.
  function dock() {
    if (sheet.open) sheet.close()
    ;(narrow.matches ? sheet : get('side-dock')).append(menu)
  }
  dock()
  narrow.addEventListener('change', dock)
  get('browse').onclick = () => sheet.showModal()
  get('close-side').onclick = () => sheet.close()
  sheet.addEventListener('click', event => {
    if (event.target.closest('a')) sheet.close()
    if (event.target === sheet && event.clientX > sheet.getBoundingClientRect().right) sheet.close()
  })

  const aliases = {
    scripture:'bible genesis hebrew words verse', library:'words hebrew greek dictionary',
    sound:'sound studio sounds tone pitch mix waves frequency', 'audio-export':'save sound file download recording',
    'voice-lab':'microphone pitch recording', 'phase-lab':'waves cancel echo',
    'geometry-studio':'draw shapes circles', geometry:'shape points roots geometry e8', research:'studies archive',
    prayer:'journal write notes prayers', offline:'download install'
  }
  const quick = get('quick-results')
  const links = [...contents.querySelectorAll('nav a')]
  const searchTerms = links.map(link => {
    if (quick.contains(link)) return [link.textContent, link.dataset.words].join(' ').toLowerCase()
    const id = link.hash.slice(1)
    return [link.textContent, get(id).querySelector('h2').textContent, aliases[id]].join(' ').toLowerCase()
  })
  function filter() {
    const query = search.value.toLowerCase().trim()
    let matches = 0
    links.forEach((link, i) => {
      link.hidden = (!query && quick.contains(link)) || !searchTerms[i].includes(query)
      if (!link.hidden) matches++
    })
    quick.hidden = !quick.querySelector('a:not([hidden])')
    get('chapter-matches').textContent = !query ? '' : matches ? matches + ' found' : 'No matches. Try another word.'
  }
  filter()
  search.oninput = filter
  document.addEventListener('focusin', event => {
    if (contents.open && !contents.contains(event.target)) contents.open = false
  })
  search.onkeydown = event => {
    if (event.key !== 'Enter' || event.isComposing) return
    event.preventDefault()
    const result = links.find(a => !a.hidden)
    if (result) { contents.open = false; result.click() }
  }
  contents.ontoggle = () => {
    if (!contents.open) { search.value = ''; filter() }
  }
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && contents.open) {
      event.preventDefault()
      contents.open = false
      contents.querySelector('summary').focus()
    }
  })
  function go(id) {
    if (location.hash === '#' + id) render()
    else location.hash = id
  }
  function render(initial = false) {
    const fragment = location.hash.slice(1)
    const legacy = { 'front-bank':'tones', 'word-study':'scripture', 'study-grid':'all' }
    const id = Object.hasOwn(legacy,fragment) ? legacy[fragment] : fragment
    const single = chapters.find(node => node.id === id)
    const group = paths.find(path => 'path-' + path[0] === id)
    const all = id === 'all'
    const study = !!(single || group || all)
    const home = !study && !['paths', 'tones', 'dots'].includes(id)
    if (!initial) currentStop?.()
    if (sheet.open) sheet.close()
    contents.open = false
    status.textContent = ''
    get('start').hidden = !home
    get('dots').hidden = id !== 'dots'
    get('tones').hidden = id !== 'tones'
    get('paths').hidden = !(group || all || id === 'paths')
    get('bookmark').hidden = !study
    picker.value = single ? id : all ? 'all' : ''
    grid.hidden = !study
    grid.classList.toggle('single', !!single)
    grid.classList.toggle('guided', !!group)
    document.body.classList.toggle('studying', !!single)
    for (const node of chapters) {
      const step = group ? group[3].indexOf(node.id) : -1
      node.hidden = !all && node !== single && step < 0
      if (step >= 0) node.dataset.step = String(step + 1)
      else delete node.dataset.step
    }
    get('path-description').textContent = group ? group[2] : ''
    pathButtons.forEach((button,i) => button.setAttribute('aria-pressed', String(paths[i] === group)))
    for (const a of menu.querySelectorAll('a')) {
      if (a.getAttribute('href') === '#' + (home ? 'top' : group ? 'paths' : id))
        a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
    }
    if (id === 'chooser') { picker.focus(); return }
    if (home && !id && initial) return
    if (fragment === 'word-study') {
      const word = get(fragment)
      word.tabIndex = -1
      word.scrollIntoView({block:'start'})
      word.focus({preventScroll:true})
      return
    }
    const panel = home ? get('top') : single || (study ? grid : get(id))
    const heading = home ? get('start').querySelector('h1')
      : (group ? get(group[3][0]) : panel).querySelector('h2')
    // Focused pages start below the masthead. Keep the top menu fully visible.
    if (single || !study) window.scrollTo(0,0)
    else panel.scrollIntoView({block:'start'})
    if (heading) {
      heading.tabIndex = -1
      heading.focus({preventScroll:true})
    }
  }
  window.addEventListener('hashchange', () => render())
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]')
    if (link?.classList.contains('skip')) {
      event.preventDefault()
      picker.focus()
      return
    }
    if (!contents.contains(event.target) || link) contents.open = false
    if (link && link.hash === location.hash && !event.ctrlKey && !event.metaKey) {
      event.preventDefault()
      render()
    }
    if (event.target.closest('#atlas-sound')) go('sound')
  })
  render(true)
})()
