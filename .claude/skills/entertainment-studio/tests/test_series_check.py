"""series_check: a matching workspace passes; a changed locked colour, a missing card and an ungated shot are reported."""
import json, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import series_check as C

SPEC = {"profile": "entertainment-ip", "format": {"orientation": "vertical", "runtime_s": [30, 60]},
        "assets": {"HL-CHAR-DEV": {"ink": "#1c1c1f"}}}


def ws(td, ink="#1c1c1f", card=True, gated=True):
    td = Path(td); (td / "assets").mkdir()
    (td / "assets/dev.json").write_text(json.dumps({"ink": ink}))
    shots = [{"id": "S01", "scene": "a", "dur": 28}] + ([{"id": "S02", "scene": "card", "dur": 3}] if card else [{"id": "S02", "scene": "b", "dur": 3}])
    m = {"profile": "entertainment-ip", "format": "vertical", "shots": shots,
         "assets": [{"id": "HL-CHAR-DEV", "versions": [{"v": 1, "file": "assets/dev.json"}]}],
         "quality_gates": {"shots": {s["id"]: {} for s in shots[:2 if gated else 1]}}}
    (td / "workspace.json").write_text(json.dumps(m)); return td


class SeriesCheck(unittest.TestCase):
    def test_match(self):
        with tempfile.TemporaryDirectory() as td:
            self.assertEqual(C.check(ws(td), SPEC), [])

    def test_mismatches(self):
        with tempfile.TemporaryDirectory() as td:
            bad = C.check(ws(td, ink="#000000", card=False, gated=False), SPEC)
            self.assertEqual(len(bad), 3, bad)


if __name__ == "__main__":
    unittest.main()
