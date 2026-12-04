#!/usr/bin/env python3
"""Measured review of a built take: loop seam, sound sync against the cue sheet, and a phone safe-zone sheet.

    python3 ep_review.py <workspace> [--take T-reel]

Writes a separate report and contact sheet for each take, plus the latest copies under review/.
These are measurements. A person still has to watch and listen.
"""
import hashlib
import argparse, json, os, shutil, subprocess, sys, tempfile, wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from ep_build import FPS, SCRIPTS, audio_inputs, load, picture_problems, require_current_audio, sha

sys.path.insert(0, str(SCRIPTS))
from evidence_attempts import finding, record_attempt
import quality_gates
import contact_audit
import film_measure
import review_views

SHARP_KINDS = {"boom", "bass", "thunk", "splat", "snap", "plop", "ting", "pop", "ding", "boing", "squelch", "crunch", "spring", "beep", "buzz", "knock", "chop", "crash",
               "tink", "smack", "thud", "catch", "bonk", "step"}   # A07 transient foley (2026-12-03): measured like the rest
SYNC_TOLERANCE = .05
NEARBY_TOLERANCE = .15


def onsets(samples, sr, rise_db=9.0, floor_db=-40.0, gap=0.08):
    """Times (s) where the 10 ms RMS jumps rise_db above the quietest of the previous 50 ms."""
    hop = max(1, int(0.01 * sr))
    rms = np.array([np.sqrt(np.mean(samples[i:i + hop] ** 2)) + 1e-6 for i in range(0, len(samples) - hop + 1, hop)])
    # Treat the time before the take as quiet so an opening cue can register.
    db = np.pad(20 * np.log10(rms), (5, 0), constant_values=-120)
    out = []
    for i in range(5, len(db)):
        t = (i - 5) * hop / sr
        if db[i] - db[i - 5:i].min() > rise_db and db[i] > floor_db and (not out or t - out[-1] > gap):
            out.append(round(t, 2))
    return out


def match(expected, found, tol=SYNC_TOLERANCE):
    """Pair distinct event times with distinct onsets, preferring coverage then timing."""
    cues = [(cid, round(t * 1000)) for cid, t in expected]
    events = sorted({t for _, t in cues})
    onsets_ms = sorted({round(t * 1000) for t in found})
    limit = round(tol * 1000)
    # Each cell is (events matched, negative total timing error).
    scores = [[(0, 0)] * (len(onsets_ms) + 1) for _ in range(len(events) + 1)]
    for i, event in enumerate(events, 1):
        for j, onset in enumerate(onsets_ms, 1):
            best = max(scores[i - 1][j], scores[i][j - 1])
            error = abs(onset - event)
            if error <= limit:
                count, cost = scores[i - 1][j - 1]
                best = max(best, (count + 1, cost - error))
            scores[i][j] = best

    paired = {}
    i, j = len(events), len(onsets_ms)
    while i and j:
        event, onset = events[i - 1], onsets_ms[j - 1]
        error = abs(onset - event)
        count, cost = scores[i - 1][j - 1]
        if error <= limit and scores[i][j] == (count + 1, cost - error):
            paired[event] = onset
            i, j = i - 1, j - 1
        elif scores[i][j] == scores[i][j - 1]:
            j -= 1
        else:
            i -= 1

    return [{"cue": cid, "t": t / 1000,
             "onset": paired[t] / 1000 if t in paired else None,
             "error_ms": paired[t] - t if t in paired else None,
             "ok": t in paired} for cid, t in cues]


def diagnose_sync(expected, found):
    rows = match(expected, found)
    used = {row["onset"] for row in rows if row["ok"]}
    unused = [t for t in found if round(t * 1000) / 1000 not in used]
    pending = [(row["cue"], row["t"]) for row in rows if not row["ok"]]
    nearby = {row["cue"]: row for row in match(pending, unused, tol=NEARBY_TOLERANCE) if row["ok"]}
    for row in rows:
        candidate = nearby.get(row["cue"])
        if row["ok"]:
            row["status"] = "on_time"
        elif candidate:
            row["status"] = "early" if candidate["error_ms"] < 0 else "late"
            row["candidate_onset"] = candidate["onset"]
            row["candidate_error_ms"] = candidate["error_ms"]
        else:
            row["status"] = "unmatched"
    return rows


def decode_mono(path):
    pcm = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", "16000",
                                   "-f", "s16le", "-"])
    return np.frombuffer(pcm, "<i2").astype(float) / 32768, 16000


def wav_samples(path):
    try:
        with wave.open(str(path)) as source:
            if source.getsampwidth() == 2:
                ch, sr = source.getnchannels(), source.getframerate()
                samples = np.frombuffer(source.readframes(source.getnframes()), "<i2").astype(float) / 32768
                return samples.reshape(-1, ch).mean(axis=1), sr
    except wave.Error:
        pass
    return decode_mono(path)


def cue_overlap(inputs, starts, sources, window=.05):
    """Estimate potential masking from authored source levels near each cue's start."""
    clips = []
    for cue, path in inputs:
        audio, sr = sources[path]
        length = min(len(audio), round(cue["dur"] * sr)) if cue.get("dur") else len(audio)
        begin = round((starts[cue["shot"]] + cue["t"]) * 1000) / 1000
        clips.append((cue, audio[:length], sr, begin))
    findings = {}
    for target, _, _, begin in clips:
        if target["kind"] not in SHARP_KINDS:
            continue
        own, other, neighbors = 0.0, 0.0, []
        for cue, samples, sr, start in clips:
            first = max(0, round((begin - start) * sr))
            last = min(len(samples), round((begin + window - start) * sr))
            if last <= first:
                continue
            portion = samples[first:last]
            power = float(np.dot(portion, portion)) * cue.get("gain", 1) ** 2 / (window * sr)
            if cue["id"] == target["id"]:
                own = power
            elif power > 1e-10:
                other += power
                neighbors.append(cue["id"])
        ratio = round(float(10 * np.log10(other / own)), 1) if own > 1e-10 and other > 1e-10 else None
        findings[target["id"]] = {"overlapping_cues": neighbors, "overlap_relative_db": ratio,
                                   "masking_risk": ratio >= -3 if ratio is not None else None}
    return findings


def mux_timing(take, video, found):
    reference = video.with_name("mix.wav")
    digest = take.get("mix_sha256")
    if not digest or not reference.is_file():
        return {"status": "unavailable"}
    if sha(reference) != digest:
        return {"status": "stale"}
    onsets_before_mux = onsets(*decode_mono(reference))
    rows = match(enumerate(onsets_before_mux), found, tol=NEARBY_TOLERANCE)
    shifts = [r["error_ms"] for r in rows if r["ok"]]
    return {"status": "measured" if shifts else "no_matched_transients", "mix_sha256": digest,
            "source_transients": len(rows), "matched_transients": len(shifts),
            "median_shift_ms": float(np.median(shifts)) if shifts else None,
            "max_abs_shift_ms": max(map(abs, shifts), default=None)}


def seam(first, last, thresh=12):
    """Percent of pixels that differ between two greyscale frames (the loop's cut)."""
    a, b = (np.asarray(im.convert("L").resize((270, 480)), dtype=np.int16) for im in (first, last))
    return round(float((np.abs(a - b) > thresh).mean() * 100), 2)


def low_share(path, cutoff=150.0):
    return low_share_samples(*wav_samples(path), cutoff)


def low_share_samples(b, sr, cutoff=150.0):
    """Percent of a sound's energy below cutoff Hz. Phone speakers reproduce little below ~150 Hz."""
    if not len(b):
        return 0.0
    f = np.fft.rfftfreq(len(b), 1 / sr); p = np.abs(np.fft.rfft(b)) ** 2
    return round(float(100 * p[f < cutoff].sum() / max(p.sum(), 1e-12)), 1)


def still_steps(video, thresh=10, moved=0.05, step=1):
    """Flag the frame steps with almost no change, using the studio's existing motion threshold."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", "scale=180:320,format=gray", "-f", "rawvideo", "-"],
                         check=True, capture_output=True).stdout
    v = np.frombuffer(raw, np.uint8).reshape(-1, 320, 180).astype(np.int16)
    d = (np.abs(v[step:] - v[:-step]) > thresh).mean(axis=(1, 2)) * 100   # step 2 for work animated on twos
    return d < moved


def still_pct(steps):
    return round(float(steps.mean() * 100), 1) if len(steps) else None


def shot_stillness(shots, steps, step):
    """Exclude cross-shot steps so a cut cannot make an otherwise still shot look active."""
    rows = []
    for shot in shots:
        first = round(shot["start"] * FPS)
        end = round((shot["start"] + shot["dur"]) * FPS)
        within = steps[first:max(first, end - step)]
        rows.append({"shot": shot["id"], "still_steps_pct": still_pct(within), "sampled_steps": len(within)})
    return rows


def step_p95(video, thresh=12):
    """95th percentile of the frame-to-frame change (same measure as seam()). A loop that moves all the time is seamless
    when its last-to-first jump looks like any other frame step, not only when the two frames are identical."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", "scale=270:480,format=gray", "-f", "rawvideo", "-"],
                         check=True, capture_output=True).stdout
    v = np.frombuffer(raw, np.uint8).reshape(-1, 480, 270).astype(np.int16)
    d = (np.abs(np.diff(v, axis=0)) > thresh).mean(axis=(1, 2)) * 100
    return round(float(np.percentile(d, 95)), 2) if len(d) else 0.0


def loop_ok(seam_pct, p95):
    return seam_pct < 1.0 or seam_pct <= p95


def frame_at(video, t, out):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{max(0, t):.3f}", "-i", str(video), "-frames:v", "1", str(out)], check=True)
    with Image.open(out) as image:
        return image.convert("RGB")


def resolve_take(manifest, take_id=None):
    takes = manifest.get("takes") or []
    if not takes:
        raise SystemExit("No takes to review. Run ep_build.py first.")
    take_id = take_id or (manifest.get("selected") or {}).get("take") or takes[0]["id"]
    if take_id in (".", "..") or any(c in take_id for c in '/\\:'):
        raise SystemExit(f"Invalid take ID: {take_id}")
    for take in takes:
        if take["id"] == take_id:
            return take
    raise SystemExit(f"Unknown take {take_id}. Available: {', '.join(t['id'] for t in takes)}")


def contact_sheet(frames):
    """Keep the rendered aspect ratio; shade the Instagram overlay only on vertical footage."""
    tiles = []
    for shot_id, time, image in frames:
        vertical = image.height > image.width
        tile = image.copy()
        tile.thumbnail((384, 384))
        w, h = tile.size
        if vertical:
            draw = ImageDraw.Draw(tile, "RGBA")
            draw.rectangle((0, int(h * .8), w, h), fill=(255, 0, 90, 70))
            draw.rectangle((int(w * .86), int(h * .45), w, int(h * .8)), fill=(255, 0, 90, 70))
        ImageDraw.Draw(tile).text((6, 6), f"{shot_id}  {time:.2f}s", fill="white", stroke_width=1, stroke_fill="black")
        tiles.append(tile)
    w, h = tiles[0].size
    cols = min(4, len(tiles))
    rows = (len(tiles) + cols - 1) // cols
    sheet = Image.new("RGB", (w * cols, h * rows), "white")
    for i, tile in enumerate(tiles):
        sheet.paste(tile, (i % cols * w, i // cols * h))
    return sheet


def review(ws, take_id=None, *, ref=None, window=None, shot_id=None, ledger_root=None):
    ws = Path(ws).resolve()
    root = ledger_root or ws / "review/ledger"
    media_sha = None
    try:
        manifest = load(ws)
        take = resolve_take(manifest, take_id)
        take_id = take["id"]
        video = ws / take["file"]
        if video.is_file():
            media_sha = sha(video)
        report = review_take(ws, take_id, ref=ref, window=window, shot_id=shot_id)
    except (SystemExit, Exception) as exc:
        problem = str(exc) if not isinstance(exc, subprocess.CalledProcessError) else f"{Path(exc.cmd[0]).name} exited with status {exc.returncode}"
        record_attempt(root, "ep_review", "failed", media_sha256=media_sha, take=take_id,
                       findings=[finding("review_failed", problem, "Review input or render could not be verified",
                                         "Restore the requested inputs or rebuild the take and rerun review", shot=shot_id)])
        raise
    gate = report.get("quality_gates", {})
    findings = list(gate.get("findings", []))
    for note in gate.get("notes", []):
        findings.append(finding("review_needed", note["reason"], "Author intent or measurement needs review",
                                "Review the sampled section at full size", shot=note["shot"], time_s=note["time_s"]))
    record_attempt(root, "ep_review", gate.get("status", "measured"), media_sha256=report["take_sha256"], take=take_id,
                   findings=findings, context={"workspace": ws.name, "workspace_key": hashlib.sha256(str(ws).encode()).hexdigest(), "shot": shot_id, "gate_key": gate.get("key"),
                                               "references": {sid: rule["reference_sha256"] for sid, rule in gate.get("settings", {}).items()},
                                               "review_sha256": sha(ws / "review/takes" / take_id / "auto-review.json")})
    return report


def review_take(ws, take_id=None, *, ref=None, window=None, shot_id=None):
    ws = Path(ws).resolve()
    m = load(ws)
    take = resolve_take(m, take_id)
    take_window = None
    if shot_id:
        shot = next((s for s in take["shots"] if s["id"] == shot_id), None)
        if not shot:
            raise SystemExit(f"Unknown shot {shot_id} in {take['id']}")
        take_window = (shot["start"], shot["start"] + shot["dur"])
    video, dur = ws / take["file"], take["duration"]
    if not video.is_file() or sha(video) != take["sha256"]:
        raise SystemExit(f"{take['id']}: media is missing or has changed. Rebuild the take before reviewing.")
    if take.get("render_key_version") is not None and (problems := picture_problems(ws, m, take)):
        raise SystemExit(f"{take['id']}: {problems[0]}")
    try:
        inputs = audio_inputs(ws, m["audio_cues"])
        require_current_audio(take, inputs)
    except (ValueError, OSError) as exc:
        raise SystemExit(f"{take['id']}: {exc}") from exc
    out = ws / "review" / "takes" / take["id"]
    start = {r["id"]: r["start"] for r in take["shots"]}
    gate = None
    if "quality_gates" in m and m.get("profile") == "entertainment-ip":
        settings = quality_gates.thresholds(ws, m, take)
        decoded, defects = quality_gates.picture(video, take)
        gate = {"settings": settings, "findings": defects, "notes": [], "key": quality_gates.gate_key(m)}
        if defects:
            gate["status"] = "blocked"
            report = {"take": take["id"], "take_sha256": take["sha256"], "duration": dur, "quality_gates": gate}
            write_report(ws, out, report)
            return report
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        found = onsets(*decode_mono(video))
        sharp = [(c["id"], start[c["shot"]] + c["t"]) for c in m["audio_cues"] if c["kind"] in SHARP_KINDS]
        sync = diagnose_sync(sharp, found)
        first, last = frame_at(video, 0, td / "f.png"), frame_at(video, dur - 1 / 30 - 0.001, td / "l.png")
        loop = seam(first, last)
        p95 = step_p95(video)
        frames = []
        for r in take["shots"]:
            time = r["start"] + r["dur"] / 2
            frames.append((r["id"], time, frame_at(video, time, td / "shot.png")))
        sheet = contact_sheet(frames)
        out.mkdir(parents=True, exist_ok=True)
        join_rows = review_views.joins(video, take, out, td)   # every cut as last frame | first frame
        review_views.timeline(video, take, [(c["id"], start[c["shot"]] + c["t"]) for c in m["audio_cues"]], out, td)
    sources = {f: wav_samples(f) for f in dict.fromkeys(path for _, path in inputs)}
    phone = {f.name: low_share_samples(*samples) for f, samples in sources.items()}
    masking = cue_overlap(inputs, start, sources)
    for row in sync:
        row.update(masking.get(row["cue"], {}))
    phone_flags = sorted(k for k, v in phone.items() if v > 85)
    step = 2 if m.get("twos") else 1
    steps = still_steps(video, step=step)
    still = still_pct(steps) or 0.0
    report = {"take": take["id"], "take_sha256": take["sha256"], "still_steps_pct": still, "phone_low_share_pct": phone, "phone_flags": phone_flags, "duration": dur, "loop": m.get("loop", False), "loop_seam_pct": loop,
              "loop_ok": loop_ok(loop, p95) if m.get("loop") else None, "frame_step_p95_pct": p95,
              "sync_ok": sum(r["ok"] for r in sync), "sync_total": len(sync), "sync": sync,
              "sync_events_ok": len({r["t"] for r in sync if r["ok"]}),
              "sync_events_total": len({r["t"] for r in sync}),
              "mux_timing": mux_timing(take, video, found),
              "shot_stillness": shot_stillness(take["shots"], steps, step),
              "joins": join_rows,
              "audio_provenance_status": "verified" if take.get("audio_provenance") is not None else "legacy_unverified",
              "note": "Measured from the mix. A shared timestamp confirms timing of the combined event, not audibility of each cue."}
    status, lines = shot_scale(ws, take["id"])
    report["shot_scale_status"], report["shot_scale"] = status, lines
    if status in ("pass", "needs_work"):
        report["shot_scale_ok"] = status == "pass"
    print(f"frame fill: {status}")
    if report["audio_provenance_status"] == "legacy_unverified":
        print("audio inputs: this older take has no recorded cue or foley fingerprints")
    for line in lines:
        if "not checked" not in line:
            print(f"  {line}")
    if ref:
        ours = motion_summary(video, out / "motion_take", *(take_window or (None, None)))
        theirs = motion_summary(ref, out / "motion_ref", *(window or (None, None)))
        g = motion_gap(ours, theirs)
        g.update(take_shot=shot_id, take_window=take_window, reference=Path(ref).name,
                 reference_sha256=sha(ref), reference_window=window)
        report["motion_vs_ref"] = g
        print(motion_line(g))
    holds = np.zeros(len(steps), bool)   # declared holds are on the record already: not counted as stillness
    for r in take["shots"]:
        for h in m.get("quality_gates", {}).get("shots", {}).get(r["id"], {}).get("holds", []):
            holds[round((r["start"] + h["from"]) * FPS):round((r["start"] + h["to"]) * FPS)] = True
    film = film_measure.measure(video, steps,
                                hit_s=m.get("quality_gates", {}).get("hit_s"), allowed=holds)
    report["film_measure"] = film
    for flag in film["flags"]:
        print(f"  finish: {flag}")
    contact, checked = contact_audit.audit(ws, m, take)   # scene-declared contacts (window.AUDIT); none declared = skipped
    report["contact_audit"] = {"checks": checked, "failures": contact}
    if gate is not None:
        quality_gates.measure(ws, m, take, decoded, sync, gate)
        gate["finish"] = film["flags"]   # Finish tier: reported with the gate, never blocking
        gate["findings"].extend(contact)   # a broken geometric promise blocks like any other defect (Reflex: waivable on the record)
        quality_gates.settle(m, gate)
        report["quality_gates"] = gate
    if checked:
        print(f"contact audit: {checked} checks, {len(contact)} failed")
        for f in contact:
            print(f"  {f['shot']} {f['time_s']}s: {f['problem']}")
    write_report(ws, out, report)
    sheet.save(out / "safezones.jpg", quality=88)
    shutil.copyfile(out / "safezones.jpg", ws / "review/safezones.jpg")
    print(f"{take['id']}: {dur}s  loop seam {loop}%{' (ok)' if report['loop_ok'] else '' if report['loop_ok'] is None else ' (CHECK)'}"
          f"  sync {report['sync_events_ok']}/{report['sync_events_total']} events within 50 ms"
          f"  still {still}%  -> {out.relative_to(ws)}")
    if "quality_gates" not in report and still > 15:
        print(f"  frozen: {still}% of frame steps have nothing moving (references 1-8%); give every held pose a breath and every hold some life")
    for k in phone_flags:
        print(f"  phone: {k} has {phone[k]}% of its energy below 150 Hz: near-silent on phone speakers")
    for r in sync:
        if "candidate_error_ms" in r:
            print(f"  check {r['cue']} at {r['t']}s: nearby unmatched onset {r['status']} ({r['candidate_error_ms']:+d} ms)")
        elif not r["ok"]:
            print(f"  check {r['cue']} at {r['t']}s: no separate onset matched within 50 ms")
        if r.get("masking_risk"):
            print(f"  listen at {r['t']}s: {r['cue']} overlaps {', '.join(r['overlapping_cues'])} ({r['overlap_relative_db']:+.1f} dB estimate)")
    return report


def write_report(ws, out, report):
    out.mkdir(parents=True, exist_ok=True)
    path = out / "auto-review.json"
    path.write_text(json.dumps(report, indent=1) + "\n", encoding="utf-8")
    shutil.copyfile(path, ws / "review/auto-review.json")


def motion_summary(video, out, t0=None, t1=None):
    """ref_motion numbers for a video (or a window of it): motion inside the picture, camera moves, cuts."""
    out = Path(out); out.mkdir(parents=True, exist_ok=True); src = Path(video)
    if t0 is not None:
        src = out / "window.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(t0), "-to", str(t1), "-i", str(video), "-an", "-c:v", "libx264", "-crf", "20", str(src)], check=True)
    python = os.environ.get("LEARN_CV_PYTHON") or sys.executable
    subprocess.run([python, str(Path(__file__).resolve().parent / "ref_motion.py"), str(src), str(out)], check=True, stdout=subprocess.DEVNULL)
    m = json.loads((out / "motion.json").read_text(encoding="utf-8"))
    if t0 is not None:
        src.unlink(missing_ok=True)
    return {"motion_pct": m["local_motion_mean_pct"], "camera_moves": len(m["camera_moves"]), "cuts": len(m["cuts"]), "repeated_pct": m["repeated_frames_pct"]}


def motion_gap(ours, ref):
    """Relative gaps; motion below the reference by more than 25% is the gap our drills keep finding."""
    gap = {k: round((ours[k] - ref[k]) / ref[k], 3) if ref[k] else None for k in ("motion_pct", "camera_moves")}
    return {"ours": ours, "ref": ref, "gap": gap, "motion_ok": gap["motion_pct"] is not None and gap["motion_pct"] >= -0.25}


def shot_scale(ws, take_id):
    """Check frame fill for the chosen take and distinguish unavailable from unchecked."""
    try:
        r = subprocess.run(["node", str(Path(__file__).resolve().parent / "shot_scale.mjs"), str(ws), take_id],
                           capture_output=True, text=True, encoding="utf-8", errors="replace")
    except FileNotFoundError:
        return "unavailable", ["Node.js not found"]
    lines = [l for l in r.stdout.splitlines() if l.strip()]
    if r.returncode not in (0, 1):
        return "unavailable", lines + (r.stderr.strip() or "frame-fill check failed").splitlines()
    if r.returncode == 1:
        return "needs_work", lines
    return ("pass" if any(" subject " in line for line in lines) else "not_applicable"), lines


def motion_line(g):
    delta = g["gap"]["motion_pct"]
    gap = "no relative gap: reference has zero measured motion" if delta is None else f"{delta:+.0%}"
    advice = "  BELOW: frame closer, add motion inside the picture or motivate the camera" if delta is not None and not g["motion_ok"] else ""
    return (f"motion vs reference: ours {g['ours']['motion_pct']}% vs {g['ref']['motion_pct']}% ({gap}){advice};"
            f"  camera moves {g['ours']['camera_moves']} vs {g['ref']['camera_moves']}; cuts {g['ours']['cuts']} vs {g['ref']['cuts']}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("workspace"); ap.add_argument("--take")
    ap.add_argument("--ledger-root", type=Path, help="directory for both evidence ledgers (default: workspace/review/ledger)")
    ap.add_argument("--ref", help="reference video to compare motion with (lesson: our frames are 2-7x stiller than references)")
    ap.add_argument("--window", nargs=2, type=float, metavar=("T0", "T1"), help="reference window, one shot")
    ap.add_argument("--shot", help="compare this shot in the take instead of the full take")
    a = ap.parse_args()
    if (a.window or a.shot) and not a.ref:
        ap.error("--window and --shot require --ref")
    if a.window and not 0 <= a.window[0] < a.window[1] < float("inf"):
        ap.error("--window must have a finite start and end with 0 <= start < end")
    result = review(a.workspace, a.take, ref=a.ref, window=a.window, shot_id=a.shot, ledger_root=a.ledger_root)
    if result.get("quality_gates", {}).get("status") == "blocked":
        for defect in result["quality_gates"]["findings"]:
            print(f"BLOCK {defect['rule']} {defect['shot'] or 'take'}: {defect['problem']}")
        sys.exit(1)
