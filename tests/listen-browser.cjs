'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const base = 'http://127.0.0.1:8080/'
module.exports = async function checkEntry(browser) {
  fs.mkdirSync('voice-check',{recursive:true})
  for (const [width,height] of [[390,844],[1280,800],[360,800],[768,1024],[320,568]]) {
    const page = await browser.newPage({viewport:{width,height},hasTouch:width<1000,reducedMotion:'reduce'})
    const errors = []
    page.on('pageerror',e=>errors.push(e.message))
    page.setDefaultTimeout(6000)
    const at = s=>page.locator(s)
    const click = s=>at(s).click()
    const checkWidth = async () => {
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width)
    }
    const screenshot = name=>page.screenshot({path:'voice-check/start-'+width+'-'+name+'.png',animations:'disabled'})
    try {
      // Capture actual buffers at the output of the page's Web Audio synthesis.
      await page.addInitScript(()=>{
        window.played = []
        const start = AudioBufferSourceNode.prototype.start
        AudioBufferSourceNode.prototype.start = function(...args) {
          const samples = this.buffer.getChannelData(0)
          let peak = 0, crossings = 0
          samples.forEach((v,i)=>{
            peak = Math.max(peak,Math.abs(v))
            if (v>0 && samples[i-1]<=0) crossings++
          })
          window.played.push({peak,crossings,length:this.buffer.duration})
          return start.apply(this,args)
        }
      })
      await page.goto(base)
      await page.evaluate(()=>document.fonts.ready)
      await screenshot('home')
      await checkWidth()
      assert.equal(await at('#study-grid>section:visible').count(),0)
      assert.equal(await at('#tone-plot').isVisible(),true)
      assert.equal(await at('#front-bank').isVisible(),false)
      assert.equal(await at('#shortcuts').isVisible(),width>=1100)
      assert.equal(await page.evaluate(()=>window.played.length),0)
      const low = at('[data-harmonic="2"]')
      const box = await low.boundingBox()
      assert.ok(box.y + box.height <= height && box.height >= 44)
      const length = await page.evaluate(()=>document.documentElement.scrollHeight)
      console.log('Home',width,'height',length,'first play button',Math.round(box.y))
      assert.ok(length < 1500)
      if (width<1000) await low.tap()
      else await low.press('Enter')
      await page.waitForFunction(()=>window.played.length===1)
      assert.equal(await at('#tone-hz').innerText(),'216 Hz')
      await click('#quiet')
      assert.equal(await at('#quiet').isDisabled(),true)
      await click('[data-harmonic="4"]')
      await page.waitForFunction(()=>window.played.length===2)
      await click('.echo-row label')
      await click('[data-harmonic="3"]')
      await page.waitForFunction(()=>window.played.length===3)
      assert.match(await at('#tone-note').textContent(),/Silence/)
      await screenshot('echo')
      await click('[data-harmonic="4"]')
      await page.waitForFunction(()=>window.played.length===4)
      const played = await page.evaluate(()=>window.played)
      assert.deepEqual(played.map(t=>t.length),[2,2,2,2])
      assert.equal(played[2].peak,0)
      assert.ok(Math.abs(played[3].peak/played[1].peak-2)<1e-4)
      assert.ok(Math.abs(played[0].crossings-432)<=1 && Math.abs(played[1].crossings-864)<=1)
      await click('#quiet')
      if (width<1100) {
        await click('#browse')
        await at('#side-sheet[open]').waitFor()
        await screenshot('menu')
        await page.keyboard.press('Escape')
        assert.equal(await at('#browse').evaluate(e=>e===document.activeElement),true)
        await click('#browse')
      }
      await click('#shortcuts [href="#geometry-studio"]')
      await at('#geometry-studio').waitFor()
      assert.equal(await at('#study-grid>section:visible').count(),1)
      assert.ok(await at('#side-sheet').isHidden())
      await checkWidth()
      await page.goBack()
      await at('#listen').waitFor()
      await click('#contents summary')
      await at('#chapter-search').fill('no-match-zzz')
      assert.equal(await at('#contents nav a:visible').count(),0)
      await at('#chapter-search').fill('bible')
      await at('#chapter-search').press('Enter')
      await at('#scripture').waitFor()
      await at('#chooser select').selectOption('all')
      await at('#research').waitFor()
      assert.equal(await at('#study-grid>section:visible').count(),20)
      await at('#chooser select').selectOption('sound')
      await page.reload()
      await at('#sound').waitFor()
      assert.equal(await at('#study-grid>section:visible').count(),1)
      assert.deepEqual(errors,[])
      console.log('PASS listening, echo audio, chapter search and navigation',width)
    } finally {await page.close()}
  }
}
