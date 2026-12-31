"""Independent checks using the original 900-record graph and synthetic models."""
import json
from math import atan, exp, fsum, log, pi, sin, sqrt
from pathlib import Path
import unittest

from studies.materials import partial, studies


class Materials(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        archive = Path(__file__).resolve().parents[1] / "sounds-to-matter.json"
        cls.archive = json.loads(archive.read_text(encoding="utf-8"))
        cls.groups = studies(cls.archive)
        cls.out = {r["id"]: r["results"] for group in cls.groups.values() for r in group}

    def test_original_links_and_metadata(self):
        data = self.archive["retrieval"]
        graph = {r["id"]: set() for r in data["records"][:900]}
        for link in data["graph"]["links"]:
            a,b = link["from"], link["to"]
            if a in graph and b in graph:
                graph[a].add(b)
                graph[b].add(a)
        visited, stack = set(), ["PKT-01"]
        while stack:
            key = stack.pop()
            if key not in visited:
                visited.add(key)
                stack.extend(graph[key]-visited)
        self.assertEqual(len(visited), 854)
        self.assertEqual(len(self.out), 30)
        self.assertFalse(graph.keys() & self.out.keys())
        self.assertEqual(self.groups, studies(self.archive))
        json.dumps(self.groups, allow_nan=False)
        for section,prefix in [("stiff_string_modes","STF"), ("viscoelastic_response","VSL"),
                               ("rayleigh_surface_waves","RYL")]:
            group = self.groups[section]
            self.assertEqual([r["id"] for r in group], [f"{prefix}-{j:02}" for j in range(1,11)])
            for row in group:
                self.assertEqual(set(row),set("id topic finding method limits results refs tags keywords".split()))
                self.assertEqual(len(set(row["refs"])),2)
                self.assertTrue(set(row["refs"]) <= visited)
                self.assertTrue(all(row.values()))

    def test_stiff_string_calibration(self):
        r = self.out
        self.assertEqual(r["STF-01"]["first_above_five"],4)
        for d,T,B in zip((0.0005,0.001),r["STF-02"]["tension_N"],r["STF-02"]["B"]):
            k = pi/0.65
            omega2 = (T*k*k+2e11*pi*d**4/64*k**4)/(7800*pi*d*d/4)
            self.assertAlmostEqual(sqrt(omega2)/(2*pi),110,places=6)
            self.assertAlmostEqual(T*B,2e11*pi*d**4/64*k*k)
        for n,label in [(2,"second"),(8,"eighth")]:
            bounds = r["STF-03"]["B_from_"+label]
            for b,delta in zip(bounds,(-0.2,0.2)):
                self.assertAlmostEqual(partial(n,b=b)-partial(n),delta,places=6)
        a,b = r["STF-04"]["residuals_Hz"]
        self.assertAlmostEqual(a+partial(2,1,0.001)*b,0)
        self.assertLess(r["STF-10"]["final_Hz"],110)

    def test_bending_and_group_speed(self):
        for n,total in zip((64,256,1024),self.out["STF-05"]["curvature_sum"]):
            # Each group of four sin²(nπ/4) contributes exactly two.
            self.assertAlmostEqual(total/n,2/(pi**4*(0.25*0.75)**2))
        self.assertGreater(*self.out["STF-06"]["high_mode_fraction"])
        stats = self.out["STF-07"]
        for n,t in zip(stats["mode"],stats["transit_s"]):
            derivative = (partial(n+0.001)-partial(n-0.001))/0.002
            self.assertAlmostEqual(2*derivative*t,1)
        self.assertTrue(all(abs(x)<=1 for x in self.out["STF-08"]["overlap"]))
        self.assertAlmostEqual(self.out["STF-09"]["force_ratio"],(partial(50)/110)**2/50**3)

    def test_loading_and_dissipation(self):
        r = self.out
        self.assertAlmostEqual(r["VSL-01"]["time_to_final_band"],log(30))
        self.assertGreater(r["VSL-02"]["reciprocal_at_one"],r["VSL-02"]["creep_at_one"])
        self.assertAlmostEqual(r["VSL-03"]["tangent_peak"],0.75)
        for n,area in zip((8,32,128),r["VSL-04"]["trapezoid_work"]):
            theta = 2*pi/n
            self.assertAlmostEqual(area/r["VSL-04"]["exact_work"],sin(theta)/theta)
        for duration,loss in zip((0.1,1,10),r["VSL-09"]["total_dissipation"]):
            # Integrate dashpot power s²/3 during the ramp, then add the residual spring energy.
            def stress(t):
                return 3*(1-exp(-t))/duration
            power = fsum(stress((i+0.5)*duration/5000)**2 for i in range(5000))/15000
            self.assertAlmostEqual(loss,power*duration+stress(duration)**2/6,places=7)

    def test_wave_and_spectrum(self):
        r = self.out
        # At ω=1/2 the modulus is 1.6+1.2i. Recover it from the separate wave results.
        k = 0.5/r["VSL-05"]["phase_speed"][1]-1j*r["VSL-06"]["attenuation"][0]
        self.assertAlmostEqual((0.5/k)**2,1.6+1.2j)
        self.assertAlmostEqual(r["VSL-06"]["attenuation"][-1],3/16,places=5)
        self.assertEqual(r["VSL-07"]["peaks_ratio4"],[1])
        left,right = r["VSL-07"]["peaks_ratio100"]
        self.assertAlmostEqual(left*right,1)
        for w in (1,4):
            # Alternative form as instantaneous stiffness minus a relaxing branch.
            diff = abs(4-3/(1+1j*w) - (5.5-3.75/(1+0.5j*w)))
            self.assertAlmostEqual(diff,0 if w==1 else r["VSL-08"]["difference_at_four"])
        for n,fraction in enumerate(r["VSL-10"]["captured_fraction"],1):
            self.assertAlmostEqual(fraction,4*atan(10**n)/pi-1,places=6)

    def test_free_surface(self):
        r = self.out
        self.assertAlmostEqual(r["RYL-01"]["speed_ratio"]**2,2-2/sqrt(3))
        for v,q in zip(r["RYL-02"]["poisson"],r["RYL-02"]["speed_ratio"]):
            a = sqrt(1-(1-2*v)*q*q/(2-2*v))
            b = sqrt(1-q*q)
            self.assertAlmostEqual((2-q*q)**2,4*a*b)
        self.assertAlmostEqual(sum(r["RYL-03"]["shear_terms"]),0)
        self.assertAlmostEqual(sum(r["RYL-03"]["normal_terms"]),0)
        self.assertEqual(len(set(r["RYL-10"]["shear_speed_m_s"])),2)

    def test_motion_and_energy_by_quadrature(self):
        r = self.out
        a = r["RYL-01"]["compressional_decay"]
        b = r["RYL-01"]["shear_decay"]
        d = (1+b*b)/(2*b)  # Infer from normal traction instead of shear traction.
        def X(s):
            return exp(-a*s)-b*d*exp(-b*s)
        def Z(s):
            return d*exp(-b*s)-a*exp(-a*s)
        self.assertAlmostEqual(r["RYL-04"]["axis_ratio"], Z(0)/X(0))
        self.assertAlmostEqual(X(2*pi*r["RYL-05"]["depth_in_wavelengths"]),0)
        peak = 2*pi*r["RYL-07"]["peak_depth_over_wavelength"]
        self.assertGreater(Z(peak),max(Z(peak+0.01),Z(peak-0.01)))
        for depth,ratio in zip((0,pi,2*pi),r["RYL-08"]["divergence_over_curl"]):
            def slope(f):
                return (f(depth+1e-5)-f(depth-1e-5))/2e-5
            self.assertAlmostEqual(abs((slope(Z)-X(depth))/(slope(X)-Z(depth))),ratio)

        def integral(lo,hi):
            h = (hi-lo)/4096
            def density(i):
                s = lo+i*h
                return X(s)**2+Z(s)**2
            return h/3*(density(0)+density(4096)+
                        fsum((4 if i%2 else 2)*density(i) for i in range(1,4096)))
        total = integral(0,40)
        for f,z in zip((0.5,0.9,0.99),r["RYL-06"]["depth_in_wavelengths"]):
            self.assertAlmostEqual(integral(0,2*pi*z)/total,f)
        u = 2*pi/r["RYL-09"]["wavelength_over_d"]
        self.assertAlmostEqual(integral(u,2*u)/total,r["RYL-09"]["kinetic_fraction"])
        for v in (0.99*u,1.01*u):
            self.assertGreater(integral(u,2*u),integral(v,2*v))
