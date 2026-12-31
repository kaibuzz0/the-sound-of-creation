'use strict'
const assert = require('node:assert/strict')
const publicBase = 'https://kaibuzz0.github.io/the-sound-of-creation/'

module.exports = async function shareSelection(browser, base = 'http://127.0.0.1:8080/') {
  const page = await browser.newPage({viewport: {width: 360, height: 640}, reducedMotion: 'reduce'})
  page.setDefaultTimeout(8000)
  const at = selector => page.locator(selector)
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {
      async writeText(text) { window.copiedLink = text }
    }})
  })
  async function share(suffix, denied = false) {
    await at('#share-page').click()
    const link = await at('#share-url').inputValue()
    if (suffix === '?root=8#geometry' || suffix === '?finding=G14#harmonic-mathematics') {
      const fs = require('node:fs')
      fs.mkdirSync('voice-check', {recursive:true})
      const data = await at('#share-save').getAttribute('href')
      const name = suffix.startsWith('?root') ? 'root' : 'finding'
      fs.writeFileSync('voice-check/share-'+name+'.png', Buffer.from(data.split(',')[1], 'base64'))
      console.log('Selection test', name, new URL(page.url()).hash, 'share', link)
    }
    assert.equal(link, publicBase + suffix)
    assert.ok(await page.evaluate(() => {
      const dialog = document.querySelector('#share-popup')
      const canvas = document.querySelector('#share-qr')
      const rows = window.CreationQR(document.querySelector('#share-url').value)
      const size = canvas.width / (rows.length + 8)
      const context = canvas.getContext('2d')
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
      const center = i => Math.floor((i + 4.5) * size)
      return dialog.scrollWidth <= dialog.clientWidth + 1 &&
        canvas.toDataURL() === document.querySelector('#share-save').href &&
        rows.every((row, y) => row.every((dark, x) =>
          (pixels[(center(y) * canvas.width + center(x)) * 4] === 0) === !!dark))
    }), 'PNG, visible QR modules and link agree without horizontal scrolling')
    await at('#share-copy').click()
    if (denied) {
      assert.match(await at('#share-feedback').textContent(), /Link selected/)
      assert.ok(await at('#share-url').evaluate(e =>
        document.activeElement === e && !e.selectionStart && e.selectionEnd === e.value.length))
    } else {
      assert.equal(await page.evaluate(() => window.copiedLink), link)
    }
    await page.keyboard.press('Escape')
    await at('#share-popup').waitFor({state:'hidden'})
    assert.ok(await at('#share-page').evaluate(e => e === document.activeElement))
    return link
  }
  async function reopen(link, selector, value) {
    const receiver = await browser.newPage()
    try {
      const {search, hash} = new URL(link)
      await receiver.goto(base + search + hash)
      await receiver.locator(selector).waitFor({state:'visible', timeout:8000})
      await receiver.waitForFunction(([q,v]) => document.querySelector(q).value === v,
        [selector, value], {timeout:8000})
    } finally { await receiver.close() }
  }
  try {
    await page.goto(base + '?root=240&finding=G18&note=private#geometry')
    assert.equal(await at('#root').inputValue(), '239')
    await at('#root').selectOption('7')
    assert.match(await at('#plane-readout').textContent(), /^Root 8 /)
    await reopen(await share('?root=8#geometry'), '#root', '7')
    await at('#plane-step').click()
    const root = Number(await at('#root').inputValue()) + 1
    assert.notEqual(root, 8)
    await share('?root=' + root + '#geometry')

    await page.goto(base + '?finding=G18&root=240&note=private#harmonic-mathematics')
    await page.waitForFunction(() => document.querySelector('#finding-list').value === 'G18')
    await at('#finding-list').selectOption('G14')
    await reopen(await share('?finding=G14#harmonic-mathematics'), '#finding-list', 'G14')
    await at('#finding-search').fill('G21')
    assert.equal(await at('#finding-list').inputValue(), 'G21')
    await share('?finding=G21#harmonic-mathematics')
    await at('.chapter-tools select').selectOption('sound')
    await page.waitForURL('**#sound')
    await share('#sound')
    await page.goBack()
    await at('#finding-list').waitFor({state:'visible'})
    await share('?finding=G21#harmonic-mathematics')

    await at('#finding-search').fill('private search with no matches')
    assert.equal(await at('#finding-list option').count(), 0)
    await share('#harmonic-mathematics')
    await at('#finding-search').fill('G14')
    await at('#tab-sequence').click()
    await page.setViewportSize({width: 640, height: 320})
    await page.evaluate(() => {
      navigator.clipboard.writeText = async () => { throw new DOMException('Denied', 'NotAllowedError') }
    })
    await share('#harmonic-mathematics', true)
    console.log('PASS share current root and finding, QR, clipboard fallback and Back')
  } finally { await page.close() }
}
