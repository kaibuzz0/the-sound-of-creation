"""Independent controls for the echo and window experiments."""
from collections import Counter
import json
import math
from pathlib import Path
from unittest import TestCase

from studies.signals import studies


class SignalStudies(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.archive = json.loads((Path(__file__).resolve().parents[1] /
                                  "sounds-to-matter.json").read_text(encoding="utf-8"))
        cls.groups = studies(cls.archive)
        cls.results = {r["id"]: r["results"] for group in cls.groups.values() for r in group}

    def test_metadata(self):
        ids = {r["id"] for r in self.archive["retrieval"]["records"][:900]}
        self.assertEqual(set(self.groups), {"echo_path_tests", "window_calibration"})
        self.assertEqual(len(self.results), 20)
        for name, prefix in (("echo_path_tests", "ECH"), ("window_calibration", "WIN")):
            rows = self.groups[name]
            self.assertEqual([r["id"] for r in rows], [f"{prefix}-{i:02}" for i in range(1, 11)])
            for row in rows:
                self.assertEqual(set(row), set("id topic finding method limits results refs tags keywords".split()))
                self.assertEqual(len(set(row["refs"])), 2)
                self.assertTrue(set(row["refs"]) <= ids)
                self.assertTrue(all(math.isfinite(x) for x in row["results"].values()))

    def test_notch_by_surviving_coordinates(self):
        roots = self.archive["e8_reproduction"]["roots"]
        projections = Counter(tuple(x[:6]) for x in roots)
        self.assertEqual(self.results["ECH-01"], dict(distinct=len(projections),
                         unique=sum(n == 1 for n in projections.values()), dark=projections[(0,)*6]))
        # A half-period reflection removes H1, H3 and H5. Rotate only surviving H2 and H4.
        def orbit(x):
            y, z = complex(*x[2:4]), complex(*x[6:])
            return min((round((y*step**j).real, 8), round((y*step**j).imag, 8),
                        round((z*1j**j).real, 8), round((z*1j**j).imag, 8)) for j in range(8))
        step = (1+1j)/math.sqrt(2)
        count = len({orbit(x) for x in roots})
        self.assertEqual(self.results["ECH-02"], dict(bare=count, pilot=count))
        self.assertEqual(count, 13)

    def test_echo_controls(self):
        r = self.results
        self.assertEqual(r["ECH-03"]["three"], 0)
        self.assertGreater(r["ECH-03"]["two"], 1)
        self.assertAlmostEqual(r["ECH-04"]["distance"]**2, .5**2+.4**2)
        self.assertEqual(r["ECH-04"]["recording_distance"], 0)
        self.assertEqual(r["ECH-05"]["paired"], 5)
        self.assertEqual(r["ECH-05"]["single"], 3)
        self.assertAlmostEqual(r["ECH-06"]["early"] + r["ECH-06"]["late"], .1)
        self.assertAlmostEqual(r["ECH-07"]["dc"], 4*.8/1.8, places=6)
        self.assertAlmostEqual(r["ECH-07"]["dip"], -4*.8/.2)
        for key, a, b in (("weak", 1, .8), ("strong", .8, 1)):
            ratio = (b/a)**2
            self.assertAlmostEqual(r["ECH-08"][key]**2, (1-ratio**11)/(1-ratio)/a**2, places=4)
        self.assertAlmostEqual(r["ECH-09"]["shrunk"], 1/(1+.02**2/.01))
        self.assertEqual(r["ECH-10"]["twelve"], math.lcm(16, 12))
        self.assertEqual(r["ECH-10"]["fifteen"], math.lcm(16, 15))

    def test_window_identities(self):
        r = self.results
        self.assertEqual(r["WIN-01"]["ratio"], 1.5)
        self.assertAlmostEqual(r["WIN-02"]["width"], 1 + r["WIN-02"]["a"]**2/2, places=6)
        self.assertEqual(r["WIN-02"]["half"], 1)
        expected = abs(math.sin(5.25*math.pi)/(64*math.sin(5.25*math.pi/64)))
        self.assertAlmostEqual(r["WIN-03"]["far_rect"], expected)
        self.assertEqual(r["WIN-03"]["near_hann"], .5)
        self.assertAlmostEqual(r["WIN-04"]["one"], -2/3)
        self.assertAlmostEqual(r["WIN-04"]["two"], 1/6)
        self.assertAlmostEqual(r["WIN-05"]["half"], 49/(7+12/36))
        self.assertLess(r["WIN-05"]["quarter"], 8)

    def test_reconstruction_and_phase(self):
        r = self.results
        # Direct overlap at sample positions with a frame deleted at time zero.
        for hop, expected in ((32, 0.), (16, .5)):
            weights = [math.sin(math.pi*j/64)**4 for j in range(64)]
            coverage = [sum(weights[j-t] for t in range(-64, 64, hop) if t and 0 <= j-t < 64)
                        for j in range(64)]
            self.assertAlmostEqual(min(coverage), expected)
            self.assertAlmostEqual(max(coverage), r["WIN-06"]["high" if hop == 32 else "quarter"])
            if hop == 32:
                self.assertEqual(coverage.count(0), r["WIN-07"]["lost"])
            else:
                self.assertAlmostEqual(min(coverage), r["WIN-07"]["floor"])
        self.assertLess(r["WIN-08"]["new"], r["WIN-08"]["old"]/100)
        self.assertEqual((r["WIN-09"]["amplitude"], r["WIN-09"]["recovered"]), (1, .3))
        self.assertEqual(r["WIN-10"], dict(long=-.25, short=.75))
