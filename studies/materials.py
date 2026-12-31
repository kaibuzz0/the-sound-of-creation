"""Synthetic linear mechanics. All quantities below are computed, with no network or file I/O.

Model background (the numerical experiments and parameter choices below are original):
https://www.acs.psu.edu/drussell/Demos/Stiffness-Inharmonicity/Stiffness-B.html
https://doi.org/10.1093/oso/9780198864721.003.0029
https://www.soest.hawaii.edu/GG/FACULTY/smithkonter/GG631/other/IntroSeis_Shearer_Ch8.pdf
"""

import cmath
from math import cos, exp, fsum, log, log2, pi, sin, sqrt


def rounded(x):
    if isinstance(x, (tuple, list)):
        return [rounded(v) for v in x]
    if isinstance(x, dict):
        return {k: rounded(v) for k, v in x.items()}
    if isinstance(x, float):
        return float(format(x, ".9g"))
    return x


def series(prefix, tags):
    rows = []

    def add(topic, finding, method, limits, results, refs, keywords):
        rows.append(dict(id=f"{prefix}-{len(rows)+1:02}", topic=topic, finding=finding,
                         method=method, limits=limits, results=rounded(results),
                         refs=refs.split(), tags=tags, keywords=keywords))

    return rows, add


def partial(n, base=110, b=0.0004):
    return n * base * sqrt((1 + b*n*n)/(1 + b))


def wire(d):
    length, modulus, density = 0.65, 2e11, 7800
    area = pi*d*d/4
    rigidity = modulus*pi*d**4/64
    correction = pi**2*rigidity/length**2
    tension = density*area*(2*length*110)**2 - correction
    return tension, correction/tension


def pluck(n, sigma=0):
    return (2*sin(n*pi/4)/(pi*pi*n*n*0.25*0.75)) * exp(-0.5*(n*pi*sigma)**2)


def strings():
    rows, add = series("STF", "physics/acoustics/stiff-strings")
    model = "For a pinned stiff string use f(n)=110 n sqrt((1+B n²)/(1+B)) Hz with B=0.0004. "
    setup = ("Use a uniform pinned wire with L=0.65 m, E=200 GPa, density 7800 kg/m³, "
             "A=πd²/4, I=πd⁴/64, K=π²EI/L² and tension T=7800 A(2L·110)²−K. ")
    shape = "At integer modes n≥1 use triangular pluck coefficients a(n)=2 sin(nπ/4)/(π²n²·0.25·0.75). "
    cents = [1200*log2(partial(n)/(110*n)) for n in range(1, 13)]
    first = next(n for n, c in enumerate(cents, 1) if c > 5)
    add("When a partial leaves a five-cent harmonic window",
        f"Partial {first} is the first more than five cents sharp. Partial 12 sits {cents[-1]:.4f} cents above 1320 Hz.",
        model + "Evaluate 1200 log₂(f(n)/(110 n)) for modes 1 through 12.",
        "Five cents is a chosen comparison window. A listening threshold would require a separate experiment.",
        dict(cents_by_mode=cents, first_above_five=first), "PCH-01 PLT-10", "bending stiffness harmonics cents")
    thin, thick = wire(0.0005), wire(0.001)
    ratio = thick[1]/thin[1]
    add("Retuning two wire diameters to one fundamental",
        f"Doubling diameter at fixed pitch multiplies tension by {thick[0]/thin[0]:.5f} and the inharmonicity coefficient by {ratio:.5f}.",
        setup + "Compute T in newtons and B=K/T at d=0.5 and 1 mm.",
        "The wires are solid circular cylinders. A winding can change mass without the same change in bending rigidity.",
        dict(diameter_mm=[0.5, 1], tension_N=[thin[0], thick[0]], B=[thin[1], thick[1]]),
        "MOD-08 PLT-07", "string diameter tension rigidity tuning")
    def estimate(n, offset):
        ratio2 = ((partial(n)+offset)/(110*n))**2
        return (ratio2-1)/(n*n-ratio2)
    bounds = [[estimate(n, delta) for delta in (-0.2, 0.2)] for n in (2, 8)]
    reduction = (bounds[0][1]-bounds[0][0])/(bounds[1][1]-bounds[1][0])
    add("Which overtone constrains bending stiffness?",
        f"A ±0.2 Hz reading error makes the second partial compatible with negative B. Using the eighth shrinks the inferred range by {reduction:.2f} times.",
        model + "Hold f(1) exact. For n=2 and 8 set R=((f(n)±0.2)/(110 n))² and solve B=(R−1)/(n²−R).",
        "The negative endpoint diagnoses measurement sensitivity. Passive bending stiffness cannot be negative here.",
        dict(B_from_second=bounds[0], B_from_eighth=bounds[1], interval_ratio=reduction),
        "CLK-04 M04", "overtone inversion calibration error")
    target = [partial(2), partial(4)]
    slope = partial(2, 1, 0.001)
    optimum = (target[0]+slope*target[1])/(1+slope**2)
    residuals = [optimum-target[0], slope*optimum-target[1]]
    add("One octave setting cannot align two partial pairs",
        f"The two exact settings differ by {abs(target[0]-target[1]/slope):.5f} Hz. Equal weighting of squared frequency errors selects {optimum:.5f} Hz.",
        model + "For an upper string with B=0.001 let g=sqrt(4(1+4B)/(1+B)). Minimize (u−f(2))²+(gu−f(4))² using u=(f(2)+g f(4))/(1+g²).",
        "This criterion weights two frequency residuals in Hz. It has no loudness or perceptual weighting.",
        dict(exact_settings_Hz=[target[0], target[1]/slope], least_squares_Hz=optimum, residuals_Hz=residuals),
        "BEA-01 PCH-10", "octave beats partial matching")
    def energy(N, power, width=0):
        return fsum(n**power*pluck(n, width)**2 for n in range(1, N+1))
    bending = [energy(n, 4) for n in (64, 256, 1024)]
    stretch = [energy(n, 2) for n in (64, 256, 1024)]
    add("A sharp pluck has unbounded bending energy",
        f"Raising the mode cutoff from 64 to 1024 multiplies the curvature sum by {bending[-1]/bending[0]:.0f}. The slope sum changes by only {(stretch[-1]/stretch[0]-1)*100:.3f}%.",
        shape + "Sum n⁴a(n)² and n²a(n)² separately through N=64, 256, 1024. The first summand repeats every four modes with positive mean.",
        "The displacement has a sharp corner. These sums omit the distinct physical prefactors of each energy.",
        dict(cutoff=[64, 256, 1024], curvature_sum=bending, slope_sum=stretch),
        "MOD-10 PLT-10", "triangular pluck energy divergence")
    high = [1 - energy(19,4,s)/energy(1024,4,s) for s in (0.005,0.02)]
    add("Finite contact width regularizes a string pluck",
        f"Modes 20 and higher carry {high[0]*100:.3f}% of the curvature sum for width 0.005L and {high[1]*100:.3f}% for 0.02L.",
        shape + "Multiply each amplitude by exp(−(πnσ)²/2) at σ=0.005 and 0.02. Sum n⁴a(n)² over modes 20–1024 and divide by the total over 1–1024.",
        "The smoothing is a prescribed spatial filter on the odd periodic extension. Actual contact would depend on force and release speed.",
        dict(width_over_length=[0.005,0.02], high_mode_fraction=high),
        "MOD-10 CAV-08", "pluck contact width bending filter")
    modes = [1, 10, 50]
    speeds = [(1+0.0008*n*n)/sqrt(1+0.0004*n*n) for n in modes]
    times = [1/(220/sqrt(1.0004)*s) for s in speeds]
    add("A bending wave packet can outrun its crests",
        f"Near mode 50 the group speed is {speeds[-1]/sqrt(2):.3f} times the phase speed. Its one-length transit is {1000*times[-1]:.4f} ms.",
        model + "Continue n to real values with k=nπ/L. Evaluate group speed 2L df/dn and phase speed 2Lf/n at 1, 10 and 50. Normalize speeds by 220L/sqrt(1+B).",
        "The derivative describes a narrow packet on a long uniform extension. A single standing mode has no arrival time.",
        dict(mode=modes, group_speed_ratio=speeds, transit_s=times),
        "PHN-03 WAV-06", "dispersion packet group phase velocity")
    times = [1, 3, 10, 100]
    returns = [fsum(cos(2*pi*(partial(n)/110-n)*m) for n in range(1,13))/12 for m in times]
    add("Do twelve string modes return together?",
        f"After one fundamental period the signed displacement overlap is {returns[0]:.5f}. After ten it is {returns[2]:.5f} even without damping.",
        model + "Release 12 equal modal displacements from rest. Average cos(2πm(f(n)/110−n)) over n=1..12 for m=1,3,10,100.",
        "This is projection onto the initial shape. The velocity and displacement together still conserve modal energy.",
        dict(periods=times, overlap=returns), "BEA-02 CLK-06", "waveform recurrence phase dephasing")
    ratio = ((1+0.0004*50**2)/(1+0.0004))/50
    add("End force can emphasize a weak displacement mode",
        f"A mode 50 displacement 1/2500 of mode 1 gives {100*ratio:.4f}% of its support-force amplitude, compared with 2% for a flexible string.",
        model + "For a sine shape the end-force amplitude from T y′−EI y‴ scales as n(1+B n²) times displacement. Set the displacement ratio to 1/50² and compare B=0.",
        "A stationary pinned support can feel force while doing no work. Sound radiation needs a moving boundary.",
        dict(displacement_ratio=1/2500, force_ratio=ratio, flexible_force_ratio=1/50),
        "CAV-07 PLT-05", "support reaction force coupling")
    T, B = thin
    drop = 2e11*pi*0.0005**2/4*12e-6*10
    hot = 110*sqrt(1-drop/(T*(1+B)))
    add("Fixed endpoints turn thermal expansion into pitch drift",
        f"A model 10 K warming removes {drop:.4f} N of tension and lowers the fundamental from 110 to {hot:.4f} Hz.",
        setup + "For d=0.5 mm and expansion coefficient 12×10⁻⁶/K reduce T by EA·12×10⁻⁶·10. Rescale frequency by sqrt((T_new+K)/(T+K)).",
        "End separation, modulus, linear mass and section are held fixed. Expansion of a supporting frame would change the result.",
        dict(initial_N=T, final_N=T-drop, final_Hz=hot, shift_cents=1200*log2(hot/110)),
        "PCH-09 MOD-08", "temperature expansion tuning tension")
    return rows


def modulus(w):
    return 1 + 3j*w/(1+1j*w)


def wavenumber(w):
    return w/cmath.sqrt(modulus(w))


def solids():
    rows, add = series("VSL", "physics/materials/viscoelasticity")
    law = "Use dimensionless stress σ=ε+s with Maxwell stress s′+s=3ε′. "
    dynamic = "Use the dimensionless solid E*(ω)=1+3iω/(1+iω) with time factor exp(iωt). "
    wave = dynamic + "At unit density set k=ω/sqrt(E*) with positive real part and spatial factor exp(−ikx). "
    t = log(30)
    add("When does a held strain reach its relaxed stress?",
        f"The stress starts at 4 and approaches 1. It takes {t:.5f} relaxation times to come within 10% of its final value.",
        law + "Step ε from zero to one. The jump gives s(0+)=3. Solve 3 exp(−t)=0.1 and compare with the time to lose 90% of the excess.",
        "The two percentage criteria use different denominators. The idealized strain step has no rise time.",
        dict(time_to_final_band=t, time_to_lose_90_percent=log(10), stress_at_one=1+3/exp(1)),
        "RNG-03 INV-6", "relaxation step strain stress")
    creep = 1-0.75*exp(-0.25)
    reciprocal = 1/(1+3*exp(-1))
    add("Creep compliance is not the reciprocal of relaxation",
        f"At t=1 the unit-stress strain is {creep:.5f}. Taking the reciprocal of the unit-strain stress gives {reciprocal:.5f}.",
        law + "Hold σ=1 after a step. Substitute s=1−ε to get 4ε′=1−ε with ε(0+)=1/4. Compare at t=1 with 1/(1+3 exp(−t)).",
        "The static and instantaneous endpoints are reciprocal. Intermediate values depend on the full loading history.",
        dict(creep_at_one=creep, reciprocal_at_one=reciprocal, retardation_time=4),
        "INV-6 RNG-03", "creep retardation compliance memory")
    loss = modulus(1).imag
    tan_peak = modulus(0.5).imag/modulus(0.5).real
    add("Two definitions of peak material loss",
        f"Loss modulus peaks at ω=1 with value {loss:.3f}. The loss tangent reaches {tan_peak:.3f} at half that frequency.",
        dynamic + "Differentiate Im E*=3ω/(1+ω²) and Im E*/Re E*=3ω/(1+4ω²) for positive ω. Evaluate each stationary point.",
        "One quantity measures loss at fixed strain. The other divides it by the storage modulus.",
        dict(omega_loss=1, omega_tangent=0.5, loss_peak=loss, tangent_peak=tan_peak),
        "RNG-04 EM-12", "loss tangent modulus damping peak")
    w = 0.7
    def work(n):
        phase = [cmath.exp(2j*pi*j/n) for j in range(n+1)]
        return fsum((modulus(w)*(p+q)).real*(q.real-p.real)/2 for p,q in zip(phase, phase[1:]))
    exact = pi*modulus(w).imag
    areas = [work(n) for n in (8,32,128)]
    add("Coarse stress loops underestimate the dissipated work",
        f"Eight intervals miss {100*(1-areas[0]/exact):.3f}% of the cycle work. With 128 intervals the error falls to {100*(1-areas[-1]/exact):.4f}%.",
        dynamic + "At ω=0.7 evaluate strain cos θ and stress Re(E* exp(iθ)) from 0 to 2π in 8,32,128 equal intervals. Sum mean stress times strain change. Compare with π Im E*.",
        "This quadrature test assumes a steady sinusoid and perfectly simultaneous samples.",
        dict(exact_work=exact, trapezoid_work=areas), "LAW-01 QUAD-01", "hysteresis stress loop work integration")
    frequencies = [0.1,0.5,1,10]
    speed = [w/wavenumber(w).real for w in frequencies]
    proxy = [sqrt(modulus(w).real) for w in frequencies]
    add("Does storage stiffness alone predict phase speed?",
        f"At ω=0.5 the full phase speed is {speed[1]:.5f} versus {proxy[1]:.5f} from storage alone. The latter underestimates speed by {100*(1-proxy[1]/speed[1]):.2f}%.",
        wave + "At ω=0.1,0.5,1,10 compare ω/Re k with sqrt(Re E*).",
        "This one-dimensional axial model excludes shear coupling and geometric dispersion.",
        dict(omega=frequencies, phase_speed=speed, storage_only=proxy),
        "PHN-03 EM-12", "wave phase speed dispersion absorption")
    frequencies = [0.5,10,1000]
    attenuation = [-wavenumber(w).imag for w in frequencies]
    retained = [exp(-2*pi*a/wavenumber(w).real) for a,w in zip(attenuation,frequencies)]
    add("Shorter wavelengths can obscure rising attenuation",
        f"From ω=0.5 to 1000 attenuation per unit length rises from {attenuation[0]:.5f} to {attenuation[-1]:.5f}. Amplitude retained over one wavelength rises from {retained[0]:.4f} to {retained[-1]:.4f}.",
        wave + "Compute α=−Im k and amplitude ratio exp(−2πα/Re k) for ω=0.5,10,1000.",
        "Distances here are dimensionless. The comparison uses amplitude, while intensity decays with twice the exponent.",
        dict(omega=frequencies, attenuation=attenuation, retained_amplitude=retained),
        "TRN-01 RNG-03", "wavelength attenuation absorption propagation")
    def spectrum(r):
        def height(w):
            return sum(w*tau/(1+(w*tau)**2) for tau in (1/sqrt(r),sqrt(r)))
        grid = [height(10**(i/1000)) for i in range(-3000,3001)]
        peaks = [10**((i-3000)/1000) for i in range(1,6000) if grid[i-1]<grid[i]>grid[i+1]]
        return peaks, grid[3000]/max(grid)
    close, wide = spectrum(4), spectrum(100)
    add("Two relaxation processes can make one loss peak",
        f"Time constants separated by a factor of four yield just {len(close[0])} resolved peak. A factor of 100 yields {len(wide[0])} maxima with midpoint loss {100*wide[1]:.2f}% of peak.",
        "For ratios r=4,100 use equal Maxwell strengths at τ=1/√r and √r. Sum ωτ/(1+(ωτ)²) at ω=10^(j/1000), j=−3000..3000. Count strict interior maxima.",
        "Peak counts depend on the grid and branch strengths. An unresolved shoulder need not be absent.",
        dict(peaks_ratio4=close[0], peaks_ratio100=wide[0], midpoint_ratio100=wide[1]),
        "BEA-06 SPR-02", "relaxation spectrum peak resolution")
    def alternate(w):
        return 1.75 + 3.75*(0.5j*w)/(1+0.5j*w)
    diff = abs(alternate(4)-modulus(4))
    add("A single complex modulus can hide different materials",
        f"Two solids give {modulus(1).real:g} + {modulus(1).imag:g}i at ω=1. At ω=4 the distance between the two complex moduli is {diff:.5f}.",
        "Evaluate E*=a+b iωτ/(1+iωτ) for (a,b,τ)=(1,3,1) and (1.75,3.75,0.5). Compare real and imaginary parts at ω=1 and 4.",
        "Both solids are passive. This counterexample assumes only one measured frequency and no independent static stiffness.",
        dict(common_at_one=[modulus(1).real,modulus(1).imag], difference_at_four=diff),
        "INV-10 LAW-03", "material identification stiffness ambiguity")
    ramps = [0.1,1,10]
    excess = [3*(r-1+exp(-r))/r**2 for r in ramps]
    add("Slow loading reduces the heat released after full relaxation",
        f"Stretching a unit ramp from 0.1 to 10 relaxation times lowers total dissipated work from {excess[0]:.5f} to {excess[-1]:.5f}.",
        law + "From rest ramp ε=t/R to one over R=0.1,1,10 then hold indefinitely. Integrate s=3(1−exp(−t))/R against dε during loading. All work beyond the equilibrium energy 1/2 eventually dissipates.",
        "Includes losses during loading and the subsequent hold. The hold alone releases less.",
        dict(ramp_duration=ramps, total_dissipation=excess), "LAW-01 INV-6", "ramp loading dissipation heat relaxation")
    def fraction(k):
        width = k*log(10)
        h = 2*width/4096
        return h*fsum(modulus(exp(-width+(i+0.5)*h)).imag for i in range(4096))/(1.5*pi)
    ratios = [fraction(k) for k in (1,2,3)]
    add("How much relaxation strength lies outside a frequency sweep?",
        f"Two decades centered on the loss peak capture {100*ratios[0]:.3f}% of the log-frequency area. Six decades capture {100*ratios[2]:.3f}%.",
        dynamic + "Integrate Im E* against d ln ω from 10^−k to 10^k by 4096 midpoint bins in ln ω, k=1,2,3. Normalize by the full integral of 3/(1+ω²) dω, equal to 3π/2.",
        "The window is centered on a known single relaxation. A slower hidden branch can move area outside every tested window.",
        dict(decades=[2,4,6], captured_fraction=ratios), "EM-12 RNG-05", "frequency bandwidth loss sum rule")
    return rows


def zero(fn, lo, hi):
    """Bisect a bracket with positive values on the right."""
    if not fn(lo) < 0 < fn(hi):
        raise ValueError("Expected a sign change")
    for _ in range(60):
        m = (lo + hi)/2
        if fn(m) < 0:
            lo = m
        else:
            hi = m
    return (lo+hi)/2


def rayleigh(nu):
    kappa = (1-2*nu)/(2*(1-nu))
    x = zero(lambda y: y**3-8*y*y+(24-16*kappa)*y-16*(1-kappa), 0, 1)
    a, b = sqrt(1-kappa*x), sqrt(1-x)
    return sqrt(x), a, b, 2*a/(2-x)


def surface():
    rows, add = series("RYL", "physics/acoustics/surface-waves")
    speed = ("In a uniform isotropic elastic half-space set κ=(1−2ν)/(2−2ν). "
             "Bisect x³−8x²+(24−16κ)x−16(1−κ)=0 on (0,1) for 60 steps. "
             "Rayleigh speed divided by shear speed is q=√x. ")
    shape = ("Use the traction-free Rayleigh mode at ν=0.25 with x=(cR/cS)²=2−2/√3, "
             "a=√(1−x/3), b=√(1−x), D=2a/(2−x). ")
    motion = ("At depth z put s=2πz/λ. The horizontal and downward phasors are iX and Z, "
              "X=exp(−as)−bD exp(−bs), Z=D exp(−bs)−a exp(−as). ")
    q, a, b, D = rayleigh(0.25)
    x = q*q

    def X(s):
        return exp(-a*s)-b*D*exp(-b*s)

    def Z(s):
        return D*exp(-b*s)-a*exp(-a*s)

    def tail(s):
        return ((1+a*a)/(2*a)*exp(-2*a*s) - 2*D*exp(-(a+b)*s)
                + D*D*(1+b*b)/(2*b)*exp(-2*b*s))

    add("Which Rayleigh speed survives the free-surface condition?",
        f"At Poisson ratio 0.25 the surface wave travels at {q:.7f} times the shear speed. Both vertical decay constants are real and positive.",
        speed + "At ν=0.25 check (2−x)²=4√(1−κx)√(1−x) to absolute tolerance 10⁻¹². Exclude the static x=0 solution of this unsquared equation.",
        "This mode travels on a free plane. A fluid load or a layered medium changes the boundary equation.",
        dict(speed_ratio=q, compressional_decay=a, shear_decay=b, boundary_match=abs((2-x)**2-4*a*b)<1e-12),
        "PHN-03 DFT-07", "Rayleigh surface speed elastic root")
    ratios = [-0.25, 0, 0.25, 0.45, 0.49]
    speeds = [rayleigh(nu)[0] for nu in ratios]
    add("Poisson ratio changes the surface-to-shear speed ratio",
        f"Across five elastic models q rises from {speeds[0]:.6f} to {speeds[-1]:.6f}. Using q at ν=0.25 throughout overestimates the first speed by {100*(q/speeds[0]-1):.3f}%.",
        speed + "Hold shear speed fixed and sample ν=−0.25, 0, 0.25, 0.45, 0.49. Compare each q with the value at 0.25.",
        "The scan varies compressibility at fixed shear speed. It does not establish monotonicity for anisotropic solids.",
        dict(poisson=ratios, speed_ratio=speeds), "PHN-03 RAD-01", "Poisson ratio compressibility surface elasticity")
    shear = [-2*a, (1+b*b)*D]
    normal = [2-x, -2*b*D]
    add("How two evanescent fields cancel both surface tractions",
        f"The two shear contributions have opposite signs and magnitude {abs(shear[0]):.6f}. Reducing the shear-potential amplitude by 1% leaves a normal residual of {0.01*normal[0]:.6f}.",
        shape + "At the surface sum normalized shear terms −2a and (1+b²)D, and normal terms 2−x and −2bD. Repeat with D replaced by 0.99D.",
        "The altered mixture violates the free boundary. These traction coefficients are scaled by shear modulus and the potential amplitude times wavenumber squared.",
        dict(shear_terms=shear, normal_terms=normal, altered_residual=[sum(shear)-0.01*shear[1],sum(normal)-0.01*normal[1]]),
        "DFT-07 ARR-08", "traction free boundary evanescent cancellation")
    aspect = Z(0)/X(0)
    add("What a single surface displacement channel misses",
        f"The vertical semiaxis is {aspect:.6f} times the horizontal one. A vertical-only sensor captures {100*aspect**2/(1+aspect**2):.3f}% of the squared displacement averaged over time.",
        shape + motion + "Set s=0. Divide Z by X and Z² by X²+Z². The two components oscillate a quarter period apart.",
        "The fraction is for squared displacement in a single traveling wave. Interference can change the polarization ellipse.",
        dict(horizontal=X(0), downward=Z(0), axis_ratio=aspect, vertical_fraction=aspect**2/(1+aspect**2)),
        "QUAD-01 BEA-04", "elliptical polarization displacement sensor")
    flip = log(1/(b*D))/(a-b)
    add("Particle rotation reverses below the surface",
        f"The horizontal motion vanishes at {flip/(2*pi):.6f} wavelengths. Vertical amplitude there is {Z(flip)/Z(0):.5f} times its surface value.",
        shape + motion + "Solve X=0 at s=ln(1/(bD))/(a−b). Compare X at zero and half a wavelength while Z stays positive.",
        "Rotation reverses because one displacement component changes sign. The propagation direction stays fixed.",
        dict(depth_in_wavelengths=flip/(2*pi), horizontal_at_half_wave=X(pi), vertical_at_flip=Z(flip)),
        "QUAD-08 DFT-07", "depth polarization reversal particle orbit")
    fractions = [0.5,0.9,0.99]
    depths = [zero(lambda s: 1-tail(s)/tail(0)-f,0,30)/(2*pi) for f in fractions]
    add("How deep does the surface wave carry kinetic energy?",
        f"Half the integrated kinetic energy lies above {depths[0]:.5f} wavelengths and 90% above {depths[1]:.5f} wavelengths.",
        shape + motion + "Integrate X²+Z² term by term from 0 to s. Normalize by the integral to infinity. Use 60 bisection steps on s∈[0,30] for fractions 0.5,0.9,0.99.",
        "Uniform density and one frequency make squared displacement proportional to mean kinetic energy. Strain energy has a different depth profile.",
        dict(energy_fraction=fractions, depth_in_wavelengths=depths),
        "DFT-05 RAD-08", "surface penetration kinetic energy depth quantiles")
    peak = log(a*a/(b*D))/(a-b)
    add("Vertical amplitude can peak beneath a free face",
        f"The downward amplitude initially grows. Its maximum is {100*(Z(peak)/Z(0)-1):.4f}% above the face value at depth {peak/(2*pi):.5f} wavelengths.",
        shape + motion + "Set Z′=0 at s=ln(a²/(bD))/(a−b). Compare Z there with Z(0) and the zero limit at large depth.",
        "Each constituent decays exponentially. The peak arises from their signed difference and concerns only the vertical component.",
        dict(peak_depth_over_wavelength=peak/(2*pi), surface_amplitude=Z(0), peak_amplitude=Z(peak)),
        "ARR-03 BEA-02", "subsurface maximum displacement interference")
    strain = [exp(-(a-b)*s)/(3*D) for s in (0,pi,2*pi)]
    add("Compression and local rotation decay at different rates",
        f"The divergence-to-curl amplitude ratio falls from {strain[0]:.5f} at the surface to {strain[-1]:.5f} one wavelength down.",
        shape + motion + "Use spatial dependence exp(ikx₁), k=2π/λ. Evaluate |−X+Z′|/|X′−Z|=exp(−(a−b)s)/(3D) at s=0,π,2π, differentiating in s.",
        "The denominator is the magnitude of the displacement curl. The infinitesimal rotation angle is half that curl.",
        dict(depth_over_wavelength=[0,0.5,1], divergence_over_curl=strain),
        "PHN-07 QUAD-01", "dilatation curl rotation gradients")
    def density(s):
        return X(s)**2 + Z(s)**2
    optimum = zero(lambda s: density(s)-2*density(2*s), 0, 10)
    fraction = (tail(optimum)-tail(2*optimum))/tail(0)
    add("Which wavelength concentrates motion in a buried slice?",
        f"A stationary maximum puts {100*fraction:.4f}% of the integrated kinetic energy between depths d and 2d when λ/d={2*pi/optimum:.5f}.",
        shape + motion + "Write g=X²+Z² and u=2πd/λ. Bisect g(u)−2g(2u)=0 on [0,10] for 60 steps. Integrate g from u to 2u and divide by its integral over [0,∞).",
        "The slice is an observation window in a homogeneous material. A physical layer can scatter and change the mode.",
        dict(wavelength_over_d=2*pi/optimum, kinetic_fraction=fraction),
        "DFT-05 CAV-08", "buried slice wavelength depth sensitivity")
    nu = [0.2,0.45]
    models = [rayleigh(n) for n in nu]
    shear_speeds = [1000/m[0] for m in models]
    aspects = [(d-a0)/(1-b0*d) for _,a0,b0,d in models]
    add("Equal surface speed does not determine shear speed",
        f"Two models at 1000 m/s surface speed need shear speeds of {shear_speeds[0]:.3f} and {shear_speeds[1]:.3f} m/s. Their surface ellipse ratios differ by {abs(aspects[1]-aspects[0]):.4f}.",
        speed + "For ν=0.20 and 0.45 set cS=1000/q m/s. Compute a=√(1−κx), b=√(1−x), D=2a/(2−x) and vertical-to-horizontal ratio (D−a)/(1−bD).",
        "These are constructed alternatives. Polarization is informative only if both components are calibrated and the same mode dominates.",
        dict(poisson=nu, shear_speed_m_s=shear_speeds, axis_ratio=aspects),
        "INV-10 PHN-07", "Rayleigh shear inversion polarization ambiguity")
    return rows


def studies(archive):
    groups = {"stiff_string_modes": strings(), "viscoelastic_response": solids(),
              "rayleigh_surface_waves": surface()}
    original = {row["id"] for row in archive["retrieval"]["records"]}
    for rows in groups.values():
        for row in rows:
            if not set(row["refs"]) <= original:
                raise ValueError("Missing reference for " + row["id"])
    return groups
