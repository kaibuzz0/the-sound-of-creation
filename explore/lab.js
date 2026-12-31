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
   * signal(root, pilot=0, delay=0, echoDelay=0, gain=0) -> 16 samples at 1728 Hz.
   * PKT-07–09 use four cosine/sine pairs above a 108 Hz base. A nonzero
   * pilot adds a cosine with coefficient 0.25 without rescaling the payload.
   * Positive integer delays shift the entire packet right, wrapping at 16.
   * The reflected copy carries the same pilot and payload. Its signed gain
   * is relative to the direct signal, with no normalization after addition.
   */
  function signal(root, pilot = 0, delay = 0, echoDelay = 0, gain = 0) {
    if (!Array.isArray(root) || root.length !== 8 || !Array.from(root).every(Number.isFinite))
      throw new TypeError('Expected eight finite coordinates')
    if (![0, 5, 6, 7].includes(pilot)) throw new RangeError('Pilot must be 0, 5, 6 or 7')
    if (!Number.isSafeInteger(delay)) throw new RangeError('Expected an integer sample delay')
    if (!Number.isSafeInteger(echoDelay)) throw new RangeError('Expected an integer echo delay')
    if (!Number.isFinite(gain)) throw new RangeError('Expected a finite echo gain')
    const direct = sequence(16, j => {
      const phase = tau * ((j - delay % 16 + 16) % 16) / 16
      let value = pilot ? 0.25 * Math.cos(pilot * phase) : 0
      for (let k = 1; k <= 4; k++) {
        value += root[2*k-2] * Math.cos(k * phase) + root[2*k-1] * Math.sin(k * phase)
      }
      return Math.SQRT2 * value
    })
    if (gain === 0) return direct
    return direct.map((sample, j) => sample + gain * direct[(j - echoDelay % 16 + 16) % 16])
  }

  /**
   * census(roots, pilot=0, echoDelay=0, gain=0) -> {classes, groups}.
   * classes is the count of distinct cyclic orbits. groups[i] lists all
   * one-based catalogue IDs compatible with row i, including i+1.
   */
  function census(roots, pilot = 0, echoDelay = 0, gain = 0) {
    if (!Array.isArray(roots) || roots.length !== 240)
      throw new RangeError('Expected the 240 archived rows')
    const orbits = new Map()
    const groups = []
    for (const [i, root] of roots.entries()) {
      // The same minimum string labels all rotations. Rounding to nine
      // decimals removes arithmetic noise in the synthetic waveforms.
      const row = signal(root, pilot, 0, echoDelay, gain).map(x => Math.round(x * 1e9))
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

  // Only serialize validated controls. Old links use the original defaults.
  const drives=[54,108,216,324,432], depths=[.25,.5,1,2,5,20]
  function ripplePreset(hash) {
    const standard=[432,1,5,90,0]
    const [lab,view,...args]=hash.split('/')
    if(lab!=='#lab'||view!=='ripples'||![1,5].includes(args.length))return standard
    const values=args.map(Number)
    if(values.some((n,i)=>String(n)!==args[i]))return standard
    const [hz,div,depth,angle,phase]=values
    if(!drives.includes(hz))return standard
    if(args.length===1)return [hz,...standard.slice(1)]
    if(![1,2].includes(div)||!depths.includes(depth)||angle<15||angle>90||angle%5||
       phase<0||phase>180||phase%5||!values.every(Number.isFinite))return standard
    return values
  }

  // Finite-depth, inviscid gravity–capillary waves. Frequencies are in Hz.
  // The two possible response frequencies are imposed, not inferred.
  function ripple(driveHz=432, divisor=1, depthMm=5, angleDeg=90, phaseDeg=0) {
    if (![driveHz,depthMm,angleDeg,phaseDeg].every(Number.isFinite) ||
        driveHz < 1 || driveHz > 1000 || ![1,2].includes(divisor) ||
        depthMm < .1 || depthMm > 100 || angleDeg < 1 || angleDeg > 90 ||
        phaseDeg < 0 || phaseDeg > 180) throw new RangeError('Invalid ripple parameters')
    const g=9.81, rho=1000, tension=.072
    const wavelength = f => {
      const square = k => (g*k+tension/rho*k**3)*Math.tanh(k*depthMm/1000)
      const target=(tau*f)**2
      let lo=0,hi=1
      while(square(hi)<target)hi*=2
      for(let i=0;i<64;i++){
        const mid=(lo+hi)/2
        if(square(mid)<target)lo=mid
        else hi=mid
      }
      return 1000*tau/((lo+hi)/2)
    }
    const directMm=wavelength(driveHz), halfMm=wavelength(driveHz/2)
    const wavelengthMm=divisor===1?directMm:halfMm
    return {driveHz, divisor, surfaceHz:driveHz/divisor, depthMm, angleDeg, phaseDeg,
      gravityMps2:g, densityKgM3:rho, tensionNm:tension, directMm, halfMm, wavelengthMm,
      nodeSpacingMm:wavelengthMm/2, widthMm:12, heightMm:7.5}
  }
  // RMS over a full surface cycle for equal standing waves of amplitude 1/2.
  function rippleField({wavelengthMm,angleDeg,phaseDeg}) {
    const k=tau/wavelengthMm, a=angleDeg*tau/360, p=phaseDeg*tau/360
    const ca=Math.cos(a), sa=Math.sin(a), cp=Math.cos(p), sp=Math.sin(p)
    return (x,y)=>{
      const u=Math.cos(k*x),v=Math.cos(k*(x*ca+y*sa))
      return Math.sqrt(((u+v*cp)**2+(v*sp)**2)/8)
    }
  }

  // A separate follow-up to the archived timing trial. Use the rotated codebook
  // from packets/study.py, with no pilot. In a steady cycle the timing phases of
  // z2^2 and conjugate(z4) cancel. This receiver knows the selected echo only
  // when the reference table is calibrated. The transmitter start stays unknown.
  function echoCalibration(roots, scenario) {
    const cases = {equal:[1,8], weaker:[.95,8], later:[1,8.25]}
    if (!Object.prototype.hasOwnProperty.call(cases,scenario)) throw new RangeError('Unknown echo')
    if (!Array.isArray(roots) || roots.length !== 240 ||
        !roots.every(r=>Array.isArray(r) && r.length===8 && Array.from(r).every(Number.isFinite)))
      throw new TypeError('Expected 240 eight-coordinate roots')
    const [gain, delay] = cases[scenario]
    const normals = [[2,-3,-1,-2,-5,1,2,4],[-2,-6,-3,5,3,-4,2,-5]]
    const mix = row => normals.reduce((x, v) => {
      const step = 2 * dot(x,v) / dot(v,v)
      return x.map((c,i)=>c-step*v[i])
    },row)
    const multiply = ([x,y],[u,v]) => [x*u-y*v, x*v+y*u]
    const product = (a,[x,y]) => multiply(multiply(a,a),[x,-y])
    const channel = k => [1+gain*Math.cos(tau*k*delay/16),gain*Math.sin(tau*k*delay/16)]
    const factor = product(channel(2),channel(4))
    // Measure the received feature from samples, independently of the analytic
    // templates. Keep a fractional start even when the delay is an integer.
    const start = 2.125
    const mixed = roots.map(mix)
    const basis = offset => sequence(16,j=>sequence(8,i=>{
      const phase = tau*(1+Math.floor(i/2))*(j-offset)/16
      return Math.SQRT2 * (i%2 ? Math.sin(phase) : Math.cos(phase))
    }))
    const direct = basis(start), copy = basis(start+delay), reference = basis(0)
    const observed = mixed.map(row=>{
      const samples = direct.map((v,j)=>dot(row,v)+gain*dot(row,copy[j]))
      const coefficient = i => samples.reduce((s,v,j)=>s+v*reference[j][i],0)/16
      return product([coefficient(2),coefficient(3)], [coefficient(6),coefficient(7)])
    })
    const clean = mixed.map(x=>product(x.slice(2,4),x.slice(6)))
    const fixed = clean.map(p=>multiply([8,0],p))
    const matched = clean.map(p=>multiply(factor,p))
    function classify(table) {
      const guesses = observed.map(([x,y]) => {
        const distance = table.map(([u,v])=>Math.hypot(x-u,y-v))
        const minimum = Math.min(...distance)
        const winners = distance.flatMap((d,i)=>d<=minimum+1e-10?[i+1]:[])
        return winners.length===1 ? winners[0] : null
      })
      return {correct:guesses.filter((v,i)=>v===i+1).length, ties:guesses.filter(v=>v===null).length, guesses}
    }
    return {model:'rotated four-tone periodic simulation', baseHz:108, samplesPerCycle:16,
      feature:'z2 squared times conjugate of z4', pilot:null, noise:0, startSamples:start, gain, delaySamples:delay,
      assumedGain:1, assumedDelaySamples:8, fixed:classify(fixed), calibrated:classify(matched)}
  }

  return Object.freeze({signal, census, echoCalibration, sampleTrial, ripple, rippleField, ripplePreset})
})
