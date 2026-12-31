/* Compare the first-pair view with the original four-tone echo model.
   One-based website IDs. No rotation, noise, microphone or measured data. */
'use strict'
const assert = require('node:assert/strict')
const {signal, census} = require('../explore/lab.js')
const archive = require('../sounds-to-matter.json')
const roots = archive.e8_reproduction.roots
const atlas = require('../research/e8-roots.json').roots
assert.equal(archive.revision, 83)
assert.deepEqual(atlas.map(r => [r.id, r.coordinates]), roots.map((r, i) => [i + 1, r]))

// An invertible change of axes on the first two coordinates preserves equality.
const flat = roots.map(r => r.slice(0, 2).join(','))
const echo = census(roots, 0, 8, 1)
assert.equal(new Set(flat).size, 13)
assert.equal(echo.classes, 13)
assert.deepEqual(census(roots, 5, 8, 1), echo)

function compare(groups) {
  const counts = {flatOnly: 0, echoOnly: 0, both: 0, neither: 0}
  const joint = new Map()
  for (const [i, members] of groups.entries()) {
    const key = flat[i] + '/' + members.join(',')
    joint.set(key, (joint.get(key) || 0) + 1)
    for (let j = 0; j < i; j++) {
      const match = members.includes(j + 1)
      if (flat[i] === flat[j]) counts[match ? 'both' : 'flatOnly']++
      else counts[match ? 'echoOnly' : 'neither']++
    }
  }
  return {counts, groups: joint.size, singletons: [...joint.values()].filter(n => n === 1).length}
}

const original = compare(echo.groups)
assert.deepEqual(original, {
  counts: {flatOnly: 3216, echoOnly: 2486, both: 802, neither: 22176},
  groups: 41, singletons: 4
})
assert.equal(flat[7], flat[23])
assert.notEqual(flat[7], flat[5])
assert.equal(echo.groups[7].includes(6), true)
assert.equal(echo.groups[7].includes(24), false)
// The three preset URLs display 216, 216 and 432 Hz respectively.
for (const [id, harmonic] of [[8, 2], [6, 2], [24, 4]]) {
  const samples = signal(roots[id - 1], 5, 4, 8, 1)
  samples.forEach((x, j) => {
    const expected = 2 * Math.SQRT2 * Math.cos(2 * Math.PI * harmonic * (j - 4) / 16)
    assert.ok(Math.abs(x - expected) < 1e-12)
  })
}

// H6 preserves H2 and H4 with no residual phase ambiguity. Adding H1
// separately therefore erases only H3. Swap H3 and H4 to compare ECH-01.
const sixth = census(roots, 6, 8, 1)
const swapped = roots.map(r => [...r.slice(0, 4), ...r.slice(6), ...r.slice(4, 6)])
const keys = rows => rows.map(r => r.join(',')).sort()
assert.deepEqual(keys(swapped), keys(roots))
const short = swapped.map(r => signal(r, 0, 0, 2, 1).map(x => Math.round(x * 1e9)).join(','))
for (const [i, row] of short.entries()) {
  const same = short.flatMap((other, j) => other === row ? [j + 1] : [])
  assert.deepEqual(same, sixth.groups[i].filter(id => flat[id - 1] === flat[i]))
}
const extra = compare(sixth.groups)
assert.equal(sixth.classes, 49)
assert.equal(sixth.groups.filter(g => g.length === 1).length, 24)
assert.deepEqual([extra.groups, extra.singletons], [137, 60])
console.log(JSON.stringify({original, withSixthReference: extra}, null, 2))
