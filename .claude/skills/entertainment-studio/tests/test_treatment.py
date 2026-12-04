"""ep_check.treatment_notes: the story is decided before drawing (warnings, never failures)."""
import sys, unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "podcast-scout-skill/scripts"))
from ep_check import treatment_notes  # noqa: E402

GOOD = """# A08
## Treatment
Story: Dev wants the jar until the shelf fights back, then he climbs, so the jar lands on his head.
Structures: one journey | before and after | escalating tries
Chosen: escalating tries, because the gag needs three beats
Benchmark: learn the silent-comedy hold; do not take characters or shots
## Beats
"""


class Treatment(unittest.TestCase):
    def test_complete_treatment_has_no_warnings(self):
        self.assertEqual(treatment_notes(GOOD), [])

    def test_missing_block_and_weak_story(self):
        self.assertEqual(len(treatment_notes("# A08\n## Beats\n")), 1)
        weak = GOOD.replace("until the shelf fights back, then he climbs, so", "and climbs and")
        self.assertTrue(any("until / then / so" in w for w in treatment_notes(weak)))
        two = GOOD.replace("one journey | before and after | escalating tries", "one journey | escalating tries")
        self.assertTrue(any("fewer than three" in w for w in treatment_notes(two)))
        self.assertTrue(any("no benchmark" in w for w in treatment_notes(GOOD.replace("Benchmark:", "Note:"))))


if __name__ == "__main__":
    unittest.main()
