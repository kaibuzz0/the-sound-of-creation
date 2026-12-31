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
assert.throws(() => lab.signal(roots[0], 0, 0, 2.5, 1), RangeError)
assert.throws(() => lab.census(roots, 0, 1, Infinity), RangeError)
assert.throws(() => lab.signal(roots[0], 5, 0, 2, NaN), RangeError)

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
  assert.deepEqual(lab.census(roots, pilot, 8, 0), result)
  assert.equal(result.classes, classes)
  assert.equal(result.groups.length, 240)
  assert.equal(Math.max(...result.groups.map(g => g.length)), largest)
  const shifts = Array.from({length: 16}, (_, i) => i).filter(i => i * pilot % 16 === 0)
  assert.equal(shifts.length, invariant)
  roots.forEach((root, i) => {
    const actual = lab.signal(root, pilot)
    assert.deepEqual(lab.signal(root, pilot, 0, 2, 0), actual)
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

// ECH-01 compares rows at the same known start. A two-step echo removes H4.
const profiles = new Map()
for (const root of roots) {
  const samples = lab.signal(root, 0, 0, 2, 1)
  const name = key(samples)
  profiles.set(name, (profiles.get(name) || 0) + 1)
  const noFourth = root.slice(0, 6).concat(0, 0)
  const original = lab.signal(noFourth)
  const reflected = lab.signal(noFourth, 0, 2)
  samples.forEach((v, j) => near(v, original[j] + reflected[j]))
}
const notch = {distinct: profiles.size, unique: [...profiles.values()].filter(n => n === 1).length,
  dark: profiles.get(key(Array(16).fill(0)))}
assert.deepEqual(notch, {distinct: 137, unique: 60, dark: 4})

// ECH-02 allows every start. The half-cycle echo removes H1, H3 and H5.
const half = lab.census(roots, 0, 8, 1)
const halfWithPilot = lab.census(roots, 5, 8, 1)
assert.equal(half.classes, 13)
assert.deepEqual(halfWithPilot, half)
assert.equal(window.SoundLab.census(roots, 5, 8, 1).classes, 13)
for (const root of roots) {
  const even = root.map((x, j) => j % 4 >= 2 ? 2*x : 0)
  const expected = lab.signal(even, 0, 3)
  const echoed = lab.signal(root, 5, 3, 8, 1)
  echoed.forEach((v, j) => near(v, expected[j]))
  const shifted = lab.signal(root, 5, -3)
  const copy = lab.signal(root, 5, -5)
  lab.signal(root, 5, -3, -18, -.25).forEach((v, j) => near(v, shifted[j] - .25*copy[j]))
}
if (archive.echo_path_tests) {
  const entry = id => archive.echo_path_tests.find(r => r.id === id).results
  assert.deepEqual(entry('ECH-01'), notch)
  assert.deepEqual(entry('ECH-02'), {bare: half.classes, pilot: halfWithPilot.classes})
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
console.log('PASS browser and Node exports, PKT-07–09, ECH-01–02, QUAD-01–03 and short windows')

// Compare the independent browser solver with the archived Python runs and
// a separate quadrature over time. Only grid midpoints are counted in PAT-03.
const cap = archive.ripple_dispersion.map(row=>row.results)
const pat = archive.ripple_interference.map(row=>row.results)
for(const [i,hz] of cap[0].surface_hz.entries())
  near(lab.ripple(hz).wavelengthMm,cap[0].wavelength_mm[i],1e-7)
for(const [i,h] of cap[2].depth_mm.entries())
  near(lab.ripple(108,2,h).wavelengthMm,cap[2].wavelength_mm[i],1e-7)
const direct=lab.ripple(), halfSpeed=window.SoundLab.ripple(432,2)
near(direct.wavelengthMm, cap[1].direct_mm,1e-7)
near(halfSpeed.wavelengthMm, cap[1].half_frequency_mm,1e-7)
assert.equal(halfSpeed.surfaceHz,216)
const nGrid=pat[2].grid
for(const [i,degrees] of pat[2].phase_deg.entries()){
  const field=lab.rippleField(lab.ripple(432,1,5,90,degrees))
  const coordinate=i=>direct.wavelengthMm*(i+.5)/nGrid
  let zeros=0
  for(let x=0;x<nGrid;x++)for(let y=0;y<nGrid;y++)
    if(field(coordinate(x),coordinate(y))<1e-10)zeros++
  assert.equal(zeros,pat[2].zeros[i])
}
for (const a of [15,30,60,90]) for (const p of [0,15,90,180]){
  const trial=lab.ripple(432,2,5,a,p),x=1.4,y=-.63,r=Math.PI/180,k=2*Math.PI/trial.wavelengthMm
  let squared=0
  for(let i=0;i<36;i++){
    const t=i*10*r
    const z=(Math.cos(k*x)*Math.cos(t)+Math.cos(k*(x*Math.cos(a*r)+y*Math.sin(a*r)))*Math.cos(t+p*r))/2
    squared+=z*z
  }
  near(lab.rippleField(trial)(x,y),Math.sqrt(squared/36))
}
for(const params of [[0],[Infinity],[1,3],[100,1,0],[200,2,5,0],[432,1,1,10,NaN]])
  assert.throws(()=>lab.ripple(...params),RangeError)
console.log('PASS surface dispersion, 4 nodal grids and 16 time-domain checks')

// Expected classifications come from the independent sampled receiver in packets/echo_check.py.
for (const [scenario, correct] of [['equal',240],['weaker',188],['later',234]]) {
  const test = lab.echoCalibration(roots,scenario)
  assert.deepEqual(test,JSON.parse(JSON.stringify(window.SoundLab.echoCalibration(roots,scenario))))
  assert.equal(test.fixed.correct,correct)
  assert.equal(test.fixed.ties,0)
  assert.equal(test.calibrated.correct,240)
  if (scenario==='weaker') assert.equal(test.fixed.guesses[0],8)
}
assert.throws(()=>lab.echoCalibration(roots,'unknown'),RangeError)
console.log('PASS fixed and calibrated rotated echo receivers')
// At fixed geometry only the prescribed surface frequency enters the field.
const control216 = lab.ripple(216, 1)
assert.equal(control216.wavelengthMm, halfSpeed.wavelengthMm)
assert.equal(control216.nodeSpacingMm, halfSpeed.wavelengthMm / 2)
const [same216, half432, same432] = [control216, halfSpeed, direct].map(lab.rippleField)
let changes = 0
for (let j = 0; j < 400; j++) for (let i = 0; i < 640; i++) {
  const x = ((i + .5) / 640 - .5) * direct.widthMm, y = (.5 - (j + .5) / 400) * direct.heightMm
  const value = same216(x, y)
  assert.equal(value, half432(x, y))
  if (Math.abs(value - same432(x, y)) > .1) changes++
}
assert.ok(changes > 0)
// Sample at the sum of the frequencies. Both zero-phase cosines now alias.
for (let j = 0; j < 648; j++) {
  const at = f => Math.cos(2 * Math.PI * f * j / 648)
  near(at(216), at(432), 1e-11)
}
console.log('PASS same surface at two drives, direct control and sampling ambiguity')
for (const drive of [54,108,216,324,432]) {
  assert.deepEqual(lab.ripplePreset('#lab/ripples/'+drive),[drive,1,5,90,0])
  for(const depth of [.25,.5,1,2,5,20]) {
    const preset=[drive,2,depth,15,180]
    assert.deepEqual(lab.ripplePreset('#lab/ripples/'+preset.join('/')),preset)
  }
}
for(const bad of ['','/1','/108/1','/108/2/5/11/180','/216/2/0.25/90/NaN',
                  '/216/2/0.25/90/0/extra','/108/3/1/45/0']) {
  assert.deepEqual(lab.ripplePreset('#lab/ripples'+bad),[432,1,5,90,0])
}
