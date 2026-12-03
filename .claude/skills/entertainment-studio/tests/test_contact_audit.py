"""contact_audit: segment/circle clearance, attachment distance, floor sink, and depth values on joints."""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import contact_audit as C


class ContactAudit(unittest.TestCase):
    def test_clear_segment_misses_or_enters_circle(self):
        self.assertTrue(C.evaluate({"kind": "clear", "what": "w", "seg": [[0, 0, .3], [0, 100, .1]], "circle": [50, 50, 20]})[0])
        ok, gap, _ = C.evaluate({"kind": "clear", "what": "w", "seg": [[0, 0], [100, 100]], "circle": [50, 50, 20]})
        self.assertFalse(ok); self.assertEqual(gap, -20.0)

    def test_attach_and_floor(self):
        self.assertTrue(C.evaluate({"kind": "attach", "what": "w", "a": [0, 0], "b": [30, 40, 1], "max": 50})[0])
        self.assertFalse(C.evaluate({"kind": "attach", "what": "w", "a": [0, 0], "b": [30, 41], "max": 50})[0])
        self.assertTrue(C.evaluate({"kind": "floor", "what": "w", "y": 823, "floor": 820, "max": 4})[0])
        self.assertFalse(C.evaluate({"kind": "floor", "what": "w", "y": 830, "floor": 820, "max": 4})[0])

    def test_unknown_kind_is_an_error(self):
        with self.assertRaises(ValueError):
            C.evaluate({"kind": "spin", "what": "w"})


if __name__ == "__main__":
    unittest.main()
