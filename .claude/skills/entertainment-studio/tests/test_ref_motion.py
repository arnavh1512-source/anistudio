import sys, unittest
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
try:
    import ref_motion
except ImportError:  # OpenCV lives in the rea venv; skip where it is missing
    ref_motion = None


@unittest.skipIf(ref_motion is None, "opencv not installed")
class StaticBackground(unittest.TestCase):
    def test_subject_moving_on_still_paper_is_not_a_camera_move(self):
        a = np.full((200, 360), 230, np.uint8); a[::20] = 120; b = a.copy()
        a[80:140, 150:180] = 30; b[70:130, 170:200] = 30          # the figure moves, the edges do not
        self.assertTrue(ref_motion.static_background(a, b))

    def test_pan_changes_the_edges(self):
        a = np.full((200, 360), 230, np.uint8); a[::20] = 120; b = np.roll(a, 7, axis=0)
        self.assertFalse(ref_motion.static_background(a, b))


if __name__ == "__main__":
    unittest.main()
