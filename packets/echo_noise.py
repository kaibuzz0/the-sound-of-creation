"""Paired, synthetic noise test of three H2/H4 lookups at a fixed delay."""
import json
from pathlib import Path
import numpy as np
from study import N, basis, catalog, mix

SEEDS = [9101, 9102, 9103, 9104, 9105]
GAIN = .95
DELAY = 8
SIGMA = .05
STARTS = np.arange(N) + .125
TOL = 1e-10


def product(coefficients):
    a, b, c, d = np.moveaxis(coefficients[..., [2, 3, 6, 7]], -1, 0)
    return (a + 1j*b)**2 * (c - 1j*d)


def unit(values):
    # A zero observation gives equal distances to every direction.
    scale = np.abs(values)
    return np.divide(values, scale, out=np.zeros_like(values), where=scale != 0)


def score(observed, table):
    """Count ties separately. Never treat them as correct."""
    correct = unresolved = 0
    for first in range(0, len(table), 20):
        part = observed[first:first+20]
        distances = np.abs(part[..., None] - table)
        close = distances <= distances.min(axis=-1, keepdims=True) + TOL
        unique = close.sum(axis=-1) == 1
        truth = np.arange(first, first + len(part))[:, None]
        correct += int(np.sum(unique & (distances.argmin(axis=-1) == truth)))
        unresolved += int(np.sum(~unique))
    return dict(correct=correct, tied=unresolved, wrong=observed.size-correct-unresolved)


def run():
    x = mix(catalog())
    # Explicit time-domain delay, then additive noise, then quadrature projection.
    def packets(delay):
        return np.stack([x @ basis(delay=t+delay).T for t in STARTS], axis=1)
    clean = packets(0)
    np.testing.assert_allclose(np.mean(clean**2, axis=-1), 2, atol=1e-12, rtol=0)
    received = clean + GAIN * packets(DELAY)
    table = product(x)
    projection = basis()/N

    def compare(samples):
        p = product(samples @ projection)
        return dict(fixed=score(p, 8*table), calibrated=score(p, (1 + GAIN)**3 * table),
                    direction=score(unit(p), unit(table)))

    control = compare(received)
    if [row['correct'] for row in control.values()] != [188*N, 240*N, 240*N]:
        raise ValueError('Noiseless control failed')
    if score(np.zeros_like(received[..., 0]), unit(table))['tied'] != 240*N:
        raise ValueError('Silent control should reject every direction')
    counts = []
    for seed in SEEDS:
        rng = np.random.Generator(np.random.PCG64(seed))
        counts.append(dict(seed=seed, **compare(received + SIGMA*rng.standard_normal(received.shape))))
    return dict(gain=GAIN, delay_samples=DELAY, noise_sd=SIGMA, starts=STARTS.tolist(),
                trials_per_seed=240*N, control=control, trials=counts)


if __name__ == '__main__':
    results = run()
    path = Path(__file__).with_suffix('.json')
    print(json.dumps(results, indent=2))
    if results != json.loads(path.read_text(encoding='utf-8')):
        raise SystemExit('Changed measurements. Inspect the seed counts against echo_noise.json.')
