"""Numerically replay the ten PKT records, then check the new encoding."""
from collections import Counter, defaultdict
from itertools import combinations
import json
import unittest

import numpy as np

from study import (ROOT, N, all_starts, basis, bispectrum, catalog, experiment,
                   joint_labels, mix, pilot_first, separation, templates, tone)


def classes(rows):
    """Group labels by the least of their 16 cyclic rotations."""
    groups = defaultdict(list)
    for i, row in enumerate(rows.round(9)):
        key = min(tuple(np.roll(row, j)) for j in range(N))
        groups[key].append(i)
    return list(groups.values())


def distances(rows):
    i, j = np.triu_indices(len(rows), 1)
    return np.linalg.norm(rows[i] - rows[j], axis=1)


def nearest(observed, rows):
    # The masked rows in PKT-06 have different lengths.
    score = 2 * (observed @ rows.T) - (rows * rows).sum(axis=1)
    return score.argmax(axis=1)


class Archive(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        data = json.loads((ROOT / "sounds-to-matter.json").read_text(encoding="utf-8"))
        cls.rec = {row["id"]: row for row in data["harmonic_packet_tests"]}
        cls.x = np.array(data["e8_reproduction"]["roots"])
        np.testing.assert_array_equal(cls.x, catalog())
        cls.y = templates(cls.x)

    def test_replay_coverage(self):
        for record, size in [(3, 10), (4, 4), (6, 2), (7, 16), (9, 3), (10, 21)]:
            self.assertEqual(len(self.rec[f"PKT-{record:02}"]["rows"]), size)

    def test_01_round_trip(self):
        r = self.rec["PKT-01"]
        self.assertEqual(self.x.shape, (r["vectors"], 8))
        self.assertEqual(r["frequencies_Hz"], [108*k for k in range(1, 5)])
        self.assertLess(abs(self.y @ basis()/N - self.x).max(), r["max_error_below"])
        np.testing.assert_allclose(self.y @ self.y.T/N, self.x @ self.x.T, atol=1e-14)
        np.testing.assert_allclose(np.mean(self.y**2, axis=1), 2)
        self.assertAlmostEqual(distances(self.y).min(), r["minimum_distance"])

    def test_02_power(self):
        r = self.rec["PKT-02"]
        powers = (self.x.reshape(-1, 4, 2)**2).sum(axis=2)
        sizes = sorted(Counter(map(tuple, powers)).values())
        self.assertEqual(sizes, r["group_sizes"])
        self.assertEqual(sum(n*(n-1)//2 for n in sizes), r["collision_pairs"])

    def test_03_sampling(self):
        for n, rank, count, singles, largest, pairs, gap in self.rec["PKT-03"]["rows"]:
            v = basis(n)
            rows = self.x @ v.T
            sizes = Counter(map(tuple, rows.round(9))).values()
            self.assertEqual(np.linalg.matrix_rank(v, tol=1e-10), rank)
            self.assertEqual((len(sizes), sum(k == 1 for k in sizes), max(sizes)),
                             (count, singles, largest))
            self.assertEqual(sum(k*(k-1)//2 for k in sizes), pairs)
            self.assertAlmostEqual(distances(rows).min(), gap)

    def test_04_masks(self):
        i, j = np.triu_indices(len(self.y), 1)
        sq = ((self.y[i] - self.y[j])**2).T.copy()
        for m, total, distinct, best, mask, first in self.rec["PKT-04"]["rows"]:
            masks = list(combinations(range(N), m))
            gaps = np.sqrt([sq[list(cols)].sum(axis=0).min() for cols in masks])
            self.assertEqual(len(masks), total)
            self.assertEqual(np.count_nonzero(gaps > 1e-9), distinct)
            self.assertAlmostEqual(gaps.max(), best)
            self.assertAlmostEqual(gaps[0], first)
            self.assertEqual(masks[np.flatnonzero(gaps >= gaps.max() - 1e-9)[0]], tuple(mask))

    def test_05_nullspace(self):
        r = self.rec["PKT-05"]
        m = basis()[[1, 2, 7]]
        self.assertEqual(np.linalg.matrix_rank(m), r["rank"])
        h = (np.eye(8) - np.linalg.pinv(m) @ m)[:, 0]
        h /= np.linalg.norm(h)
        np.testing.assert_allclose(h, r["unit_perturbation"], atol=1e-9)
        np.testing.assert_allclose(m @ h, 0, atol=1e-12)
        self.assertAlmostEqual(np.linalg.norm(self.x[0] + h), r["new_norm"])

    def test_06_noisy_triples(self):
        truth = np.tile(np.arange(240), 32)
        noise = np.random.default_rng(432).normal(size=(len(truth), 3))
        for mask, gap, *counts in self.rec["PKT-06"]["rows"]:
            rows = self.y[:, mask]
            self.assertAlmostEqual(distances(rows).min(), gap)
            hits = [(nearest(rows[truth] + sd*noise, rows) == truth).sum()
                    for sd in (0.02, 0.05, 0.10, 0.20)]
            self.assertEqual(hits, counts)

    def test_07_slips(self):
        for s, total, same, different in self.rec["PKT-07"]["rows"]:
            obs = np.roll(self.y, s, axis=1)
            labels = nearest(obs, self.y)
            match = np.linalg.norm(obs - self.y[labels], axis=1) < 1e-9
            fixed = (match & (labels == np.arange(240))).sum()
            self.assertEqual((match.sum(), fixed, match.sum()-fixed), (total, same, different))

    def test_08_unknown_start(self):
        r = self.rec["PKT-08"]
        groups = classes(self.y)
        self.assertEqual(len(groups), r["classes"])
        self.assertEqual(set(map(len, groups)), {r["class_size"]})
        self.assertEqual(groups[:4], r["first_four_classes_zero_based"])

    def test_09_pilot(self):
        for k, shifts, count, largest in self.rec["PKT-09"]["rows"]:
            pilot = tone(k)
            stable = sum(np.allclose(np.roll(pilot, s), pilot) for s in range(N))
            groups = classes(self.y + 0.25*pilot)
            self.assertEqual((stable, len(groups), max(map(len, groups))), (shifts, count, largest))

    def test_10_power_budget(self):
        truth = np.tile(np.arange(240), N)
        times = np.repeat(np.arange(N), 240)
        noise = np.random.default_rng(108).normal(size=(len(truth), N))
        for sd, a, timing, decoded, known in self.rec["PKT-10"]["rows"]:
            obs = all_starts(templates(self.x, a)) + sd * noise
            starts, labels = pilot_first(obs, self.y, a)
            aligned = obs[np.arange(len(obs))[:, None], (times[:, None] + np.arange(N)) % N]
            self.assertEqual(((starts == times).sum(), (labels == truth).sum(),
                              (nearest(aligned, self.y) == truth).sum()),
                             (timing, decoded, known), (sd, a))


class FollowUp(unittest.TestCase):
    def test_saved_report(self):
        report = experiment()
        expected = json.loads((ROOT / "packets/results.json").read_text(encoding="utf-8"))
        # Grid distances can differ in the last few bits with a different BLAS.
        for name, design in report["designs"].items():
            for key in ("integer_gap", "grid_1024_gap"):
                self.assertAlmostEqual(design.pop(key), expected["designs"][name].pop(key))
        self.assertEqual(report, expected)

    def test_phase_depends_on_fractional_cycle(self):
        x = catalog()
        for base in (100, 108, 137):
            times = np.arange(N) / (N * base)
            a = 2 * np.pi * np.outer(times, base * np.arange(1, 5))
            v = np.stack((np.cos(a), np.sin(a)), axis=2).reshape(N, 8)
            np.testing.assert_allclose(x @ v.T * np.sqrt(2), templates(x), atol=1e-13)

    def test_mixed_geometry(self):
        x = catalog()
        y = mix(x)
        np.testing.assert_array_equal(y @ y.T, x @ x.T)
        np.testing.assert_array_equal(4096*y[0], [-3216,-304,1832,-2584,-1064,2144,-1392,2328])
        signatures = bispectrum(y)
        self.assertEqual(len(set(signatures)), 240)
        self.assertEqual(np.diff(sorted(signatures.imag)).min(), 2035712 / 2**36)
        for delay in (0.5, 4, 13.71):
            recovered = templates(y, delay=delay) @ basis() / N
            np.testing.assert_allclose(bispectrum(recovered), signatures, atol=1e-13)
        self.assertAlmostEqual(separation(y, 0, N), 1.75181267727)

    def test_reject_ties_and_check_both_designs(self):
        truth = np.tile(np.arange(240), N)
        x = catalog()
        plain = all_starts(templates(x))
        np.testing.assert_array_equal(joint_labels(plain, plain), np.full(len(plain), -1))
        for rows in (templates(mix(x)), templates(x, pilot=1)):
            bank = all_starts(rows)
            np.testing.assert_allclose((bank**2).mean(axis=1), 2.0)
            np.testing.assert_array_equal(joint_labels(bank, bank), truth)
            self.assertEqual(joint_labels(np.zeros((1, N)), bank)[0], -1)

    def test_paired_noise(self):
        truth = np.tile(np.arange(240), N)
        x = catalog()
        noise = np.random.default_rng(108).normal(size=(len(truth), N)) * 0.5
        for rows, expected in [(templates(mix(x)), 3728), (templates(x, pilot=1), 3750)]:
            bank = all_starts(rows)
            self.assertEqual((joint_labels(bank + noise, bank) == truth).sum(), expected)


if __name__ == "__main__":
    unittest.main()
