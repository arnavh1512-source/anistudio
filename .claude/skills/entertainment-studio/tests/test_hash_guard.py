"""Owner rule: hash every take and mix before it is overwritten."""
import json, sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch

HERE = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(HERE / "scripts"))
sys.path.insert(0, str(HERE / "examples/half-landing-a07"))
import hash_guard  # noqa: E402


class HashGuard(unittest.TestCase):
    def test_missing_file_is_a_noop(self):
        with tempfile.TemporaryDirectory() as d:
            self.assertIsNone(hash_guard.record_before_overwrite(Path(d) / "nope.mp4"))
            self.assertFalse((Path(d) / "overwrite-ledger.jsonl").exists())

    def test_existing_file_hashed_once_per_content(self):
        with tempfile.TemporaryDirectory() as d:
            f = Path(d) / "take.mp4"; f.write_bytes(b"first")
            e = hash_guard.record_before_overwrite(f)
            self.assertEqual(e["sha256"], hash_guard._sha(f))
            hash_guard.record_before_overwrite(f)          # same content: not logged twice
            f.write_bytes(b"second"); hash_guard.record_before_overwrite(f)
            lines = [json.loads(x) for x in (Path(d) / "overwrite-ledger.jsonl").read_text().splitlines()]
            self.assertEqual([x["bytes"] for x in lines], [5, 6])

    def test_master_records_both_files_before_writing(self):
        import mix_a07
        with tempfile.TemporaryDirectory() as d:
            d = Path(d); out, mp4 = d / "mix.wav", d / "take.mp4"
            out.write_bytes(b"old mix"); mp4.write_bytes(b"old take")
            def fake_run(cmd, check=True):                 # the encoder overwrites both files
                Path(cmd[-1]).write_bytes(b"new " + Path(cmd[-1]).name.encode())
            with patch.object(mix_a07, "write"), patch.object(mix_a07, "loudness", return_value=(-14.0, -2.0)), \
                 patch.object(mix_a07.subprocess, "run", side_effect=fake_run):
                mix_a07.master(None, out, d / "tmp.wav", d / "pic.mp4", mp4)
            logged = {Path(x["path"]).name: x["sha256"] for x in map(json.loads, (d / "overwrite-ledger.jsonl").read_text().splitlines())}
            import hashlib
            self.assertEqual(logged["mix.wav"], hashlib.sha256(b"old mix").hexdigest())
            self.assertEqual(logged["take.mp4"], hashlib.sha256(b"old take").hexdigest())


if __name__ == "__main__":
    unittest.main()
