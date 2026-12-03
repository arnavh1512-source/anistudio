import json, re, shutil, subprocess, sys, unittest
from pathlib import Path
HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE / "scripts"))
import ep_build
PIXEL = HERE / "engine/pixel.js"
REPO = HERE.parents[2]


@unittest.skipIf(shutil.which("node") is None, "node not installed")
class PixelEngine(unittest.TestCase):
    def node(self, body):
        js = f"global.W=1080;global.H=1920;{PIXEL.read_text(encoding='utf-8')}\n{body}"
        return subprocess.run(["node", "-"], input=js, capture_output=True, text=True, check=True).stdout

    def test_parses_and_font_is_5x7(self):
        out = json.loads(self.node("console.log(JSON.stringify(Object.entries(PFONT).map(([k,v])=>[k,v.length,Math.max(...v)])))"))
        self.assertGreater(len(out), 40)
        for ch, rows, mx in out:
            self.assertEqual(rows, 7, ch); self.assertLess(mx, 32, ch)

    def test_palettes(self):
        out = json.loads(self.node("console.log(JSON.stringify({n:Object.keys(PIXPAL),flesh:PIXPAL.flesh.rbc}))"))
        self.assertIn("flesh", out["n"]); self.assertEqual(len(out["flesh"]), 3)

    def test_on_twos(self):
        out = json.loads(self.node("console.log(JSON.stringify([onTwos(0),onTwos(1/30),onTwos(2/30),onTwos(3/30)]))"))
        self.assertEqual(out[0], out[1]); self.assertNotEqual(out[1], out[2]); self.assertEqual(out[2], out[3])


    def test_ramp_is_hue_shifted_dark_to_light(self):
        out = json.loads(self.node("console.log(JSON.stringify(pxRamp('#c8102e',5).map(c=>pxHSL(c))))"))
        ls = [c[2] for c in out]; self.assertEqual(ls, sorted(ls))              # dark to light
        self.assertNotAlmostEqual(out[0][0], out[-1][0], delta=5)                # shadows and highlights shift hue

    def test_purity_flags_grain(self):
        import numpy as np, pixel_detail
        clean = np.kron(np.random.default_rng(1).integers(0, 255, (40, 30, 3)), np.ones((4, 4, 1))).astype(np.uint8)
        noisy = np.clip(clean.astype(int) + np.random.default_rng(2).integers(-20, 20, clean.shape), 0, 255).astype(np.uint8)
        self.assertGreater(pixel_detail.purity(clean, 4), .99)
        self.assertLess(pixel_detail.purity(noisy, 4), .5)


class Integration(unittest.TestCase):
    def test_global_names_do_not_clash_with_other_engine_files(self):
        names = ep_build.engine_names(PIXEL)
        for f in (HERE / "engine").glob("*.js"):
            if f.name != "pixel.js":
                self.assertFalse(names & ep_build.engine_names(f), f.name)
        for f in (REPO / ".claude/skills/think-stick-engine/engine").glob("*.js"):
            self.assertFalse(names & ep_build.engine_names(f), f.name)

    def test_render_key_depends_on_pixel_only_when_used(self):
        import tempfile
        with tempfile.TemporaryDirectory() as d:
            (Path(d) / "scenes").mkdir(); (Path(d) / "scenes/_common.js").write_text("")
            (Path(d) / "scenes/a.js").write_text("S.a=()=>{ const P=pixelStage(4) }")
            (Path(d) / "scenes/b.js").write_text("S.b=()=>{ room() }")
            self.assertTrue(ep_build.uses_pixel(d, {"scene": "a"}))
            self.assertFalse(ep_build.uses_pixel(d, {"scene": "b"}))


if __name__ == "__main__":
    unittest.main()
