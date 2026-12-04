"""score.py: length, the comedy stop is silent until the next section, ducking dips under hits, energy above 150 Hz."""
import sys, unittest
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import score as S

R = S.RATE


class Score(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.plan = {"tempo": 120, "root": 60, "duration": 6.0, "duck": [1.0],
                    "sections": [{"from": 0, "to": 3, "mood": "chase"}, {"from": 4, "to": 6, "mood": "tiptoe"}],
                    "hits": [{"t": 2.0, "kind": "stop"}, {"t": 5.0, "kind": "sting"}]}
        cls.x = S.render(cls.plan)

    def rms(self, a, b):
        return float(np.sqrt(np.mean(self.x[int(a * R):int(b * R)] ** 2)))

    def test_length_and_level(self):
        self.assertEqual(len(self.x), 6 * R)
        self.assertLessEqual(float(np.abs(self.x).max()), .81)

    def test_stop_is_silent_until_next_section(self):
        self.assertLess(self.rms(2.6, 3.9), self.rms(.2, .8) * .2)   # notes started before the stop may ring briefly

    def test_duck_dips_under_hit(self):
        self.assertLess(self.rms(1.0, 1.1), self.rms(1.5, 1.9))

    def test_phone_band(self):
        spec = np.abs(np.fft.rfft(self.x)); f = np.fft.rfftfreq(len(self.x), 1 / R)
        self.assertGreater(spec[f > 150].sum() / spec.sum(), .5)


if __name__ == "__main__":
    unittest.main()
