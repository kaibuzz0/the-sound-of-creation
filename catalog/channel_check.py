"""Compare 12 sine channels with 12 signed sine/cosine pairs. No audio I/O."""
import json
import math
import random


def dot(x, y):
    return math.fsum(a*b for a, b in zip(x, y))


def basis(base, n, fraction=1.0):
    times = [fraction*j/(base*n) for j in range(n)]
    return [[math.sqrt(2)*f(math.tau*k*base*t) for t in times]
            for f in (math.sin, math.cos) for k in range(1, 13)]


def gram_error(cols):
    return max(abs(dot(a, b)/len(a) - int(i == j))
               for i, a in enumerate(cols) for j, b in enumerate(cols))


def round_trip(cols, coefficients):
    signal = [dot(row, coefficients) for row in zip(*cols)]
    output = [dot(col, signal)/len(signal) for col in cols]
    return max(abs(a-b) for a, b in zip(coefficients, output))


def compare():
    rng = random.Random(108)
    trials = [[rng.uniform(-1, 1) for _ in range(24)] for _ in range(64)]
    results = []
    for n in (24, 25, 64):
        for base in (100, 108, 216):
            cols = basis(base, n)
            errors = [max(round_trip(cols[:p], x[:p]) for x in trials) for p in (12, 24)]
            results.append(dict(base_hz=base, samples=n, gram_error=gram_error(cols),
                                sine_error=errors[0], quadrature_error=errors[1]))
    short = gram_error(basis(108, 64, 0.85))
    return {"seed": 108, "vectors_per_grid": len(trials), "grids": results,
            "gram_error_85_percent_window": short}


if __name__ == "__main__":
    print(json.dumps(compare(), indent=2))
