"""Repeatable, offline tests of circular timing in the 240-root catalogue."""
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
NORMALS = ((2, -3, -1, -2, -5, 1, 2, 4), (-2, -6, -3, 5, 3, -4, 2, -5))
N = 16


def catalog():
    data = json.loads((ROOT / "research/e8-roots.json").read_text(encoding="utf-8"))
    return np.array([r["coordinates"] for r in data["roots"]], dtype=float)


def mix(x, normals=NORMALS):
    """Apply two fixed reflections in the specified order to row vectors."""
    y = np.asarray(x, dtype=float)
    for normal in normals:
        u = np.array(normal)
        y = y - (2 * (y @ u) / (u @ u))[..., None] * u
    return y


def basis(n=N, delay=0):
    """One period of four cosine/sine pairs. Positive delay shifts right."""
    a = (2 * np.pi / n) * np.outer(np.arange(n) - delay, np.arange(1, 5))
    return np.sqrt(2) * np.stack((np.cos(a), np.sin(a)), axis=2).reshape(n, 8)


def tone(k, delay=0):
    return np.sqrt(2) * np.cos((2 * np.pi * k / N) * (np.arange(N) - delay))


def templates(x, pilot=0, delay=0):
    """Each full packet has mean square two, including any H5 pilot."""
    gain = np.sqrt(2 / (2 + pilot**2))
    return gain * (x @ basis(delay=delay).T + pilot * tone(5, delay))


def all_starts(rows):
    return np.vstack([np.roll(rows, s, axis=1) for s in range(N)])


def bispectrum(x):
    """A single delay-invariant product using the first two coefficient pairs."""
    a, b, c, d = x.T[:4]
    return (a + 1j*b)**2 * (c - 1j*d)


def joint_labels(observed, bank):
    """Score every (integer delay, label). Equal-energy templates only.

    Scores within 1e-9 for different labels count as ambiguous (-1).
    Batch the scores to avoid holding a 3840 by 3840 array.
    """
    predictions = []
    for i in range(0, len(observed), 128):
        scores = observed[i:i+128] @ bank.T
        scores = scores.reshape(len(scores), N, -1).max(axis=1)
        top = scores.max(axis=1, keepdims=True)
        ties = (scores >= top - 1e-9).sum(axis=1) > 1
        predictions.append(np.where(ties, -1, scores.argmax(axis=1)))
    return np.concatenate(predictions)


def pilot_first(observed, clean, amplitude):
    """PKT-10 baseline. Infer the shift from H5 alone, then match the root."""
    count = len(observed)
    starts = np.zeros(count, dtype=int)
    if amplitude:
        starts = (observed @ all_starts(tone(5)[None, :]).T).argmax(axis=1)
    aligned = observed[np.arange(count)[:, None], (starts[:, None] + np.arange(N)) % N]
    # Equal template norms, positive gain and pilot orthogonality make
    # subtracting the pilot and undoing gain unnecessary for the argmax.
    return starts, (aligned @ clean.T).argmax(axis=1)


def separation(x, pilot, steps):
    """Minimum distance between distinct labels on a grid of relative delays."""
    reference = templates(x, pilot)
    high = -np.inf
    for s in range(steps):
        corr = reference @ templates(x, pilot, N * s / steps).T
        np.fill_diagonal(corr, -np.inf)
        high = max(high, corr.max())
    # Both rows have squared length 2N. Suppress roundoff at exact overlaps.
    return float(np.sqrt(max(0, 4*N - 2*high))) if high < 2*N - 1e-10 else 0.0


def two_band(y, delays):
    """Five samples of H1 and H2 only. Use the same gain for every root."""
    signatures = bispectrum(y)
    receive = basis(5)[:, :4] / 5
    rng = np.random.default_rng(216)
    hit = {"clean": 0, "sd_0.01": 0, "aliased_four_bands": 0}
    for delay in delays:
        send = basis(5, delay)
        clean = y[:, :4] @ send[:, :4].T
        signals = {"clean": clean, "sd_0.01": clean + 0.01*rng.normal(size=clean.shape),
                   "aliased_four_bands": y @ send.T}
        for name, samples in signals.items():
            features = bispectrum(samples @ receive)
            scores = np.abs(features[:, None] - signatures)
            match = scores.argmin(axis=1) == np.arange(len(y))
            unique = (scores <= scores.min(axis=1, keepdims=True) + 1e-12).sum(axis=1) == 1
            hit[name] += int((match & unique).sum())
    power = (y[:, :4]**2).sum(axis=1)
    return {"trials": len(delays)*len(y), "correct": hit,
            "mean_square_range": [float(power.min()), float(power.max())]}


def experiment():
    x = catalog()
    y = mix(x)
    truth = np.tile(np.arange(len(x)), N)
    report = {"trials_per_seed": len(truth), "designs": {}, "noise": []}
    designs = {"original": (x, 0), "pilot": (x, 1), "mixed": (y, 0)}
    banks = {}
    for name, (coords, pilot) in designs.items():
        bank = all_starts(templates(coords, pilot))
        banks[name] = bank
        pred = joint_labels(bank, bank)
        report["designs"][name] = {
            "integer_gap": separation(coords, pilot, N),
            "grid_1024_gap": separation(coords, pilot, 1024),
            "correct": int((pred == truth).sum()),
            "ambiguous": int((pred == -1).sum()),
            "distinct_payload_products": len(np.unique(bispectrum(coords))),
        }

    # Reproject independently sampled, noninteger delays onto the signed basis.
    signatures = bispectrum(y)
    draws = np.random.default_rng(432).uniform(0, N, 64)
    clean_hits = 0
    for delay in draws:
        observed = templates(y, delay=delay)
        features = bispectrum(observed @ basis() / N)
        labels = np.abs(features[:, None] - signatures).argmin(axis=1)
        clean_hits += int((labels == np.arange(len(y))).sum())
    report["fractional"] = {"correct": clean_hits, "trials": len(draws) * len(y)}
    report["two_band"] = two_band(y, draws * 5/N)

    # Use the same noise for every method and stay on the integer grid here.
    for seed in (108, 109, 110, 111, 112):
        noise = np.random.default_rng(seed).normal(size=banks["mixed"].shape)
        for sd in (0.25, 0.5, 0.75):
            ref = banks["pilot"] + sd * noise
            alt = banks["mixed"] + sd * noise
            _, two_stage = pilot_first(ref, templates(x), 1)
            feature = bispectrum(alt @ basis() / N)
            estimates = {
                "pilot_first": two_stage,
                "pilot_joint": joint_labels(ref, banks["pilot"]),
                "mixed_joint": joint_labels(alt, banks["mixed"]),
                "mixed_one_product": np.abs(feature[:, None] - signatures).argmin(axis=1),
            }
            correct = {key: int((labels == truth).sum()) for key, labels in estimates.items()}
            report["noise"].append({"seed": seed, "sd": sd, **correct})
    return report


if __name__ == "__main__":
    print(json.dumps(experiment(), indent=2))
