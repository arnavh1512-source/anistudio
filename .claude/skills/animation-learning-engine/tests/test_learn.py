import datetime as dt, json, sys, tempfile, unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import learn


def data():
    return {"skills": [
        {"id": "a", "prereqs": [], "mastery": 3, "next_review": "2026-12-01"},
        {"id": "b", "prereqs": ["a"], "mastery": 1, "next_review": "2026-11-20"},
        {"id": "c", "prereqs": ["b"], "mastery": 0, "next_review": "2026-11-01"},
        {"id": "d", "prereqs": [], "mastery": 0, "next_review": "2026-11-25"}]}


class Next(unittest.TestCase):
    def test_weakest_due_unlocked(self):
        # c is weakest but locked (b < 2); d (0) beats b (1)
        self.assertEqual(learn.pick_next(data(), dt.date(2026, 11, 28))["id"], "d")

    def test_nothing_due(self):
        self.assertIsNone(learn.pick_next(data(), dt.date(2026, 10, 1)))

    def test_curriculum_parses_and_prereqs_exist(self):
        cur = learn.load()
        ids = {s["id"] for s in cur["skills"]}
        for s in cur["skills"]:
            self.assertTrue(set(s["prereqs"]) <= ids, s["id"])
            self.assertTrue(s["criteria"], s["id"])


class Verdicts(unittest.TestCase):
    crit = ["x", "y"]

    def test_requires_finding_and_fix(self):
        errs = learn.validate_verdicts(self.crit, {"x": {"pass": True, "finding": ""}, "y": {"pass": False, "finding": "0.4s thin"}})
        self.assertEqual(len(errs), 2)

    def test_default_needs_work(self):
        self.assertEqual(learn.attempt_verdict({"verdicts": None}), "NEEDS WORK")
        ok = {"x": {"pass": True, "finding": "f"}}
        self.assertEqual(learn.attempt_verdict({"verdicts": ok, "measured": {"m": {"ok": False}}}), "NEEDS WORK")
        self.assertEqual(learn.attempt_verdict({"verdicts": ok, "measured": {"m": {"ok": None}}}), "PASS")


class Measure(unittest.TestCase):
    def test_compare_tolerance(self):
        m = learn.compare({"local_motion_rel_pct": 8.0, "local_motion_mean_pct": 8.0, "cuts": 2},
                          {"local_motion_rel_pct": 5.0, "local_motion_mean_pct": 2.0, "cuts": 3})
        self.assertFalse(m["local_motion_rel_pct"]["ok"])
        self.assertIsNone(m["local_motion_mean_pct"]["ok"])  # whole-frame motion is context only: it depends on figure size
        self.assertIsNone(m["cuts"]["ok"])

    def test_sheet_grid(self):
        self.assertEqual(learn.sheet_grid(0, 5.0), (20, 8, 3))
        self.assertEqual(learn.sheet_grid(1.0, 1.1), (1, 8, 1))

    def test_text_attempts(self):
        self.assertTrue(learn.is_text("d/draft.MD")); self.assertFalse(learn.is_text("t.mp4"))

    def test_remeasure_replaces_unjudged_attempt(self):
        d = {"attempts": [{"n": 1, "verdicts": {"x": {}}}, {"n": 2, "verdicts": None}]}
        learn.drop_uncritiqued(d); self.assertEqual(len(d["attempts"]), 1)
        learn.drop_uncritiqued(d); self.assertEqual(len(d["attempts"]), 1)

    def test_levels(self):
        self.assertEqual(learn.new_level(1, "passed", []), 3)
        self.assertEqual(learn.new_level(1, "escalated", [{"timing_ok": True}]), 2)
        self.assertEqual(learn.new_level(4, "escalated", []), 4)

    def test_rejected_lesson_does_not_close_drill_or_advance_mastery(self):
        with tempfile.TemporaryDirectory() as tmp:
            folder = Path(tmp)
            drill_path = folder / "drill.json"
            ref = folder / "ref.md"
            ref.write_text("reference", encoding="utf-8")
            take = folder / "draft.md"
            take.write_text("take", encoding="utf-8")
            evidence = {"reference_sha256": learn.fingerprint(ref, "reference"), "reference_window": [None, None],
                        "take_sha256": learn.fingerprint(take, "take")}
            drill = {"status": "passed", "skill": "a", "reference": {"video": str(ref), "start": None, "end": None},
                     "attempts": [{"take": str(take), "evidence": evidence, "verdicts": {"x": {"pass": True}}}]}
            drill_path.write_text(json.dumps(drill), encoding="utf-8")
            lesson = folder / "lesson.json"
            lesson.write_text("{}", encoding="utf-8")
            playbook = folder / "playbook.md"
            playbook.write_text("|---|---|---|---|---|\n", encoding="utf-8")
            curriculum = {"skills": [{"id": "a", "mastery": 1, "evidence": []}], "review_days": [0, 1, 2, 3, 4]}
            read = learn.load
            with patch.object(learn, "PLAYBOOK", playbook), patch.object(learn, "load", side_effect=lambda path=None: read(path) if path else curriculum), patch.object(learn, "save") as save:
                run = learn.subprocess.run
                with patch.object(learn.subprocess, "run", side_effect=lambda command: run([*command[:-1], str(folder / "ledger")])):
                    with self.assertRaisesRegex(SystemExit, "mastery are unchanged"):
                        learn.cmd_close(SimpleNamespace(drill=folder, lesson=lesson))
                save.assert_not_called()
                self.assertEqual(json.loads(drill_path.read_text(encoding="utf-8")), drill)
                self.assertEqual(playbook.read_text(encoding="utf-8"), "|---|---|---|---|---|\n")
                learn.cmd_close(SimpleNamespace(drill=folder, lesson=None))
                self.assertEqual(curriculum["skills"][0]["mastery"], 1)
                self.assertEqual(save.call_args.args[0]["proposed_mastery"], 3)
                self.assertNotIn("owner_approval", save.call_args.args[0])


class Evidence(unittest.TestCase):
    def setUp(self):
        scratch = tempfile.TemporaryDirectory()
        self.addCleanup(scratch.cleanup)
        self.folder = Path(scratch.name)
        self.ref = self.folder / "source.md"
        self.take = self.folder / "draft.md"
        self.verdicts = self.folder / "verdicts.json"
        self.ref.write_text("setup", encoding="utf-8")
        self.take.write_text("payoff", encoding="utf-8")
        with patch.object(learn, "DRILLS", self.folder):
            learn.cmd_start(SimpleNamespace(skill="logline", ref=self.ref, t0=None, t1=None, name="case"))
        self.drill = self.folder / "case"
        self.path = learn.drill_file(self.drill)
        self.measure = SimpleNamespace(drill=self.drill, take=self.take)
        self.critique = SimpleNamespace(drill=self.drill, verdicts=self.verdicts)

    def write_verdicts(self):
        record = learn.load(self.path)
        verdicts = {c: {"pass": True, "finding": "The premise states a concrete goal in line one."}
                    for c in record["criteria"]}
        verdicts["_evidence"] = record["attempts"][-1]["evidence"]
        learn.save(verdicts, self.verdicts)

    def test_replaced_take_rejects_stale_verdict_even_after_remeasurement(self):
        learn.cmd_measure(self.measure)
        self.write_verdicts()
        self.take.write_text("new payoff", encoding="utf-8")
        before = self.path.read_bytes()
        with self.assertRaisesRegex(SystemExit, "Take changed since measurement"):
            learn.cmd_critique(self.critique)
        self.assertEqual(self.path.read_bytes(), before)
        learn.cmd_measure(self.measure)
        with self.assertRaisesRegex(SystemExit, "Verdicts must carry _evidence"):
            learn.cmd_critique(self.critique)
        self.write_verdicts()
        learn.cmd_critique(self.critique)
        self.assertEqual(learn.load(self.path)["status"], "passed")
        self.take.write_text("different take", encoding="utf-8")
        with self.assertRaisesRegex(SystemExit, "Take changed since measurement"):
            learn.cmd_close(SimpleNamespace(drill=self.drill, lesson=None))

    def test_replaced_reference_never_reuses_past_measurement(self):
        learn.cmd_measure(self.measure)
        self.write_verdicts()
        self.ref.write_text("changed setup", encoding="utf-8")
        before = self.path.read_bytes()
        with self.assertRaisesRegex(SystemExit, "Reference changed since the drill started"):
            learn.cmd_measure(self.measure)
        with self.assertRaisesRegex(SystemExit, "Reference or window changed since measurement"):
            learn.cmd_critique(self.critique)
        self.assertEqual(self.path.read_bytes(), before)


if __name__ == "__main__":
    unittest.main()
