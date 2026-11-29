import json, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import pixel_storyboard as sb, ep_build


class Storyboard(unittest.TestCase):
    def test_split_modes(self):
        t = "One two. Three four!\nFive six?\n\nSeven."
        self.assertEqual(sb.split_script(t, "sentence"), ["One two.", "Three four!", "Five six?", "Seven."])
        self.assertEqual(sb.split_script(t, "line"), ["One two. Three four!", "Five six?", "Seven."])
        self.assertEqual(len(sb.split_script(t, "paragraph")), 2)

    def test_plan_estimates_and_uses_timings(self):
        est = sb.plan("Short. " + "word " * 60 + "end.", "sentence")
        self.assertEqual(est[0]["dur"], 1.6)                       # floor for short lines
        self.assertAlmostEqual(est[1]["dur"], 61 / 179 * 60 + .35, 2)
        tim = {"segments": [{"start": .3, "end": 2.0, "text": "a"}, {"start": 2.5, "end": 4.0, "text": "b"}]}
        got = sb.plan("", timings=tim)
        self.assertEqual([g["dur"] for g in got], [2.2, 1.9])     # each shot runs to the next segment's start

    def test_workspace_builds_a_valid_manifest(self):
        with tempfile.TemporaryDirectory() as d:
            m = sb.write_workspace(d, sb.plan("Hello there. General idea."), kit="night")
            self.assertEqual(len(m["shots"]), 2); self.assertTrue((Path(d) / "storyboard.md").exists())
            self.assertTrue(ep_build.uses_pixel(d, m["shots"][0]))


if __name__ == "__main__":
    unittest.main()
