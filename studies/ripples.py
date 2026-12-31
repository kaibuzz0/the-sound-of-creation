"""Finite-depth dispersion and standing-wave controls for the ripple lab.

SI internally. No measured fluid properties, apparatus predictions or audio.
"""
from math import cos, hypot, pi, sin, sqrt, tanh, tau

G, RHO, SIGMA, DEPTH = 9.81, 1000.0, 0.072, 0.005
OXFORD = "https://www.physics.ox.ac.uk/system/files/file_attachments/notes.pdf#page=102"
CAMBRIDGE = ("https://www.cambridge.org/core/journals/journal-of-fluid-mechanics/article/"
             "shape-modes-and-jet-formation-on-ultrasounddriven-wallattached-bubbles/"
             "37C8E7C3E0B65078F5A737186508CFFE")


def omega(k, h=DEPTH, sigma=SIGMA, rho=RHO):
    return sqrt((G * k + sigma / rho * k ** 3) * tanh(k * h))


def solve(f, h=DEPTH, sigma=SIGMA, rho=RHO):
    """Positive root. The two positive increasing factors make it unique."""
    if min(f, h, rho) <= 0 or sigma < 0:
        raise ValueError("Invalid wave parameters")
    lo, hi = 0., 1.
    while omega(hi, h, sigma, rho) < tau * f:
        hi *= 2
    for _ in range(72):
        mid = (lo + hi) / 2
        if omega(mid, h, sigma, rho) < tau * f:
            lo = mid
        else:
            hi = mid
    return (lo + hi) / 2


def mm(k):
    return 1000 * tau / k


def infer_sigma(k, f, h=DEPTH):
    return RHO * ((tau * f)**2 / tanh(k * h) - G * k) / k**3


def rms(u, v, phase):
    """u and v are the two local standing-wave cosines, equal weights."""
    return hypot(u + v * cos(phase), v * sin(phase)) / sqrt(8)


def studies(archive):
    waves, patterns = [], []

    def add(group, title, finding, method, limits, results, refs, keywords):
        kind = "CAP" if group is waves else "PAT"
        group.append(dict(id=f"{kind}-{len(group)+1:02d}", topic=title, finding=finding,
                          method=method, limits=limits, results=results, refs=refs.split(),
                          tags="physics/surface-waves/" + ("dispersion" if group is waves else "standing-patterns"),
                          keywords="ripple tank gravity capillary " + keywords,
                          sources=[OXFORD] + ([CAMBRIDGE] if kind == "CAP" and len(group) == 1 else [])))

    fs = [54, 108, 216, 324, 432]
    wavelengths = [mm(solve(f)) for f in fs]
    ratio = wavelengths[1] / wavelengths[4]
    add(waves, "Does quadrupling the frequency quarter the ripple spacing?",
        f"From 108 to 432 Hz the wavelength goes from {wavelengths[1]:.3f} to {wavelengths[4]:.3f} mm. The ratio is {ratio:.3f}, below four.",
        "Solve the finite-depth dispersion equation for five surface frequencies. Divide 2π by each positive wavenumber.",
        "Small waves in an ideal fluid. These are surface frequencies, with no claim of a preferred musical or physical scale.",
        dict(surface_hz=fs, wavelength_mm=wavelengths, ratio=ratio), "STM-002 CLK-11", "frequency scaling dispersion harmonics")
    direct, half = wavelengths[4], wavelengths[2]
    add(waves, "One 432 Hz drive, two candidate ripple spacings",
        f"An assumed synchronous response gives {direct:.3f} mm. A half-frequency response gives {half:.3f} mm, a {100*(half/direct-1):.1f}% increase.",
        "Keep the drive and fluid fixed. Solve once for the drive frequency and once for its subharmonic at 216 Hz.",
        "The calculation prescribes the response. It does not establish whether a Faraday instability begins or which mode wins.",
        dict(drive_hz=432, direct_mm=direct, half_frequency_mm=half), "PCH-01 WEB-G03", "Faraday subharmonic forcing response")
    depths = [0.25, 0.5, 1., 2., 5., 20.]
    lengths = [mm(solve(54, h / 1000)) for h in depths]
    add(waves, "How deeply does a 54 Hz ripple sense the bottom?",
        f"Among six model depths the shallowest within 1% of the 20 mm result is {next(h for h,x in zip(depths,lengths) if abs(x/lengths[-1]-1)<.01):g} mm.",
        "Hold the frequency at 54 Hz, increase depth on the listed grid and compare each wavelength with the last.",
        "This is a grid threshold. Viscous bottom boundary layers are absent.",
        dict(depth_mm=depths, wavelength_mm=lengths), "CAV-01 PLT-06", "depth bottom sensitivity")
    same = [mm(solve(108, sigma=SIGMA*s, rho=RHO*s)) for s in (.5, 1., 1.5)]
    add(waves, "A wavelength cannot separate density and tension",
        f"Three density and tension pairs give the same {same[0]:.4f} mm prediction at 108 Hz.",
        "Multiply density and surface tension together by 0.5, 1 or 1.5. Their ratio in the equation stays fixed.",
        "Independent density information is required to infer surface tension in this model.",
        dict(factors=[.5, 1., 1.5], wavelength_mm=same), "CLK-02 MOD-01", "identifiability scaling ratio")
    k = solve(108)
    cp = omega(k) / k
    cg = (omega(k*1.00001)-omega(k*.99999)) / (.00002*k)
    add(waves, "Do ripple crests and wave packets arrive together?",
        f"At 108 Hz a crest travels at {cp:.4f} m/s while the narrow-band envelope travels at {cg:.4f} m/s. Their predicted 10 cm arrival times differ by {100*abs(1/cp-1/cg):.2f} ms.",
        "Compute phase speed ω/k and approximate group speed by a centered derivative with fractional wavenumber step 0.00001.",
        "Envelope speed describes narrow spectra. Finite bandwidth and reflections can distort a packet.",
        dict(phase_m_s=cp, group_m_s=cg, ratio=cg/cp), "BEA-01 WAV-08", "phase speed envelope group delay")
    kc = sqrt(G * RHO / SIGMA)
    minimum = sqrt(G/kc + SIGMA/RHO * kc)
    add(waves, "The wavelength at equal gravity and capillary restoring terms",
        f"Equal restoring terms occur at {mm(kc):.3f} mm. In the deep-water limit the same point minimizes phase speed at {minimum:.4f} m/s.",
        "Set gk equal to σk³/ρ. Evaluate the deep-water speed at half, one and twice that wavenumber.",
        "The minimum speed statement uses infinite depth. The equality of restoring terms holds at finite depth too.",
        dict(crossover_k_per_m=kc, wavelength_mm=mm(kc),
             speeds_m_s=[sqrt(G/q+SIGMA*q/RHO) for q in (kc/2,kc,2*kc)]), "PLT-10 WAV-01", "crossover minimum phase velocity")
    kh = [.1, .5, 1., 2.]
    errors = [100*(sqrt(z/tanh(z))-1) for z in kh]
    add(waves, "Where a shallow-layer shortcut overestimates frequency",
        f"Replacing tanh(kh) by kh raises predicted frequency by {errors[0]:.3f}% at kh=0.1 and {errors[2]:.2f}% at kh=1.",
        "At fixed wavenumber divide the approximate frequency by the exact one. All material factors cancel.",
        "The frequency error at fixed k differs from a wavelength error at fixed frequency.",
        dict(kh=kh, excess_percent=errors), "PLT-08 CAV-01", "approximation shallow bias")
    pure = mm(solve(108, sigma=0))
    add(waves, "A gravity-only model misses millimetre ripples",
        f"Removing surface tension from the 108 Hz equation changes the wavelength from {wavelengths[1]:.4f} to {pure:.4f} mm.",
        "Use the same positive-root solver at the same depth with tension set to zero.",
        "Zero tension is a mathematical control. The calculation gives no damping length.",
        dict(full_mm=wavelengths[1], gravity_only_mm=pure), "PLT-10 TRN-01", "zero tension control")
    factors = [.98, 1., 1.02]
    estimates = [infer_sigma(k/s,108) for s in factors]
    add(waves, "How a scale error propagates into inferred surface tension",
        f"A 2% high length calibration biases inferred tension upward by {100*(estimates[2]/SIGMA-1):.2f}%.",
        "Perturb the inferred wavelength at 108 Hz by ±2%, then invert the full dispersion equation at fixed depth.",
        "This assumes known depth, density and frequency. It isolates one systematic error.",
        dict(length_factors=factors, inferred_N_m=estimates), "CLK-02 PLT-08", "calibration uncertainty inversion")
    true_h = .0005
    ks = [solve(f, true_h) for f in (54,216)]
    grid = [i/100000 for i in range(10,201)]
    def discrepancy(h):
        return abs(infer_sigma(ks[0],54,h)-infer_sigma(ks[1],216,h))
    best = min(grid, key=discrepancy)
    add(waves, "Can two frequencies identify a synthetic depth?",
        f"The closest agreement between two tension estimates occurs at {1000*best:.2f} mm on a 0.01 mm grid. At 1 mm they differ by {1000*discrepancy(.001):.2f} mN/m.",
        "Generate 54 and 216 Hz wavelengths at depth 0.50 mm. Invert each wavelength at every candidate depth from 0.10 to 2.00 mm.",
        "The true depth lies on the grid. This noiseless fit does not prove general uniqueness or precision.",
        dict(injected_mm=.5, fitted_mm=1000*best, gap_at_1mm_mN_m=1000*discrepancy(.001),
             wavelengths_mm=list(map(mm,ks))), "CLK-11 PLT-10", "joint inversion depth two frequencies")

    pitch = wavelengths[1]
    add(patterns, "A stationary node repeats before the signed wave does",
        f"At 108 Hz adjacent nodes of one standing wave are {pitch/2:.4f} mm apart. Using that distance as a wavelength would double the wavenumber.",
        "Solve cos(kx)=0 for three consecutive zeros of the spatial factor. Compare their spacing with one period.",
        "This counts persistent displacement zeros of a single ideal standing wave.",
        dict(zero_positions_mm=[pitch*(.25+.5*n) for n in range(3)], period_mm=pitch), "PLT-01 WEB-G03", "nodes wavelength spacing")
    phases = [0,30,60,90,120,150,180]
    contrast = [rms(1,-1,p*pi/180) for p in phases]
    add(patterns, "A dark crossing can brighten without moving either wave",
        f"Where two spatial cosines have opposite signs and unit magnitude, the normalized RMS height rises from zero to {contrast[3]:.2f} at a 90° phase difference.",
        "Average squared displacement over time, using equal wave weights and a relative temporal phase.",
        "This is RMS displacement. Optical brightness depends on how a surface is imaged.",
        dict(phase_deg=phases,rms_height=contrast), "PLT-04 QUAD-02", "phase interference contrast")
    # Sample midpoints, including four exact spatial node crossings per cell at N=98.
    n = 98
    c = [cos(tau*(i+.5)/n) for i in range(n)]
    counts = [sum(rms(x,y,p*pi/180)<1e-10 for x in c for y in c) for p in (0,45,90,180)]
    add(patterns, "From nodal lines to isolated intersections",
        f"In a periodic square cell the sampled zero count drops from {counts[0]} in phase to {counts[2]} in quadrature. The latter are crossings of both individual node sets.",
        "Evaluate RMS height at 98 × 98 cell midpoints. Count values below 10⁻¹⁰ at four phases.",
        "Counts depend on grid placement. They are not areas or particle counts.",
        dict(grid=n,phase_deg=[0,45,90,180],zeros=counts), "PLT-03 FRA-02", "nodal topology phase")
    angles = [15,30,45,60,90]
    areas = [(pitch/2)**2/sin(a*pi/180) for a in angles]
    add(patterns, "Rotating the second wave changes the crossing density",
        f"The primitive cell of persistent crossings is {areas[-1]:.3f} mm² at 90° and {areas[1]:.3f} mm² at 30°.",
        "For a nonzero phase sine, intersect two families of parallel nodes with spacing λ/2. Divide squared spacing by the sine of their crossing angle.",
        "Parallel node families have no finite two-dimensional primitive cell.",
        dict(angle_deg=angles,area_mm2=areas), "PLT-03 ARR-02", "angle node density cell")
    # The sum cos(a)+cos(b) factors into two oblique cosines.
    beats = [pitch/(2*sin(a*pi/360)) for a in angles]
    add(patterns, "Small crossing angles create large spatial envelopes",
        f"Two equal-frequency waves 15° apart form a slow factor with neighboring zeros {beats[0]:.3f} mm apart at 108 Hz.",
        "Factor the in-phase sum of two spatial cosines. Along the difference vector, neighboring slow-factor zeros are λ divided by twice sin(angle/2).",
        "These envelope lines describe the in-phase superposition. A time lag can remove them.",
        dict(angles_deg=angles,slow_zero_spacing_mm=beats), "BEA-01 WEB-G04", "beats angle envelope")
    regions = [sum(rms(x,y,p*pi/180)<.05 for x in c for y in c)/(n*n) for p in (0,5,15,45,90)]
    add(patterns, "A threshold changes what looks like a node",
        f"With an RMS cutoff of 0.05, {100*regions[0]:.2f}% of grid cells look dark at 0° and {100*regions[-1]:.2f}% at 90°.",
        "Keep the 98 × 98 midpoint grid fixed and count points below the cutoff as the relative phase changes.",
        "A finite threshold labels regions of small motion. Only exact zeros are stationary nodes.",
        dict(phase_deg=[0,5,15,45,90],fraction=regions), "FRA-02 PLT-04", "threshold apparent area resolution")
    exposures = [.125,.25,.5,1.]
    lo = [sqrt(.5-abs(sin(tau*w)/(2*tau*w))) for w in exposures]
    hi = [sqrt(.5+abs(sin(tau*w)/(2*tau*w))) for w in exposures]
    add(patterns, "How long must a camera average a stationary pattern?",
        f"For one unit cosine a quarter-period exposure can give RMS values from {lo[1]:.3f} to {hi[1]:.3f}. A half-period exposure fixes the result at {lo[2]:.3f}.",
        "Integrate the squared cosine over a rectangular exposure. Maximize and minimize over the unknown starting phase.",
        "This assumes an instrument averaging squared displacement with constant gain.",
        dict(exposure_cycles=exposures,min_rms=lo,max_rms=hi), "CLK-01 PLT-04", "exposure phase camera")
    rates = [24,30,60,120,240]
    folded = [abs(108-r*round(108/r)) for r in rates]
    add(patterns, "A 108 Hz wave filmed at 120 frames per second",
        f"The sampled signal can look like {folded[3]} Hz at 120 frames/s. At 240 frames/s the folded frequency is {folded[-1]} Hz.",
        "Subtract the nearest integer multiple of the frame rate from 108 Hz, then take the absolute value.",
        "Assumes instantaneous frames and a single frequency. At Nyquist the starting phase can hide the signal.",
        dict(frames_per_s=rates, apparent_hz=folded), "SPR-04 CLK-01", "strobe video alias")
    px = [0.1,0.5,1.,2.]
    retained = [sin(pi*s/pitch)/(pi*s/pitch) for s in px]
    add(patterns, "A finite pixel attenuates even a perfectly focused wave",
        f"A 1 mm pixel retains {100*retained[2]:.1f}% of a 108 Hz ripple's signed amplitude under uniform spatial averaging.",
        "Integrate a cosine across the pixel and divide by its width. Evaluate the sinc response for four widths.",
        "One-dimensional box sampling ignores lens blur and detector nonlinearity.",
        dict(width_mm=px,amplitude_ratio=retained), "ARR-06 PLT-08", "pixel aperture spatial average")
    half_k = solve(216)
    candidate = mm(half_k)
    # A half-rate wave and a synchronous wave with re-tuned tension can share wavelength.
    alternative = infer_sigma(half_k,432)
    add(patterns, "Can a single frozen pattern identify the response frequency?",
        f"A {candidate:.4f} mm wavelength at 216 Hz and 72 mN/m also fits 432 Hz at {alternative*1000:.2f} mN/m in the same depth. Check the liquid independently.",
        "Fix the wavenumber from a 216 Hz response. Solve for the tension that would allow a synchronous 432 Hz response.",
        "This alternative is algebraic. It may be physically excluded for a specified fluid. A time series can test the two frequencies.",
        dict(wavelength_mm=candidate,reference_N_m=SIGMA,alternative_N_m=alternative), "CLK-11 PCH-01", "inverse problem wavelength ambiguity")
    return {"ripple_dispersion": waves, "ripple_interference": patterns}
