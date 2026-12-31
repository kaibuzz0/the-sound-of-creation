# Research directory

[How to use this directory](README.md)

Revision 83 covers 1,000 records in 102 sections.

## New numerical studies

Each series adds ten numerical experiments. These results come from models and calculations. Run `python3 -B -m studies.release` from the repository root to reproduce all 100 and verify the earlier archive.

| Series | Opening study | Replay code |
|---|---|---|
| NBR-01 to NBR-10 | How far apart are the roots in graph steps? | [studies/geometry.py](../studies/geometry.py) |
| PLN-01 to PLN-10 | Angular ties in the Coxeter plane | [studies/geometry.py](../studies/geometry.py) |
| ANC-01 to ANC-10 | Ambiguity from one root as a reference | [studies/geometry.py](../studies/geometry.py) |
| STF-01 to STF-10 | When a partial leaves a five-cent harmonic window | [studies/materials.py](../studies/materials.py) |
| VSL-01 to VSL-10 | When does a held strain reach its relaxed stress? | [studies/materials.py](../studies/materials.py) |
| RYL-01 to RYL-10 | Which Rayleigh speed survives the free-surface condition? | [studies/materials.py](../studies/materials.py) |
| ECH-01 to ECH-10 | A reflection can erase one E8 coordinate pair | [studies/signals.py](../studies/signals.py) |
| WIN-01 to WIN-10 | One gain correction cannot calibrate tone and noise | [studies/signals.py](../studies/signals.py) |
| CAP-01 to CAP-10 | Does quadrupling the frequency quarter the ripple spacing? | [studies/ripples.py](../studies/ripples.py) |
| PAT-01 to PAT-10 | A stationary node repeats before the signed wave does | [studies/ripples.py](../studies/ripples.py) |

## Website chapters

Chapter links open the current observatory. The table records research associations as of the review.

| Chapter | Context | Question | Related IDs |
|---|---|---|---|
| [Let there be light](https://kaibuzz0.github.io/the-sound-of-creation/#scripture) | Text and interpretation | Which observations come from the text, and which choices come from the study? | WEB-G04, WEB-SOURCE-3 |
| [Sacred language library](https://kaibuzz0.github.io/the-sound-of-creation/#library) | Introductory glosses | What does each gloss leave out? | WEB-SOURCE-3 |
| [Sacred language and Scripture Nexus](https://kaibuzz0.github.io/the-sound-of-creation/#language-nexus) | Text and application | How does contextual meaning differ from a modern harmonic cue? | WEB-SOURCE-3, WEB-G01 |
| [E8 observatory](https://kaibuzz0.github.io/the-sound-of-creation/#geometry) | Mathematical model | What information disappears in the first two coordinates? | WEB-G06, WEB-G08, WEB-G11, WEB-G18, PLN-05, PLN-09 |
| [E8 root atlas](https://kaibuzz0.github.io/the-sound-of-creation/#atlas) | Finite enumeration | Which roots remain neighbors after a reflection? | WEB-G07, WEB-G12, NBR-01, NBR-03 |
| [Transformation commands](https://kaibuzz0.github.io/the-sound-of-creation/#command-lab) | Exact operations | What changes when the reflections are reordered? | WEB-G12, WEB-G15, PLN-10 |
| [A2 hexagons](https://kaibuzz0.github.io/the-sound-of-creation/#hex-lab) | Finite enumeration | Which walks trace the same hexagon? | WEB-G13, WEB-G14, NBR-04 |
| [Thirty-note prediction](https://kaibuzz0.github.io/the-sound-of-creation/#prediction) | Algebraic recurrence | Can eight positions predict the rest of an orbit? | WEB-G15, WEB-G16, NBR-08 |
| [Harmonic mathematics](https://kaibuzz0.github.io/the-sound-of-creation/#harmonic-mathematics) | Convention and identities | Which results depend on the frequency scale? | WEB-G01, WEB-G02, WEB-G03, WEB-G04, WEB-G05, WEB-G19, WEB-G20, WEB-G21, WEB-G22, STF-01, ECH-02 |
| [Genesis harmonic studio](https://kaibuzz0.github.io/the-sound-of-creation/#sound) | Synthesis | Does multiplying two tones give the same components as adding them? | WEB-G02, WEB-G04, WEB-G05, STF-08, STF-10 |
| [Quadrature and phase](https://kaibuzz0.github.io/the-sound-of-creation/#phase-lab) | Signal model | Which coefficients change with the time origin? | WEB-G03, PKT-07, PKT-08, PAT-02, ECH-01 |
| [Spectrum and export](https://kaibuzz0.github.io/the-sound-of-creation/#audio-export) | Signal measurement | How does the sampling window affect the fitted coefficients? | WEB-G02, WEB-G03, WEB-G20, WIN-01, WIN-03 |
| [Information recovery](https://kaibuzz0.github.io/the-sound-of-creation/#recovery) | Known erasures | How does a known missing position help? | WEB-G08, WEB-G09, WEB-G10, PKT-05, ECH-02, ANC-07 |
| [Signed signatures](https://kaibuzz0.github.io/the-sound-of-creation/#collision-lab) | Finite identification | Do the retained values identify a label or recover an arbitrary vector? | WEB-G17, PKT-02, PKT-05, ANC-03, ANC-09 |
| [Tonal listening](https://kaibuzz0.github.io/the-sound-of-creation/#ear-lab) | Synthetic teaching examples | What can a synthetic contour illustrate about pitch? | PCH-01, PCH-10, STF-01 |
| [Voice comparison](https://kaibuzz0.github.io/the-sound-of-creation/#voice-lab) | Local measurements | Can one frequency have multiple harmonic numbers? | WEB-G03, WEB-G05, PCH-10, WIN-01 |
| [Geometry construction](https://kaibuzz0.github.io/the-sound-of-creation/#geometry-studio) | Constructed patterns | What would distinguish a geometric construction from a measured pattern? | CRO-01, FRA-02, PAT-03, PAT-04 |
| [Prayer and devotional workshop](https://kaibuzz0.github.io/the-sound-of-creation/#prayer) | Devotional reflection | Which ideas support reflection? Keep personal notes local. | WEB-G01, WEB-SOURCE-3 |
| [Research library and evidence](https://kaibuzz0.github.io/the-sound-of-creation/#research) | Evidence review | Which negative controls or alternative methods change the interpretation? | WEB-G19, WEB-G20, WEB-G21, WEB-G22, WEB-SOURCE-1, STM-014, CAP-02, VSL-08, RYL-05 |
| [Offline edition](https://kaibuzz0.github.io/the-sound-of-creation/#offline) | Package integrity | Which resources are actually available without a network? | WEB-SOURCE-2 |

## Questions to revisit

Status describes the work located so far. A replay can cover just one of the linked records.

| # | Original question | Coverage | Records | Next check |
|---:|---|---|---|---|
| 1 | Surveyed Giza coordinates and uncertainties | Partial | STM-006, WGS-06 | Separate survey marks, vertex estimates and a modern control network. |
| 2 | Khafre deep shaft claims: independent validation required | Open | STM-004, MUO-10 | Keep Khufu observations separate from claims about Khafre. Independent site evidence is still needed. |
| 3 | Pyramid latitude and speed of light: unit and selection bias controls | Modelled | WGS-08, WGS-09, WGS-10 | Use predeclared location and units before comparing digit matches. |
| 4 | 43200 Earth scaling: compare polar and equatorial radii and circumferences | Modelled | WGS-02, WGS-03, WGS-05 | Track shared inputs before counting apparent scale matches. |
| 5 | Orion alignment: fit rotations and scale against randomized layouts | Modelled | ORI-01, ORI-04, ORI-09, ORI-10 | Repeat the ordering and reflection search for every random layout, then test independently surveyed positions. |
| 6 | Polaris and Thuban: precession and epoch-specific star positions | Partial | POL-01, POL-08, POL-10 | Compare reconstructed epochs with a specified sightline and uncertainty. |
| 7 | Solar calendars and atmospheric claims: explicit predictions | Partial | SOL-01, SOL-10 | A sunrise direction alone may correspond to multiple dates. |
| 8 | Flat plane versus ellipsoid: compare measured horizon, star elevation and geodesic observations | Partial | HOR-01, HOR-10 | Keep the refraction assumptions and observer height with each measurement. |
| 9 | Crop circles: calibrated aerial coordinates, symmetry, circle packing, fractal model comparison | Modelled | STM-012, CRO-01, FRA-02 | Synthetic geometry needs independent calibrated coordinates for a field claim. |
| 10 | 432 encoding | Modelled | PCH-01, PCH-10, PKT-01 | A 432 Hz line alone does not identify the base or a message. |
| 11 | E8 and Clifford algebra | Replayed subset | M03, ROT-08, ROT-10, PKT-08 | Compare dimensions, orbit membership and the chosen projection independently. |
| 12 | Compressed sensing and erasure codes | Replayed subset | M05, SPR-01, SPR-04, RS-BEN-01, WEB-G10, PKT-05 | Keep known erasures separate from arbitrary missing values and finite-label lookup. |
| 13 | Harmonic AI reasoning: randomized matched-token benchmark | Open | MEM-10, WEB-G21, WEB-G22 | Memory and graph fixtures do not test reasoning. A blind matched-budget benchmark is outstanding. |
| 14 | Acoustic levitation and Chladni patterns: physical mechanism and measured controls | Partial | LEV-01, PLT-01, PLT-03 | Keep the tracked bead, idealized plate modes and any real bench data separate. |
| 15 | Symbolic regression with held-out validation | Modelled | LAW-02, LAW-09, LAW-10 | Score out-of-sample dynamics independently of derivative fit. |

## Tools and reusable checks

Checked entries have local test coverage. Reviewed entries were inspected. Leads await evaluation.
Record links describe possible uses. They do not imply that the archive used these tools.

| Entry | Status | Use | Related records |
|---|---|---|---|
| [TOOL-01 · Archive search](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/sounds-search.py) | checked | Find an ID, read its original value or audit the archive. | STM-014, PKT-08 |
| [TOOL-02 · E8 signal replay](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/packets/study.py) | checked | Compare an aligned cycle, unknown timing, a fifth tone and a rotated encoding. | PKT-01, PKT-07, PKT-08, PKT-10 |
| [TOOL-03 · Encoding selection](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/packets/select_mix.py) | reviewed | Reconstruct the choice of two reflections. Evaluate new signals separately. | PKT-07, WEB-G12 |
| [TOOL-04 · Packet regression suite](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/packets/test_study.py) | checked | Compare the numerical replay to all ten packet records. | PKT-01, PKT-10 |
| [TOOL-05 · Numerical observatory](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/research/models.js) | checked | Inspect the model behind the channel, geometry and memory demonstrations. | WEB-G02, WEB-G08, WEB-G21, WEB-G22 |
| [TOOL-06 · Field display](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/research/field.js) | reviewed | Inspect how a model becomes a visual display. The display is a simulation. | WEB-G19 |
| [TOOL-07 · Pitch estimator](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/research/voice.js) | checked | Check frequency and phase against synthetic frames. | PCH-01, WEB-G03 |
| [TOOL-08 · Voice lab interface](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/research/voice-lab.js) | reviewed | Compare tuning choices while retaining units and the selected reference. | PCH-10, WEB-G05 |
| [TOOL-09 · Word study](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/research/word-study.js) | checked | Compare cue order to cue counts. Reversing the order preserves counts. | WEB-G01, WEB-SOURCE-3 |
| [TOOL-10 · Source digest check](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/research/verify-sources.py) | checked | Check the four embedded originals separately from other study credits. | WEB-SOURCE-2, WEB-SOURCE-3 |
| [TOOL-11 · Offline edition check](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/tests/portable-check.py) | checked | Check the contents and version of the portable website. | WEB-SOURCE-2 |
| [TOOL-12 · Model controls](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/tests/models.cjs) | checked | Repeat the model invariants and controls independently of rendering. | WEB-G02, WEB-G20, WEB-G22 |
| [TOOL-13 · Website consistency](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/tests/site-check.cjs) | checked | Check anchors, script syntax and 57,600 pairs of inner products. | WEB-G11 |
| [TOOL-14 · E8 encoder and delay matching](https://github.com/kaibuzz0/advanced-geometry/blob/8972b797a7df019b5c3d3adb29917f8d6a0434f1/e8_transform/harmonics.py) | checked | Match the rotated code to a known set of 240 labels. | PKT-08, PKT-09 |
| [TOOL-15 · Root construction](https://github.com/kaibuzz0/advanced-geometry/blob/8972b797a7df019b5c3d3adb29917f8d6a0434f1/e8_transform/core.py) | checked | Inspect the eight coordinates before projecting them to a display. | WEB-G06, WEB-G18 |
| [TOOL-16 · Full reflection audit](https://github.com/kaibuzz0/advanced-geometry/blob/8972b797a7df019b5c3d3adb29917f8d6a0434f1/audit_symmetry.py) | checked | Reject the 112-row false positive and compare two projections. | WEB-G12, WEB-G15, WEB-G18 |
| [TOOL-17 · Exact timing census](https://github.com/kaibuzz0/e8-mathematical-engine/blob/5bc6021cc60cae7c42a9cb3d845c56d14526c8b4/e8_timing.py) | checked | Count timing classes under different pilot frequencies. | PKT-07, PKT-08, PKT-09 |
| [TOOL-18 · E8 literature inventory](https://github.com/kaibuzz0/e8-mathematical-engine/blob/5bc6021cc60cae7c42a9cb3d845c56d14526c8b4/e8_inventory.py) | checked | Reconcile four older indexes and preserve unknown concept names. | REF-1, WEB-G15 |
| [TOOL-19 · Catalogue audit](https://github.com/kaibuzz0/Github-gold/blob/a8fc598652a029aa797df4fbfb10f83db333a5aa/scripts/catalog_audit.py) | checked | Detect disagreement between the master tool list and its JSON index. | STM-014 |
| [TOOL-20 · DuckDB-Wasm evaluation](https://github.com/kaibuzz0/Github-gold/blob/a8fc598652a029aa797df4fbfb10f83db333a5aa/research/2026-09-02-duckdb-wasm-browser-analytics-engine.md) | lead | Benchmark startup and exact search against plain JSON on the same device. | STM-014 |
| [TOOL-21 · MCAP evaluation](https://github.com/kaibuzz0/Github-gold/blob/a8fc598652a029aa797df4fbfb10f83db333a5aa/research/2026-09-05-mcap-robotics-telemetry-container-conformance-toolkit.md) | lead | Test timestamp, clock, gap and calibration preservation across a conversion. | CLK-11 |
| [TOOL-22 · whisper.cpp evaluation](https://github.com/kaibuzz0/Github-gold/blob/a8fc598652a029aa797df4fbfb10f83db333a5aa/research/2026-09-07-whisper-cpp-offline-speech-recognition-runtime.md) | lead | Separate accuracy of transcripts from accuracy of pitch measurements. | PCH-01 |
| [TOOL-23 · Elapsed time control](https://github.com/kaibuzz0/Offensive-meme-launch-pad/blob/3aab61dd9deaf5f46e029a45ba2ad161ae93ef0f/tests/physics-clamped-time-telemetry.test.mjs) | checked | Distinguish 200 ms requested from 50 ms simulated. | CLK-11 |
| [TOOL-24 · Clock remainder control](https://github.com/kaibuzz0/Offensive-meme-launch-pad/blob/3aab61dd9deaf5f46e029a45ba2ad161ae93ef0f/scripts/physics-catchup-remainder.test.mjs) | checked | Test the fate of fractional time left after a simulation step. | CLK-11 |
| [TOOL-25 · Segmented image checks](https://github.com/kaibuzz0/hive-earn-submissions/blob/36370c4f939dc84069c180692dee623a11acadf6/HIVE-046-candidate/README.md) | reviewed | Test segmentation and registration assumptions before scoring a shape. | CRO-01 |
| [TOOL-26 · Image comparison controls](https://github.com/kaibuzz0/hive-earn-submissions/blob/36370c4f939dc84069c180692dee623a11acadf6/HIVE-047-candidate/README.md) | reviewed | Try independent labelled frames before trusting pixel similarity or fixed crops. | FRA-02 |
| [TOOL-27 · Dataset registry pattern](https://github.com/kaibuzz0/LEGAL_HELP_4_VETS/blob/8421b795a050f3a018fe69a20b1521b086e70ee8/scripts/validate_dataset_registry.py) | reviewed | Look for missing identifiers and mismatched coverage in dataset registries. | ACQ-1 |
| [TOOL-28 · Source consistency pattern](https://github.com/kaibuzz0/LEGAL_HELP_4_VETS/blob/8421b795a050f3a018fe69a20b1521b086e70ee8/tests/test_sources.py) | reviewed | Use explicit source tests for future imports. | ACQ-2 |
| [TOOL-29 · Twelve-channel benchmark](channel_check.py) | checked | Repeat both ESCAPE models at three base frequencies with sampling controls. | WEB-G02, WEB-G03, WEB-G05 |
| [TOOL-30 · Research index](index.py) | checked | Search records and tools, inspect a path, or export the catalogue offline. | STM-014 |
| [TOOL-31 · Synthetic voice checks](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/tests/voice.cjs) | checked | Test pitch and phase fits on synthetic frames with known ground truth. | PCH-10, WEB-G03 |
| [TOOL-32 · Cue ordering checks](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/tests/word-study.cjs) | checked | Verify ordered pairs, repeated counts and one known erasure per trial. | WEB-SOURCE-3, WEB-G09 |
| [TOOL-33 · Browser upgrade test](https://github.com/kaibuzz0/the-sound-of-creation/blob/2f8d60d8d40eb64cc9ca031fe16811b8b12e1d00/tests/upgrade.cjs) | reviewed | Check the waiting service worker on a nested copy of the offline edition. | WEB-SOURCE-2 |
| [TOOL-34 · Root and angle checks](https://github.com/kaibuzz0/e8-mathematical-engine/blob/5bc6021cc60cae7c42a9cb3d845c56d14526c8b4/e8_proof_engine.py) | checked | Compare the generated root catalogue against the integer and half-integer families. | WEB-G06, WEB-G07 |
| [TOOL-35 · Symmetry regression cases](https://github.com/kaibuzz0/advanced-geometry/blob/8972b797a7df019b5c3d3adb29917f8d6a0434f1/tests/test_symmetry_audit.py) | checked | Keep the 112-root counterexample alongside the full orbit test. | WEB-G12, WEB-G15, WEB-G18 |
| [TOOL-36 · Cross-project research notes](https://github.com/kaibuzz0/Github-gold/blob/07eeb2757c650c37e220fa631faa489263992ecf/research/2026-12-31-sounds-research.md) | reviewed | Review the tested projects and separate them from three candidate dependencies. | STM-014 |
| [TOOL-37 · Revision 83 replay](https://github.com/kaibuzz0/the-sound-of-creation/blob/8eabb832f6f5f948815076de1483749d755bd43e/studies/release.py) | checked | Recompute the 100 new studies and recover the exact earlier 900-record file. | NBR-01, ECH-02, CAP-02 |
| [TOOL-38 · E8 graph, planes and probes](https://github.com/kaibuzz0/the-sound-of-creation/blob/8eabb832f6f5f948815076de1483749d755bd43e/studies/geometry.py) | checked | Compare graph distance with projected separation and test how many probes distinguish all roots. | NBR-03, PLN-03, ANC-03 |
| [TOOL-39 · Material response models](https://github.com/kaibuzz0/the-sound-of-creation/blob/8eabb832f6f5f948815076de1483749d755bd43e/studies/materials.py) | checked | Measure how bending stiffness, relaxation and depth affect three ideal mechanical systems. | STF-01, VSL-02, RYL-05 |
| [TOOL-40 · Echo and window experiments](https://github.com/kaibuzz0/the-sound-of-creation/blob/8eabb832f6f5f948815076de1483749d755bd43e/studies/signals.py) | checked | Separate loss due to reflections from changes introduced by spectral windows. | ECH-01, ECH-02, WIN-01 |
| [TOOL-41 · Ripple dispersion and sampling](https://github.com/kaibuzz0/the-sound-of-creation/blob/8eabb832f6f5f948815076de1483749d755bd43e/studies/ripples.py) | checked | Solve for wavelength, count stationary points and test the effects of frame rate and exposure. | CAP-02, CAP-10, PAT-03, PAT-08 |
| [TOOL-42 · Browser signal experiments](https://github.com/kaibuzz0/the-sound-of-creation/blob/8eabb832f6f5f948815076de1483749d755bd43e/explore/lab.js) | checked | Run the timing census, channel recovery and ripple model in JavaScript. | ECH-02, CAP-02, PAT-02, QUAD-02 |
| [TOOL-43 · Offline atlas reader](https://github.com/kaibuzz0/the-sound-of-creation/blob/8eabb832f6f5f948815076de1483749d755bd43e/explore/data.js) | checked | Validate study metadata, search exact IDs and trace paths across the archive and reading guide. | PKT-09, ECH-02, TTV-09 |
| [TOOL-44 · Single-file atlas builder](https://github.com/kaibuzz0/the-sound-of-creation/blob/8eabb832f6f5f948815076de1483749d755bd43e/tools/atlas_file.py) | checked | Bundle the archive, reader, experiments and typefaces into a single offline HTML file. | PKT-09, ECH-02, PAT-03 |
| [TOOL-45 · Independent root graph check](https://github.com/kaibuzz0/advanced-geometry/blob/10208727f82143f0f784d674e505a54e685384b2/audit_graph.py) | checked | Recreate the neighborhood studies from the geometry package’s own coordinates. | NBR-01, NBR-02, NBR-03 |
| [TOOL-46 · Independent echo census](https://github.com/kaibuzz0/e8-mathematical-engine/blob/29cf27c536023cef3c14b52d7cfae38cc2d4e671/e8_echo.py) | checked | Check which root coordinates survive an equal half-cycle echo and compare the surviving timing groups. | ECH-02, PKT-07, PKT-09 |

## Source identities

The original bibliography stays intact. These links check identity and give a limit on reuse.

| Record | Checked item | Boundary |
|---|---|---|
| [REF-1 · The sphere packing problem in dimension 8](https://arxiv.org/abs/1603.04246) | publication metadata | A packing result in eight dimensions. The label detector needs its own noise test. |
| [REF-2 · One cannot hear the shape of a drum](https://arxiv.org/abs/math/9207215) | publication metadata | The inverse problem has counterexamples. The archive used a descriptive label. |
| [REF-3 · Compressed sensing](https://ieeexplore.ieee.org/document/1614066/) | publication metadata | Check the sparsity and measurement assumptions before applying recovery claims. |
| [REF-4 · Robust uncertainty principles](https://ieeexplore.ieee.org/document/1580791/) | publication metadata | Recovery from incomplete Fourier data requires specific conditions. |
| [REF-5 · Density matrix formulation for quantum renormalization groups](https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.69.2863) | publication metadata | Historical method paper. A filename or summary does not validate an implementation. |
| [REF-6 · Holographic Derivation of Entanglement Entropy from AdS/CFT](https://arxiv.org/abs/hep-th/0603001) | publication metadata | A theoretical proposal. Keep the domain assumptions attached. |
| [REF-7 · Quantized Hall Conductance in a Two-Dimensional Periodic Potential](https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.49.405) | publication metadata | Use the original model to interpret topological labels. |
| [REF-8 · The Chemical Basis of Morphogenesis](https://web.mit.edu/8.592/www/lectures/lec19/TuringPhilTransB1952.pdf) | publication metadata | The MIT-hosted scan identifies the original article and DOI. |
| [REF-9 · Observation of Gravitational Waves from a Binary Black Hole Merger](https://journals.aps.org/prl/abstract/10.1103/PhysRevLett.116.061102) | publication metadata | Publication record. Reanalysis requires a specified strain release. |
| [REF-10 · GW150914 event data](https://gwosc.org/eventapi/html/event/GW150914/) | resource identity | Versioned event page. Check release and strain interval before comparing trials. |
| [REF-11 · NIST Atomic Spectra Database](https://www.nist.gov/pml/atomic-spectra-database) | resource identity | Database identity only. Retain the exact line table and units separately. |
| [REF-12 · Materials Project data workflows](https://docs.materialsproject.org/data-production/data-workflows) | resource identity | The documentation describes computed materials properties. Preserve this distinction. |
| [REF-13 · NIST Digital Library of Mathematical Functions](https://dlmf.nist.gov/) | resource identity | Record an equation or section number when citing a particular identity. |

## Archive sections

Counts follow the first key of each retrieval path. The two IDs are examples in storage order.

| JSON section | Records | First | Last |
|---|---:|---|---|
| `acoustic_array_models` | 10 | ARR-01 | ARR-10 |
| `acoustic_controls` | 1 | STM-010 | STM-010 |
| `acoustic_physics` | 1 | STM-009 | STM-009 |
| `acoustic_trapping` | 9 | RAD-01 | RAD-09 |
| `acquisition_registry` | 15 | ACQ-1 | ACQ-15 |
| `advanced_physics` | 32 | ADV-1 | ADV-32 |
| `algebra_library` | 10 | ALG-1 | ALG-10 |
| `alkali_spectroscopy` | 12 | ALK-01 | ALK-12 |
| `amplitude_tests` | 10 | ADC-01 | ADC-10 |
| `angular_sampling` | 12 | SPH-01 | SPH-12 |
| `associative_recall` | 10 | MEM-01 | MEM-10 |
| `astronomy` | 1 | STM-011 | STM-011 |
| `atomic_library` | 118 | EL-1 | EL-118 |
| `band_topology` | 9 | TOP-01 | TOP-09 |
| `beat_decay_comparison` | 10 | BEA-01 | BEA-10 |
| `carbon_monoxide_spectra` | 10 | CO-01 | CO-10 |
| `cft_benchmark` | 1 | CFT-BEN-01 | CFT-BEN-01 |
| `chain_defect_modes` | 10 | DFT-01 | DFT-10 |
| `chiral_characters` | 9 | VOA-01 | VOA-09 |
| `clifford_rotor_tests` | 10 | ROT-01 | ROT-10 |
| `clock_reconstruction` | 12 | CLK-01 | CLK-12 |
| `computational_library` | 13 | SIM-KDV-0.25 | SIM-LAP-01 |
| `constants` | 1 | STM-013 | STM-013 |
| `crest_factor_trials` | 10 | CRF-01 | CRF-10 |
| `crop_geometry` | 1 | STM-012 | STM-012 |
| `crystal_library` | 7 | CR-1 | CR-7 |
| `diffraction_ambiguity` | 10 | DIF-01 | DIF-10 |
| `dirac_spectrum` | 1 | QM-SIM-01 | QM-SIM-01 |
| `dynamics_inference` | 10 | LAW-01 | LAW-10 |
| `e8_anchor_readout` | 10 | ANC-01 | ANC-10 |
| `e8_graph_geometry` | 10 | NBR-01 | NBR-10 |
| `e8_plane_stability` | 10 | PLN-01 | PLN-10 |
| `e8_reproduction` | 1 | STM-008 | STM-008 |
| `echo_path_tests` | 10 | ECH-01 | ECH-10 |
| `eclipse_observations` | 10 | ECL-01 | ECL-10 |
| `emergent_datasets` | 4 | EM-SIM-1 | EM-SIM-8 |
| `emergent_library` | 16 | EM-1 | EM-16 |
| `entanglement_benchmarks` | 8 | ENT-01 | ENT-08 |
| `erasure_benchmark` | 1 | RS-BEN-01 | RS-BEN-01 |
| `exceptional_library` | 8 | EX-E8-01 | EX-INF-01 |
| `external_observations` | 3 | OBS-H-01 | OBS-GW-02 |
| `field_library` | 12 | FL-1 | FL-12 |
| `fractal_mask_tests` | 10 | FRA-01 | FRA-10 |
| `geometry_quantum_library` | 12 | QG-1 | QG-12 |
| `giza_complex` | 1 | STM-007 | STM-007 |
| `giza_scale_tests` | 10 | WGS-01 | WGS-10 |
| `giza_survey` | 1 | STM-006 | STM-006 |
| `golay_benchmark` | 1 | GOLAY-BEN-01 | GOLAY-BEN-01 |
| `gravitational_wave_observations` | 12 | GW-01 | GW-12 |
| `harmonic_packet_tests` | 10 | PKT-01 | PKT-10 |
| `inverse_library` | 10 | INV-1 | INV-10 |
| `layered_acoustics` | 12 | TRN-01 | TRN-12 |
| `leech_benchmark` | 1 | LEECH-BEN-01 | LEECH-BEN-01 |
| `levitation_observations` | 10 | LEV-01 | LEV-10 |
| `limited_view_tomography` | 10 | TOM-01 | TOM-10 |
| `math_library` | 9 | M01 | M09 |
| `membrane_modes` | 10 | MOD-01 | MOD-10 |
| `modular_benchmark` | 1 | ALG-TEST-01 | ALG-TEST-01 |
| `moonshine_benchmark` | 1 | MOON-BEN-01 | MOON-BEN-01 |
| `nist_line_samples` | 2 | NIST-H-LINES | NIST-HE-LINES |
| `nist_verified_tables` | 3 | NIST-LI-VER | NIST-BE-VER |
| `nonlinear_wave_tests` | 9 | WAV-01 | WAV-09 |
| `orion_registration` | 10 | ORI-01 | ORI-10 |
| `pendulum_inference` | 10 | FIT-01 | FIT-10 |
| `phase_networks` | 10 | SYN-01 | SYN-10 |
| `phonon_crosschecks` | 9 | PHN-01 | PHN-09 |
| `planetary_transits` | 10 | TRA-01 | TRA-10 |
| `plate_patterns` | 10 | PLT-01 | PLT-10 |
| `polar_star_epochs` | 10 | POL-01 | POL-10 |
| `pyramid_muography` | 10 | MUO-01 | MUO-10 |
| `quadrature_trials` | 10 | QUAD-01 | QUAD-10 |
| `quantum_geometry_tests` | 1 | QG-TEST-01 | QG-TEST-01 |
| `quantum_matter_library` | 9 | QM-1 | QM-9 |
| `rayleigh_surface_waves` | 10 | RYL-01 | RYL-10 |
| `reconstruction_benchmark` | 1 | BEN-ORTH-01 | BEN-ORTH-01 |
| `rectangular_cavity_tests` | 10 | CAV-01 | CAV-10 |
| `research_bibliography` | 13 | REF-1 | REF-13 |
| `research_queue` | 1 | STM-014 | STM-014 |
| `resonant_chain_tests` | 10 | BRG-01 | BRG-10 |
| `ringdown_tests` | 10 | RNG-01 | RNG-10 |
| `ripple_dispersion` | 10 | CAP-01 | CAP-10 |
| `ripple_interference` | 10 | PAT-01 | PAT-10 |
| `science_library` | 31 | SI-c | PHY-10 |
| `sea_horizon_tests` | 10 | HOR-01 | HOR-10 |
| `seed` | 5 | STM-001 | STM-005 |
| `silicon_diffraction` | 10 | XRD-01 | XRD-10 |
| `solar_calendar` | 10 | SOL-01 | SOL-10 |
| `sparse_acoustics` | 10 | SPR-01 | SPR-10 |
| `spectral_audit` | 1 | SPEC-AUDIT-01 | SPEC-AUDIT-01 |
| `spectral_probes` | 9 | GEO-01 | GEO-09 |
| `spectral_series` | 6 | SPEC-1 | SPEC-6 |
| `spiral_calibration` | 10 | CRO-01 | CRO-10 |
| `stiff_string_modes` | 10 | STF-01 | STF-10 |
| `tidal_constituents` | 10 | TID-01 | TID-10 |
| `tone_discrimination` | 10 | PCH-01 | PCH-10 |
| `transit_timing` | 10 | TTV-01 | TTV-10 |
| `vacuum_modes` | 10 | VAC-01 | VAC-10 |
| `vibration_inference` | 10 | VEX-01 | VEX-10 |
| `vibrational_atlas` | 16 | VIB-KEY | VIB-NF3 |
| `viscoelastic_response` | 10 | VSL-01 | VSL-10 |
| `website_sources` | 25 | WEB-G01 | WEB-SOURCE-3 |
| `window_calibration` | 10 | WIN-01 | WIN-10 |
