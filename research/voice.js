// Measured frames and deterministic controls use this same code, in the browser and Node.
(function (host, build) {
  if (typeof module === 'object' && module.exports) module.exports = build()
  else host.GenesisVoice = build()
})(globalThis, () => {
  'use strict'
  const rate = 16000, size = 800, hop = 200, limit = 15 * rate
  const tau = 2 * Math.PI
  const frameCount = audio => Math.max(0, 1 + Math.floor((audio.length - size) / hop))
  const time = i => (i * hop + size / 2) / rate
  const frame = (audio, i) => audio.subarray(i * hop, i * hop + size)

  function median(values) {
    const sorted = values.filter(Number.isFinite).sort((a, b) => a - b)
    const n = sorted.length
    return n ? (sorted[Math.floor(n / 2)] + sorted[Math.floor((n - 1) / 2)]) / 2 : null
  }

  // Average consecutive pairs for the pitch search only. Keep 16 kHz for H12.
  function pitch(samples) {
    if (samples.length !== size) return null
    const y = new Float64Array(size / 2)
    let mean = 0, power = 0
    for (let i = 0; i < y.length; i++) {
      y[i] = (samples[2*i] + samples[2*i+1]) / 2
      mean += y[i] / y.length
    }
    for (let i = 0; i < y.length; i++) {
      y[i] -= mean
      power += y[i] ** 2
    }
    if (!(power / y.length >= .003 ** 2)) return null
    const lo = 4, hi = 115, correlation = new Float64Array(hi+2)
    let peak = 0
    for (let k = lo - 1; k <= hi + 1; k++) {
      let ab = 0, aa = 0, bb = 0
      for (let j = k; j < y.length; j++) {
        ab += y[j] * y[j-k]
        aa += y[j] ** 2
        bb += y[j-k] ** 2
      }
      correlation[k] = ab / Math.sqrt(aa * bb || 1)
      if (k >= lo && k <= hi) peak = Math.max(peak, correlation[k])
    }
    // Scan short lags too. Reject a reliable high tone before its doubled period
    // can masquerade as an in-range pitch. Octave mistakes are still possible.
    for (let k = lo; k <= hi; k++) {
      const a = correlation[k-1], b = correlation[k], c = correlation[k+1]
      if (b < Math.max(.85, peak - .035) || b < a || b <= c) continue
      const delta = .5 * (a - c) / (a - 2*b + c)
      const hz = (rate / 2) / (k + delta)
      return hz >= 70 && hz <= 400 ? hz : null
    }
    return null
  }

  // The sample window generally spans a fractional number of cycles.
  // Fit a constant and the 24 components together by modified Gram-Schmidt QR.
  function fit(samples, base) {
    if (samples.length !== size || !Number.isFinite(base) || base < 70 || base > 400) return null
    let mean = 0, sumSquares = 0
    for (const x of samples) mean += x / size
    for (const x of samples) sumSquares += (x - mean) ** 2
    if (!(sumSquares >= size * .003 ** 2)) return null
    const q = [], r = [], coeff = []
    function dot(a,b) {
      let v = 0
      for (let i = 0; i < size; i++) v += a[i] * b[i]
      return v
    }
    for (let j = 0; j <= 24; j++) {
      const v = new Float64Array(size)
      const w = tau * base * Math.ceil(j/2) / rate
      const trig = j % 2 ? Math.sin : Math.cos
      for (let i = 0; i < size; i++) v[i] = trig(w*i)
      r[j] = []
      for (let k = 0; k < j; k++) {
        const u = q[k], projection = dot(u,v)
        r[k][j] = projection
        for (let i = 0; i < size; i++) v[i] -= projection * u[i]
      }
      const norm = Math.sqrt(dot(v,v))
      if (!(norm > 1e-9)) return null
      r[j][j] = norm
      for (let i = 0; i < size; i++) v[i] /= norm
      q.push(v)
      coeff.push(dot(v,samples))
    }
    for (let j = 24; j >= 0; j--) {
      for (let k = j+1; k <= 24; k++) coeff[j] -= r[j][k] * coeff[k]
      coeff[j] /= r[j][j]
    }
    const bins = Array.from({length:12}, (_,k) => {
      const u = coeff[2*k+1], v = coeff[2*k+2]
      return {n:k+1, hz:(k+1)*base, u, v, amplitude:Math.hypot(u,v)}
    })
    const residual = new Float64Array(size)
    const result = {base, dc:coeff[0], bins}
    for (let i = 0; i < size; i++) residual[i] = samples[i] - result.dc - synth(result, i/rate)
    result.error = Math.sqrt(dot(residual,residual)/sumSquares)
    return result
  }

  // Coefficients use the first sample as phase zero. Omit DC for sound.
  function synth(model, t, channel = 0) {
    let v = 0
    for (const b of model.bins) {
      if (channel && channel !== b.n) continue
      const phase = tau * b.hz * t
      v += b.u * Math.sin(phase) + b.v * Math.cos(phase)
    }
    return v
  }

  function example(kind, side) {
    // These are laboratory waveforms. They contain no human speech.
    const contour = kind === 'contour', audio = new Float32Array(99 * hop + size)
    const f = contour ? [120,180][side] : [108,144][side]
    const drop = kind === 'missing' && side === 1
    let phase = 0
    for (let i = 0; i < audio.length; i++) {
      const t = Math.max(0, Math.min(1,(i-size/2)/(99*hop)))
      const base = contour ? f * 2 ** (.4 * Math.sin(Math.PI*t)) : f
      audio[i] = .32*Math.sin(phase) + .16*Math.sin(3*phase) +
        (drop ? 0 : .08*Math.cos(5*phase)) - .04*Math.sin(8*phase)
      phase += tau * base / rate
    }
    return audio
  }
  function profile(model) {
    const a = model.bins.map(b=>b.amplitude)
    const norm = Math.hypot(...a)
    // Avoid amplifying a nearly silent or non-finite fit into a unit vector.
    if (!(norm>=.0001 && Number.isFinite(norm))) return null
    return a.map(v=>v/norm)
  }
  function distance(a,b) {
    if (!a || !b) return null
    return Math.hypot(...a.map((v,i)=>v-b[i]))
  }
  return {rate, size, hop, limit, frameCount, time, frame, median, pitch, fit, synth, example,profile,distance}
})
