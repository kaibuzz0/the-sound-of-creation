# Listening screen and phone edition

**31 December 2026 · Research revision 83 · Website candidate v15**

Start with **Show me**. It plays Low and High, then Mid before and after an echo. The silent fourth step has a flat line. High returns at twice its original amplitude. The graph always shows the same time span. Each sound lasts two seconds and fades in and out.

## What changed

The [public baseline](https://github.com/kaibuzz0/the-sound-of-creation/tree/b25a4009fa12fb0f39485cc05d8a036303e94ace) put a soundboard and a long set of studies on the same page. Visitors reported too much reading before they could find a useful action. The [earlier listening branch](https://github.com/kaibuzz0/the-sound-of-creation/tree/4862322802170ceb42548e3ead9f02718d1d9d8c) had three keys and a drawer. Its search missed words including *tones*, *ripples* and *map*. The smallest layout dropped the Menu label and offered Resume before anything had been saved.

The home screen now shows zero chapter bodies. A visitor can tap a key, watch a demonstration, compare two dots or open the full chapter picker. The left menu moves into a drawer on narrow screens. Resume appears after a valid bookmark. Single chapters offer a short starting action. Where the browser reports a local English voice, **Hear how** reads the fixed instruction aloud. It never reads the journal or other inputs. The visual demonstration works without speech and steps through the plots even when audio is unavailable.

Open [Hear the dots](../index.html#dots) to compare two ways of losing information. Continue to [the tank](WATER.md) to test whether two different drives can give the same picture. [The projection comparison](PROJECTION-ECHO.md) lists the three companion repositories and checks. [The receiver study](../packets/ECHO.md) describes a separate rotated encoding, calibration failures, noise and the difference between recovering a label and recovering its start time. All are mathematical or simulated examples. The Genesis pitch associations remain devotional choices.

## Failure record

| Check | What went wrong | Correction and replay |
| --- | --- | --- |
| [Changing the root before sharing](https://github.com/kaibuzz0/the-sound-of-creation/commit/c3ecb97da3598e7289498dfc039b33688cb0a864) | A deep link could still refer to the old selection. | Read only the active control, validate the value and reopen the shared URL in a fresh context. Repeat with a finding, an empty filter result and Back. |
| [Audio comparison](https://github.com/kaibuzz0/the-sound-of-creation/actions/runs/53055532562) | The first positive sample after a cosine faded up from zero counted as an extra crossing. A 216 Hz tone appeared to be 217 Hz after rounding. | Compare each sample with an independent sine or cosine and gain envelope. Include a genuinely silent buffer. |
| [Combined file](https://github.com/kaibuzz0/the-sound-of-creation/actions/runs/53055812118) | The export removed installation controls but the status code still tried to clone one. | Only bind installation feedback when the controls exist. Require zero page errors, zero HTTP requests, working cross-links and identical exported data. |
| [Keyboard navigation](https://github.com/kaibuzz0/the-sound-of-creation/actions/runs/53056042619) | The test expected the menu to close after the last chapter. Two offline actions still follow it. | Require Tab to reach Install and Download inside the open menu, then close the menu when focus moves outside to Menu. |
| Interrupting a demonstration | A manual key could restore the old echo choice. Toggling the echo could also restore a different pitch. | Manual input keeps the other visible setting. Stop, navigation and natural completion restore the previous settings. |
| Backend unavailable | A missing device voice, muted speaker or unplayable audio can make spoken help ineffective. | Keep the written prompt and wave visible. The test uses a simulated local voice, cancellation and a missing audio context. A real speaker and listener still need a field test. |

## First visit with a real listener

Invite a new visitor to use their own phone. Start at a comfortable volume. Do not demonstrate the controls first. Ask each question aloud and offer help if requested.

1. Can you make a low sound and a high sound?
2. Can you make the middle sound disappear and bring it back?
3. Can you find the water picture and change the sound?
4. Can you get back to the beginning and find one topic you care about?

Record only whether each task succeeded independently, needed a hint or stopped, plus the first point of confusion. Compare the same tasks with the earlier site, alternating which edition people see first. Use separate browser profiles to avoid carrying bookmarks between versions. Do not collect recordings or personal notes. Software tests cannot establish whether visitors find the site easier.

## Reproduction and preservation

Run the [website and browser checks](../README.md#reproduce-the-checks). Browser coverage includes 320, 360, 390, 768 and 1280 pixel widths, touch and keyboard controls, simulated voice availability, the 14 → 15 offline transition, an extracted ZIP and both standalone exports. The original package has 42 cached routes including QR assets. The replacement adds the chapter router for 43 routes and a 44-file ZIP including its instructions. The ZIP is separate from the single-file phone edition.

The contact point between the two offline documents is a local query flag. Opening the atlas uses the same HTML file with `?atlas`. Following a point or finding back reopens the observatory with the validated identifier. Share links target the published website, which can lag behind a development branch. A browser that blocks local scripts or file navigation can prevent a standalone copy from working.

The archive SHA-256 remains `75ff505488ed820dae9d86ccc55300e1e9518e50f323d35db0440be09b335d0b`. Keep the 1,000 records, 1,903 directed archive links and 26 editorial joins separate from these follow-up studies. The journal, chapter bookmark and atlas bookmark keys are unchanged. The [release and rollback notes](../README.md#release-and-rollback) apply after review.
