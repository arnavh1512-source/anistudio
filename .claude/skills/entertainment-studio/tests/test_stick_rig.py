"""Stick-rig craft: curved limbs and springPose follow-through (bones keep length, legs exact, deterministic)."""
import json, math, shutil, subprocess, unittest
from pathlib import Path

JS = Path(__file__).resolve().parents[1] / "engine/rig.js"
PROBE = r"""
global.window = {}; global.x = {};
eval(require('fs').readFileSync(process.argv[1], 'utf8') + ';global.SP = springPose; global.LC = limbControl');
// a still body whose right arm swings up at t = 1 s (a step change: the hardest case for a spring)
const pose = t => { const up = t >= 1; return {hip: [0, 0], chest: [0, -60], neck: [0, -110], head: [0, -140],
  shR: [10, -100], elR: up ? [40, -130] : [20, -60], haR: up ? [70, -160] : [25, -20],
  shL: [-10, -100], elL: [-20, -60], haL: [-25, -20], knR: [8, 50], anR: [8, 100]} };
const at = t => SP(pose, t), D = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const lag = at(1.05), late = at(1.8), still = at(.5);
console.log(JSON.stringify({
  still, lag, late, again: at(1.05), locked: SP(pose, 1.05, {lock: ['haR', 'elR']}),
  fore: [D(lag.elR, lag.haR), D(pose(2).elR, pose(2).haR)], headR: [D(lag.neck, lag.head), 30],
  ctrl: LC([0, 0], [5, 10], [10, 0], .8), ctrlHalf: LC([0, 0], [5, 10], [10, 0], .5)}));
"""


@unittest.skipIf(shutil.which("node") is None, "node not installed")
class StickRig(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.r = json.loads(subprocess.check_output(["node", "-e", PROBE, str(JS)], text=True))

    def test_still_pose_is_unchanged(self):
        for n, p in self.r["still"].items():
            self.assertAlmostEqual(p[0], {"elR": 20, "haR": 25}.get(n, p[0]), places=3)

    def test_arm_trails_then_settles(self):
        lag, late = self.r["lag"], self.r["late"]
        self.assertGreater(math.dist(lag["haR"], [70, -160]), 20)      # 50 ms after the change the hand is still behind
        self.assertLess(math.dist(late["haR"], [70, -160]), 1.5)       # 0.8 s later it has arrived

    def test_bones_keep_length_and_head_stays_on_neck(self):
        self.assertAlmostEqual(*self.r["fore"], places=6)
        self.assertAlmostEqual(*self.r["headR"], places=6)

    def test_legs_exact_deterministic_and_lock(self):
        for n in ("hip", "knR", "anR"):
            self.assertEqual(self.r["lag"][n], [0, 0] if n == "hip" else [8, 50] if n == "knR" else [8, 100])
        self.assertEqual(self.r["lag"], self.r["again"])
        self.assertEqual(self.r["locked"]["haR"], [70, -160])

    def test_curve_control_point(self):
        self.assertEqual(self.r["ctrl"], [5, 16])       # midpoint (5, 0); curve reaches 80 % of the way to the joint
        self.assertEqual(self.r["ctrlHalf"], [5, 10])   # k = .5: control on the joint


if __name__ == "__main__":
    unittest.main()
