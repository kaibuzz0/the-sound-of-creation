"""Offline regression tests. Run with python3 -B catalog/test_index.py."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

import channel_check
from index import ARCHIVE, HERE, Catalog, read, resolve


class CatalogTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.cat = Catalog()

    def test_archive_and_export(self):
        raw = read(ARCHIVE)
        output = json.loads(json.dumps(self.cat.export()))
        self.assertEqual(output["records"], raw["retrieval"]["records"])
        self.assertEqual(output["archive_links"], raw["retrieval"]["graph"]["links"])
        self.assertEqual(len(self.cat.sections), 92)
        self.assertEqual(sum(len(s) for s in self.cat.sections.values()), 900)
        self.assertEqual(len(self.cat.domains), 13)
        self.assertEqual(len(self.cat.tools), 36)
        self.assertEqual(len(self.cat.sources), 13)
        self.assertEqual([q["question"] for q in self.cat.queue], raw["research_queue"])
        for row in output["records"]:
            self.assertIsNotNone(resolve(raw, row["path"]))
            self.assertEqual(self.cat.canonical(row["id"]), row["id"])

    def test_all_website_aliases(self):
        for i in range(1, 23):
            found = self.cat.find(f"g{i:02}")
            self.assertEqual([r["id"] for r in found["records"]], [f"WEB-G{i:02}"])
            self.assertTrue(found["chapters"])
        self.assertEqual(len(self.cat.chapters), 20)

    def test_metadata_search(self):
        self.assertEqual(self.cat.find("ast-earth")["records"][0]["id"], "AST-Earth")
        self.assertEqual(self.cat.canonical("SI-C"), "SI-c")
        self.assertTrue(self.cat.find("pitch estimator")["tools"])
        self.assertTrue(self.cat.find("REF-2")["sources"])
        self.assertTrue(self.cat.find("harmonic ai")["questions"])
        self.assertFalse(any(self.cat.find("no-such-tool-598724").values()))

    def test_graph(self):
        self.assertEqual(self.cat.report["archive_pairs"], 1498)
        self.assertEqual(self.cat.report["combined_pairs"], 1524)
        self.assertEqual(self.cat.path("G12", "WEB-G12")["steps"], [])
        for e in self.cat.bridges:
            self.assertRaisesRegex(ValueError, "No path", self.cat.path, e["from"], e["to"], True)
            step, = self.cat.path(e["to"], e["from"])["steps"]
            self.assertEqual(step["links"], [dict(e, layer="guide")])
        self.assertRaisesRegex(ValueError, "Unknown", self.cat.path, "G00", "G08")
        self.assertEqual(self.cat.path("PKT-10", "PKT-07", True)["steps"][0]["links"][0]["layer"], "archive")

    def test_missing_join(self):
        nav = read(HERE / "navigation.json")
        nav["bridges"].pop()
        self.assertRaisesRegex(ValueError, "Disconnected", Catalog, navigation=nav)

    def test_reject_duplicate_or_dangling(self):
        for target, message in (("PKT-07", "Duplicate"), ("invalid", "Invalid endpoints")):
            nav = read(HERE / "navigation.json")
            nav["bridges"][0].update({"from": "PKT-10", "to": target})
            self.assertRaisesRegex(ValueError, message, Catalog, navigation=nav)
        tools = read(HERE / "tools.json")
        tools[0]["records"] = ["missing"]
        self.assertRaisesRegex(ValueError, "Invalid pointers", Catalog, tools=tools)

    def test_archive_tamper(self):
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "changed.json"
            path.write_bytes(ARCHIVE.read_bytes() + b" ")
            self.assertRaisesRegex(ValueError, "checksum", Catalog, archive=path)

    def test_directory_matches(self):
        self.assertEqual(self.cat.guide(), (HERE / "DIRECTORY.md").read_text(encoding="utf-8"))

    def test_cli_from_another_directory(self):
        cmd = [sys.executable, "-B", str(HERE / "index.py")]
        with tempfile.TemporaryDirectory() as folder:
            result = subprocess.check_output(cmd + ["export"], cwd=folder)
            self.assertEqual(json.loads(result), self.cat.export())
            result = subprocess.run(cmd + ["path", "TTV-09", "CLK-11", "--original"],
                                    cwd=folder, capture_output=True)
            self.assertEqual(result.returncode, 2)
            self.assertIn(b"No path", result.stderr)


class SamplingTests(unittest.TestCase):
    def test_full_cycle_and_controls(self):
        result = channel_check.compare()
        self.assertEqual(len(result["grids"]), 9)
        for row in result["grids"]:
            for field in ("sine_error", "quadrature_error", "gram_error"):
                if row["samples"] == 24:
                    self.assertGreater(row[field], 0.9)
                else:
                    self.assertLess(row[field], 1e-12)
        self.assertGreater(result["gram_error_85_percent_window"], 0.2)

    def test_twelfth_sine_vanishes_at_nyquist(self):
        for base in (100, 108, 216):
            self.assertLess(max(map(abs, channel_check.basis(base, 24)[11])), 1e-12)
            self.assertGreater(max(map(abs, channel_check.basis(base, 25)[11])), 1.0)


if __name__ == "__main__":
    unittest.main()
