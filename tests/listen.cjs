'use strict'
const assert = require('node:assert/strict')
const {listeningTone} = require('../research/models.js')
// Independent delayed time trace at both sample rates used by the WAV exporter.
for (const [key,hz] of [[2,216],[3,324],[4,432]]) {
  for (const echo of [false,true]) {
    const tone = listeningTone(key,echo)
    assert.equal(tone.hz,hz)
    for (const rate of [44100,48000]) {
      let power = 0
      for(let i=0;i<rate;i++) {
        const time = i/rate, omega = 2*Math.PI*hz
        const reference = Math.sin(omega*time) + (echo ? Math.sin(omega*(time-1/216)) : 0)
        const actual = tone.sample(2*Math.PI*108*time)
        assert.ok(Math.abs(actual-reference)<3e-12)
        power += actual*actual
      }
      assert.ok(Math.abs(power/rate-(echo ? (key===3?0:2) : .5))<1e-11)
    }
  }
}
assert.throws(()=>listeningTone(0,true),RangeError)
console.log('PASS three listening keys, two sample rates, silent and reinforced echoes')

// All 240 analytical echo functions agree with a time-domain shifted copy.
const {dotEcho} = require('../research/models.js')
const {signal} = require('../explore/lab.js')
const catalogue = require('../research/e8-roots.json').roots
for (const {coordinates} of catalogue) {
  const view = dotEcho(coordinates)
  assert.deepEqual([view.x,view.y], coordinates.slice(0,2))
  signal(coordinates,5,0,8,1).forEach((sample,j)=>{
    assert.ok(Math.abs(view.sample(2*Math.PI*j/16)-sample)<1e-12)
  })
}
for (const [id, hz] of [[8,216],[24,432],[6,216]]) {
  const {sample} = dotEcho(catalogue[id-1].coordinates)
  for (let j=0;j<48000;j++) {
    const phase=2*Math.PI*j/48000
    assert.ok(Math.abs(sample(108*phase)-2*Math.SQRT2*Math.cos(hz*phase))<1e-11)
  }
}
console.log('PASS Hear the dots, all 240 sampled echoes and three continuous examples')
