'use strict'
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const {pathToFileURL} = require('node:url')
const {execFileSync} = require('node:child_process')
const assert = require('node:assert/strict')

module.exports = async function testAtlasFile(browser) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'atlas-'))
  const destination = path.join(directory, 'Atlas file.html')
  const context = await browser.newContext({viewport:{width:390, height:844}, offline:true})
  try {
    execFileSync('python3',['tools/atlas_file.py',destination],{stdio:'inherit'})
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    const errors = [], requests = []
    page.on('pageerror', e=>errors.push(e.message))
    page.on('request', r=>{if(/^https?:/.test(r.url()))requests.push(r.url())})
    await page.goto(pathToFileURL(destination).href)
    await page.waitForSelector('#query')
    assert.equal(await page.locator('#total').innerText(),'900 records')
    await page.locator('#query').fill('ast-earth')
    await page.locator('.hit[data-id="AST-Earth"]').click()
    await page.waitForSelector('#record h2')
    assert.equal(await page.locator('#record .id').innerText(),'AST-Earth')
    assert.equal(await page.locator('#copy').isVisible(),false)
    await page.locator('#tab-lab').click()
    await page.locator('[data-pilot="5"]').click()
    assert.match(await page.locator('#readouts').innerText(),/240 \/ 240/)
    await page.locator('[data-view="sampling"]').click()
    await page.locator('#samples').selectOption('24')
    assert.match(await page.locator('#why').innerText(),/twelfth sine/)
    await page.locator('#tab-guide').click()
    await page.waitForSelector('.cards')
    assert.equal(await page.locator('.cards article').count(),20)
    const pending = page.waitForEvent('download')
    await page.locator('#download').click()
    const file = await pending
    assert.deepEqual(fs.readFileSync(await file.path()),fs.readFileSync('sounds-to-matter.json'))
    assert.deepEqual(errors,[])
    assert.deepEqual(requests,[])
    console.log('PASS single-file phone edition offline, zero HTTP requests and byte-identical JSON download')
  } finally {
    await context.close()
    fs.rmSync(directory,{recursive:true,force:true})
  }
}
