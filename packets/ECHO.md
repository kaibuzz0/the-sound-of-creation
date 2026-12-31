# When two copies of a tone make silence

Imagine a steady 108 Hz tone. Add an equally strong copy delayed by half a cycle, about 4.63 milliseconds. Every peak meets a trough. The sum is zero. Keep that delay and double the frequency to 216 Hz. The same delay now spans a whole cycle, so the amplitudes add.

Try the [echo lab](../explore/index.html#lab/echo). The 540 Hz timing tone disappears because it completes two and a half cycles in that delay. The 648 Hz tone completes three cycles and survives. These are calculations on periodic signals. A real reflection can change amplitude, delay and phase.

## What happens to an encoded label?

The [original experiment](../studies/signals.py) encodes each of 240 points in eight dimensions as four tones. In `ECH-02`, an unknown start on a 16-sample grid and the half-cycle echo leave 13 distinguishable groups, with or without the 540 Hz timing tone. The [independent echo census](https://github.com/kaibuzz0/e8-mathematical-engine/blob/29cf27c536023cef3c14b52d7cfae38cc2d4e671/e8_echo.py) finds 49 groups with the 648 Hz tone. Only 24 of those groups contain a single label.

**Follow-up simulation.** Use the [rotated encoding](README.md#a-four-tone-alternative-with-no-pilot) instead. It uses the same 240 points and changes the orientation of the coordinates before transmission. There is no extra timing tone. A receiver that knows the echo and signal polarity can still identify every label after the equal positive half-cycle echo. The old calculation fails because one of its inputs vanishes. A different pair of tones carries the answer.

| Copy added to the mixed signal | Silent harmonics among H1–H4 | Pair used | Distinguishable labels or groups |
| --- | --- | --- | --- |
| None | None | H1, H2 | 240 single labels |
| Same sign, delayed 2 samples | H4 | H1, H2 | 240 single labels |
| Same sign, delayed 4 samples | H2 | H1, H4 | 240 single labels |
| Same sign, delayed 8 samples | H1, H3 | H2, H4 | 240 single labels |
| Inverted, delayed 8 samples | H2, H4 | H1, H3 | 120 opposite pairs |

The last four rows use equal amplitudes. All rows assume one noiseless cycle of 16 samples at 1,728 samples/s, the same two reflections in the same order, and a fixed transmitter mean square of two. Received energies can differ. The unknown start can be fractional. These are separate results from the archive's original encoding.

## Why the pair works

Write each mixed cosine and sine coefficient pair as a complex number zₖ. A start shift of t samples multiplies it by exp(2πikt/16). A circular echo delayed d samples with real signed gain g adds a second factor hₖ = 1 + g exp(2πikd/16).

For a pair a, b where b is a multiple of a, use the product zₐ^(b/a) × conjugate(zᵦ). The two start phases cancel exactly. For received coefficients divide the product by hₐ^(b/a) × conjugate(hᵦ) when both channel factors are nonzero. The [check](echo_check.py) counts distinct products in the clean catalogue with rational arithmetic.

* Pairs (1, 2), (2, 4) and (1, 4) each give 240 values. For positive gain a harmonic can vanish only at unit gain, when the echo arrives half a turn out of phase in that harmonic. Doubling the harmonic then makes the echo in phase. At most one of H1, H2 and H4 can vanish, so at least one of these three pairs works for any **known positive single echo**.
* With the inverted half-cycle copy only odd harmonics remain. A half-cycle shift negates all of them, exactly undoing the sign change between opposite labels. Even the entire waveform cannot tell which label was sent. Pair (1, 3) yields 120 values, so there are no further collisions.

Recovering the label does not always recover the start. With only even harmonics, starts eight samples apart are identical. Unknown reflections, noisy samples, bandwidth limits and changing packets remain outside this result. Near a cancellation, dividing by a small channel factor can amplify noise.

## What if the receiver assumes the wrong echo?

Keep the 16 samples noiseless and shift the incoming cycle to the right by 2.125 samples. Choose the closest H2² × conjugate(H4) product in the complex plane. The fixed lookup assumes gain +1 and delay 8. The calibrated lookup uses the true gain and delay.

| Actual gain | Delay in samples | Fixed lookup | Calibrated lookup |
| --- | --- | --- | --- |
| +1 | 8 | 240/240 | 240/240 |
| +0.95 | 8 | 188/240 | 240/240 |
| +1 | 8.25 | 234/240 | 240/240 |

At +0.95, root 1 looks closer to root 8 than to itself in the fixed lookup. All 52 errors are outright mismatches. The code treats distances within 10⁻¹⁰ of the minimum as tied. None tied in these trials.

**A limited workaround.** At delay 8 the product scales by (1 + g)³. For positive g the direction stays fixed. Put the two rational components over a shared denominator and divide their signed integer numerators by their greatest common divisor. The catalogue gives 240 distinct directed rays, so direction alone identifies the label in this ideal case. The closest directions are only about 0.000575 radians apart. The closest pair is roots 123 and 211. A general channel can rotate the product. The noise trial below measures this limitation.

## Reproduce the check

Run `python3 -B packets/echo_check.py` from the repository root. It requires only the standard library. The script also synthesizes the signals and checks the products for all 240 labels at starts 0, 0.5, 4 and 13.71 samples. The five table rows and one further case with gain 0.6 and delay 3.5 give 5,760 waveform checks. Product errors must be below 10⁻¹¹. The finite trial grid tests the implementation. The phase identity above covers continuous starts.

## Does an exact solution survive noise?

Using only the direction of the product removes the strength error in the clean half-cycle example. That also discards a useful clue. Two products can point in almost the same direction and have quite different lengths.

In a separate **simulation**, hold the gain at +0.95 and the delay at 8 samples. Add Gaussian noise of standard deviation 0.05 to each received sample. Give all three receivers exactly the same observations. A correct result means the receiver selected the original label uniquely. No ties occurred with noise in these trials.

| Lookup | Correct without noise, out of 3,840 | Correct with noise, out of 19,200 | Range by seed, out of 3,840 |
| --- | ---: | ---: | ---: |
| Fixed gain +1 | 3,008 | 14,856 (77.38%) | 2,946–2,989 |
| True gain +0.95 | 3,840 | 18,363 (95.64%) | 3,648–3,687 |
| Direction only | 3,840 | 6,299 (32.81%) | 1,234–1,286 |

The calibrated decoder still made **837 errors**. Direction alone, perfect on the noiseless inputs, performed worst on every noisy seed. These results concern this one channel, noise level and scalar product. They do not settle which complete waveform decoder would work best, how to estimate the echo or what happens in a room.

### Repeat the paired trial

Run `OPENBLAS_NUM_THREADS=1 python3 -B packets/echo_noise.py` with NumPy. The [script](echo_noise.py) checks [per-seed counts](echo_noise.json) recorded with NumPy 2.3.5. A separate calculation using integer reflection matrices and Fourier synthesis and recovery reproduced all 15 noisy counts.

- Use all 240 rotated labels with starts 0.125, 1.125, …, 15.125 samples, in that order for each label. Each transmitted cycle has mean square two. There is no pilot or post-echo normalization.
- Generate independent standard normal elements in a 240 × 16 × 16 array ordered by label, start and sample, once per PCG64 seed from 9101 through 9105. Multiply by 0.05 and add after the echo. These are five noise draws over a fixed catalogue and start grid.
- Use the nearest complex product with the tie rule above. For direction only, divide both observed and reference products by their own magnitudes first. A silent input must tie all directions. No parameter fitting or seed selection is involved.

## Can we identify the root and still get the time wrong?

**Yes.** In a follow-up simulation the whole waveform identified all 19,200 noisy labels on two grids. Both searches missed the start 90 times. Every miss was exactly half a cycle, or eight samples.

The receiver knows the echo (+0.95 at eight samples), the polarity and the encoding. It tries all 240 labels at each allowed start on the same observations as the paired trial above. The matched grid is given the fractional offset. The finer grid tries every eighth of a sample through one period. Both grids include every true start. The integer grid misses every true start by at least ⅛ sample.

| Scoring rule and allowed starts | Clean labels / 3,840 | Noisy labels / 19,200 | Noisy label and time both correct / 19,200 |
| --- | ---: | ---: | ---: |
| Largest dot product, n + ⅛ | 352 | 1,711 | 1,627 |
| Least squared error, integers | 2,560 | 12,811 | 0 |
| Least squared error, n + ⅛ | 3,840 | 19,200 | 19,110 |
| Least squared error, all eighths | 3,840 | 19,200 | 19,110 |

Why the difference? For received samples y and candidate s, minimizing squared error maximizes 2⟨y,s⟩ − ‖s‖². The echo leaves candidate energies ranging from 4.56 to 119.31. A plain dot product favors strong candidates. Even a perfect clean match can lose.

A half-cycle shift preserves even harmonics and flips the odd ones. This echo leaves only 5% of the original odd amplitudes. If P is the sum of the squared H1 and H3 coefficient magnitudes before the echo, the two possible waveforms differ by squared distance 16 × (2 × 0.05)² × P = 0.16 P. A direct two-way comparison picked the half-cycle alternative 19, 22, 16, 17 and 16 times across the five seeds. At gain +1 these two starts would be indistinguishable.

Run `OPENBLAS_NUM_THREADS=1 python3 -B packets/echo_grid.py` with NumPy. The [checker](echo_grid.py) independently reconstructs the product counts from the archive using integer reflections and Fourier transforms, then verifies the [waveform results](echo_grid.json). It scores 3,840 candidates per input on the 16-start grids and 30,720 on the finer grid. A local run took 4.6 seconds with 66 MiB peak resident memory on Python 3.12.16 and NumPy 2.3.5. This is an offline experiment.

Scores within 10⁻¹⁰ of the best count as ties. No labels tied and no correct labels had a timing tie. Timing errors use the shorter circular distance in eighths of a sample, conditional on a correct label with unique timing. The matched and finer grids each accumulated 5,760 ticks across 90 errors, the maximum possible for that many errors. All true starts share the same fractional part. Accuracy at arbitrary continuous starts, unknown echoes and other noise levels remains open.

## Cross-repository checks on 31 December 2026

[Do the 13 groups agree?](../catalog/PROJECTION-ECHO.md) compares every pair. The replay shows which distinctions a drawing loses and which an echo loses.

The three public `research/sounds-catalog` branch tips named below were checked against [the website baseline](https://github.com/kaibuzz0/the-sound-of-creation/tree/b25a4009fa12fb0f39485cc05d8a036303e94ace). The scope was these three branches and their relevant source files. No archive records or tool ratings changed.

* [Advanced Geometry](https://github.com/kaibuzz0/advanced-geometry/tree/10208727f82143f0f784d674e505a54e685384b2) matched the coordinate set and all ten NBR results. Its projection audit mapped 240 points to just 13 positions in one view and to 240 in another. The 13 plotted positions and 13 echo groups count different things.
* [E8 Mathematical Engine](https://github.com/kaibuzz0/e8-mathematical-engine/tree/29cf27c536023cef3c14b52d7cfae38cc2d4e671) matched PKT-07 through PKT-09 and ECH-02. Its inventory still has 27 edges to 22 undeclared target names. A filename alone cannot verify a paper.
* [Github-gold](https://github.com/kaibuzz0/Github-gold/blob/07eeb2757c650c37e220fa631faa489263992ecf/research/2026-12-31-sounds-research.md) points to the same revision 83 archive and packet model. Its notes document the checks above. For a tank or plate experiment, the proposed MCAP test would check that timestamps, gaps and calibration survive a round trip. It remains a lead. Record both drive and measured response before comparing the [ripple model](../explore/index.html#lab/ripples) with a real surface.
