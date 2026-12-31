/* Share a public route, including from the portable site or a single file.
   Never encode the local address, arbitrary query parameters or saved notes. */
(() => {
  'use strict'
  function publicLink(location, atlas) {
    const site = new URL('https://kaibuzz0.github.io/the-sound-of-creation/')
    const {hash, searchParams} = new URL(location.href)
    if (atlas) {
      site.pathname += 'explore/'
      if (/^#(?:map|record|lab|guide|archive|search)(?:\/|$)/.test(hash)) site.hash = hash
    } else {
      if (/^#[a-z][a-z0-9-]*$/.test(hash) && hash !== '#top') site.hash = hash
      const finding = searchParams.get('finding')
      const root = searchParams.get('root')
      if (site.hash === '#harmonic-mathematics' && /^G(0[1-9]|1[0-9]|2[0-2])$/.test(finding))
        site.searchParams.set('finding', finding)
      if (site.hash === '#geometry' && /^[1-9]\d{0,2}$/.test(root) && Number(root) <= 240)
        site.searchParams.set('root', root)
    }
    return site.href
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = publicLink
    return
  }

  const button = document.getElementById('share-page')
  const popup = document.createElement('dialog')
  popup.id = 'share-popup'
  popup.setAttribute('aria-labelledby', 'share-title')
  popup.setAttribute('aria-describedby', 'share-hint')
  popup.innerHTML = '<button type="button" id="share-close" aria-label="Close share dialog" autofocus>×</button>' +
    '<div class="share-label">The Sound of Creation</div>' +
    '<h2 id="share-title">Share this page</h2>' +
    '<p id="share-hint">Scan with a phone camera to open this page.</p>' +
    '<canvas id="share-qr" role="img" aria-label="QR code for the public link below"></canvas>' +
    '<input id="share-url" readonly aria-label="Public link" type="url">' +
    '<div class="share-actions"><button type="button" id="share-copy">Copy link</button>' +
    '<a id="share-save" download="Sound-of-Creation-QR.png">Save QR</a>' +
    '<button type="button" id="share-send">Send…</button></div>' +
    '<p id="share-feedback" role="status"></p>'
  document.body.append(popup)

  const find = id => popup.querySelector('#share-' + id)
  const field = find('url'), canvas = find('qr'), save = find('save')
  const say = message => { find('feedback').textContent = message }
  const atlas = !!document.getElementById('tab-map')
  // The chapter controls can change without navigating. Snapshot only the
  // active selection and let publicLink validate it, without touching history.
  function currentLink() {
    const url = new URL(location.href)
    if (atlas && document.querySelector('#lab:not([hidden]) #calibration[open]'))
      url.hash = '#lab/calibration'
    else if (atlas && url.hash === '#lab/calibration')
      url.hash = '#lab'
    if (!atlas && url.hash === '#geometry') {
      const root = document.querySelector('#geometry:not([hidden]) #root')
      url.searchParams.delete('root')
      if (root && /^\d{1,3}$/.test(root.value))
        url.searchParams.set('root', String(Number(root.value) + 1))
    }
    if (!atlas && url.hash === '#harmonic-mathematics') {
      const list = document.querySelector('#harmonic-mathematics:not([hidden]) #model-findings:not([hidden]) #finding-list')
      // An empty list with no filter may still be loading the deep link.
      if (!list || list.value || document.getElementById('finding-search').value)
        url.searchParams.set('finding', list?.value || '')
    }
    return publicLink(url, atlas)
  }
  function render() {
    field.value = currentLink()
    say('')
    find('title').textContent = atlas && /^#map(?:\/|$)/.test(location.hash) ? 'Share this map' : 'Share this page'
    try {
      const rows = window.CreationQR(field.value)
      // Four clear modules on each side, with integral pixels for the PNG.
      const scale = 12
      canvas.width = canvas.height = (rows.length + 8) * scale
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.fillStyle = '#000'
      rows.forEach((row,y) => row.forEach((dark,x) => {
        if (dark) ctx.fillRect((x+4)*scale, (y+4)*scale, scale, scale)
      }))
      save.href = canvas.toDataURL('image/png')
      canvas.hidden = save.hidden = false
      find('hint').textContent = 'Scan with a phone camera to open this page.'
    } catch {
      canvas.hidden = save.hidden = true
      save.removeAttribute('href')
      find('hint').textContent = 'QR unavailable. Copy the public link below.'
    }
    find('send').hidden = typeof navigator.share !== 'function'
  }
  button.addEventListener('click', () => {
    render()
    popup.showModal()
  })
  find('close').onclick = () => popup.close()
  popup.addEventListener('click', e => {
    if (e.target !== popup) return
    const r = popup.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) popup.close()
  })
  popup.addEventListener('keydown', e => e.stopPropagation())
  window.addEventListener('hashchange', () => { if (popup.open) popup.close() })
  field.onclick = () => field.select()
  find('copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(field.value)
      say('Link copied.')
    } catch {
      field.focus()
      field.select()
      say('Link selected. Use Copy on your device.')
    }
  }
  find('send').onclick = async () => {
    try {
      await navigator.share({title:document.title, url:field.value})
    } catch (e) {
      if (e.name !== 'AbortError') say('Use Copy link to share this page.')
    }
  }
})()
