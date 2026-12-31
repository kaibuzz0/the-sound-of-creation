"""Known two-path channel, unknown start. Synthetic mixed packets only."""
from cmath import exp, phase
from fractions import Fraction
import json
from itertools import combinations
from math import cos, gcd, sin, sqrt, tau
from pathlib import Path


N = 16
NORMALS = ((2, -3, -1, -2, -5, 1, 2, 4), (-2, -6, -3, 5, 3, -4, 2, -5))


def rotate(row):
    """Recompute the two reflections in packets/study.py with rational arithmetic."""
    x = tuple(map(Fraction, row))
    for v in NORMALS:
        scale = 2 * sum(a*b for a, b in zip(x, v)) / sum(a*a for a in v)
        x = tuple(a - scale*b for a, b in zip(x, v))
    return x


def exact_signature(x, a, b):
    """Rational real and imaginary parts of z_a ** (b/a) times conjugate(z_b)."""
    u, v = x[2*a-2:2*a]
    re, im = x[2*b-2:2*b]
    im = -im
    for _ in range(b // a):
        re, im = re*u - im*v, re*v + im*u
    return re, im


def synthesize(row, start):
    """16 points of a periodic four-tone signal. Offsets use sample units."""
    def value(t):
        return sqrt(2) * sum(cos(t*k)*c + sin(t*k)*s
                             for k, (c, s) in enumerate(zip(row[::2], row[1::2]), 1))
    return [value(tau*(j-start)/N) for j in range(N)]


def receive(samples, k):
    return sqrt(2)/N * sum(y * exp(1j*tau*k*j/N) for j, y in enumerate(samples))


def direction(pair):
    """Exact signed direction of a nonzero rational complex number."""
    x, y = pair
    a = x.numerator * y.denominator
    b = y.numerator * x.denominator
    g = gcd(a, b)
    if not g:
        raise ValueError("Zero product has no direction")
    return a // g, b // g


def nearest(value, bank):
    distances = [abs(value - z) for z in bank]
    best = min(distances)
    winners = [i for i, d in enumerate(distances, 1) if d <= best + 1e-10]
    return winners[0] if len(winners) == 1 else None


def calibration(rows, products):
    """Compare a fixed half-cycle lookup to matching the actual channel."""
    rays = {direction(pair) for pair in products}
    if len(rays) != 240:
        raise ValueError("Directed H2/H4 products collide")
    nominal = [8 * complex(*pair) for pair in products]
    gap = min(abs(phase(a/b)) for a, b in combinations(nominal, 2))
    reports = []
    for gain, delay, expected in [(1, 8, 240), (.95, 8, 188), (1, 8.25, 234)]:
        h2, h4 = [1 + gain*exp(1j*tau*k*delay/N) for k in (2, 4)]
        factor = h2**2 * h4.conjugate()
        matched = [factor * complex(*pair) for pair in products]
        fixed = calibrated = 0
        for label, row in enumerate(rows, 1):
            x = synthesize(row, 2.125)
            copy = synthesize(row, 2.125 + delay)
            y = [u + gain*v for u, v in zip(x, copy)]
            value = receive(y, 2)**2 * receive(y, 4).conjugate()
            guess = nearest(value, nominal)
            if guess is None or (gain == .95 and label == 1 and guess != 8):
                raise ValueError("Unexpected tie or changed calibration example")
            fixed += guess == label
            calibrated += nearest(value, matched) == label
        if (fixed, calibrated) != (expected, 240):
            raise ValueError(f"Calibration regression at gain {gain}, delay {delay}")
        reports.append(dict(gain=gain, delay_samples=delay,
                            nominal_correct=fixed, calibrated_correct=calibrated))
    return dict(directions=len(rays), min_angle_rad=gap, comparisons=reports)


def check(archive):
    roots = archive["e8_reproduction"]["roots"]
    mixed = [rotate(row) for row in roots]
    if len(set(mixed)) != 240 or len(roots) != 240:
        raise ValueError("Expected 240 different roots")
    # Exact cardinalities on the full catalogue. No tolerance or phase grid.
    pairs = {(1, 2): 240, (2, 4): 240, (1, 4): 240, (1, 3): 120}
    signatures = {pair: [exact_signature(x, *pair) for x in mixed] for pair in pairs}
    for pair, expected in pairs.items():
        if len(set(signatures[pair])) != expected:
            raise ValueError(f"Unexpected product count for {pair}")

    # Reconstruct samples in time and compare with the exact prediction.
    # delay, signed echo gain, two surviving harmonics
    cases = [(0, 0, 1, 2), (2, 1, 1, 2), (4, 1, 1, 4),
             (8, 1, 2, 4), (3.5, .6, 1, 2), (8, -1, 1, 3)]
    rows = [tuple(map(float, x)) for x in mixed]
    trials = 0
    worst = 0
    for delay, gain, a, b in cases:
        def response(k):
            return 1 + gain*exp(1j*tau*k*delay/N)
        factor = response(a)**(b//a) * response(b).conjugate()
        for i, row in enumerate(rows):
            for start in (0, .5, 4, 13.71):
                direct = synthesize(row, start)
                copy = synthesize(row, start+delay)
                y = [s + gain*t for s, t in zip(direct, copy)]
                observed = receive(y, a)**(b//a) * receive(y, b).conjugate()
                error = abs(observed/factor - complex(*signatures[a, b][i]))
                if not error < 1e-11:
                    raise ValueError(f"Product mismatch at root {i+1}, start {start}")
                if delay in (4, 8) and abs(receive(y, 1)**2 * receive(y, 2).conjugate()) > 1e-11:
                    raise ValueError("Expected the original product to vanish")
                if gain == -1:
                    opposite = tuple(-c for c in row)
                    other = synthesize(opposite, start+8)
                    other_copy = synthesize(opposite, start+16)
                    if max(abs(s - (u-v)) for s, u, v in zip(y, other, other_copy)) > 1e-11:
                        raise ValueError("Opposite signals should coincide")
                worst = max(worst, error)
                trials += 1
    # For an inverted half-cycle echo, opposite labels yield identical samples
    # after a half-cycle shift. Check every opposite exists in this catalogue.
    pool = set(mixed)
    if not all(tuple(-v for v in x) in pool for x in mixed):
        raise ValueError("Expected opposite pairs")
    return {"exact_products": {f"{a},{b}": len(set(v)) for (a, b), v in signatures.items()},
            "waveform_checks": trials, "max_product_error": worst,
            "calibration_H2_H4": calibration(rows, signatures[2, 4])}


if __name__ == "__main__":
    source = Path(__file__).resolve().parents[1] / "sounds-to-matter.json"
    print(json.dumps(check(json.loads(source.read_text(encoding="utf-8"))), indent=2))
