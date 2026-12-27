'use strict'
const assert = require('node:assert/strict')
const R = require('../research/word-study.js')
const M = require('../research/models.js')
const roots = require('../research/e8-roots.json').roots
const index = new Map(roots.map(r=>[r.coordinates.join(),r.id-1]))
const catalogue = require('../research/e8-harmonics.json').roots
assert.deepEqual(R.names,['NA','HA','GE','OR','RI','VO','EL','AM'])
assert.deepEqual(R.verse.map(w=>w.order.join(' ')),['VO EL','NA OR EL','RI VO','OR','EL AM','OR'])
const census = R.census(index)
assert.equal(new Set(census.pairs.map(p=>p.order.join())).size,64)
assert.deepEqual([census.ordered,census.unique,census.roots],[64,36,28])
let erasures = 0, maxError = 0
for (const p of census.pairs) {
  const repeated = p.order[0]===p.order[1]
  assert.equal(p.root===null,repeated)
  assert.equal(M.dot(p.counts,p.counts),repeated?4:2)
  assert.deepEqual(R.counts(p.order.slice().reverse()),p.counts)
  if (p.root) assert.deepEqual(roots[p.root-1].coordinates,p.counts)
}
const words = R.verse.map(w=>R.study(w,false,null,M.encode,index))
assert.deepEqual(words.map(w=>w.root),[104,null,92,null,112,null])
assert.deepEqual(words[3].channels,words[5].channels)
assert.notEqual(words[3].word.context,words[5].word.context)
for (const w of [...R.verse,...census.pairs]) {
  const normal = R.study(w,false,0,M.encode,index)
  const reversed = R.study(w,true,0,M.encode,index)
  assert.deepEqual(normal.channels,reversed.channels)
  assert.deepEqual(normal.slots.slice().reverse(),reversed.slots)
  const a = R.sequence(normal.slots), b = R.sequence(reversed.slots)
  const together = R.tone(normal.channels)
  let diff = 0
  for (let j=0;j<800;j++) {
    const theta = 2*Math.PI*108*j/400
    assert.ok(Math.max(Math.abs(a(theta)),Math.abs(b(theta)),Math.abs(together(theta)))<=1.0000001)
    diff = Math.max(diff,Math.abs(a(theta)-b(theta)))
  }
  assert.equal(diff>.01,w.order[0]!==w.order.at(-1))
  for (let i=0;i<12;i++) {
    const {recovery,channelError,countError,root,channels} = R.study(w,true,i,M.encode,index)
    if (root) assert.ok(Math.abs(catalogue[root-1].channels[i]-channels[i])<1e-10)
    assert.equal(recovery.received[i],null)
    assert.ok(recovery.from.every(n=>n!==i+1&&Math.floor((n-1)/3)===Math.floor(i/3)))
    // A missing input may be completely untrusted. No access to its original value is required.
    const corrupt = channels.slice()
    corrupt[i] = NaN
    assert.deepEqual(R.recover(corrupt,i),recovery)
    maxError = Math.max(maxError,countError,channelError)
    erasures++
  }
}
assert.ok(maxError<1e-12)
assert.equal(erasures,840)
console.log('PASS 6 words, 64 ordered pairs, 36 count vectors, 28 roots, reversed playback,',erasures,'single erasures. Max error',maxError)
