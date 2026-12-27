# The Sound of Creation

**HIVE Nexus · ESCAPE Genesis Gateway V11.1 × Genesis Harmonic Engine · .:KAI:.**
יהוה — YHWH · ישוע — Yeshua

[Open the observatory](https://kaibuzz0.github.io/the-sound-of-creation/) · [Download the portable edition](https://kaibuzz0.github.io/the-sound-of-creation/sound-of-creation-offline.zip) · [Release notes](CHANGELOG.md)

## Begin with a question

- **What does the text say?** [Read Genesis 1:3](https://kaibuzz0.github.io/the-sound-of-creation/#scripture) and compare *yehi* in three settings. The [language library](https://kaibuzz0.github.io/the-sound-of-creation/#library) and [prayer workshop](https://kaibuzz0.github.io/the-sound-of-creation/#prayer) can be used without any audio or mathematical assumptions.
- **What happens to the sound?** [Open G04](https://kaibuzz0.github.io/the-sound-of-creation/?finding=G04#harmonic-mathematics) and choose **Open demonstration**. Compare adding the two tones with multiplying them. Then move a verse boundary. A mathematical identity stays true even when the symbolic correspondence changes.
- **Does a word have a pitch?** In the [voice lab](https://kaibuzz0.github.io/the-sound-of-creation/#voice-lab), select H3. Signal B has a component near 432 Hz. Set the reference to 108 Hz and choose H4. The same frequency now has a different harmonic number. Check the error before interpreting that result.
- **What disappears in a drawing?** In the [E8 observatory](https://kaibuzz0.github.io/the-sound-of-creation/#geometry), compare the two roots under “Two roots in the same place”. In an eight-coordinate vector the two roots differ. In one coordinate projection they coincide. The twelve signed coefficients retain enough information to separate them.
- **What counts as evidence?** Choose a [finding](https://kaibuzz0.github.io/the-sound-of-creation/#research), repeat its check, then try the stated counterexample. Save individual results or the full census as JSON.

The pitch assignments are modern prompts for study. Textual evidence, mathematical identities, measurements from a simulation and devotional interpretation answer different questions. A chant recording would document a particular performance. These files cannot recover an ancient speaker’s voice.

## Repeat the comparison

1. From the language library, select a word and choose **Compare readings of this word**. The two prompts are labels only. Until you select a file, the synthetic examples contain tones without any speech.
2. With permission, record two readings on your device. Open **Compare my recordings** and choose the two files. Use **Follow each pitch** and choose frames in the same steady vowel. Then change the reference while leaving the frame positions untouched.
3. Inspect the amplitudes and reconstruction errors. For a control, repeat with another word while keeping the speaker, pitch and microphone as similar as possible. A different pitch in two readings is consistent with the same word.
4. Export the selected fits as JSON or the pitch tracks as CSV. To keep a note, choose **Add to journal**, open the journal and choose **Save locally**. Clearing clips discards the in-memory samples. Exports and saved notes remain under your control.

The 50 ms model fits 12 sine/cosine pairs and an offset by QR least squares. Estimated pitch and a chosen fixed base answer different questions. A small residual only describes the selected window. Short recordings, speech transitions, background tones and octave errors can change the result. The files are decoded locally before analysis of the first 15 seconds. Prefer short mono PCM WAV files. Recording names and audio are excluded from exports.

## Use without a network

On the [offline page](https://kaibuzz0.github.io/the-sound-of-creation/#offline), choose **Enable offline access**, reload online and check cached resources. A new worker waits until existing tabs close. Export your journal before clearing site data or changing browsers. Journals and bookmarks use the existing local keys `hive-reflection` and `genesis-bookmark`. They do not travel with the ZIP.

For an independent copy, extract the portable edition. In the extracted folder run the command below using Python 3, including in Termux. Open [the local edition](http://127.0.0.1:8080/) in your browser. Serving on loopback allows the local JSON register to work. A double-clicked HTML file can lose access to that data. Internet access is needed for external references and for downloading the portable ZIP from the live site.

```sh
python -m http.server 8080 --bind 127.0.0.1
```

## Implementation

This is a static site with no runtime package installs. All media synthesis runs locally, after a playback request. The chapter identifiers in `index.html` remain permanent links.

| Location | Responsibility |
| --- | --- |
| [index.html](index.html) | Existing twenty chapter tools, navigation, journal, voice and audio export |
| [research/field.js](research/field.js) | Soundboard, comparison views, finding links, controls, plots and export |
| [research/models.js](research/models.js) | Shared browser and Node equations, enumerators and seeded simulations |
| [research/observatory.css](research/observatory.css) and [assets](research/assets) | Responsive layout, local fonts, license, mark and reduced motion |
| [Voice analysis](research/voice.js) and [controls](research/voice-lab.js) | Local pitch and harmonic measurements, synthetic controls, playback and exports |
| [Register](research/genesis-register.json) and [run record](research/verification.json) | G01–G22, historical statements, provenance and fresh computations |
| [Source manifest](research/source-manifest.json) | Names, sizes and SHA-256 fingerprints for the four [originals](research/sound-of-creation-original-sources.zip) |
| [sw.js](sw.js) and [manifest](manifest.webmanifest) | Installation, versioned offline files and upgrade behavior |

When changing a cached file after a release, bump the cache version in the worker, the offline diagnostic in the HTML and the version expectation in the browser test. Keep the worker asset list and diagnostic list identical. Add runtime assets under `research/` so Pages packages them. Run `python3 tests/portable-check.py --write` after editing packaged files and include the refreshed ZIP in the same commit. The static job rejects stale builds.

## Reproduce the checks

Use Node 22 or later and Python 3. Run from the repository root. The browser harness uses an isolated Chromium context with no personal journal. Playwright is a development dependency only.

```sh
node tests/site-check.cjs
# Optional focused run of the voice calibration checks
node tests/voice.cjs
python3 tests/portable-check.py
npm install --no-save playwright
npx playwright install --with-deps chromium
python3 -m http.server 8080 --bind 127.0.0.1
```

Leave the server running and execute `node tests/browser-check.cjs` in a second terminal. It runs the original four viewports, the new laboratory exercises and a worker migration in an extracted copy. To check a downloaded Pages build, use `python3 tests/portable-check.py /path/to/sound-of-creation-offline.zip` on the matching commit. The checker compares every file and rejects duplicates or extra files.

The static job compares live calculations against [verification.json](research/verification.json). To deliberately refresh that record, use `node tests/models.cjs --write` and review the numerical diff. Runtime measurements vary by hardware. The comparison grid uses deterministic seeds. Signed catalogue matching rounds coefficients to nine decimals.

## Release and rollback

Work on a branch from current main. Require both static and browser jobs to pass on the pull request head. After merging, inspect **Deploy Sound of Creation** for the merge SHA, open the site and confirm the portable ZIP separately. The package job checks the committed ZIP and reads the Pages publishing setting. With branch publishing, GitHub publishes main. With Actions publishing, the deployment job uses the exact artifact named by the package job. A failed deployment can be retried without rebuilding. In either mode the verification job compares the public files and ZIP with the release.

To undo this release, start a new branch from current main, run `git revert -m 1 MERGE_SHA` using the actual merge commit, inspect any conflicts, repeat the checks and merge the rollback through a pull request. Verify Pages again. Never reset shared main. When reverting to older worker code, use a fresh cache version or close existing clients and confirm the restored worker has activated. No journal data needs to be migrated.
