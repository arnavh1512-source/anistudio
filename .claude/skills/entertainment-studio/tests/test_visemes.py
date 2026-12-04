"""visemes: letter rules, closed lips on M/B/P, the lead before the sound, rest between words."""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import visemes as V


class Visemes(unittest.TestCase):
    def test_word_shapes(self):
        self.assertEqual(V.word_shapes("Mama"), ["closed", "open", "closed", "open"])
        self.assertEqual(V.word_shapes("five"), ["lipteeth", "wide", "lipteeth"])   # silent e dropped
        self.assertEqual(V.word_shapes("..."), ["mid"])

    def test_track_lead_and_rest(self):
        t = V.track([[1.0, 1.3, "bob"], [2.0, 2.2, "ah"]], fps=30, lead=0.1)
        self.assertEqual(t["frames"][27], "closed")       # 0.9 s: the lips close 0.1 s before the sound at 1.0 s
        self.assertEqual(t["frames"][45], "rest")          # 1.5 s: between words
        self.assertEqual(t["open"][45], 0.0)
        self.assertIn("open", t["frames"][57:66])


if __name__ == "__main__":
    unittest.main()
