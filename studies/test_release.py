"""Check preservation, replay and refusal of edited inputs."""
import json
import unittest

from studies import release as r


class TestRelease(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw = r.ARCHIVE.read_bytes()
        cls.before = r.parent(cls.raw)

    def test_prefix_is_preserved(self):
        self.assertEqual(r.digest(self.before), r.BASE)
        old = json.loads(self.before)
        new = json.loads(self.raw)
        self.assertEqual(old["revision"], 82)
        self.assertEqual(new["revision"], 83)
        self.assertEqual(old["revision_history"], new["revision_history"][:82])
        self.assertEqual(old["retrieval"]["records"], new["retrieval"]["records"][:900])
        self.assertEqual(old["retrieval"]["graph"]["links"], new["retrieval"]["graph"]["links"][:1613])
        for key in new["extension_83"]["sections"]:
            self.assertNotIn(key,old)
            self.assertEqual(len(new[key]),10)

    def test_altered_input(self):
        with self.assertRaisesRegex(ValueError, "unmodified revision"):
            r.assemble(self.before+b" ")
        with self.assertRaisesRegex(ValueError, "original archive changed"):
            r.parent(self.raw.replace(b"PKT-09", b"PKT-XX", 1))
        with self.assertRaisesRegex(ValueError, "value differs"):
            r.verify(self.raw.replace(b"An equal eight-sample reflection", b"An altered reflection", 1))

    def test_nonfinite_and_structure(self):
        for invalid in (float("inf"), float("nan")):
            with self.assertRaisesRegex(ValueError,"Non-finite"):
                r.compact({"results":[invalid]})
        for bad in [False, 0, 1., [0.]]:
            with self.assertRaises(ValueError):
                r.compare({"x":bad},{"x":0.})
