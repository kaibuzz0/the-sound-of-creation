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
          // A cosine starts positive. Fading up from a zero sample then
          // creates an extra sign crossing. Check actual samples instead.
          const rate=this.buffer.sampleRate
          const matches=[]
          for (const [kind,hz,gain] of [['cos',216,2*Math.SQRT2],['cos',432,2*Math.SQRT2],
            ['sin',216,1],['sin',432,1],['sin',324,1],['sin',324,0],['sin',432,2]]) {
            let error=0
            for(let i=0;i<samples.length;i++){
              const env=Math.min(1,i/(.035*rate),(samples.length-i-1)/(.06*rate))
              const expected=.045*gain*Math[kind](2*Math.PI*hz*i/rate)*env
              error=Math.max(error,Math.abs(samples[i]-expected))
              if (error>1e-7) break
            }
            if (error<=1e-7) matches.push(kind+hz+'x'+gain.toFixed(3))
          }
          window.played.push({peak,crossings,length:this.buffer.duration,matches})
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
      assert.ok(await at('#resume').isHidden(), 'No resume until a bookmark exists')
      if (width<1100) assert.ok(await at('#browse').evaluate(b=>parseFloat(getComputedStyle(b).fontSize)>0))
      await click('.dot-entry')
      await at('#dots').waitFor()
      await checkWidth()
      await at('#dot-pair button').first().press('Enter')
      await page.waitForFunction(()=>window.played.length===5)
      await click('#dot-pair button:last-child')
      await page.waitForFunction(()=>window.played.length===6)
      assert.match(await at('#dot-note').innerText(),/432 Hz.*Same spot/)
      await screenshot('points')
      await click('#same-wave')
      await click('#dot-pair button:first-child')
      await page.waitForFunction(()=>window.played.length===7)
      await click('#dot-pair button:last-child')
      await page.waitForFunction(()=>window.played.length===8)
      assert.match(await at('#dot-note').innerText(),/Different spots. Same sound/)
      assert.deepEqual(await page.evaluate(()=>window.played.slice(4).map(p=>p.matches)),
        [['cos216x2.828'],['cos432x2.828'],['cos216x2.828'],['cos216x2.828']])
      await click('#dot-stop')
      await page.goBack()
      await at('#listen').waitFor()
      if (width===390) {
        // Run the whole walk-through, starting with echo on. Restore the
        // visitor's settings, then prove a manual Stop cancels future steps.
        await click('#show-demo')
        await page.waitForFunction(()=>window.played.length===12, null, {timeout:15000})
        await screenshot('cancel')
        await page.waitForFunction(()=>!document.querySelector('#show-demo').hasAttribute('data-running'))
        const demo=await page.evaluate(()=>window.played.slice(8))
        assert.deepEqual(demo.map(p=>p.matches),[['sin216x1.000'],['sin432x1.000'],
          ['sin324x1.000'],['sin324x0.000'],['sin432x2.000']])
        assert.equal(demo[3].peak,0)
        assert.ok(await at('#add-echo').isChecked())
        assert.equal(await at('#tone-hz').innerText(),'432 Hz')
        await click('#show-demo')
        await page.waitForFunction(()=>window.played.length===14)
        await click('#quiet')
        await page.waitForTimeout(2200)
        assert.equal(await page.evaluate(()=>window.played.length),14)
        assert.ok(await at('#quiet').isDisabled())
        // A manual switch keeps the current demo pitch, even when the
        // previously saved selection was different.
        await click('#show-demo')
        await page.waitForFunction(()=>window.played.length===15)
        await click('.echo-row label')
        assert.equal(await at('#tone-hz').innerText(),'216 Hz')
        assert.ok(await at('#add-echo').isChecked())
        await click('#show-demo')
        await page.waitForFunction(()=>window.played.length===16)
        await click('[data-harmonic="3"]')
        assert.equal(await at('#add-echo').isChecked(),false)
        await click('#quiet')
      }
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
      for (const [term,href] of [['tones','#tones'],['echo lab','explore/index.html#lab/echo'],
        ['map','explore/index.html#map'],['water','explore/index.html#lab/ripples'],
        ['atlas','explore/index.html'],['sounds','#sound'],['dots','#dots']]) {
        await at('#chapter-search').fill(term)
        assert.equal(await at('#contents nav a:visible').first().getAttribute('href'),href)
      }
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
  await checkAccess(browser)
}

async function checkAccess(browser) {
  const page = await browser.newPage({viewport:{width:360,height:740}, reducedMotion:'reduce'})
  const errors = []
  page.on('pageerror', error=>errors.push(error.message))
  page.setDefaultTimeout(5500)
  const click = selector=>page.locator(selector).click()
  try {
    // Controlled speech API. Verify local-only selection, cancellation and failure
    // handling without a network synthesizer, a microphone or a human recording.
    await page.addInitScript(()=>{
      const engine = new EventTarget()
      const remote = {name:'Remote', lang:'en-US',localService:false}
      const local = {name:'Local', lang:'en-GB',localService:true}
      const other = {name:'Other', lang:'fr-FR',localService:true}
      engine.getVoices = ()=>engine.ready ? [remote, other, local] : [remote,other]
      engine.cancel = ()=> { engine.active = null }
      engine.spoken = []
      engine.speak = line=>{
        if (engine.fail) throw Error('No device voice')
        engine.spoken.push({name:line.voice.name,text:line.text})
        engine.active = line
      }
      Object.defineProperty(window,'speechSynthesis',{value:engine})
      Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class {constructor(text){this.text=text}}})
    })
    await page.goto(base)
    await page.locator('#chooser option[value=all]').waitFor({state:'attached'})
    assert.ok(await page.locator('#explain').isHidden())
    await page.evaluate(()=>{
      speechSynthesis.ready = true
      speechSynthesis.dispatchEvent(new Event('voiceschanged'))
    })
    assert.equal(await page.evaluate(()=>speechSynthesis.spoken.length),0)
    await page.locator('#explain').waitFor()
    await page.screenshot({path:'voice-check/start-360-guide.png'})
    await click('#explain')
    assert.equal(await page.evaluate(()=>speechSynthesis.active.voice.name),'Local')
    assert.match(await page.evaluate(()=>speechSynthesis.active.text),/Tap low, then high/i)
    await click('[data-harmonic="2"]')
    assert.equal(await page.evaluate(()=>speechSynthesis.active),null)
    await click('#explain')
    await click('#quiet')
    assert.equal(await page.evaluate(()=>speechSynthesis.active),null)
    await click('#explain')
    await page.locator('#chooser select').selectOption('scripture')
    await page.locator('#scripture').waitFor()
    assert.equal(await page.evaluate(()=>speechSynthesis.active),null)
    assert.equal(await page.locator('.first-step button').count(),20)
    await click('#scripture .first-step button')
    assert.match(await page.evaluate(()=>speechSynthesis.active.text),/Hebrew word/)
    await click('#scripture .first-step button')
    assert.equal(await page.evaluate(()=>speechSynthesis.active),null)
    await click('#scripture .first-step button')
    await page.evaluate(()=>{
      speechSynthesis.ready=false
      speechSynthesis.dispatchEvent(new Event('voiceschanged'))
    })
    assert.equal(await page.evaluate(()=>speechSynthesis.active),null)
    assert.ok(await page.locator('#scripture .first-step button').isHidden())
    await page.evaluate(()=>{
      speechSynthesis.ready=true
      speechSynthesis.dispatchEvent(new Event('voiceschanged'))
    })
    await click('#contents summary')
    await page.locator('#contents nav a').last().focus()
    for (const target of ['#install-genesis', '#contents a[download]', '#browse']) {
      await page.keyboard.press('Tab')
      assert.ok(await page.locator(target).evaluate(e=>e===document.activeElement), 'Tab to '+target)
      assert.equal(await page.locator('#contents').evaluate(e=>e.open), target!=='#browse')
    }
    assert.ok(await page.locator('#contents nav').last().isHidden())
    await page.locator('.skip').focus()
    await page.keyboard.press('Enter')
    assert.ok(await page.locator('#chooser select').evaluate(e=>e===document.activeElement))
    assert.ok(await page.locator('#scripture').isVisible())
    assert.equal(await page.evaluate(()=>location.hash),'#scripture')
    await page.goBack()
    await page.locator('#listen').waitFor()
    await page.evaluate(()=>{speechSynthesis.fail = true})
    await click('#explain')
    assert.match(await page.locator('#tone-note').textContent(),/Guide unavailable/)
    assert.ok(await page.locator('#quiet').isDisabled())
    await click('#browse')
    await click('#shortcuts a[href="#paths"]')
    await page.getByRole('button',{name:'Geometry and transformation'}).press('Enter')
    await page.waitForFunction(()=>document.activeElement===document.querySelector('#geometry h2'))
    for (const anchor of ['word-study','front-bank','study-grid']) {
      await page.goto(base+'#'+anchor)
      await page.locator('#'+anchor).waitFor({state:'visible'})
    }
    await page.goto(base)
    await page.addInitScript(()=>{ window.AudioContext = undefined })
    await page.reload()
    await click('[data-harmonic="4"]')
    assert.match(await page.locator('#tone-note').textContent(),/Sound is unavailable/)
    assert.ok(await page.locator('#quiet').isDisabled())
    assert.equal(await page.locator('#tone-hz').textContent(),'432 Hz')
    await click('#show-demo')
    await page.waitForFunction(()=>document.getElementById('tone-note').textContent.includes('No audio'))
    await click('#quiet')
    assert.ok(await page.locator('#quiet').isDisabled())
    assert.deepEqual(errors,[])
    console.log('PASS local instruction selection and cancellation, skip navigation, unavailable speech and sound')
  } finally {await page.close()}
}
