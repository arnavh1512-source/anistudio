"""film_measure: stillness runs (cinetic limits), breath gaps before the hit, low-end balance."""
import sys, unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import film_measure as F  # noqa: E402


class Stillness(unittest.TestCase):
    def test_long_run_flagged_tail_and_holds_excused(self):
        steps = np.zeros(300, bool); steps[60:80] = True; steps[270:300] = True     # 20 still frames mid-film, 30 at the end
        r = F.still_runs(steps)
        self.assertEqual(r["runs"], [{"start_s": 2.0, "frames": 20}])               # the end card settle is allowed
        allowed = np.zeros(300, bool); allowed[60:80] = True
        self.assertEqual(F.still_runs(steps, allowed=allowed)["runs"], [])
        self.assertEqual(F.still_runs(np.zeros(300, bool))["flags"], [])

    def test_overall_share(self):
        steps = np.zeros(300, bool); steps[::5] = True                               # 20 % still in short runs
        self.assertTrue(any("20.0 %" in f for f in F.still_runs(steps)["flags"]))


class Sound(unittest.TestCase):
    sr = 16000

    def bed(self, seconds):
        t = np.arange(int(seconds * self.sr)) / self.sr
        return (0.2 * np.sin(2 * np.pi * 440 * t)).astype(np.float32)

    def test_two_breaths_before_the_hit(self):
        a = self.bed(6)
        for s in (2.0, 4.0):
            a[int(s * self.sr):int((s + .4) * self.sr)] *= .05                       # -26 dB for 12 frames
        r = F.breath_gaps(a, self.sr, hit_s=5)
        self.assertEqual([g["start_s"] for g in r["gaps"]], [2.0, 4.0])
        self.assertEqual(r["flags"], [])
        self.assertEqual(len(F.breath_gaps(a, self.sr, hit_s=3)["flags"]), 1)        # only one before an earlier hit

    def test_constant_bed_has_no_breath(self):
        self.assertEqual(F.breath_gaps(self.bed(4), self.sr)["gaps"], [])

    def test_low_end(self):
        t = np.arange(self.sr * 2) / self.sr
        self.assertGreater(F.low_end_db(np.sin(2 * np.pi * 60 * t), self.sr)["low_vs_rest_db"], 20)
        self.assertEqual(F.low_end_db(np.sin(2 * np.pi * 1000 * t), self.sr)["flags"], [])


if __name__ == "__main__":
    unittest.main()
