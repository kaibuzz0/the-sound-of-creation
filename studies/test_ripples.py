"""Independent checks on frequency, units, node counts and finite exposures."""
from math import cos, pi, sqrt, tanh, tau
from unittest import TestCase

from studies import ripples as r


class TestRipples(TestCase):
    @classmethod
    def setUpClass(cls):
        groups = r.studies({})
        cls.results = {v["id"]: v["results"] for group in groups.values() for v in group}

    def test_dispersion_and_inverse(self):
        self.assertEqual(len(self.results), 20)
        for f in [27, 54, 108, 162, 216, 324, 432]:
            for depth in [.00025, .0005, .001, .002, .005, .020]:
                length = r.mm(r.solve(f, depth))/1000
                # Phase speed as a function of wavelength, in metres per second.
                speed = sqrt((9.81*length/tau + .072*tau/(1000*length))*tanh(tau*depth/length))
                self.assertAlmostEqual(speed/length, f, places=9)
                self.assertAlmostEqual(r.infer_sigma(tau/length, f, depth), .072, places=11)
        self.assertAlmostEqual(self.results["CAP-10"]["fitted_mm"], .5)
        self.assertEqual(len(set(self.results["CAP-04"]["wavelength_mm"])), 1)
        self.assertAlmostEqual(r.solve(108, sigma=0), (tau*108)**2/9.81)
        for args in [(0,), (1,0), (3,.01,-1), (3,.01,.03,0)]:
            with self.assertRaises(ValueError):
                r.solve(*args)

    def test_group_speed(self):
        k = r.solve(108)
        t = tanh(k*.005)
        derivative = (9.81+3*.000072*k**2)*t + (9.81*k+.000072*k**3)*.005*(1-t*t)
        self.assertAlmostEqual(derivative/(2*tau*108), self.results["CAP-05"]["group_m_s"], places=9)

    def test_time_domain(self):
        for u, v in [(1,-1), (1,1), (.13,-.45), (0,0)]:
            for p in [0, pi/6, pi/2, pi]:
                squares = [((u*cos(tau*i/64)+v*cos(tau*i/64+p))/2)**2 for i in range(64)]
                self.assertAlmostEqual(r.rms(u,v,p), sqrt(sum(squares)/64), places=13)
        nodes = self.results["PAT-03"]
        # Each midpoint cosine occurs twice, including each zero, and none is ±1.
        self.assertEqual(nodes["zeros"], [2*nodes["grid"], 4, 4, 2*nodes["grid"]])
        exposure = self.results["PAT-07"]
        for cycles, lo, hi in zip(exposure["exposure_cycles"],exposure["min_rms"],exposure["max_rms"]):
            def sample(phase):
                return sqrt(sum(cos(tau*cycles*((i+.5)/4096-.5)+phase)**2 for i in range(4096))/4096)
            self.assertAlmostEqual(lo, sample(pi/2), places=7)
            self.assertAlmostEqual(hi, sample(0), places=7)

    def test_sampling(self):
        video = self.results["PAT-08"]
        for rate, alias in zip(video["frames_per_s"],video["apparent_hz"]):
            for frame in range(32):
                self.assertAlmostEqual(cos(tau*108*frame/rate), cos(tau*alias*frame/rate), places=11)
