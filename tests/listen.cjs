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
