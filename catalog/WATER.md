# Can you hear two drives and see the same ripples?

Try the [ripple tank](https://kaibuzz0.github.io/the-sound-of-creation/explore/#lab/ripples). Keep the water depth at 5 mm, crossing angle at 90° and phase lag at 0°. Compare the pitch of the drive with the pitch assigned to the surface. These tones represent frequencies in a simulation.

| Drive | Assumed response | Surface | Wavelength | Adjacent nodes of one wave |
| --- | --- | --- | --- | --- |
| 216 Hz | Same | 216 Hz | 2.144 mm | 1.072 mm |
| 432 Hz | Half | 216 Hz | 2.144 mm | 1.072 mm |
| 432 Hz | Same | 432 Hz | 1.346 mm | 0.673 mm |

The first two settings give identical values at all 256,000 points in the [simulated height map](../explore/lab.js). Holding the drive at 432 Hz and changing the response changes the wavelength. A picture alone cannot identify the drive. Even a perfect recording of the surface would leave the first two cases unresolved.

The model uses the [finite-depth dispersion relation, equations 5.42–5.43 in Caroline Terquem’s *Fluids*](https://www.physics.ox.ac.uk/system/files/file_attachments/notes.pdf#page=102). It specifies a surface frequency and solves for wavelength. An independent Newton calculation agreed with the lab's bisection to within 10⁻¹² mm. That is numerical agreement. The [CAP-02 and PAT-01 studies](../studies/ripples.py) do not predict which response starts in real water.

## A proposed test

Record the tank's acceleration and signed surface height on the same clock. Use multiple points away from nodes, a drive-off control, repeated trials at both drive frequencies and a calibrated spatial scale. Sample both channels at 2,000 samples/s with suitable anti-alias filtering. Check the actual drive and report both the 216 and 432 Hz components, even if both or neither appear. Log depth, density, surface tension, drive amplitude, timing gaps and uncertainties.

**Sampling trap.** At 648 samples/s, a 432 Hz cosine and a 216 Hz cosine starting at their peaks give the same samples. Their frequencies add to the sample rate. This extends the PAT-08 aliasing example.
