"""contact_audit: segment/circle clearance, attachment distance, floor sink, and depth values on joints."""
import json, shutil, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import contact_audit as C


def _has_playwright():
    """The runner resolves playwright from its own folder (CI installs it after the unit tests run)."""
    if shutil.which("node") is None:
        return False
    probe = f"import {{createRequire}} from 'module'; createRequire({json.dumps(str(C.RUNNER))}).resolve('playwright')"
    return subprocess.run(["node", "--input-type=module", "-e", probe], capture_output=True).returncode == 0


HAS_PLAYWRIGHT = _has_playwright()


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

    def test_safe_band_on_screen(self):
        self.assertTrue(C.evaluate({"kind": "safe", "what": "w", "screen": [[.5, .2], [.4, .79]]})[0])
        ok, out, _ = C.evaluate({"kind": "safe", "what": "w", "screen": [[.5, .05], [.5, .5]]})
        self.assertFalse(ok); self.assertEqual(out, 7.0)          # 7 % of the height above the top of the band
        self.assertFalse(C.evaluate({"kind": "safe", "what": "w", "screen": [[.5, .9]], "bottom": .85})[0])

    @unittest.skipUnless(HAS_PLAYWRIGHT, "node or playwright not available to the audit runner")
    def test_runner_maps_safe_points_through_the_shot_camera(self):
        page = Path(tempfile.mkdtemp()) / "p.html"
        page.write_text("""<script>const W = 1080, H = 1920; let CAMZ = 1, CAMX = 0, NOW = 0;
function cam(cx, cy, z) {}
window.seek = async t => { NOW = t; cam(500, 1000, 1 / 1.18) };   // zoom 1 on screen, centred on (500, 1000)
window.AUDIT = t => [{kind: 'safe', what: 'head', pts: [[540, 960]]}];</script>""")
        r = json.loads(subprocess.check_output(["node", str(C.RUNNER), str(page), "0", "0", "1"], text=True).strip().splitlines()[-1])
        x, y = r["samples"][0]["checks"][0]["screen"][0]
        self.assertAlmostEqual(x, (540 + 40) / 1080); self.assertAlmostEqual(y, (960 - 40) / 1920)

    def test_unknown_kind_is_an_error(self):
        with self.assertRaises(ValueError):
            C.evaluate({"kind": "spin", "what": "w"})


if __name__ == "__main__":
    unittest.main()
