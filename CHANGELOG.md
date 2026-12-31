# Release notes

## Start with sound · v15 · 2026-12-31

- Try Low, Mid or High, with a wave you can see and an echo you can switch on. Show me walks through all five steps. A local English voice can explain the controls and each chapter on supported devices.
- Compare pairs in Hear the dots, carry a pitch into the water simulation and hear the drive and surface separately. Ripple links preserve all five settings.
- Export the observatory and research atlas together as one offline HTML file. Keep the smaller atlas builder and the complete ZIP.
- Open the left menu, search in Chapters or use the original chapter picker. The 12-tone soundboard, five study paths and all 20 chapters remain available.
- Share now follows the current root and finding even after you change a selection. The signal lab includes a separate comparison of fixed and calibrated echo receivers.
- Cache v15 has 43 routes. The portable ZIP has 44 files. Close all earlier site tabs and installed windows to let a waiting update activate. Revision 83 and the existing journal keys are unchanged.

## Share by QR code

- The Share button opens a QR code at the top of the observatory and research atlas. Copy a public link, save a PNG or use the device share menu when available.
- The v14 cache includes 42 routes and the portable ZIP contains 43 files. Sharing works in the standalone atlas too.

## 3D research map · 2026-12-31

- Explore all 1,000 records in 3D from the home page, research chapter, atlas or record reader. Isolate one of three themes, search, rotate with touch or keyboard, and follow a path between any two records.
- Solid archive connections and dashed editorial guides keep the source data separate. Turn off guides to check which routes remain. The revision 83 JSON and all research links are unchanged.
- The v13 cache includes 39 routes. The portable edition has 40 files. The single-file builder includes all map controls and records. Close existing site tabs and installed app windows after updating to activate the new worker.

## Research atlas · Revision 83 · 2026-12-31

- The home page opens the 1,000-record archive. Search from Research, follow 84 chapter assignments or open the exact register entry behind any of the 22 website findings.
- Take a numbered E8 root from the observatory to the echo experiment and back. Compare a timing reference with and without a reflected signal, explore channel sampling or adjust two standing waves in the ripple tank. These are numerical studies.
- Browse 46 tools and 15 research questions, trace routes through 1,903 archive links and 26 editorial joins, and export individual records or lab trials. The 100 new studies include replay code and checks for preservation of the previous 900.
- The v12 offline cache includes 36 routes. The portable ZIP has 37 files including startup instructions. Save your journal and close every open site tab and app window before reopening to activate an update. Existing journal and bookmark keys are unchanged.

## Genesis 1:3 word study · 2026-12-27

- Added six linked Hebrew word readings within Scripture. Kept the text, KAI’s devotional cues, the new counting rule and actual voice measurements distinct.
- Added ordered and combined listening, reversal, a check against the full E8 catalogue, selectable single-channel erasure and numerical recovery. Export the selected word with all 64 ordered cue pairs, or add a reflection to the journal.
- Added a memory-only pinned comparison to Voice study. Both distances use the same current A. Recording labels survive navigation from Scripture or the language library. No recordings or filenames enter the export.
- Preserved the 20 chapters and storage keys. Added regression checks for 840 erasures, the missing-H5 control, pinned WAV measurements, direct links and offline study. Cache v8 has 27 requests. The portable ZIP contains 28 files including START.txt.

## Voice comparison · 2026-12-27

- Linked the Genesis reading of *yehi* and all 28 library prompts to the existing voice chapter. Compare two selected frames on a shared scale with a pitch estimate per clip or fixed 100, 108 and 216 Hz references.
- Added fitted playback, individual partials, reconstruction error, JSON measurements and journal notes. Preserved pitch CSV and the changing-pitch example. Each new playback stops any previous laboratory sound.
- Added a control with H5 omitted, tests of 600 generated frames and independent WAV fixtures. Checked short lags to reject strong high tones such as 440 Hz that previously appeared at half their frequency. Other octave errors remain possible.
- The v7 service worker includes the two local voice modules. The portable edition includes 27 files. Deployment checks compare the modules and styles with the release.

## Observatory edition · 2026-12-26

[Pull request 2](https://github.com/kaibuzz0/the-sound-of-creation/pull/2) builds on [c4a6af9](https://github.com/kaibuzz0/the-sound-of-creation/commit/c4a6af9e17bb259b23d4405e3ef9ff8926647dda).

- Preserved all 20 chapter URLs, 28 prayer themes, three prayer formats, journal and bookmark keys. Updated the home, chapter order, small-screen controls, local typography and chapter links.
- Connected the twelve soundboard channels to Genesis, Hebrew reading notes, ratios, the signed mixer and the harmonic comparison. Added an editable verse-grouping check and displayed signed sum and difference components.
- Added the Coxeter-plane view, linked root inspector, paired listening and recovery. The positive vectors called 005 and 013 on page 9 of the PDF are 008 and 016 in this catalogue. Match by coordinates.
- Expanded G01–G22 with methods, counterexamples, demonstrations and downloadable results. Preserved earlier register statements under `previous`. Restored the four source files in a verified ZIP.
- Added mismatched windows, a 24-sample counterexample, controlled noise, phase dynamics with an uncoupled trace, editable associative recall and weighted cuts with exact comparisons through 16 vertices.
- Updated the offline shell to v6 with 24 cache requests. Corrected a race that allowed a stale readiness message. Added tests for package contents, real worker activation, offline exports, keyboard controls and narrow layouts.

### Portable download correction

Two successful Pages jobs published different file sets after the first merge. The built-in branch publisher finished last without the portable file. The repository now includes the verified ZIP from the custom build. The static check compares all 25 files with the working tree so either publishing route supplies a current download.

The release workflow now respects the configured publisher, names each package by run and attempt, and separates deployment retries from package creation. It checks the public files and ZIP after publication.

### Reading the results

[Reference run](research/verification.json) · [Register](research/genesis-register.json) · [Source manifest](research/source-manifest.json)

| Test | Interpretation |
| --- | --- |
| 240 roots, 56 neighbors each | Count each unordered adjacent pair once for 6,720 edges. In the first two coordinates, 1,680 edges shrink to points. |
| 57,600 reflections | Check each ordered root and normal pair for closure and involution. Opposite normals describe the same mirror. |
| 1,120 hexagons | Collapse cyclic order and reversal by sorting six root IDs. All six project to the origin in 80 cases. |
| 8 orbits of 30 | Step 15 negates every root. Predict 22 more positions from the first eight, for 5,280 comparisons. |
| 19,440 erasures | Remove one known channel in each of four triples, giving 81 masks per root. Two missing in the same triple defeat the sum rule alone. |
| 16 of 495 | Four signed channels distinguish every catalogue entry for 16 subsets. Coefficient magnitudes alone yield 40 signatures. |
| 108 phase cases | Fresh grid of three bases, three sample counts and twelve phase rotations. Historical inputs were unavailable. |
| 8,492,928 of 40,959,555 | Count of groupings retaining the additive relation among three distinct groups. Post-hoc sensitivity check only. |

New verification uses the local model and the supplied catalogue. Independent historical review, calibrated voice recordings, physical-device listening and a full assistive-technology audit remain outside this test evidence. See the [reproduction and rollback instructions](README.md).
