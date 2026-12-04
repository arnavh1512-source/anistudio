"""review_views: a cut between two different shots is found with a large change; timeline.png and joins.jpg are written."""
import shutil, subprocess, sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import review_views as V


@unittest.skipIf(shutil.which("ffmpeg") is None, "ffmpeg not installed")
class Views(unittest.TestCase):
    def test_joins_and_timeline(self):
        with tempfile.TemporaryDirectory() as td:
            td = Path(td); v = td / "take.mp4"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "color=c=white:s=108x192:r=30:d=1", "-f", "lavfi", "-i", "color=c=black:s=108x192:r=30:d=1",
                            "-f", "lavfi", "-i", "sine=f=440:d=2", "-filter_complex", "[0][1]concat=n=2:v=1:a=0[v]", "-map", "[v]", "-map", "2:a", "-shortest", str(v)], check=True)
            take = {"duration": 2.0, "shots": [{"id": "A", "start": 0, "dur": 1}, {"id": "B", "start": 1, "dur": 1}]}
            rows = V.joins(v, take, td, td)
            self.assertEqual([r["from"] + r["to"] for r in rows], ["AB"])
            self.assertGreater(rows[0]["change_pct"], 80)
            V.timeline(v, take, [("C1", .5)], td, td)
            self.assertTrue((td / "joins.jpg").is_file() and (td / "timeline.png").is_file())


if __name__ == "__main__":
    unittest.main()
