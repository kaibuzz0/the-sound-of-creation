'use strict'
const assert = require('node:assert/strict')
const V = require('../research/voice.js')
const wave = (hz, amp=.35) => Float64Array.from({length:V.size}, (_,i)=>amp*Math.sin(2*Math.PI*i*hz/V.rate))
const near = (x,y,tol) => assert.ok(Number.isFinite(x)&&Math.abs(x-y)<tol, x+' versus '+y)
assert.equal(V.frameCount({length:799}),0)
assert.equal(V.frameCount({length:800}),1)
assert.equal(V.frameCount({length:V.limit}),1197)
assert.equal(V.time(0),.025)
assert.equal(V.median([null,null]),null)
assert.equal(V.median([142,118,null]),130)
for(const f of [71,89,100,108,144,183.7,216,324,399])near(V.pitch(wave(f)),f,.1)
for(const f of [40,440,540])assert.equal(V.pitch(wave(f)),null)
for(const frame of [new Float32Array(800),wave(108,.00001),wave(0).fill(.4),wave(108).subarray(0,500)]){
  assert.equal(V.pitch(frame),null)
  assert.equal(V.fit(frame,108),null)
}
for(const f of [undefined,null,Infinity,0,60,401])assert.equal(V.fit(wave(108),f),null)
let seed = 381
const noise = () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)-.5
assert.equal(V.pitch(Float32Array.from({length:800},noise)),null)
// Independent construction with DC, both phase axes, non-integer periods and all 12 pairs.
for(const f of [70,100,108,143.39,216,400]){
  const x = Float64Array.from({length:800},(_,i)=>{
    let y=.19
    for(let n=1;n<=12;n++) {
      const t=2*Math.PI*i*f*n/16000
      y+=Math.sin(t)*.1/n-Math.cos(t)*.002*n
    }
    return y
  })
  const result = V.fit(x,f)
  near(result.dc,.19,1e-12)
  near(result.error,0,1e-12)
  for(const b of result.bins){
    near(b.u,.1/b.n,1e-12)
    near(b.v,-.002*b.n,1e-12)
    near(b.hz,b.n*f,1e-12)
  }
  near(V.synth(result,31/16000)+result.dc,x[31],1e-12)
  near(V.synth(result,0,5),-.01,1e-12)
  const noisy = V.fit(x.map(a=>a+.05*noise()),f)
  assert.ok(noisy.error>.08 && noisy.error<.25)
}
for(const kind of ['pair','missing','contour'])for(const side of [0,1]){
  const clip = V.example(kind,side)
  assert.equal(V.frameCount(clip),100)
  for(let i=0;i<100;i++){
    const frame=V.frame(clip,i), hz=V.pitch(frame)
    const target = kind==='contour' ? [120,180][side]*2**(.4*Math.sin(Math.PI*i/99)) : [108,144][side]
    near(hz,target,kind==='contour'?1.1:.01)
  }
  const frame = V.frame(clip,50), model = V.fit(frame,V.pitch(frame))
  // A changing pitch is not stationary over the 50 ms fit. Test its
  // approximation separately from constant tones, including the silent H5.
  const amplitudeTolerance = kind==='contour' ? .0002 : .00001
  near(model.bins[2].amplitude,.16,amplitudeTolerance)
  near(model.bins[4].amplitude,kind==='missing'&&side===1?0:.08,amplitudeTolerance)
  if(kind==='contour')assert.ok(model.error>.001 && model.error<.02)
  if(kind==='pair' && side===1){
    assert.ok(model.error<.002)
    const fixed = V.fit(frame,108)
    assert.ok(fixed.error>.8)
    near(model.bins[2].hz,fixed.bins[3].hz,.03)
    assert.ok(fixed.bins[3].amplitude>.14)
  }
}
console.log('PASS voice analysis, 600 synthetic frames, joint phase recovery, H5 omission, changed reference, silence, noise and out-of-range examples')

// Comparing proportion profiles factors out gain and phase. No distance is defined for silence.
{
 const amplitudes = a=>V.profile({bins:a.map(amplitude=>({amplitude}))})
 const a = amplitudes([3,4])
 assert.deepEqual(a,[.6,.8])
 assert.equal(V.distance(a,amplitudes([6,8])),0)
 assert.equal(V.distance(a,null),null)
 assert.equal(amplitudes([0,0]),null)
 assert.equal(amplitudes([NaN,1]),null)
 near(V.distance(amplitudes([1,0]),amplitudes([0,1])),Math.SQRT2,1e-12)
 const scan = (kind,k)=>{
   const samples = V.frame(V.example(kind,k),50)
   return V.profile(V.fit(samples,V.pitch(samples)))
 }
 const reference = scan('pair',0)
 const original = V.distance(reference,scan('pair',1))
 const changed = V.distance(reference,scan('missing',1))
 assert.ok(original<.001)
 near(changed,Math.sqrt(2-2*Math.sqrt(81/85)),.001)
 console.log('PASS amplitude distance at different pitches',original,'and after omitting H5',changed)
}
