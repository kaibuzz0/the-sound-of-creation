# The Sound of Creation research index

**31 December 2026 · Sounds to Matter revision 83 · 1,000 records**

[Explore the 20 chapters](DIRECTORY.md#website-chapters) · [Follow the 15 questions](DIRECTORY.md#questions-to-revisit) · [Find a tool](DIRECTORY.md#tools-and-reusable-checks) · [Check a source](DIRECTORY.md#source-identities) · [Browse 102 sections](DIRECTORY.md#archive-sections) · [Trace earlier editions](HISTORY.md)

Start with a question. **Can four tones identify all 240 roots?** Look up PKT-01 for the aligned experiment, PKT-07 for unknown timing and PKT-09 for pilot choice. Then compare G17, which asks how many of twelve *individual signed values* suffice. The measurements differ. Each tone in the first experiment carries two real coefficients.

## Revision 83 at a glance

The [ten new series](../studies/README.md) contain 100 numerical experiments. In the [running atlas](../explore/index.html), use **New studies** to see just these records or one series of ten. Filtering only by `synthetic-executed` returns 118 records because 18 already carried the label in revision 82.

- **Timing control.** Compare `PKT-09` with `ECH-02`. The [echo preset](../explore/index.html#lab/echo) adds a delayed copy to both the reference and the payload. At unit gain and an eight-sample delay, the 540 Hz reference cancels. Only 13 distinguishable groups survive.
- **Geometry control.** Compare `PLN-09` with `PLN-10`. A rotated plot can fit every displayed point while assigning every label incorrectly. A known reference can restore the labels under the tested transformation.
- **Measurement control.** Compare `CAP-02` with `PAT-01` in the [ripple lab](../explore/index.html#lab/ripples). Check which frequency the liquid is assumed to follow and whether you are measuring adjacent nodes or a complete wavelength.

[Compare the flat drawing and the echo](PROJECTION-ECHO.md). Both produce 13 groups. Points 8 and 24 land in the same spot, yet their echoes differ by an octave.

[Test two drives in the ripple tank](WATER.md) and [review the listening screen](LISTENING.md).

### Counting connections

Each archive link has a direction and a relation label. Several links can describe the same pair of IDs. For navigation, the reader can traverse each link in either direction.

| Collection | Records | Sections | Links | Distinct unordered pairs | Connected groups |
|---|---:|---:|---:|---:|---|
| [Revision 82](HISTORY.md) | 900 | 92 | 1,613 | 1,498 | 854 and 21, plus 25 singletons |
| [Revision 83](../sounds-to-matter.json) | 1,000 | 102 | 1,903 | 1,788 | 954 and 21, plus 25 singletons |
| Revision 83 with [guide joins](navigation.json) | 1,000 | 102 | 1,929 | 1,814 | One group of 1,000 |

Each addition points to two earlier records in the largest group. The ten series also contribute nine predecessor links each. Together these add 290 archive links. The 27 groups require at least 26 joins to connect. The guide supplies exactly 26 with reasons and keeps them outside the archive. A link suggests what to read next. It cannot establish causality, independent replication or use of a dataset.

## What the earlier review recovered

| Question | Result | Where to check |
|---|---|---|
| Did older branches contain missing work? | All eight earlier tips were ancestors of the reference. The ZIP at the audited main commit omitted the archive, search script and packet study. | [Edition history](HISTORY.md) |
| Which drawings hide real distinctions? | The first two coordinates show 13 positions. A Coxeter plane separates all 240 into eight rings. A 112-root set accepted by the sampled analyzer fails a full reflection check for 56 roots. | [Geometry audit](https://github.com/kaibuzz0/advanced-geometry/blob/8972b797a7df019b5c3d3adb29917f8d6a0434f1/RESEARCH-INDEX.md) |
| What was buried in general physics? | [Richter’s paper](https://arxiv.org/abs/0704.3091) gives 30-fold E8 symmetry. Four historical inventories also leave 22 concept names unresolved. Keep those gaps visible. | [Literature inventory](https://github.com/kaibuzz0/e8-mathematical-engine/blob/5bc6021cc60cae7c42a9cb3d845c56d14526c8b4/RESEARCH-INDEX.md) |
| Does any extra tone resolve timing? | The original 16-sample trials have 60 classes without a pilot. Harmonics 5, 6 and 7 produce 240, 132 and 240. A different four-tone encoding also works in the ideal model. Both ends must use that encoding. | [Packet replay and noise comparison](../packets/README.md) |
| Is harmonic reasoning established? | In the saved graph trials the harmonic method reached the exact optimum 3 times in 25. Greedy reached it 16 times. A matched-budget AI evaluation remains open. | [Historical controls](HISTORY.md#experiments-worth-exposing-in-a-future-index) |
| Which other tools might help? | The directory covers 34 locally checked entries, 9 inspected entries and 3 leads. The count includes existing programs, tests, reusable patterns and candidate dependencies. | [Project catalogue](https://github.com/kaibuzz0/Github-gold/blob/a8fc598652a029aa797df4fbfb10f83db333a5aa/research/2026-12-31-sounds-research.md) |

## Repeat the ESCAPE comparison

The Genesis Harmonic Engine and Genesis Gateway frameworks guided the checks. The [independent script](channel_check.py) implements the two signal models used for G02 and G03. It needs only the Python standard library. The experiment is numerical. It uses no microphone, material sample or human voice.

For a base frequency f, take M samples at times j/(Mf) for j from 0 to M−1. Build twelve sine columns at harmonics 1 through 12, each scaled by √2. For quadrature, append the twelve matching cosines. Form a signal from signed coefficients, then recover them by projecting onto each column and dividing by M. The same 64 input vectors from seed 108 are used at 100, 108 and 216 Hz. The sine model takes their first twelve values.

| Samples per cycle | Largest sine coefficient error | Largest quadrature coefficient error | Interpretation |
|---:|---:|---:|---|
| 24 | 0.996 | 0.996 | Every sample of the twelfth sine is mathematically zero. |
| 25 | < 8 × 10⁻¹⁵ | < 8 × 10⁻¹⁵ | Both bases recover the inputs to floating-point precision. |
| 64 | < 8 × 10⁻¹⁵ | < 8 × 10⁻¹⁵ | More samples preserve orthogonality over the full cycle. |

The 64-sample control spanning 85% of a cycle at 108 Hz gives a maximum deviation of 0.209 from the identity in the normalized Gram matrix. Direct projection then loses its guarantee. This is a test of that decoder. A different fit may succeed. Keeping samples per cycle fixed scales the sample rate with the base, so the trial establishes no special advantage at 108 Hz. The separate four-tone packet study has a different sampling requirement.

## Use offline

Run from the repository root with Python 3.9 or newer. These commands read the checkout and write results to standard output.

```sh
python3 -B -m studies.release
python3 -B catalog/index.py audit
python3 -B catalog/index.py find ECH-02
python3 -B catalog/index.py find G15
python3 -B catalog/index.py find pitch estimator
python3 -B catalog/index.py path ECH-02 PKT-09 --original
python3 -B catalog/index.py path TTV-09 CLK-11
python3 -B catalog/index.py path PKT-10 PKT-07 --original
python3 -B catalog/index.py export
python3 -B catalog/channel_check.py
python3 -B catalog/test_index.py
```

- **Find** searches metadata, tools, chapters, questions and source notes. An exact ID includes its related items. All G01–G22 entries match the website register field for field. The index preserves original letter case. Use [sounds-search.py](../sounds-search.py) for raw excerpts.
- **Path** finds a shortest route in either direction and retains the actual direction and labels of each link. Use `--original` to exclude guide joins. The route between `TTV-09` and `CLK-11` then disappears.
- **Export** returns schema 1 with archive metadata, path arrays into [the current JSON](../sounds-to-matter.json), aliases, links, separate guide joins, tools, sources, questions and chapters. Check the archive checksum before resolving paths. Original status tags remain attached. Source checks establish publication or resource identity only. A replay covers the specific tests described in the linked study.
- **Maintain** the [chapter map](chapters.json), [tools](tools.json) and [navigation notes](navigation.json) separately from the archive. Regenerate the directory with `python3 -B catalog/index.py directory > catalog/DIRECTORY.md` and rerun the tests. A new archive revision needs a fresh coverage and checksum review.

## Choose the right evidence

Use [the catalog audit](index.py) to check the exact archive digest, record paths and navigation. Use [the study verifier](../studies/release.py) to recover the original 900 records and recompute the 100 additions. These checks answer different questions. Recomputing a formula under the same assumptions does not test a real instrument.

For one result, read the method and limits before following links. A bibliographic lead points to possible reading. A checked source identifies a publication or resource. A synthetic study tests a stated model. The archive carries the original labels forward even when this guide includes a later source check.

The [earlier website review](HISTORY.md) predates the atlas import. Use stable chapter anchors for links because two historical chapter headings share a number. The [phone edition](../README.md#phone-edition) embeds the archive for offline search, while the full website also provides voice and journal tools. The study files and exported numerical results contain no personal journal or recording data.
