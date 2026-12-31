"""Deterministic simulations of delayed paths and calibrated spectral windows."""
from cmath import exp, phase
from collections import Counter
from math import cos, dist, sin, sqrt, tau


def _group(prefix, tag):
    rows = []

    def add(topic, finding, method, limits, refs, keywords, **values):
        results = {k: float(f"{v:.8g}") if isinstance(v, float) else v for k, v in values.items()}
        rows.append(dict(id=f"{prefix}-{len(rows)+1:02}", topic=topic,
                         finding=finding.format(**results), method=method, limits=limits,
                         results=results, refs=refs.split(), tags=tag, keywords=keywords))

    return rows, add


def _packet(root):
    return [sqrt(2)*sum(c*cos(tau*k*j/16) + s*sin(tau*k*j/16)
                        for k, (c, s) in enumerate(zip(root[::2], root[1::2]), 1))
            for j in range(16)]


def _echo(x, delay, gain):
    """Linear convolution with two taps. Retain the tail."""
    return [a + gain*b for a, b in zip(x + [0]*delay, [0]*delay + x)]


def _cycle(x, delay):
    return tuple(round(v+x[j-delay], 9) for j, v in enumerate(x))


def _probe_pair():
    a = b = [1]
    for _ in range(3):
        a, b = a+b, a+[-v for v in b]
    return a, b


def _profile(x, delay):
    y = _echo(x, delay, .1)
    return [sum(a*b for a, b in zip(x, y[j:]))/len(x) for j in range(8)]


def _echoes(roots):
    rows, add = _group("ECH", "physics/acoustics/echoes")
    packets = [_packet(x) for x in roots]
    groups = Counter(_cycle(x, 2) for x in packets)
    add("A reflection can erase one E8 coordinate pair",
        "A two-sample echo cancels the 432 Hz band. The 240 packets collapse to {distinct} distinct signals. Only {unique} roots remain individually identifiable and {dark} produce silence.",
        "Use PKT-01 in archive order. Add an equal circular copy delayed two of 16 samples. Group the resulting sample rows rounded to nine decimal places.",
        "The start is known and amplitudes match exactly. A weaker copy leaves a nonzero fourth band.",
        "PKT-01 PKT-03", "echo notch cancellation E8 harmonics power",
        distinct=len(groups), unique=sum(n == 1 for n in groups.values()), dark=groups[(0,)*16])

    def classes(pilot):
        counts = set()
        for x in packets:
            y = _cycle([v + pilot*sqrt(2)*cos(tau*5*j/16) for j, v in enumerate(x)], 8)
            counts.add(min(y[i:]+y[:i] for i in range(16)))
        return len(counts)

    add("A half-cycle echo also cancels the timing reference",
        "An equal eight-sample reflection leaves {bare} cyclic classes without a pilot and {pilot} with the 540 Hz pilot. The reflected odd harmonics reverse sign.",
        "Add 0 or 0.25 times √2 cos(2π·5j/16) to PKT-01, then add an equal circular copy of the entire signal delayed eight samples. Round to nine decimals and count lexicographically minimal rotations.",
        "Both paths carry the pilot. A separate synchronized reference that bypasses the echo would survive.",
        "PKT-09 CLK-01", "echo pilot synchronization circular ambiguity harmonic",
        bare=classes(0), pilot=classes(.25))

    previous, current = packets[2], packets[43]
    ideal = [v+.6*current[j-3] for j, v in enumerate(current)]
    def mismatch(n):
        stream = previous + current[16-n:] + current
        return dist(ideal, [a+.6*b for a, b in zip(current, stream[-19:-3])])

    add("A copied tail isolates adjacent packets",
        "The mismatch to a circular echo model falls from {none:.4f} to {two:.4f} with a two-sample prefix and vanishes with three. A full prefix costs {overhead:g}% extra samples.",
        "Send archive roots 3 then 44 in one-based PKT-01 order. Prepend 0, 2 or 3 trailing samples of packet 44 to itself. Add a linear echo of gain 0.6 delayed three samples. Compare its last 16 received positions against the circular model in Euclidean norm.",
        "The receiver knows the boundary and discards the prefix. A later echo could still cross it.",
        "PKT-07 TRN-07", "guard interval cyclic prefix multipath boundary",
        none=mismatch(0), two=mismatch(2), three=mismatch(3), overhead=300/16)

    impulse = [1.]
    source = _echo(impulse, 3, .5)
    room = _echo(impulse, 5, -.4)
    observed = _echo(source, 5, -.4)
    swapped = _echo(room, 3, .5)
    add("An echo in the source or in the room",
        "Swapping a three-step source repeat and a five-step room reflection gives identical recordings with {taps} nonzero taps. A known impulse separates the two proposed rooms by {distance:.4f} in Euclidean norm.",
        "Convolve [1] with taps (0,1), (3,0.5) and then with (0,1), (5,−0.4). Repeat in reverse order. Compare the two isolated room responses after zero padding.",
        "A single recording of an unknown input leaves both explanations possible. The impulse control assumes the room stays fixed.",
        "DIF-03 BEA-04", "blind convolution room impulse response calibration",
        taps=sum(v != 0 for v in observed), recording_distance=dist(observed, swapped),
        distance=dist(room, source + [0, 0]))

    a, b = _probe_pair()
    pa, pb = _profile(a, 5), _profile(b, 5)
    combined = [(u+v)/2 for u, v in zip(pa, pb)]
    recipe = ("Start A=B=[1]. Three times replace them simultaneously by concatenations "
              "[A,B] and [A,−B]. To each add a linear echo of gain 0.1 at lag five. "
              "Correlate each received trace with its own probe at lags 0–7, zero pad and divide by eight. ")
    add("Two probes reveal a reflection hidden by sidelobes",
        "Probe A alone gives its strongest positive-lag response at {single}. Averaging both correlations puts the peak at {paired}, recovering the echo gain {gain:g}.",
        recipe + "Compare A alone to the mean profile over positive lags.",
        "The pair requires two transmissions and a stable response. The eight lag scores are dependent.",
        "ARR-10 SPR-02", "complementary sequences autocorrelation sidelobe echo detection",
        single=max(range(1,8), key=pa.__getitem__), paired=max(range(1,8), key=combined.__getitem__),
        gain=combined[5], false_peak=pa[3])

    moving = [(u+v)/2 for u, v in zip(pa, _profile(b, 6))]
    add("Motion between probes breaks echo cancellation",
        "Moving only the second echo one step splits the recovered peak into {early:g} and {late:g}. The largest spurious positive-lag magnitude elsewhere is {extra:g}.",
        recipe + "Change B’s echo lag to six before correlation. Average the profiles. Exclude lags zero, five and six when checking artifacts.",
        "A split peak could also result from two stationary paths. The average alone cannot establish motion.",
        "CLK-06 ARR-05", "echo channel motion coherent averaging multipath",
        early=moving[5], late=moving[6], extra=max(abs(moving[j]) for j in (1,2,3,4,7)))

    def delay(w):
        h = 1e-5
        def response(t):
            return 1 + .8*exp(-4j*t)
        return -phase(response(w+h)/response(w-h))/(2*h)

    add("A delayed echo can give negative group delay",
        "The phase slope implies {dc:.4f} samples of group delay at zero frequency and {dip:.4f} near the response minimum. The first impulse still arrives at sample zero.",
        "For H(ω)=1+0.8 exp(−4iω), compute −arg[H(ω+h)/H(ω−h)]/(2h) at 0 and π/4 radians per sample, h=0.00001.",
        "Group delay describes local phase slope. It cannot be used as the first arrival time in this interference dip.",
        "BEA-03 TRN-11", "negative group delay phase slope impulse arrival notch",
        dc=delay(0), dip=delay(tau/8))

    def inverse_error(gain):
        # Recovered noise for independent unit-variance noise at taps 0,3,...,30.
        return sqrt(sum(gain**(2*j) for j in range(11)))

    add("Equal spectra can hide unstable causal inversion",
        "Swapping the direct and reflected gains preserves all {bins} sampled magnitudes. In a forward inverse, input noise of unit SD grows to {weak:.3f} or {strong:.3f} SD at sample 30.",
        "Compare taps [1,0,0,0.8] and [0.8,0,0,1] on 64 equally spaced frequencies over one turn. Solve x[n]=(y[n]−b x[n−3])/a from zero history. Sum squared impulse weights through n=30 for independent noise, then take the square root.",
        "Only the forward recursion is compared. A noncausal estimator with future observations has other options.",
        "DIF-02 RNG-07", "echo inverse filtering noise amplification causal stability",
        bins=sum(abs(abs(1+.8*exp(-3j*tau*j/64))-abs(.8+exp(-3j*tau*j/64))) < 1e-12
                 for j in range(64)), weak=inverse_error(.8), strong=inverse_error(1/.8)/.8)

    h = 1-.98
    def mse(weight):
        return (weight*h-1)**2 + (.1*weight)**2

    best = h/(h*h+.01)
    add("Limiting gain beside a deep cancellation",
        "Dividing by the weak response gives mean squared error {direct:g}. Shrinking the estimate with weight {weight:.4f} yields {shrunk:.4f}, only slightly better than always returning zero.",
        "At the fourth harmonic of 16 samples, a two-step echo with gain 0.98 gives h=0.02. For y=h x+noise assume independent centered inputs with variances 1 and 0.01. Evaluate (wh−1)²+0.01w² at w=1/h, h/(h²+0.01) and 0.",
        "This compares linear scalar estimates with assumed variances. Discrete root constraints and neighboring bands are unused.",
        "QUAD-07 ARR-09", "regularization equalization gain shrinkage mean squared error",
        direct=mse(1/h), weight=best, shrunk=mse(best), ignored=mse(0.))

    delays = range(240)
    def distinct(period):
        return len({(j % 16, j % period) for j in delays})
    add("Changing probe length unwraps a long delay",
        "A 16-step periodic probe gives {single} delay signatures across 240 possible lags. Pairing it with a 12-step probe gives {twelve}. Pairing it with 15 steps gives {fifteen}.",
        "For a single reflected pulse with known send time, tabulate the lag modulo each repetition length for integer delays 0 through 239. Count distinct ordered residue pairs.",
        "The path and sample interval must be stable across trials. Lags 0 and 240 still coincide in the 16 and 15 combination.",
        "SPR-04 CLK-11", "echo periodic probe delay ambiguity repetition interval",
        single=distinct(16), twelve=distinct(12), fifteen=distinct(15))
    return rows


def _response(w, offset):
    return sum(v*exp(1j*tau*offset*j/len(w)) for j, v in enumerate(w))/sum(w)


def _effective(w, hop):
    m = 1 + (256-len(w))//hop
    power = sum(v*v for v in w)
    variance = m
    for j in range(1, m):
        rho = sum(a*b for a, b in zip(w, w[j*hop:]))/power
        variance += 2*(m-j)*rho**2
    return m*m/variance


def _windows():
    rows, add = _group("WIN", "physics/acoustics/windows")
    rect = [1.]*64
    def window(a):
        return [1-a*cos(tau*j/64) for j in range(64)]
    hann = [x/2 for x in window(1)]
    setup = "Use 64 samples j=0…63 and periodic Hann weights w=(1−cos(2πj/64))/2. "
    def bandwidth(w):
        return len(w)*sum(x*x for x in w)/sum(w)**2

    add("One gain correction cannot calibrate tone and noise",
        "The Hann window retains {gain:g} of a coherent tone amplitude and {power:g} of independent noise power before correction. Restoring the tone gain raises noise power to {ratio:g} times the rectangular result.",
        setup + "Evaluate mean(w) for an on-bin complex amplitude, mean(w²) for independent equal-variance noise, and mean(w²)/mean(w)² after amplitude correction.",
        "Power refers to expected squared magnitude in one Fourier bin. Colored noise needs its own covariance.",
        "QUAD-07 ADC-04", "coherent gain window equivalent noise bandwidth amplitude",
        gain=sum(hann)/64, power=sum(v*v for v in hann)/64, ratio=bandwidth(hann))

    lo, hi = 1., 2.
    for _ in range(48):
        mid = (lo+hi)/2
        if abs(_response(window(mid), .5)) < 1:
            lo = mid
        else:
            hi = mid
    tuned = window(mid)
    add("Flattening the half-bin response costs noise bandwidth",
        "A cosine coefficient of {a:.5f} restores unit response at half a bin. The quarter-bin response reaches {quarter:.5f}, while the noise bandwidth rises to {width:.3f} bins.",
        "Set w[j]=1−a cos(2πj/64). Bisect a in [1,2] for 48 steps to make |Σw[j]exp(2πi·0.5j/64)|/Σw[j]=1. Repeat the response at 0.25 and calculate 64Σw²/(Σw)².",
        "These weights include negative values. Matching two offsets does not guarantee a flat response between them.",
        "PCH-04 QUAD-04", "scalloping loss cosine taper off grid noise bandwidth",
        a=mid, half=abs(_response(tuned, .5)), quarter=abs(_response(tuned, .25)),
        width=bandwidth(tuned), lowest=min(tuned))

    add("A taper that reveals a distant line can bury a neighbor",
        "The interfering amplitude 5.25 bins away falls from {far_rect:.5f} to {far_hann:.5f} with Hann weighting. Exactly one bin away it rises from zero to {near_hann:g}, fifty times a 0.01 target.",
        setup + "A unit complex tone lies d bins from the target. Compute |Σw[j]exp(2πidj/64)|/Σw for d=1 and 5.25 with both Hann and unit weights.",
        "The target is on a bin. These are leakage amplitudes alone. Its measured amplitude also depends on the relative phase.",
        "SPR-02 ARR-07", "weak line interference leakage sidelobe dynamic range",
        far_rect=abs(_response(rect, 5.25)), far_hann=abs(_response(hann, 5.25)),
        near_rect=round(abs(_response(rect, 1)), 12), near_hann=abs(_response(hann, 1)))

    squared = [x*x for x in hann]
    add("Neighboring noise bins become correlated",
        "Normalized complex bin covariance is {one:.5f} one bin apart, {two:.5f} two apart and zero three apart. The sign depends on where the window begins.",
        setup + "Assume independent zero-mean samples of equal variance. For integer bin separation d sum w² exp(2πidj/64) and divide by Σw². Take the real part at d=1,2,3.",
        "These are complex coefficient covariances normalized by variance. Squared magnitudes have a different correlation.",
        "SPR-08 QUAD-07", "Fourier bin correlation covariance periodogram independence",
        one=_response(squared, 1).real, two=_response(squared, 2).real,
        three=round(_response(squared, 3).real, 12))

    add("Thirteen overlapping spectra give about seven averages",
        "With 256 samples, seven half-overlapped Hann frames give {half:.3f} effective power averages. Thirteen frames with a 16-step hop give {quarter:.3f}.",
        setup + "Take all complete frames of proper complex white Gaussian noise. At hop h use m=1+floor(192/h) and ρ(k)=Σw[j]w[j+kh]/Σw² with zero extension. Evaluate m²/(m+2Σ(m−k)ρ(k)²) for 1≤k<m.",
        "This variance comparison assumes power correlation equals squared normalized overlap at one frequency. A deterministic tone or colored noise changes the model.",
        "ADC-05 SPR-08", "overlap averaged spectrum variance effective sample count",
        disjoint=_effective(hann, 64), half=_effective(hann, 32), quarter=_effective(hann, 16))

    twice = [squared[j]+squared[j+32] for j in range(32)]
    once = [hann[j]+hann[j+32] for j in range(32)]
    add("Applying the same taper twice creates gain ripple",
        "At 50% overlap one Hann pass sums to {once:g} throughout. Two passes cycle between {low:g} and {high:g}. A 16-step hop instead sums the squared windows to {quarter:g} throughout.",
        setup + "Overlap constant frames in the steady interior. Sum weights and squared weights for each residue class modulo 32. Repeat with squared weights modulo 16.",
        "These gains assume no spectral changes. The ends of a finite recording need separate padding or normalization.",
        "QUAD-04 BEA-05", "overlap add reconstruction synthesis gain window ripple",
        once=min(once), once_max=max(once), low=min(twice), high=max(twice),
        quarter=min(sum(squared[j::16]) for j in range(16)),
        quarter_max=max(sum(squared[j::16]) for j in range(16)))

    def remaining(hop):
        return [sum(squared[j % hop::hop])-squared[j] for j in range(64)]
    half, quarter = remaining(32), remaining(16)
    add("Can a missing frame be repaired by normalization?",
        "Removing one frame leaves {lost} uncovered sample at hop 32. Hop 16 retains a minimum summed squared weight of {floor:g}, so the reciprocal correction stays at or below {max_gain:g}.",
        setup + "Delete one interior frame. At each of its 64 positions subtract its squared weight from the sum of squared weights at that index modulo the hop. Count residuals below 10⁻¹².",
        "The surviving frames must contain the same unmodified samples. This does not interpolate missing observations across all frames.",
        "QUAD-05 ADC-03", "missing frame dropout redundancy overlap synthesis",
        lost=sum(x < 1e-12 for x in half), floor=min(quarter), max_gain=1/min(quarter))

    crop = hann[:40]+[0.]*24
    center = sum(j*x for j, x in enumerate(crop))/sum(crop)
    def residual(c):
        return phase(_response(crop, .25)*exp(-1j*tau*.25*c/64))

    add("Which instant does a cropped phase estimate describe?",
        "After losing the last 24 samples the weighted center shifts to sample {center:.3f}. Moving the reference there reduces absolute phase error from {old:.5f} to {new:.5f} radians.",
        setup + "Zero the last 24 weights and compute c=Σjw/Σw. After nominal demodulation the unit tone advances 0.25 bins. Compare arg Σw exp(2πi·0.25(j−r)/64) at r=32 and c.",
        "The centroid removes the linear term near zero detuning. A skewed window can retain higher-order phase error.",
        "CLK-01 QUAD-08", "phase centroid asymmetric crop timestamp reference",
        center=center, old=abs(residual(32)), new=abs(residual(center)))

    theta = [tau*.5*j/64 for j in range(64)]
    z = 2*sum(v*cos(t+.3)*exp(-1j*t) for v, t in zip(hann, theta))/sum(hann)
    leak = _response(hann, -1)
    corrected = (z-leak*z.conjugate())/(1-abs(leak)**2)
    add("Removing the mirror term from a real low-frequency tone",
        "A half-cycle real cosine of unit amplitude gives a naive amplitude {naive:.5f} and phase {angle:.5f} radians. Correcting the conjugate leakage recovers the original phase of {recovered:g} radians.",
        setup + "Let θ=πj/64 and x=cos(θ+0.3). Compute z=2Σwx exp(−iθ)/Σw and L=Σw exp(−2iθ)/Σw. Recover the phasor as (z−L·conj(z))/(1−|L|²).",
        "The frequency is known and there is no DC offset. At zero frequency the denominator vanishes.",
        "QUAD-02 PCH-04", "real cosine conjugate mirror leakage phase correction",
        naive=abs(z), angle=phase(z), recovered=phase(corrected), amplitude=abs(corrected))

    def estimate(hop):
        frames = [sum(v*exp(1j*tau*.75*(j+t)/64) for j, v in enumerate(hann))
                  for t in (0, hop)]
        return phase(frames[1]/frames[0])*64/(tau*hop)
    add("A long hop wraps the frequency inferred from phase",
        "A +0.75-bin residual appears as {long:g} bins between disjoint frames. At a half-frame hop the same phase estimator returns {short:g} bins.",
        setup + "Use a complex residual exp(2πi·0.75n/64). Sum its weighted values starting at 0 and h. Multiply the principal argument of the second sum divided by the first by 64/(2πh).",
        "The residual is constant and no phase resets occur. A shorter hop enlarges the unambiguous range but gives less phase change per unit detuning.",
        "CLK-05 PCH-08", "phase advance hop frequency wrap ambiguity estimation",
        long=estimate(64), short=estimate(32))
    return rows


def studies(archive):
    return {"echo_path_tests": _echoes(archive["e8_reproduction"]["roots"]),
            "window_calibration": _windows()}
