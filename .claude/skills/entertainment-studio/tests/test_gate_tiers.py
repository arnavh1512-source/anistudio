"""Gate tiers and waivers (hallmark) and the reading-time rule (cinetic: words / 3 + 0.5 s)."""
import sys, unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "podcast-scout-skill/scripts"))
import quality_gates as Q  # noqa: E402


def defect(rule, shot="S01"):
    return {"rule": rule, "shot": shot, "time_s": 1.0, "problem": f"{rule} problem"}


class Tiers(unittest.TestCase):
    def test_reflex_waived_on_record_floor_kept(self):
        plan = {"quality_gates": {"waivers": [{"rule": "audio_offset", "shot": "S01", "guard": "the cue is a deliberate pre-lap",
                                               "reason": "the sound leads the cut on purpose"}]}}
        gate = {"findings": [defect("audio_offset"), defect("broken_render")], "notes": []}
        Q.settle(plan, gate)
        self.assertEqual([d["rule"] for d in gate["findings"]], ["broken_render"])
        self.assertEqual(gate["findings"][0]["tier"], "floor")
        self.assertEqual(gate["notes"][0]["status"], "waived")
        self.assertIn("guard: the cue is a deliberate pre-lap", gate["notes"][0]["reason"])
        self.assertEqual(gate["status"], "blocked")

    def test_all_waived_is_needs_review_and_unused_waiver_reported(self):
        plan = {"quality_gates": {"waivers": [{"rule": "contact", "shot": "*", "guard": "g", "reason": "r"},
                                              {"rule": "read_time", "shot": "S09", "guard": "g", "reason": "r"}]}}
        gate = {"findings": [defect("contact")], "notes": []}
        Q.settle(plan, gate)
        self.assertEqual(gate["status"], "needs_review")
        self.assertTrue(any("matched no finding" in n["reason"] for n in gate["notes"]))

    def test_floor_waiver_and_incomplete_waiver_are_rejected(self):
        for w in ({"rule": "identity_continuity", "shot": "S01", "guard": "g", "reason": "r"},
                  {"rule": "audio_offset", "shot": "S01", "guard": "", "reason": "r"}):
            with self.assertRaises(ValueError):
                Q.settle({"quality_gates": {"waivers": [w]}}, {"findings": [], "notes": []})

    def test_no_findings_passes(self):
        gate = {"findings": [], "notes": []}
        Q.settle({"quality_gates": {}}, gate)
        self.assertEqual(gate["status"], "pass")


class ReadTime(unittest.TestCase):
    def run_read(self, words, seconds):
        frames = np.random.default_rng(1).integers(0, 255, (36, 4, 4, 3), dtype=np.uint8)
        gate = {"settings": {"S01": {"frame_delta": 0, "freeze_s": 10,
                                     "reads": [{"from": 0, "to": seconds, "words": words, "what": "the sign"}]}},
                "findings": [], "notes": []}
        Q.measure(None, {"audio_cues": [], "shots": [{"id": "S01"}], "quality_gates": {}},
                  {"shots": [{"id": "S01", "start": 0, "dur": 1.2}]}, frames, [], gate)
        return gate["findings"]

    def test_short_read_fails_long_enough_passes(self):
        self.assertEqual([d["rule"] for d in self.run_read(3, 1.0)], ["read_time"])   # 3 words need 1.5 s
        self.assertEqual(self.run_read(1, 1.0), [])                                   # 1 word needs 0.83 s


if __name__ == "__main__":
    unittest.main()


class FeatureBox(unittest.TestCase):
    """A same-coloured prop elsewhere in frame must not move the tracked foot (A07 r10: the jar's red lid)."""
    def frames(self, lid_y):
        f = np.zeros((2, 100, 100, 3), np.uint8)
        f[:, 90:94, 40:46] = (210, 58, 47)                  # the clog, still
        for i, y in enumerate(lid_y): f[i, y:y + 4, 10:16] = (190, 58, 42)   # the lid, moving
        return f

    def test_box_ignores_the_prop_outside_it(self):
        fr = self.frames([10, 30]); feat = {"rgb": [210, 58, 47]}
        a, b = list(Q.marker_positions(fr, feat, 35))
        self.assertGreater(abs(a[1] - b[1]), 3)            # without a box the lid drags the centroid
        a, b = list(Q.marker_positions(fr, {**feat, "box": [0, .8, 1, 1]}, 35))
        self.assertEqual(a, b); self.assertAlmostEqual(a[1], 91.5)

    def test_bad_box_rejected(self):
        with self.assertRaises(ValueError):
            list(Q.marker_positions(self.frames([10, 30]), {"rgb": [210, 58, 47], "box": [.5, 0, .2, 1]}, 35))
