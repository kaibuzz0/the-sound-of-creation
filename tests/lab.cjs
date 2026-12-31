'use strict'
const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const lab = require('../explore/lab.js')
const archive = require('../sounds-to-matter.json')
const roots = archive.e8_reproduction.roots
const record = id => [...archive.harmonic_packet_tests, ...archive.quadrature_trials]
  .find(r => r.id === id)
const near = (a, b, tolerance = 1e-12) => assert.ok(Math.abs(a - b) < tolerance, a+' vs '+b)
const key = row => row.map(v => Math.round(1e9 * v)).join(',')

// Exercise both the browser and CommonJS contracts, including a signed delay.
const window = {}
vm.runInNewContext(fs.readFileSync(require.resolve('../explore/lab.js'), 'utf8'), {window})
const wave = lab.signal(roots[0])
assert.deepEqual(Array.from(window.SoundLab.signal(roots[0], 0, -1)), wave.slice(1).concat(wave[0]))
assert.deepEqual(lab.signal(roots[0], 0, 17), [wave[15], ...wave.slice(0, 15)])
assert.equal(window.SoundLab.census(roots, 5).classes, 240)
assert.throws(() => lab.signal(roots[0], 4), RangeError)
assert.throws(() => lab.signal(roots[0], 5, 0.5), RangeError)
assert.throws(() => lab.census(roots.slice(1)), RangeError)

// PKT-07 checks actual label substitutions rather than just orbit counts.
const labels = new Map(roots.map((x, i) => [key(lab.signal(x)), i]))
assert.equal(labels.size, 240)
for (const [shift, matched, same, changed] of record('PKT-07').rows) {
  const hits = roots.map(root => labels.get(key(lab.signal(root, 0, shift))))
  const found = hits.filter(id => id !== undefined).length
  const equal = hits.filter((id, i) => id === i).length
  assert.deepEqual([found, equal, found - equal], [matched, same, changed])
}

// Build expected groups independently by looking up all circular shifts.
const bare = record('PKT-08')
for (const [pilot, invariant, classes, largest] of
    [[0, 16, bare.classes, bare.class_size], ...record('PKT-09').rows]) {
  const result = lab.census(roots, pilot)
  assert.equal(result.classes, classes)
  assert.equal(result.groups.length, 240)
  assert.equal(Math.max(...result.groups.map(g => g.length)), largest)
  const shifts = Array.from({length: 16}, (_, i) => i).filter(i => i * pilot % 16 === 0)
  assert.equal(shifts.length, invariant)
  roots.forEach((root, i) => {
    const actual = lab.signal(root, pilot)
    near(actual.reduce((sum, v) => sum + v*v, 0) / 16, pilot ? 2.0625 : 2)
    const expected = new Set()
    for (const shift of shifts) {
      const id = labels.get(key(lab.signal(root, 0, shift)))
      if (id !== undefined) expected.add(id + 1)
    }
    assert.deepEqual(result.groups[i], [...expected].sort((a,b) => a-b))
  })
  if (!pilot) for (const group of bare.first_four_classes_zero_based) {
    assert.deepEqual(result.groups[group[0]], group.map(i => i+1))
  }
}

// QUAD-01–03 and the 0.85-cycle control. Orthogonality depends on the window.
for (const [base, rate] of record('QUAD-03').rows) {
  for (const samples of [24, 25, 64]) {
    const trial = lab.sampleTrial(base, samples, 1)
    assert.equal(trial.rate, rate * samples / 64)
    assert.equal(trial.signal.length, samples)
    const gram = record('QUAD-01').rows.find(row => row[0] === samples)[2]
    near(trial.gramError, gram)
    if (samples === 24) {
      near(trial.quadratureError, Math.sqrt(3)/2)
    } else {
      near(trial.quadratureError, 0)
      near(trial.quadratureRelativeLoss, 0)
      near(trial.sineError, 10/12)
      near(trial.sineRelativeLoss, record('QUAD-02').sine_only_relative_signal_error, 1e-9)
      for (const bin of trial.channels) {
        near(bin.quadrature, bin.n/12)
        if ([4, 10].includes(bin.n)) near(bin.sine, 0)
      }
    }
    const short = lab.sampleTrial(base, samples, 0.85)
    near(short.rate, samples * base / 0.85)
    assert.ok(short.gramError > .2 && short.quadratureError > .6)
  }
}
assert.throws(() => lab.sampleTrial(108, 0), RangeError)
assert.throws(() => lab.sampleTrial(NaN), RangeError)
assert.throws(() => lab.sampleTrial(108, 64, 0), RangeError)
console.log('PASS browser and Node exports, PKT-07–09, QUAD-01–03 and short windows')
