"""Replay the exploratory reflection search separately from the noise trials."""
import numpy as np

from study import N, NORMALS, catalog, mix, separation


def select():
    rng = np.random.default_rng(0)
    # Reproduce the stream position after two earlier exploratory draws.
    rng.integers(-9, 10, size=(600, 8))
    rng.integers(-5, 6, size=(395, 2, 8))
    draws = rng.integers(-6, 7, size=(100000, 8))
    normals = draws[np.isin((draws**2).sum(axis=1), [16, 32, 64, 128])]
    x = catalog()
    best, gap, eligible = None, 0.0, 0
    for u, w in zip(normals[::2], normals[1::2]):
        y = mix(x, (u, w))
        powers = (y.reshape(-1, 4, 2)**2).sum(axis=2)
        if powers.min() == 0 or len(np.unique(powers, axis=0)) != 120:
            continue
        eligible += 1
        distance = separation(y, 0, N)
        if distance > gap:
            best, gap = (tuple(u.tolist()), tuple(w.tolist())), distance
    return len(normals)//2, eligible, best, gap


if __name__ == "__main__":
    total, eligible, best, gap = select()
    print(f"{total} candidate pairs, {eligible} eligible, gap {gap:.9f}")
    print(best)
    if best != NORMALS:
        raise SystemExit("Search differs from the published design")
