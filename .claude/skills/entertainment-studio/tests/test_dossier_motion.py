"""dossier.js classical-principle motion helpers: settle on target, overshoot, arc, volume-keeping squash, anticipation,
follow-through, ripple (references/classical-principles.md)."""
import json, shutil, subprocess, unittest
from pathlib import Path

JS = Path(__file__).resolve().parents[1] / "engine/dossier.js"
PROBE = r"""
global.window = {}; global.x = {}; global.W = 1080; global.H = 1920;
eval(require('fs').readFileSync(process.argv[1], 'utf8') + ';global.T = {dsMove, dsSquash, dsLag, dsWave}');
const mv = (t, o) => T.dsMove(t, 0, [0, 0], [100, 0], { dur: .5, ...o });
let peak = 0; for (let t = 0; t < .5; t += .01) peak = Math.max(peak, mv(t, { overshoot: .5 }).x);
const sq = T.dsSquash(.25);
console.log(JSON.stringify({ settle: mv(1, { overshoot: .5 }).x, plain: mv(.25, {}).x, peak, arc: mv(.2, { arc: 40 }).y, area: sq[0] * sq[1], sy: sq[1],
  antic: mv(-.07, { antic: 20 }).x, landSy: mv(.52, { squash: .2 }).sy, lag0: T.dsLag(t => t < 0 ? 0 : 1, .02, {}), lag: T.dsLag(t => t < 0 ? 0 : 1, 2, {}),
  wave: T.dsWave(5, .3) }));
"""


@unittest.skipIf(shutil.which("node") is None, "node not installed")
class DossierMotion(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.r = json.loads(subprocess.check_output(["node", "-e", PROBE, str(JS)], text=True))

    def test_settles_on_target_after_overshoot(self):
        self.assertAlmostEqual(self.r["settle"], 100, places=3)
        self.assertGreater(self.r["peak"], 103)

    def test_slow_out_and_arc(self):
        self.assertGreater(self.r["plain"], 50)        # ease out: more than half way at half time
        self.assertGreater(abs(self.r["arc"]), 5)      # the path leaves the straight line

    def test_squash_keeps_volume(self):
        self.assertAlmostEqual(self.r["area"], 1, places=6)
        self.assertAlmostEqual(self.r["sy"], .75, places=6)
        self.assertLess(self.r["landSy"], 1)           # the landing squashes

    def test_anticipation_pulls_back(self):
        self.assertLess(self.r["antic"], 0)

    def test_follow_through_lags_then_settles(self):
        self.assertLess(self.r["lag0"], .5)
        self.assertAlmostEqual(self.r["lag"], 1, places=2)

    def test_ripple_grows_toward_the_tip(self):
        w = [abs(v) for v in self.r["wave"]]
        self.assertGreater(max(w[2:]), w[0])


if __name__ == "__main__":
    unittest.main()
