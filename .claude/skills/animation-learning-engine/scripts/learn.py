#!/usr/bin/env python3
"""Animation learning engine: pick the next drill, measure it against the reference, critique it, close it.

    learn.py status                         skill tree, mastery and reviews due
    learn.py next                           the drill to do now (reviews due first, then the weakest unlocked skill)
    learn.py start <skill> <ref.mp4|ref.md> [<t0> <t1>] [--name NAME]   (story skills take a text reference, no window)
                                            new drill folder under studio-output/learn/ with the brief and criteria
    learn.py measure <drill_dir> <take.mp4|draft.md>
                                            video: measure reference window and take with ref_motion; draft: log it; adds an attempt
    learn.py critique <drill_dir> <verdicts.json>
                                            the critic's per-criterion verdicts for the latest attempt
    learn.py close <drill_dir> [--lesson lesson.json]
                                            propose a mastery level, schedule the review, add a scoreboard row, record the lesson

Default verdict is NEEDS WORK: an attempt passes only when every criterion passes with a finding and the measured
numbers are within tolerance. Three failed attempts escalate: the gaps are recorded and the drill closes as unfinished.
Measurements are evidence to check by looking at the frames, never a verdict on their own.
"""
import argparse, datetime as dt, hashlib, json, math, os, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILL = HERE.parent
REPO = SKILL.parents[2]
CURRICULUM = SKILL / "curriculum.json"
DRILLS = REPO / "studio-output" / "learn"
ES = REPO / ".claude" / "skills" / "entertainment-studio"
PLAYBOOK = ES / "references" / "animation-craft-playbook.md"
MAX_ATTEMPTS = 3
# measured number -> allowed relative gap to the reference (None: report only)
TOLERANCE = {"local_motion_rel_pct": .25, "local_motion_mean_pct": None, "repeated_frames_pct": None, "camera_moves": .2, "cuts": None, "holds_over_3": None}


def today():
    return dt.date.fromisoformat(os.environ["LEARN_TODAY"]) if os.environ.get("LEARN_TODAY") else dt.date.today()


def load(path=CURRICULUM):
    return json.loads(Path(path).read_text(encoding="utf-8"))


def save(data, path=CURRICULUM):
    tmp = Path(str(path) + ".tmp")
    tmp.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(tmp, path)


def skill(data, sid):
    for s in data["skills"]:
        if s["id"] == sid:
            return s
    raise SystemExit(f"unknown skill {sid!r}; see learn.py status")


def unlocked(data, s):
    return all(skill(data, p)["mastery"] >= 2 for p in s["prereqs"])


def pick_next(data, on=None):
    """Reviews due first (oldest first), then the weakest unlocked skill; ties keep curriculum order."""
    on = on or today()
    due = [s for s in data["skills"] if unlocked(data, s) and dt.date.fromisoformat(s["next_review"]) <= on]
    if not due:
        return None
    return sorted(due, key=lambda s: (s["mastery"], s["next_review"]))[0]


def compare(ref, take):
    """Relative gap per measured number; ok is None when the number has no tolerance."""
    out = {}
    for k, tol in TOLERANCE.items():
        r, t = ref.get(k), take.get(k)
        if r is None or t is None:
            continue
        gap = (t - r) / r if r else (0.0 if t == r else 1.0)
        out[k] = {"ref": r, "take": t, "gap": round(gap, 3), "ok": None if tol is None else abs(gap) <= tol}
    return out


def summary(motion):
    return {"local_motion_rel_pct": motion.get("local_motion_rel_pct"), "local_motion_mean_pct": motion["local_motion_mean_pct"], "repeated_frames_pct": motion["repeated_frames_pct"],
            "camera_moves": len(motion["camera_moves"]), "cuts": len(motion["cuts"]), "holds_over_3": len(motion["holds_over_3_frames"])}


def validate_verdicts(criteria, verdicts):
    errors = []
    for c in criteria:
        v = verdicts.get(c)
        if not isinstance(v, dict) or not isinstance(v.get("pass"), bool):
            errors.append(f"missing pass true/false for: {c}"); continue
        if not str(v.get("finding", "")).strip():
            errors.append(f"no finding (what you saw, at what time) for: {c}")
        if v["pass"] is False and not str(v.get("fix", "")).strip():
            errors.append(f"failed criterion needs a fix: {c}")
    return errors


def attempt_verdict(attempt):
    crit = attempt.get("verdicts")
    if not crit:
        return "NEEDS WORK"
    measured_ok = all(m["ok"] is not False for m in attempt.get("measured", {}).values())
    return "PASS" if measured_ok and all(v["pass"] for v in crit.values()) else "NEEDS WORK"


def new_level(current, status, attempts):
    if status == "passed":
        return max(current, 3)
    return max(current, 2 if any(a.get("timing_ok") for a in attempts) else 1)


def drill_file(d):
    return Path(d) / "drill.json"


def fingerprint(path, role):
    digest = hashlib.sha256()
    try:
        with Path(path).open("rb") as stream:
            for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                digest.update(chunk)
    except OSError as error:
        raise SystemExit(f"Cannot read {role}: {path} ({error.strerror})") from error
    return digest.hexdigest()


def reference_evidence(reference, sha256):
    return {"reference_sha256": sha256, "reference_window": [reference["start"], reference["end"]]}


def verify_attempt(drill, attempt):
    evidence = attempt.get("evidence")
    if not evidence:
        raise SystemExit("Attempt predates evidence fingerprints. Measure and critique it in an open drill first.")
    reference = drill["reference"]
    actual = reference_evidence(reference, fingerprint(reference["video"], "reference"))
    if any(evidence.get(key) != value for key, value in actual.items()):
        raise SystemExit("Reference or window changed since measurement. Restore it or start a new drill.")
    if fingerprint(attempt["take"], "take") != evidence.get("take_sha256"):
        raise SystemExit("Take changed since measurement. Restore it or measure the new take in an open drill.")
    return evidence


def cmd_status(a):
    data = load(); on = today()
    for s in data["skills"]:
        lock = "" if unlocked(data, s) else "  (locked: " + ", ".join(s["prereqs"]) + ")"
        due = " DUE" if dt.date.fromisoformat(s["next_review"]) <= on and not lock else ""
        print(f"{s['mastery']} {'#' * s['mastery']:<4} {s['id']:<22} review {s['next_review']}{due}{lock}")
    n = pick_next(data, on)
    print(f"\nnext: {n['id'] if n else 'nothing due'}")


def cmd_next(a):
    data = load(); s = pick_next(data)
    if not s:
        print("nothing due today; raise the weakest skill or study a new reference"); return
    print(json.dumps({"skill": s["id"], "name": s["name"], "mastery": s["mastery"], "level_meaning": data["levels"][str(s["mastery"])],
                      "references": s["refs"], "criteria": s["criteria"], "last_evidence": s["evidence"][-1:] }, indent=1))


def cmd_start(a):
    data = load(); s = skill(data, a.skill)
    reference = Path(a.ref).resolve()
    kind = s.get("kind", "animation")
    if kind == "story":
        if a.t0 is not None or a.t1 is not None:
            raise SystemExit("Story drills use the reference without a time window.")
    elif is_text(reference) or a.t0 is None or a.t1 is None or not (0 <= a.t0 < a.t1 < math.inf):
        raise SystemExit("Animation drills require a video and a finite start/end window in seconds.")
    sha256 = fingerprint(reference, "reference")
    DRILLS.mkdir(parents=True, exist_ok=True)
    n = 1 + len([p for p in DRILLS.glob(f"{s['id']}-*") if p.is_dir()])
    d = DRILLS / (a.name or f"{s['id']}-{n:02d}")
    if drill_file(d).exists():
        raise SystemExit(f"Drill already exists: {d}")
    (d / "review").mkdir(parents=True, exist_ok=True)
    drill = {"skill": s["id"], "created": today().isoformat(), "reference": {"video": str(reference), "start": a.t0, "end": a.t1, "sha256": sha256},
             "criteria": s["criteria"], "attempts": [], "status": "open", "max_attempts": MAX_ATTEMPTS}
    drill["kind"] = kind
    if kind == "story":
        save(drill, drill_file(d))
        print(f"drill {d}\nstory drill: read the reference, write the piece to a .md file, then run: learn.py measure {d} <draft.md>"); return
    sheet = window_sheet(reference, a.t0, a.t1, d / "review" / "window_sheet.jpg")
    if fingerprint(reference, "reference") != sha256:
        raise SystemExit("Reference changed while making the window sheet. Start the drill again.")
    save(drill, drill_file(d))
    print(f"window sheet {sheet}: check the window is ONE shot (no roll-zoom, wipe or cut); if not, start again with a shorter window")
    print(f"drill {d}\nstudy the reference window at full size first (ref_compare.py), then build a take and run: learn.py measure {d} <take.mp4>")


def sheet_grid(t0, t1, fps=4, cols=8):
    n = max(1, math.ceil((t1 - t0) * fps)); return n, cols, math.ceil(n / cols)


def window_sheet(video, t0, t1, out):
    """One frame every 0.25 s of the window, tiled, so a window that spans two shots is caught before the drill."""
    n, cols, rows = sheet_grid(t0, t1)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t0), "-to", str(t1), "-i", str(video), "-vf", f"fps=4,scale=200:-2,tile={cols}x{rows}", "-frames:v", "1", str(out)], check=True)
    return out


def ref_motion(video, out, t0=None, t1=None):
    out = Path(out); out.mkdir(parents=True, exist_ok=True)
    src = video
    if t0 is not None:
        src = out / "window.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t0), "-to", str(t1), "-i", str(video), "-an", "-c:v", "libx264", "-crf", "18", str(src)], check=True)
    python = os.environ.get("LEARN_CV_PYTHON") or sys.executable
    subprocess.run([python, str(ES / "scripts" / "ref_motion.py"), str(src), str(out)], check=True, stdout=subprocess.DEVNULL)
    return json.loads((out / "motion.json").read_text())


def is_text(path):
    return Path(path).suffix.lower() in (".md", ".txt")


def drop_uncritiqued(drill):
    """An attempt only counts once the critic has judged it; a newer take replaces an unjudged one."""
    if drill["attempts"] and not drill["attempts"][-1].get("verdicts"):
        drill["attempts"].pop()


def cmd_measure(a):
    d = Path(a.drill); drill = load(drill_file(d))
    if drill["status"] != "open":
        raise SystemExit(f"drill is {drill['status']}")
    drop_uncritiqued(drill)  # re-measuring before a critique replaces that attempt instead of using up a slot
    if len(drill["attempts"]) >= drill["max_attempts"]:
        raise SystemExit("attempt limit reached: close the drill and record the gaps")
    story = drill.get("kind", "animation") == "story"
    if is_text(a.take) != story:
        raise SystemExit("Measure a written draft for a story drill and a rendered video for an animation drill.")
    r = drill["reference"]
    ref_sha = fingerprint(r["video"], "reference")
    if r.get("sha256", ref_sha) != ref_sha:
        raise SystemExit("Reference changed since the drill started. Restore it or start a new drill.")
    r["sha256"] = ref_sha
    take_path = Path(a.take).resolve()
    evidence = reference_evidence(r, ref_sha)
    evidence["take_sha256"] = fingerprint(take_path, "take")
    n = len(drill["attempts"]) + 1
    m = {}
    if not story:
        rm = d / "review" / "ref_motion"
        cache = rm / "motion.json"
        cache_key = reference_evidence(r, ref_sha)
        if cache.is_file() and r.get("motion_cache") == {**cache_key, "sha256": fingerprint(cache, "reference measurements")}:
            ref = load(cache)
        else:
            ref = ref_motion(r["video"], rm, r["start"], r["end"])
            r["motion_cache"] = {**cache_key, "sha256": fingerprint(cache, "reference measurements")}
        take = ref_motion(take_path, d / "review" / f"take{n}_motion")
        m = compare(summary(ref), summary(take))
    attempt = {"n": n, "take": str(take_path), "measured": m, "evidence": evidence, "verdicts": None, "verdict": "NEEDS WORK"}
    verify_attempt(drill, attempt)
    drill["attempts"].append(attempt)
    save(drill, drill_file(d))
    if story:
        print(f"attempt {n} (draft): now read it as an outsider, then: learn.py critique {d} verdicts.json"); return
    for k, v in m.items():
        print(f"{k:<24} ref {v['ref']:>7}  take {v['take']:>7}  gap {v['gap']:+.0%}  {'' if v['ok'] is None else ('ok' if v['ok'] else 'OUT')}")
    print(f"attempt {n}: now compare frames at full size, then: learn.py critique {d} verdicts.json")


def cmd_critique(a):
    d = Path(a.drill); drill = load(drill_file(d))
    if drill["status"] != "open" or drill.get("closed"):
        raise SystemExit("Only open drills can receive a critique.")
    if not drill["attempts"]:
        raise SystemExit("measure an attempt first")
    att = drill["attempts"][-1]
    evidence = verify_attempt(drill, att)
    v = load(a.verdicts)
    if not isinstance(v, dict) or v.pop("_evidence", None) != evidence:
        raise SystemExit("Verdicts must carry _evidence copied from the measured attempt being reviewed.")
    timing_ok = v.pop("_timing_ok", False) is True
    errs = validate_verdicts(drill["criteria"], v)
    if errs:
        raise SystemExit("verdicts rejected:\n- " + "\n- ".join(errs))
    att["verdicts"] = v; att["timing_ok"] = timing_ok; att["verdict"] = attempt_verdict(att)
    if att["verdict"] == "PASS":
        drill["status"] = "passed"
    elif len(drill["attempts"]) >= drill["max_attempts"]:
        drill["status"] = "escalated"
    save(drill, drill_file(d))
    fails = [c for c, x in v.items() if not x["pass"]]
    print(f"attempt {att['n']}: {att['verdict']}" + ("".join(f"\n  fix: {c} -> {v[c]['fix']}" for c in fails)))
    if drill["status"] != "open":
        print(f"drill {drill['status']}: run learn.py close {d}")


def scoreboard_row(drill, s, level):
    last = drill["attempts"][-1] if drill["attempts"] else {}
    v = last.get("verdicts") or {}
    good = "; ".join(c for c, x in v.items() if x["pass"]) or "-"
    gaps = "; ".join(c for c, x in v.items() if not x["pass"]) or "-"
    lm = last.get("measured", {}).get("local_motion_rel_pct") or last.get("measured", {}).get("local_motion_mean_pct")
    still = f"{lm['take']}% local ({lm['ref']}%)" if lm else "-"
    return f"| {today().isoformat()} | learn: {s['id']} ({drill['status']}, {len(drill['attempts'])} tries, level {level}) | {still} | {good} | {gaps} |\n"


def cmd_close(a):
    if a.lesson and not Path(a.lesson).is_file():
        sys.exit(f"--lesson must be a record_lesson.py JSON file: {a.lesson}")
    d = Path(a.drill); drill = load(drill_file(d))
    if drill["status"] == "open":
        if not drill["attempts"]:
            raise SystemExit("nothing to close: no attempts")
        drill["status"] = "escalated"
    if drill.get("closed"):
        raise SystemExit("already closed")
    last = drill["attempts"][-1]
    verify_attempt(drill, last)
    data = load(); s = skill(data, drill["skill"])
    proposed = new_level(s["mastery"], drill["status"], [attempt for attempt in drill["attempts"] if attempt.get("evidence")])
    approval = (getattr(a, "owner_approval", None) or "").strip()
    level = proposed if approval else s["mastery"]
    drill["proposed_mastery"] = proposed
    if approval:
        drill["owner_approval"] = approval
    s["mastery"] = level
    s["next_review"] = (today() + dt.timedelta(days=data["review_days"][min(level, 4)])).isoformat()
    s["evidence"].append(f"{d.name}: {drill['status']} after {len(drill['attempts'])} tries (take SHA-256 {last['evidence']['take_sha256']})")
    text = PLAYBOOK.read_text(encoding="utf-8")
    h = "|---|---|---|---|---|\n"
    if a.lesson:
        recorder = REPO / ".claude/skills/podcast-scout-skill/scripts/record_lesson.py"
        result = subprocess.run([sys.executable, str(recorder), str(Path(a.lesson).resolve()),
                                 "--root", str(REPO / ".claude/memory")])
        if result.returncode:
            raise SystemExit("Lesson could not be recorded. The drill and mastery are unchanged.")
    save(data)
    if h in text:
        PLAYBOOK.write_text(text.replace(h, h + scoreboard_row(drill, s, level), 1), encoding="utf-8")
    drill["closed"] = today().isoformat()
    save(drill, drill_file(d))
    if proposed > level:
        print(f"Proposed level {proposed} requires owner approval.")
    print(f"{s['id']}: level {level}, review {s['next_review']}; scoreboard updated" + ("; lesson recorded" if a.lesson else "; no lesson given"))


def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("status"); sub.add_parser("next")
    s = sub.add_parser("start"); s.add_argument("skill"); s.add_argument("ref"); s.add_argument("t0", type=float, nargs="?"); s.add_argument("t1", type=float, nargs="?"); s.add_argument("--name")
    s = sub.add_parser("measure"); s.add_argument("drill"); s.add_argument("take")
    s = sub.add_parser("critique"); s.add_argument("drill"); s.add_argument("verdicts")
    s = sub.add_parser("close"); s.add_argument("drill"); s.add_argument("--lesson", help="path to a record_lesson.py JSON file")
    s.add_argument("--owner-approval", help="reference to the owner's explicit approval of the measured mastery level")
    a = p.parse_args(argv)
    {"status": cmd_status, "next": cmd_next, "start": cmd_start, "measure": cmd_measure, "critique": cmd_critique, "close": cmd_close}[a.cmd](a)


if __name__ == "__main__":
    main()
