# Do the same 13 groups appear in a drawing and an echo?

**No.** Both methods sort 240 points into 13 groups, but they put different points together. Try three roots in the [echo lab](https://kaibuzz0.github.io/the-sound-of-creation/explore/#lab/echo/8). Leave the equal echo and 540 Hz timing tone on. The first two coordinates tell you which points overlap in the flat view.

| Root | First two coordinates | Wave left after the echo |
| --- | --- | --- |
| [8](https://kaibuzz0.github.io/the-sound-of-creation/explore/#lab/echo/8) | 1, 0 | 216 Hz |
| [6](https://kaibuzz0.github.io/the-sound-of-creation/explore/#lab/echo/6) | −1, 0 | 216 Hz |
| [24](https://kaibuzz0.github.io/the-sound-of-creation/explore/#lab/echo/24) | 1, 0 | 432 Hz |

Switch from 8 to 6. The first coordinate changes sign but the wave stays the same. Switch to 24. The first two coordinates match 8 again, yet twice as many waves fit in the same time.

## What the calculation tests

The [flat view](https://github.com/kaibuzz0/advanced-geometry/blob/10208727f82143f0f784d674e505a54e685384b2/e8_transform/core.py) reads the first pair of coordinates. In the original four-tone packet, that pair controls 108 Hz. An equal copy delayed by eight of 16 samples cancels every odd harmonic, including 108 Hz and the timing tone. Only the second and fourth harmonics survive. The [echo model](../explore/lab.js) compares all 16 possible integer starts of a noiseless, repeating cycle. The lab rounds samples to nine decimal places. This is a simulation using the original encoding in ECH-02. The [rotated encoding](../packets/ECHO.md) is a separate experiment.

Across all 28,680 unordered pairs of distinct roots, **3,216** match only in the flat view, **2,486** match only after the echo, **802** match both ways and **22,176** match neither way. Knowing the flat position separately as well as the echoed wave yields 41 groups. Only four contain a single root. The echo alone cannot supply the missing position.

**Control with a 648 Hz reference.** This sixth harmonic survives. It determines the start modulo eight samples, enough to recover the second and fourth pairs. The echo alone gives 49 groups, 24 of them singletons. Supply the first pair separately and only the third pair remains unknown. This gives 137 groups and 60 singletons. We can check this result against ECH-01. Swap the third and fourth coordinate pairs, then use its two-sample echo with a known start. It erases the fourth pair. Every candidate list now agrees under the swap.

Run `node catalog/projection-echo.cjs` from the website repository to [repeat the comparison](projection-echo.cjs). The script uses the website's one-based IDs and checks all 240 lists under the swap. A separate check matched the lab's candidate lists to the [integer census](https://github.com/kaibuzz0/e8-mathematical-engine/blob/29cf27c536023cef3c14b52d7cfae38cc2d4e671/e8_echo.py) by coordinate tuple for no pilot and harmonics 5, 6 and 7.

## Coverage on 31 December 2026

The review covered 19 selected files on three public `research/sounds-catalog` branches. All 19 matched the Git blobs at the linked commits. Each branch was ahead of its default branch. These checks cover the selected tools and revision 83 only.

- **[Advanced Geometry](https://github.com/kaibuzz0/advanced-geometry/tree/10208727f82143f0f784d674e505a54e685384b2)** · Seven files, four commits ahead of main. The graph audit matched all ten NBR results. The sampled symmetry test accepted the 112 integer roots, yet the eighth reflection moved 56 outside that set. The Coxeter view separated all 240 roots.
- **[E8 Mathematical Engine](https://github.com/kaibuzz0/e8-mathematical-engine/tree/29cf27c536023cef3c14b52d7cfae38cc2d4e671)** · Nine files, three commits ahead of master. The timing and echo checks matched PKT-07 through PKT-09 and ECH-02. The inventory still has 27 edges pointing to 22 undeclared names. A filename cannot establish a paper's findings.
- **[Github-gold](https://github.com/kaibuzz0/Github-gold/blob/07eeb2757c650c37e220fa631faa489263992ecf/research/2026-12-31-sounds-research.md)** · Three files, two commits ahead of main. Its [website reference](https://github.com/kaibuzz0/the-sound-of-creation/tree/8eabb832f6f5f948815076de1483749d755bd43e) has identical archive and packet study files. Count this as one evidence source. The updated lab adds a separate calibration experiment.

For a physical follow-up, test whether [MCAP](DIRECTORY.md#tools-and-reusable-checks) preserves drive and response timestamps, missing samples, units and calibration through a round trip. Keep a measured response separate from the frequency assumed in the [ripple model](https://kaibuzz0.github.io/the-sound-of-creation/explore/#lab/ripples). MCAP, DuckDB-Wasm and whisper.cpp remain unevaluated leads here.
