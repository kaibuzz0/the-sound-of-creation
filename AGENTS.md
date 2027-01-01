# Working on The Sound of Creation

This repository owns the public observatory, the Sounds to Matter research atlas and their offline editions. Start with [README.md](README.md) and [CHANGELOG.md](CHANGELOG.md). Check the current branch, open pull requests and the affected record or screen before editing. Carry one question from the operator’s action through the underlying model to a reproducible result.

## Choose the source of a change

| Work | Start here |
| --- | --- |
| Observatory chapters and model calculations | [index.html](index.html), [research/field.js](research/field.js) and [research/models.js](research/models.js) |
| Atlas record, citation or history | [sounds-to-matter.json](sounds-to-matter.json), [catalog/HISTORY.md](catalog/HISTORY.md) and [catalog/README.md](catalog/README.md) |
| Search, map or interactive study | [explore/app.js](explore/app.js), [explore/map.js](explore/map.js) and [explore/lab.js](explore/lab.js) |
| Numerical replay | [studies/README.md](studies/README.md) and [packets/README.md](packets/README.md) |
| Original source files and measured outputs | [research/source-manifest.json](research/source-manifest.json), [research/genesis-register.json](research/genesis-register.json) and [research/verification.json](research/verification.json) |

## Preserve the research trail

- Identify a finding by archive revision, record ID and source locator. For a new computation, include inputs, units, sample count, seed where applicable, method, a control and the limit of the conclusion. Keep observed measurements, synthetic calculations and devotional interpretations labeled throughout the UI and export. The 108 Hz base is a modern assignment. A change of scale is a useful control when the sample rate scales with it.
- Revision 83 contains 1,000 records. Its verifier recovers the 900 revision 82 records and replays the 100 additions. Read the live archive metadata before quoting totals for a later edition. Preserve old IDs, source labels and the parent edition. Keep editorial route joins in [catalog/navigation.json](catalog/navigation.json), with their origin visible alongside archive links.
- Preserve the experiment behind a number. For example, `ECH-02` reports 13 distinguishable groups among 240 E8 root labels after a half-cycle echo. Report the group count, model, timing, gain and reference path together. A spectrum display measures the surviving bands of its own signal. A real sensor reading needs its own acquisition record.
- For a handoff to HIVE or a research index, give the consumer the public commit, edition, record ID, source locator, evidence label and replay command. Keep private working notes, recordings, credentials and device exports local. A source check identifies a publication. A separate experiment can test a claim drawn from it.

## Run the checks that cover the change

Run commands from the repository root. Confirm the command and interpreter against the current README.

| Change | Verification |
| --- | --- |
| Archive or study | `python3 -B -m studies.release` and `python3 -B -m unittest discover -s studies -p 'test_*.py'` |
| Catalog paths, links or labels | `python3 -B catalog/index.py audit` and `python3 -B catalog/test_index.py` |
| Website or interactive reader | `node tests/site-check.cjs`, then the Chromium suite with Node 22+ and Playwright. Start `python3 -m http.server 8080 --bind 127.0.0.1` and run `node tests/browser-check.cjs` in a second terminal. |
| Portable edition | Run `python3 tests/portable-check.py`. After editing packaged files, rebuild with `python3 tests/portable-check.py --write`, then verify the ZIP and include it with the change. |

For an offline UI change, exercise the affected action on a narrow screen and with the keyboard. Test from the packaged edition, including the offline state and its visible labels. Playback begins with a user action. If behavior depends on a microphone or physical speaker, record which device was actually tested. Keep service-worker and HTML asset lists, cache versions and browser test expectations in sync as described in the README.

## Deliver the change

Branch from current `main`. Open a focused pull request and verify both `static` and `browser` on its head. List the changed files, exact checks and results, any untested device or offline path, and the next unresolved question. Follow the README’s merge and rollback procedure. After a site release, verify the Pages deployment at the merge SHA and independently check the published portable ZIP.

## ESCAPE handoff

Apply ESCAPE Genesis Gateway V11.1 and ESCAPE Genesis Harmonic Engine to the checks below. For a record with a numerical claim, identify the published record ID, equation, input and control. Replay the same data and units used by the public screen. Cite the tested revision and report the measured difference or null result. For a presentation-only change, verify the affected public and offline route and identify any device that still needs a direct check.
