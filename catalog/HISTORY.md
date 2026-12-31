# The earlier observatory and its evidence

This audit compares nine branch snapshots from 2026-12-31. It uses
[research/e8-harmonic-recovery](https://github.com/kaibuzz0/the-sound-of-creation/tree/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00) as its reference. The links below pin the exact commits reviewed.

**All eight earlier tips are ancestors of the reference.** Every file path at
those tips survives there. The reference retains the same web files and
portable download as the audited main commit. Its additions since main are
the 900-record collection, its search script and five packet study files,
alongside README changes. The 28-file portable edition contains none of
those seven additions. A future website needs a deliberate import step.

## Where the work entered the repository

“Files” counts tracked blobs, including tests and workflows. “Behind” counts
commits reported by GitHub when comparing each tip to the reference, including
merges. These are overlapping snapshots of a single history.

| Pinned snapshot | Files | Behind | What to recover or retain |
| --- | ---: | ---: | --- |
| [genesis-v11-1-integration](https://github.com/kaibuzz0/the-sound-of-creation/tree/d993012997708bff7ce61ec27d8e271541cbcae8) | 16 | 116 | The [preliminary G01–G22 register](https://github.com/kaibuzz0/the-sound-of-creation/blob/d993012997708bff7ce61ec27d8e271541cbcae8/research/genesis-register.json), two E8 JSON catalogues and 20 interactive chapters. |
| [final-production-observatory](https://github.com/kaibuzz0/the-sound-of-creation/tree/f6ce450ec5dfe712c72020a3dfb3ab57a9e1c0e2) | 35 | 105 | [Shared mathematical models](https://github.com/kaibuzz0/the-sound-of-creation/blob/f6ce450ec5dfe712c72020a3dfb3ab57a9e1c0e2/research/models.js), numerical controls, four historical sources, local fonts and an expanded register. |
| [stable-pages-offline](https://github.com/kaibuzz0/the-sound-of-creation/tree/716ca657df714581881bd4a609139d414d9a6c55) | 36 | 103 | First checked-in portable ZIP in this sequence. Its [checker](https://github.com/kaibuzz0/the-sound-of-creation/blob/716ca657df714581881bd4a609139d414d9a6c55/tests/portable-check.py) also reads the publishing workflow. |
| [pages-one-publisher](https://github.com/kaibuzz0/the-sound-of-creation/tree/0c7572b4efa25449b430c3c4b596857a47ba5ccc) | 36 | 101 | [Publisher selection and package checks](https://github.com/kaibuzz0/the-sound-of-creation/blob/0c7572b4efa25449b430c3c4b596857a47ba5ccc/.github/workflows/pages.yml). Same ZIP as the preceding snapshot. |
| [production/voice-harmonics-20261227](https://github.com/kaibuzz0/the-sound-of-creation/tree/ab719840df09c99cc60f98dd2984012bce676707) | 40 | 97 | [Local pitch and phase fits](https://github.com/kaibuzz0/the-sound-of-creation/blob/ab719840df09c99cc60f98dd2984012bce676707/research/voice.js) and [600 synthetic frame tests](https://github.com/kaibuzz0/the-sound-of-creation/blob/ab719840df09c99cc60f98dd2984012bce676707/tests/voice.cjs). |
| [production/genesis-word-study-20261227](https://github.com/kaibuzz0/the-sound-of-creation/tree/e2cde14a36b4c35421063af5a1571744b0e4a2d6) | 43 | 93 | [Six-word study](https://github.com/kaibuzz0/the-sound-of-creation/blob/e2cde14a36b4c35421063af5a1571744b0e4a2d6/research/word-study.js), reversal and count controls, pinned comparison of three readings. |
| [main](https://github.com/kaibuzz0/the-sound-of-creation/tree/7181270f176898aa6f7be70df3e8163cf0848e17) | 43 | 92 | Identical Git tree to the preceding word-study tip. Use this as the baseline for web compatibility. |
| [sounds-to-matter](https://github.com/kaibuzz0/the-sound-of-creation/tree/854f928fbebbf41911f12e5c5340209b769c5da9) | 45 | 1 | [Revision 82](https://github.com/kaibuzz0/the-sound-of-creation/blob/854f928fbebbf41911f12e5c5340209b769c5da9/sounds-to-matter.json) and [search utility](https://github.com/kaibuzz0/the-sound-of-creation/blob/854f928fbebbf41911f12e5c5340209b769c5da9/sounds-search.py). |
| [research/e8-harmonic-recovery](https://github.com/kaibuzz0/the-sound-of-creation/tree/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00) | 50 | 0 | [Reproductions and follow-up experiments](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/packets/README.md). |

## Corrections that matter when combining results

- **Source bundle.** The [older manifest](https://github.com/kaibuzz0/the-sound-of-creation/blob/d993012997708bff7ce61ec27d8e271541cbcae8/research/source-manifest.json) records an 888,590-byte local ZIP. The [published manifest](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/research/source-manifest.json) describes an 888,133-byte archive. The four filenames, byte counts and SHA-256 values agree across both manifests. The packaged members each passed verification. The historic local container was unavailable for direct comparison. The [archived acceptance note](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/research/RELEASE-CANDIDATE.md) predates completion of the upload.
- **Root numbering.** The [catalogue](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/research/e8-roots.json) uses one-based IDs. The [comparison panel](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/research/field.js#L456) maps the PDF's positive vectors 005 and 013 to catalogue 008 and 016. Local 005 and 013 have opposite signs. Join records by the eight coordinates. Both pairs give the same overlap example.
- **Distinct four-channel claims.** G17 chooses four signed levels from twelve, with 16 successful subsets among 495. Keeping all twelve magnitudes gives 40 signatures. PKT-01 uses four cosine/sine pairs, eight real coefficients in total. PKT-02 keeps only four pair powers and gives 11 signatures. These counts answer different measurement questions. Store the basis, timing assumption, sign convention and retained measurements with every comparison.
- **Historical versus repeated phase trials.** Every original G01–G22 field survives in the [expanded register](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/research/genesis-register.json) under the same ID and its `previous` object. G03 records an earlier maximum amplitude error of 5.33 × 10⁻¹⁵. The [new grid](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/research/models.js#L219-L221) uses three bases, three sample counts and twelve phase choices. Its 108 checks yield 3.44 × 10⁻¹⁵. Original trial inputs are unavailable, so keep both results labeled.
- **Word provenance.** The [word-study notes](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/README.md) credit *Genesis Chapter 1 Decoded* p. 8 separately from the four archived originals. A future source list should mark the page as an external dependency until it is available for review.

## Experiments worth exposing in a future index

| Reader question | Evidence to open | Limit or comparison to retain |
| --- | --- | --- |
| Can a projection hide neighbors? | [Geometry and recovery tests](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/tests/models.cjs) | The first two coordinates collapse 1,680 of 6,720 edges. The Coxeter plane separates all 240 points. The separate 19,440 erasure trials each omit one known channel per triple. |
| How dependent is the verse pattern on boundaries? | [Grouping tests](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/tests/models.cjs#L88-L91) | Moving a boundary gives 3, 5, 7 in place of 3, 5, 8. Of 40,959,555 groupings, 8,492,928 preserve the additive relation. This is an after-the-fact sensitivity check. |
| Can an apparently successful model fail a control? | [Saved model results](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/research/verification.json) | Keep the balanced phase case and spurious memory state. Across the 25 stored weighted graph trials, the harmonic method hits the exact optimum 3 times, greedy 16 and random 1. These counts describe five particular graphs. |
| Can a 432 Hz component change harmonic number? | [Voice controls](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/tests/voice.cjs) | H3 of 144 Hz and H4 of 108 Hz share the same frequency. For the synthetic pair the normalized amplitude distance was 0.000103, rising to 0.218219 with H5 removed. These are generated signals. |
| What does cue counting discard? | [Word controls](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/tests/word-study.cjs) | Reversing a cue pair keeps its counts. The 64 ordered pairs yield 36 vectors, 28 of them catalogue roots. Six words plus 64 pairs give 840 single erasures. Maximum recovery error was 4.44 × 10⁻¹⁶. |
| What else is inside the original page? | [Listening and geometry](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/index.html#L176-L179), [cantillation notebook](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/index.html#L122-L123), [guessing control and curriculum](https://github.com/kaibuzz0/the-sound-of-creation/blob/7181270f176898aa6f7be70df3e8163cf0848e17/index.html#L333) | Index four Mandarin and six Cantonese modeled contours, star-polygon cycles, polar roses, the recording-source field, four-choice guessing with a 25% chance baseline and the seven-day study. Keep personal notes on the reader's device. |

## Verification and open work

The audit compared recursive Git trees and commit ancestry. Six earlier
snapshots were reconstructed in isolated directories with file contents
checked against their Git blob IDs. Running each version of
`node tests/site-check.cjs` passed for integration, final observatory,
stable offline, single publisher, voice and main using Node 24.24.0 and
Python 3.12.16. The bundled ZIP comparisons passed for stable and single
publisher (25 files each), voice (27) and main (28). All literal HTML IDs
in the earlier snapshots remain among the 397 in main.

These are static and numerical checks. Live publication, browser behavior,
physical-device audio, independent recordings, specialist review of the
historical and lexical claims and manual accessibility checks remain separate
tasks. Preserve the chapter links, distinct evidence labels and local-only
journals when testing a future site.
