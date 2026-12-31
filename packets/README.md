# Which E8 root did the cycle encode?

**A redesigned four-tone signal identifies all 240 roots even when the
cycle starts between samples.** Both ends must use the new coordinate
rotation. An existing revision 82 signal still needs timing information
to distinguish four otherwise identical possibilities.

These are calculations on synthetic periodic signals. They establish
which labels can be distinguished under the stated model. The choice of
108 Hz is a scale convention. The tests also reproduce the same samples
at bases of 100 and 137 Hz when the sample rate scales with the base.
No microphone, physical resonator or material response is involved.

[When two copies of a tone make silence](ECHO.md) tests a reflected signal, a receiver with the wrong gain and a case where opposite labels become indistinguishable.

## Repeat the study

Run in the repository root with Python and NumPy. The saved
[per-seed measurements](results.json) used Python 3.12.16 and NumPy 2.3.5.
Setting one BLAS thread avoids overhead from the small matrix products.

```sh
python3 sounds-search.py sounds-to-matter.json --audit
python3 sounds-search.py sounds-to-matter.json PKT-08 --depth 0
OPENBLAS_NUM_THREADS=1 python3 -B packets/test_study.py -v
OPENBLAS_NUM_THREADS=1 python3 -B packets/echo_noise.py
OPENBLAS_NUM_THREADS=1 python3 -B packets/echo_grid.py
OPENBLAS_NUM_THREADS=1 python3 -B packets/select_mix.py
OPENBLAS_NUM_THREADS=1 python3 -B packets/study.py
```

[Archive revision 82](https://github.com/kaibuzz0/the-sound-of-creation/blob/854f928fbebbf41911f12e5c5340209b769c5da9/sounds-to-matter.json)
contains the original 900 records. This directory holds follow-up work
separately. The [tests](test_study.py) compare the signed coordinates
and order against the website catalogue and replay PKT-01 through PKT-10.
They also rerun the [new experiments](study.py) and check their output.
The website's twelve-channel encoding remains a separate model.

## What timing changes in the original signal

For sample j in one cycle of length N, build each cosine/sine pair of
columns of V as √2 times cos(2πkj/N) and sin(2πkj/N), k = 1 through 4.
The root x is a row of eight real coefficients. The sampled row is
xVᵀ. At N = 16 and a base of 108 Hz, the sample rate is 1,728 samples/s.
The basis has VᵀV = 16 I, so multiplication by V/16 recovers an aligned x.
This part follows from Fourier orthogonality for any eight coefficients.

| Replay | Observation |
| --- | --- |
| PKT-01, 02 | All 240 roots round-trip within 10⁻¹⁴ per coordinate. Four powers alone leave 11 groups, none a singleton. |
| PKT-03 | Eight samples lose the fourth sine. Nine recover full rank. |
| PKT-04, 05 | 288 of 560 choices of three sample positions separate this finite catalogue. Each still leaves five free directions for an arbitrary vector. |
| PKT-06 | At noise SD 0.10, positions 1, 2, 7 give 7,588 correct labels out of 7,680 versus 6,149 for 0, 1, 2. Positions start at zero. |
| PKT-07, 08 | A four-sample slip gives 236 wrong but exact catalogue fits. Unknown integer starts leave 60 classes of four. |
| PKT-09 | Phase-locked reference harmonics 5, 6 and 7 give 240, 132 and 240 classes at the original pilot coefficient 0.25. |
| PKT-10 | At fixed total power and noise SD 0.5, increasing the pilot coefficient from 2 to 4 improves timing but drops correct labels from 3,500 to 2,116 out of 3,840. All 21 rows are replayed. |

For a uniform prior on roots and integer starts, even an optimal guess
within a class succeeds only 25% of the time without extra information.
The joint matcher in this study reports a tie in all 3,840 clean
unreferenced trials. A five-cycle pilot at 540 Hz fixes an **integer**
start because 5 and 16 are coprime. A continuous start leaves five
possible offsets from that pilot alone.

## A four-tone alternative with no pilot

The archive's ROT-08 and ROT-10 records suggest checking which rotations
preserve a catalogue and which projections keep labels distinct.
Apply two Householder reflections to each row before constructing V's
four coefficient pairs. Use the listed order.

- H(v) = I − 2vvᵀ/(vᵀv)
- u = (2, −3, −1, −2, −5, 1, 2, 4)
- w = (−2, −6, −3, 5, 3, −4, 2, −5)
- y = x H(u) H(w)

The two reflections together form a rotation. They preserve inner
products and mean square power. The inverse uses the reverse order.
We chose these normals in an [exploratory search](select_mix.py) over small integer
vectors. Among 842 candidate pairs with squared lengths in 16, 32, 64
or 128, we retained 550 candidates with 120 different power signatures and
no silent bands, then ranked by the smallest distance between different
labels across the 16 relative shifts. This selection favors the integer
grid. It gives one reproducible design with no claim of optimality.

**Why the label survives any circular delay.** Form zₖ from the cosine
coefficient plus i times the sine coefficient. A right delay of θ
radians at the fundamental multiplies zₖ by exp(ikθ). In the product

```text
B = z₁² × conjugate(z₂)
```

the two phase factors cancel. The [exact integer check](https://github.com/kaibuzz0/e8-mathematical-engine/blob/a785980757d9b3b2434ed2491ef424300d89c9ba/e8_timing.py)
finds **240 different B values** for the mixed catalogue. It uses
integers scaled by 4096 for each coordinate, with no trigonometric
rounding. Equivalently, the four powers leave only 120 opposite pairs.
All first and second harmonics are nonzero. No delay can negate both
at once because the square of −1 is +1. Reversing the signal polarity
itself would exchange opposite labels, so the polarity must be known.

On all 16 integer shifts, both the mixed design and an H5 pilot of
coefficient 1 identify **3,840 of 3,840** clean labels. The smallest
sample distances across distinct labels are 1.75181 and 1.27432
respectively. A finer scan over 1,024 relative start positions gives
1.32963 and 0.96144. These are sampled minima. The proof of distinctness
uses the phase cancellation and exact census above.

For 64 additional starts drawn uniformly over a cycle with NumPy
`default_rng(432)`, projecting each mixed packet back onto the eight
basis columns and matching B recovers **15,360 of 15,360** labels.
[The geometry package](https://github.com/kaibuzz0/advanced-geometry/blob/a23ae0c4fdd0dd6d2b9c169c761894627f2bfbd9/e8_transform/harmonics.py)
also estimates the delay from H1 and checks the full waveform before
accepting a noiseless match.

## Does a unique product make a good noisy detector?

**Use the whole waveform in noise.** At sample noise SD 0.5, changing
the decoder on the same H5 signals raises success from 80.31% to 97.38%.
The mixed signal achieves 96.89% with no pilot. A single B value is
sensitive to small errors. Its minimum spacing is only 0.00074444 in
product units, which differ from the sample distances above.

| Independent Gaussian noise SD | H5 first, then root | Joint H5 and root | Joint mixed signal | Mixed product alone |
| ---: | ---: | ---: | ---: | ---: |
| 0.25 | 19,010 | 19,198 | 19,200 | 4,029 |
| 0.50 | 15,419 | 18,697 | 18,603 | 1,431 |
| 0.75 | 11,190 | 15,256 | 13,777 | 799 |

Each cell counts correct labels out of **19,200**. For each seed from
108 through 112, take every combination of 240 roots and 16 integer
starts. Use one shared 3,840 × 16 standard-normal array per seed and scale
it for each row. Seed 108 repeats the original noise draw. Every full
packet has mean square two. The pilot coefficient is fixed at 1 before
normalization, so these figures compare specified settings without
optimizing pilot power. With H5 the gain is √(2/3).

The first detector estimates timing from the pilot alone. The joint
detectors score all 3,840 combinations by correlation, equivalent here
to minimizing distance because template energies agree. They reject
different labels tied within 10⁻⁹. The fourth detector uses only the
nearest B in the complex plane. The noisier trials assume an integer
grid. They do not establish a success rate for noisy fractional delays.

## How little information is enough in the clean model?

Keeping only mixed H1 and H2 still preserves B. Generate **only** 108 and
216 Hz and take five samples in one period at 540 samples/s. Here 540
is a sampling rate, and there is no pilot. The same 64 fractional cycle
positions give the following counts.

| Five-sample input | Correct labels out of 15,360 |
| --- | ---: |
| Two harmonics, exact samples | 15,360 |
| Two harmonics, noise SD 0.01, seed 216 | 15,033 |
| All four harmonics at this low rate, noiseless | 270 |

In the last row H3 and H4 alias into H2 and H1. The two-band model uses
fixed gain and has mean square power from 0.15039 to 1.88135 depending
on the root. Its results cannot be compared as equal-power noise trials.
It identifies a member of a shared finite list. Dropping four coordinates
loses information about unrestricted eight-dimensional inputs.

All experiments assume an entire periodic cycle, a matched clock rate
and no frequency-dependent filtering. Adjacent changing signals, clock
drift and room acoustics require separate measurements.

## Background

- [American Institute of Mathematics, What is E8?](https://admin.aimath.org/E8/e8.html) defines the finite coordinate set.
- [Cornell, Householder transformations](https://www.cs.cornell.edu/~bindel/class/cs6210-f09/lec18.pdf) gives the reflection formula.
- [Julius O. Smith, Fourier theorems](https://www.dsprelated.com/freebooks/mdft/Fourier_Theorems.html) describes the circular shift law.
- [Bendory and colleagues, Bispectrum Inversion with Application to Multireference Alignment](https://arxiv.org/abs/1705.00641) explains the role of shift-invariant features. The particular normals and numerical counts here come from this project's experiments.
