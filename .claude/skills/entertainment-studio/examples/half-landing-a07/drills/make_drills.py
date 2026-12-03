#!/usr/bin/env python3
"""Drill workspace for A07 "Bass Drop" (script r3): the new moves, practised before the episode (owner rule: learn before
producing). Same rig, look and assets as A07; one shot per move.

    python3 make_drills.py <ws> [--mocap studio-output/mocap/cmu] [--moves groove,freeze,...]

The groove uses CMU 15_04 from 113 s (dance: the Twist, the Cabbage Patch), re-timed so each hip dip lands on a 100 BPM thud (one beat = 18 frames at
30 fps). Motion credit: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu).
"""
import argparse, json, shutil, statistics, sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
EP = HERE.parent
sys.path.insert(0, str(EP.parents[1] / "scripts"))
from ep_build import save, sha  # noqa: E402

NAMES = ["hip", "chest", "neck", "head", "shR", "elR", "haR", "shL", "elL", "haL", "hipR", "knR", "anR", "toR", "hipL", "knL", "anL", "toL"]
BEAT, T_FULL, T_END = 0.6, 3.6, 8.4
ASSETS = [("HL-CHAR-DEV", "character"), ("HL-WARD-DEV-APRON", "wardrobe"), ("HL-WARD-DEV-SHOES", "wardrobe"), ("HL-LOC-KITCHEN", "location")]
MOVES = {"groove": 8.4, "freeze": 4.0, "getup": 3.0, "goalie": 3.0, "lookwall": 3.0, "bow": 3.0}
# groove attempt 4: a pose test (keys only, held) and the full groove with the extreme on the thud and 4 frames before it
VARIANTS = {"groove": [("groove pose test", {"move": "groove", "poses": True, "lead": 4}), ("groove, extreme on the thud", {"move": "groove", "lead": 0}),
                       ("groove, extreme 4 frames before the thud", {"move": "groove", "lead": 4})]}


def load(mocap, subj):
    frames = json.loads((mocap / f"{subj}.json").read_text())["frames"]
    scale = 0.95 / statistics.median(f["j"]["hip"][1] for f in frames[:30])
    toe0 = statistics.median(min(f["j"]["toL"][1], f["j"]["toR"][1], f["j"]["anL"][1], f["j"]["anR"][1]) for f in frames[:30])
    return np.array([[[(v - (toe0 if k == 1 else 0)) * scale for k, v in enumerate(f["j"][n])] for n in NAMES] for f in frames])


def clip_js(name, arr, t0, src):
    rows = [[round(float(v), 4) for v in fr.reshape(-1)] for fr in arr]
    return f'"{name}":{{"fps":30,"t0":{t0},"src":"{src}","names":{json.dumps(NAMES)},"frames":{json.dumps(rows, separators=(",", ":"))}}}'


def beat_locked(arr, start_s=113.0, stride=2):
    """Re-time a dance so its hip dips land on the beat grid from T_FULL to T_END. Returns frames on a 30 fps grid.
    stride 2: every second dip lands on a thud (15_04 bounces every ~0.37 s; two dips ~0.74 s -> 0.6 s, about 1.2x)."""
    hy = arr[:, 0, 1]; sm = np.convolve(hy, np.ones(5) / 5, mode="same")
    mins = [i for i in range(4, len(sm) - 4) if sm[i] == sm[i - 4:i + 5].min() and i / 30 >= start_s]
    mins = [m for k, m in enumerate(mins) if k == 0 or m - mins[k - 1] >= 7][::stride]
    beats = np.arange(T_FULL, T_END + 1e-6, BEAT)
    if len(mins) < len(beats):
        raise SystemExit(f"only {len(mins)} hip dips for {len(beats)} beats")
    src_t = np.array(mins[:len(beats)]) / 30
    out_t = np.arange(round(T_FULL * 30), round(T_END * 30) + 1) / 30
    ct = np.interp(out_t, beats, src_t)   # clip time for each output frame; dip k lands on beat k
    i = np.clip(ct * 30, 0, len(arr) - 1.001); lo = np.floor(i).astype(int); k = (i - lo)[:, None, None]
    return arr[lo] * (1 - k) + arr[lo + 1] * k, src_t


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("ws"); ap.add_argument("--mocap", default="studio-output/mocap/cmu")
    ap.add_argument("--moves", default="groove")
    o = ap.parse_args(); ws = Path(o.ws); mocap = Path(o.mocap)
    for d in ("assets", "scenes", "script", "sound"):
        (ws / d).mkdir(parents=True, exist_ok=True)
    assets = []
    for aid, kind in ASSETS:
        src = EP / "assets" / f"{aid}.v1.json"; dst = ws / "assets" / src.name; shutil.copyfile(src, dst)
        assets.append({"id": aid, "kind": kind, "name": json.loads(src.read_text())["name"], "versions": [{"v": 1, "file": f"assets/{src.name}", "sha256": sha(dst)}]})
    stand = load(mocap, "86_01")[int(14.6 * 30):int(21.2 * 30) + 1]
    groove, dips = beat_locked(load(mocap, "15_04"))
    clips = ",\n".join([clip_js("stand", stand, 14.6, "CMU 86_01"), clip_js("groove", groove, T_FULL, "CMU 15_04 (dance: the Twist, the Cabbage Patch), re-timed to 100 BPM")])
    (ws / "scenes/_common.js").write_text("// motion windows embedded by make_drills.py (CMU Graphics Lab Motion Capture Database)\n"
                                          f"const CLIPS={{\n{clips}\n}};\n" + (EP / "common.js").read_text())
    shutil.copyfile(HERE / "drills.js", ws / "scenes/drills.js")
    shutil.copyfile(EP / "script/a07.r3.md", ws / "script/a07.r3.md")
    moves = [m for m in o.moves.split(",") if m]
    uses = [{"asset": a, "v": 1} for a, _ in ASSETS]
    plan = [(lab, a, m) for m in moves for lab, a in VARIANTS.get(m, [(m, {"move": m})])]
    shots = [{"id": f"D{i + 1:02d}", "scene": "drills", "dur": MOVES[m], "framing": f"drill: {lab}", "args": a, "uses": uses, "lines": []} for i, (lab, a, m) in enumerate(plan)]
    old = json.loads((ws / "workspace.json").read_text()) if (ws / "workspace.json").exists() else {}
    m = {"profile": "entertainment-ip", "series": "Half Landing", "series_slug": "half-landing", "episode": "A07-drills", "title": "Bass Drop drills",
         "format": "vertical", "overlay_tag": False, "loop": False,
         "script": {"path": "script/a07.r3.md", "revision": "r3", "sha256": sha(ws / "script/a07.r3.md")},
         "assets": assets, "shots": shots, "variants": [{"id": "drill", "overrides": {}}], "audio_cues": [], "takes": old.get("takes", [])}
    save(ws, m)
    print(json.dumps({"moves": moves, "groove_dips_clip_s": [round(float(x), 2) for x in dips]}))


if __name__ == "__main__":
    main()
