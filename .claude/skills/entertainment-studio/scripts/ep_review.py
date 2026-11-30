#!/usr/bin/env python3
"""Measured review of a built take: loop seam, sound sync against the cue sheet, and a phone safe-zone sheet.

    python3 ep_review.py <workspace> [--take T-reel]

Writes review/auto-review.json and review/safezones.jpg. These are measurements, not a creative verdict: a person still
has to watch and listen.
"""
import argparse, json, os, subprocess, sys, tempfile, wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

SHARP_KINDS = {"boom", "bass", "thunk", "splat", "snap", "plop", "ting", "pop", "ding", "boing", "squelch", "crunch", "spring", "beep", "buzz", "knock", "chop", "crash"}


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


def match(expected, found, tol=0.05):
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


def seam(first, last, thresh=12):
    """Percent of pixels that differ between two greyscale frames (the loop's cut)."""
    a, b = (np.asarray(im.convert("L").resize((270, 480)), dtype=np.int16) for im in (first, last))
    return round(float((np.abs(a - b) > thresh).mean() * 100), 2)


def low_share(path, cutoff=150.0):
    """Percent of a sound's energy below cutoff Hz. Phone speakers reproduce little below ~150 Hz."""
    with wave.open(str(path)) as w:
        ch, sr = w.getnchannels(), w.getframerate()
        b = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(float)
    if ch > 1:
        b = b.reshape(-1, ch).mean(axis=1)
    f = np.fft.rfftfreq(len(b), 1 / sr); p = np.abs(np.fft.rfft(b)) ** 2
    return round(float(100 * p[f < cutoff].sum() / max(p.sum(), 1e-12)), 1)


def still_share(video, thresh=10, moved=0.05, step=1):
    """Percent of frame-to-frame steps where (almost) nothing in the picture changes. The 2026-11-27 reference moved on
    769 of 779 steps: even its holds keep something alive."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-vf", "scale=180:320,format=gray", "-f", "rawvideo", "-"],
                         check=True, capture_output=True).stdout
    v = np.frombuffer(raw, np.uint8).reshape(-1, 320, 180).astype(np.int16)
    d = (np.abs(v[step:] - v[:-step]) > thresh).mean(axis=(1, 2)) * 100   # step 2 for work animated on twos
    return round(float((d < moved).mean() * 100), 1) if len(d) else 0.0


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


def review(ws, take_id=None):
    ws = Path(ws).resolve()
    m = json.loads((ws / "workspace.json").read_text(encoding="utf-8"))
    take = next(t for t in m["takes"] if t["id"] == (take_id or m.get("selected", {}).get("take") or m["takes"][0]["id"]))
    video, dur = ws / take["file"], take["duration"]
    start = {r["id"]: r["start"] for r in take["shots"]}
    with tempfile.TemporaryDirectory() as td:
        td = Path(td)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-vn", "-ac", "1", "-ar", "16000", str(td / "a.wav")], check=True)
        with wave.open(str(td / "a.wav")) as w:
            a = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(float) / 32768
            found = onsets(a, w.getframerate())
        sharp = [(c["id"], start[c["shot"]] + c["t"]) for c in m["audio_cues"] if c["kind"] in SHARP_KINDS]
        sync = match(sharp, found)
        first, last = frame_at(video, 0, td / "f.png"), frame_at(video, dur - 1 / 30 - 0.001, td / "l.png")
        loop = seam(first, last)
        p95 = step_p95(video)
        # safe-zone sheet: the middle of every shot, with Instagram's caption band and button column shaded
        tiles = []
        for r in take["shots"]:
            im = frame_at(video, r["start"] + r["dur"] / 2, td / f"{r['id']}.png").resize((216, 384))
            ov = Image.new("RGBA", im.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
            d.rectangle([0, int(384 * .80), 216, 384], fill=(255, 0, 90, 70)); d.rectangle([int(216 * .86), int(384 * .45), 216, int(384 * .80)], fill=(255, 0, 90, 70))
            im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB"); ImageDraw.Draw(im).text((6, 6), r["id"], fill=(0, 0, 0))
            tiles.append(im)
        sheet = Image.new("RGB", (216 * len(tiles), 384), "white")
        for i, im in enumerate(tiles):
            sheet.paste(im, (i * 216, 0))
        (ws / "review").mkdir(exist_ok=True); sheet.save(ws / "review/safezones.jpg", quality=88)
    sys.path.insert(0, str(Path(__file__).resolve().parent)); import ep_build
    phone = {}
    for c in m["audio_cues"]:
        f = ep_build.cue_file(ws, c)
        phone.setdefault(f.name, low_share(f))
    phone_flags = sorted(k for k, v in phone.items() if v > 85)
    still = still_share(video, step=2 if m.get("twos") else 1)
    report = {"take": take["id"], "still_steps_pct": still, "phone_low_share_pct": phone, "phone_flags": phone_flags, "duration": dur, "loop": m.get("loop", False), "loop_seam_pct": loop,
              "loop_ok": loop_ok(loop, p95) if m.get("loop") else None, "frame_step_p95_pct": p95,
              "sync_ok": sum(r["ok"] for r in sync), "sync_total": len(sync), "sync": sync,
              "sync_events_ok": len({r["t"] for r in sync if r["ok"]}),
              "sync_events_total": len({r["t"] for r in sync}),
              "note": "Measured from the mix. A shared timestamp confirms timing of the combined event, not audibility of each cue."}
    (ws / "review/auto-review.json").write_text(json.dumps(report, indent=1) + "\n")
    print(f"{take['id']}: {dur}s  loop seam {loop}%{' (ok)' if report['loop_ok'] else '' if report['loop_ok'] is None else ' (CHECK)'}"
          f"  sync {report['sync_events_ok']}/{report['sync_events_total']} events within 50 ms"
          f"  still {still}%  -> review/auto-review.json, review/safezones.jpg")
    if still > 15:
        print(f"  frozen: {still}% of frame steps have nothing moving (references 1-8%); give every held pose a breath and every hold some life")
    for k in phone_flags:
        print(f"  phone: {k} has {phone[k]}% of its energy below 150 Hz: near-silent on phone speakers")
    for r in sync:
        if not r["ok"]:
            print(f"  check {r['cue']} at {r['t']}s: no separate onset matched within 50 ms")
    return report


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


def shot_scale(ws):
    """Run the frame-fill check (shot_scale.mjs); returns (ok, lines)."""
    r = subprocess.run(["node", str(Path(__file__).resolve().parent / "shot_scale.mjs"), str(ws)], capture_output=True, text=True)
    lines = [l for l in r.stdout.splitlines() if l.strip()]
    return r.returncode == 0, lines


def motion_line(g):
    delta = g["gap"]["motion_pct"]
    gap = "no relative gap: reference has zero measured motion" if delta is None else f"{delta:+.0%}"
    advice = "  BELOW: frame closer, add motion inside the picture or motivate the camera" if delta is not None and not g["motion_ok"] else ""
    return (f"motion vs reference: ours {g['ours']['motion_pct']}% vs {g['ref']['motion_pct']}% ({gap}){advice};"
            f"  camera moves {g['ours']['camera_moves']} vs {g['ref']['camera_moves']}; cuts {g['ours']['cuts']} vs {g['ref']['cuts']}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("workspace"); ap.add_argument("--take")
    ap.add_argument("--ref", help="reference video to compare motion with (lesson: our frames are 2-7x stiller than references)")
    ap.add_argument("--window", nargs=2, type=float, metavar=("T0", "T1"), help="reference window, one shot")
    a = ap.parse_args()
    report = review(a.workspace, a.take); ws = Path(a.workspace)
    ok, lines = shot_scale(ws)
    if any("subject" in l for l in lines):
        print("frame fill (shot_scale.mjs):"); [print("  " + l) for l in lines if "not checked" not in l]
        report["shot_scale_ok"] = ok; report["shot_scale"] = lines
    if a.ref:
        video = ws / next(t for t in json.loads((ws / "workspace.json").read_text(encoding="utf-8"))["takes"] if t["id"] == report["take"])["file"]
        g = motion_gap(motion_summary(video, ws / "review/motion_take"), motion_summary(a.ref, ws / "review/motion_ref", *(a.window or (None, None))))
        report["motion_vs_ref"] = g
        print(motion_line(g))
    (ws / "review/auto-review.json").write_text(json.dumps(report, indent=1) + "\n")
