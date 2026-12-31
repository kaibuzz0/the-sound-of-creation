/* Offline numerical experiments. Load as a classic script for window.SoundLab,
   or require this file from Node. No data is fetched or modified. */
(function (build) {
  'use strict'
  if (typeof module === 'object' && module.exports) module.exports = build()
  else window.SoundLab = build()
})(function () {
  'use strict'
  const tau = 2 * Math.PI
  const sequence = (n, fn) => Array.from({length: n}, (_, j) => fn(j))
  const dot = (a, b) => a.reduce((sum, x, j) => sum + x * b[j], 0)

  /**
   * signal(root, pilot=0, delay=0) -> 16 samples at 1728 Hz.
   * PKT-07–09 use four cosine/sine pairs above a 108 Hz base. A nonzero
   * pilot adds a cosine with coefficient 0.25 without rescaling the payload.
   * Positive integer delays shift the entire packet right, wrapping at 16.
   */
  function signal(root, pilot = 0, delay = 0) {
    if (!Array.isArray(root) || root.length !== 8 || !Array.from(root).every(Number.isFinite))
      throw new TypeError('Expected eight finite coordinates')
    if (![0, 5, 6, 7].includes(pilot)) throw new RangeError('Pilot must be 0, 5, 6 or 7')
    if (!Number.isSafeInteger(delay)) throw new RangeError('Expected an integer sample delay')
    return sequence(16, j => {
      const phase = tau * ((j - delay % 16 + 16) % 16) / 16
      let value = pilot ? 0.25 * Math.cos(pilot * phase) : 0
      for (let k = 1; k <= 4; k++) {
        value += root[2*k-2] * Math.cos(k * phase) + root[2*k-1] * Math.sin(k * phase)
      }
      return Math.SQRT2 * value
    })
  }

  /**
   * census(archive.e8_reproduction.roots, pilot=0) -> {classes, groups}.
   * classes is the count of distinct cyclic orbits. groups[i] lists all
   * one-based catalogue IDs compatible with row i, including i+1.
   */
  function census(roots, pilot = 0) {
    if (!Array.isArray(roots) || roots.length !== 240)
      throw new RangeError('Expected the 240 archived rows')
    const orbits = new Map()
    const groups = []
    for (const [i, root] of roots.entries()) {
      // The same minimum string labels all rotations. Rounding to nine
      // decimals removes arithmetic noise in the synthetic waveforms.
      const row = signal(root, pilot).map(x => Math.round(x * 1e9))
      const doubled = row.concat(row)
      let key = row.join(',')
      for (let j = 1; j < 16; j++) {
        const rotation = doubled.slice(j, j + 16).join(',')
        if (rotation < key) key = rotation
      }
      if (!orbits.has(key)) orbits.set(key, [])
      const members = orbits.get(key)
      members.push(i + 1)
      groups.push(members)
    }
    return {classes: orbits.size, groups: groups.map(group => group.slice())}
  }

  /**
   * sampleTrial(base=108, samples=64, fraction=1) -> one QUAD-02 trial.
   * fraction is the number of periods in a uniform window, endpoint excluded.
   * Both readers use the actual basis B and Bᵀy/M, not a least-squares fit.
   * sineError and quadratureError are max absolute errors over 24 coefficients
   * (unobserved cosine values set to zero). gramError is max |BᵀB/M − I|.
   * RelativeLoss fields measure L2 reconstruction error / L2 signal norm.
   * channels gives frequencies in Hz and nonnegative amplitudes per harmonic.
   */
  function sampleTrial(base = 108, samples = 64, fraction = 1) {
    const rate = base * samples / fraction
    if (!Number.isFinite(base) || base <= 0 || !Number.isInteger(samples)
        || samples < 12 || samples > 512 || !Number.isFinite(fraction)
        || fraction <= 0 || fraction > 2 || !Number.isFinite(rate) || rate <= 0)
      throw new RangeError('Expected a positive base, 12–512 samples and 0 < cycles ≤ 2')
    // Sine coefficients first, cosine coefficients second (QUAD-01).
    const columns = sequence(24, i => {
      const hz = base * (i % 12 + 1)
      const wave = i < 12 ? Math.sin : Math.cos
      return sequence(samples, j => Math.SQRT2 * wave(tau * hz * (j / rate)))
    })
    const target = sequence(24, i => {
      const n = i % 12 + 1
      const phase = Math.PI * (n - 1) / 6
      return (n / 12) * (i < 12 ? Math.cos(phase) : Math.sin(phase))
    })
    const synth = weights => sequence(samples, j =>
      weights.reduce((sum, x, i) => sum + x * columns[i][j], 0))
    const y = synth(target)
    const both = columns.map(col => dot(col, y) / samples)
    const sine = both.map((x, i) => i < 12 ? x : 0)
    const error = weights => Math.max(...weights.map((x, i) => Math.abs(x - target[i])))
    const relativeLoss = weights => {
      const residual = synth(weights).map((x, j) => x - y[j])
      return Math.sqrt(dot(residual, residual) / dot(y, y))
    }
    let gramError = 0
    columns.forEach((a, i) => columns.forEach((b, j) => {
      gramError = Math.max(gramError, Math.abs(dot(a, b) / samples - Number(i === j)))
    }))
    return {
      base, samples, fraction, rate, signal: y, gramError,
      sineError: error(sine), quadratureError: error(both),
      sineRelativeLoss: relativeLoss(sine), quadratureRelativeLoss: relativeLoss(both),
      channels: sequence(12, i => ({
        n: i + 1, hz: base * (i + 1), expected: (i + 1) / 12,
        sine: Math.abs(sine[i]), quadrature: Math.hypot(both[i], both[i + 12])
      }))
    }
  }

  return Object.freeze({signal, census, sampleTrial})
})
