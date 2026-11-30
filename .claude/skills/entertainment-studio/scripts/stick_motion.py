#!/usr/bin/env python3
"""Measure HOW stick figures move: the motion language of a stick-fight reference, comparable with our own takes.

Owner request (2026-11-29): learn the flow, motion and natural movement of the owner's stick reference (reference-ig-03).
We learn the qualities of the motion (timing, speed curves, arcs, lean, reach, how rarely anything stops), never the
choreography itself: no poses or moves are copied out of the reference.

  ~/.cache/venv-rea/bin/python stick_motion.py VIDEO --figs red,green [--start S --end S] [--out DIR]
  figure presets: red, green (reference-ig-03), navy, orange (our fighters); or hue ranges like 100-130

Per figure and frame it isolates the figure by colour, compensates the camera (phase correlation on the background with
the figures masked out), and measures the centroid, height, reach (farthest body pixel from the centroid, in body
heights), lean (principal axis), and whether the drawing changed. From these it reports, in body heights (bh) so small
and large figures compare:
  travel_bh_s     mean centroid speed (camera removed)        moving_share   frames whose centroid moves > 0.02 bh
  drawing_change  share of frames whose drawing changes        twos_share     changes that come every second frame
  reach_mean/p90  how far limbs extend from the body           lean_range     spread of the body's lean (deg, p10-p90)
  pose_change     mean mask change per frame (how much the pose itself changes, not just moves)
  actions         speed bursts: count per second, mean length (frames), ease (where half the move is done: ~.5
                  even, <.5 fast start / slow settle), arc (path bulge vs its chord: 0 straight, higher = curved)
  holds           runs of 3+ frames with no drawing change (count and longest)
"""
import argparse, json, math, sys
from pathlib import Path
import cv2
import numpy as np

PRESETS = {"red": [((0, 10), (120, 255), (110, 255)), ((170, 180), (120, 255), (110, 255))],
           "green": [((35, 90), (70, 255), (15, 150))],
           "navy": [((100, 125), (80, 255), (30, 160))],
           "orange": [((5, 22), (120, 255), (120, 255))]}


def mask_for(hsv, spec):
    m = np.zeros(hsv.shape[:2], bool)
    for (h0, h1), (s0, s1), (v0, v1) in spec:
        m |= (hsv[..., 0] >= h0) & (hsv[..., 0] <= h1) & (hsv[..., 1] >= s0) & (hsv[..., 1] <= s1) & (hsv[..., 2] >= v0) & (hsv[..., 2] <= v1)
    m = cv2.morphologyEx(m.astype(np.uint8), cv2.MORPH_OPEN, np.ones((2, 2), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(m)
    if n <= 1: return None
    # one figure only: the largest piece plus nearby pieces (a second figure of the same colour elsewhere is dropped)
    keep = np.zeros_like(m); areas = stats[1:, cv2.CC_STAT_AREA]; bi = 1 + int(areas.argmax()); big = areas.max()
    bx, by, bw, bh = stats[bi, :4]; bcx, bcy = bx + bw / 2, by + bh / 2; rad = 0.9 * max(bw, bh)
    for i in range(1, n):
        x0, y0, w0, h0, a0 = stats[i]; cx0, cy0 = x0 + w0 / 2, y0 + h0 / 2
        if a0 >= max(12, .08 * big) and math.hypot(cx0 - bcx, cy0 - bcy) < rad: keep[lab == i] = 1
    return keep.astype(bool)


def spec_from(name):
    if name in PRESETS: return PRESETS[name]
    h0, h1 = map(int, name.split("-")); return [((h0, h1), (80, 255), (30, 255))]


def measure(video, figs, start=0, end=None, scale_w=640):
    cap = cv2.VideoCapture(str(video)); fps = cap.get(cv2.CAP_PROP_FPS) or 30
    cap.set(cv2.CAP_PROP_POS_MSEC, start * 1000); rows, prev_g, prev_m, i = [], None, {}, 0
    while True:
        ok, f = cap.read()
        if not ok or (end and start + i / fps > end): break
        h, w = f.shape[:2]; k = scale_w / w; f = cv2.resize(f, (scale_w, int(h * k)), interpolation=cv2.INTER_AREA)
        hsv = cv2.cvtColor(f, cv2.COLOR_BGR2HSV); g = cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32)
        masks = {n: mask_for(hsv, spec_from(n)) for n in figs}
        allm = np.zeros(g.shape, bool)
        for m in masks.values():
            if m is not None: allm |= cv2.dilate(m.astype(np.uint8), np.ones((9, 9), np.uint8)).astype(bool)
        gb = g.copy(); gb[allm] = g[~allm].mean() if (~allm).any() else 0
        cam, resp = (0.0, 0.0), 1.0
        if prev_g is not None:
            (dx, dy), resp = cv2.phaseCorrelate(prev_g, gb); cam = (dx, dy)
        row = {"t": round(start + i / fps, 3), "cam": [round(cam[0], 2), round(cam[1], 2)], "cut": bool(prev_g is not None and resp < .05)}
        for n, m in masks.items():
            if m is None or m.sum() < 25: row[n] = None; continue
            ys, xs = np.nonzero(m); cx, cy = xs.mean(), ys.mean(); hgt = ys.max() - ys.min() + 1
            mu = cv2.moments(m.astype(np.uint8)); ang = 0.5 * math.degrees(math.atan2(2 * mu["mu11"], mu["mu20"] - mu["mu02"])) if mu["m00"] else 90
            ang = ang - 90 if ang > 0 else ang + 90   # lean from vertical: 0 = upright, +/- = tipped
            reach = float(np.sqrt((xs - cx) ** 2 + (ys - cy) ** 2).max())
            ch = None
            if n in prev_m and prev_m[n] is not None:
                # shift last frame's mask by the camera move first, so a pan alone does not count as a new drawing
                a = np.roll(np.roll(prev_m[n], int(round(cam[1])), axis=0), int(round(cam[0])), axis=1); b = m
                ch = float((a ^ b).sum() / max(1, (a | b).sum()))
            row[n] = {"cx": round(cx, 2), "cy": round(cy, 2), "h": int(hgt), "reach": round(reach, 2), "lean": round(ang, 1), "change": None if ch is None else round(ch, 3), "area": int(m.sum())}
        rows.append(row); prev_g, prev_m = gb, masks; i += 1
    return rows, fps


def summarize(rows, fps, fig):
    seq = [(r, r[fig]) for r in rows if r.get(fig)]
    if len(seq) < 8: return None
    bh = float(np.percentile([d["h"] for _, d in seq], 90))  # body height: a near-standing height
    sp, ch, reach, lean, path = [], [], [], [], []
    for (r0, d0), (r1, d1) in zip(seq, seq[1:]):
        if r1["cut"] or abs(r1["t"] - r0["t"]) > 1.5 / fps: sp.append(None); ch.append(None); continue
        vx = (d1["cx"] - d0["cx"]) - r1["cam"][0]; vy = (d1["cy"] - d0["cy"]) - r1["cam"][1]
        v = math.hypot(vx, vy) / bh
        if v > .6: sp.append(None); ch.append(None); continue   # no body moves .6 bh in a frame: an identity switch or a cut
        sp.append(v); ch.append(d1["change"])
    for _, d in seq: reach.append(d["reach"] / bh); lean.append(d["lean"])
    s = np.array([v for v in sp if v is not None]); c = np.array([v for v in ch if v is not None])
    changed = c > .04
    # twos: share of drawing changes whose previous frame did not change
    twos = float(np.mean([not changed[i - 1] for i in range(1, len(changed)) if changed[i]])) if changed.any() else 0.0
    runs, n = [], 0
    for v in list(changed) + [True]:
        if not v: n += 1
        elif n: runs.append(n); n = 0
    holds = [x for x in runs if x >= 3]
    # actions: bursts where speed exceeds the median by 50%, separated by slower frames
    acts, cur = [], []
    thr = max(.02, float(np.median(s)) * 1.5) if len(s) else .02
    spv = [v if v is not None else 0 for v in sp]
    for i, v in enumerate(spv):
        if v > thr: cur.append(i)
        elif cur:
            if len(cur) >= 2: acts.append(cur)
            cur = []
    ease, arcs, lens = [], [], []
    pts = [(d["cx"], d["cy"]) for _, d in seq]
    camx = np.cumsum([0] + [r["cam"][0] for r, _ in seq[1:]]); camy = np.cumsum([0] + [r["cam"][1] for r, _ in seq[1:]])
    world = [(p[0] - camx[i], p[1] - camy[i]) for i, p in enumerate(pts)]
    for a in acts:
        seg = spv[a[0]:a[-1] + 1]; tot = sum(seg)
        if tot <= 0: continue
        cum = np.cumsum(seg) / tot; ease.append(float(np.searchsorted(cum, .5)) / max(1, len(seg) - 1)); lens.append(len(seg))
        p0, p1 = np.array(world[a[0]]), np.array(world[a[-1] + 1 if a[-1] + 1 < len(world) else a[-1]]); chord = np.linalg.norm(p1 - p0)
        if chord > 1e-6:
            d = p1 - p0; dev = max(abs(d[0] * (world[j][1] - p0[1]) - d[1] * (world[j][0] - p0[0])) / chord for j in range(a[0], min(len(world), a[-1] + 2)))
            arcs.append(float(dev / chord))
    dur = len(seq) / fps
    return {"frames": len(seq), "body_px": round(bh, 1), "travel_bh_s": round(float(s.mean() * fps), 3) if len(s) else 0, "travel_median_bh_s": round(float(np.median(s) * fps), 3) if len(s) else 0,
            "moving_share": round(float((s > .02).mean()), 3) if len(s) else 0, "drawing_change": round(float(changed.mean()), 3) if len(c) else 0,
            "twos_share": round(twos, 3), "pose_change": round(float(c.mean()), 3) if len(c) else 0,
            "reach_mean": round(float(np.mean(reach)), 3), "reach_p90": round(float(np.percentile(reach, 90)), 3),
            "lean_range": round(float(np.percentile(lean, 90) - np.percentile(lean, 10)), 1),
            "actions_per_s": round(len(acts) / dur, 2), "action_frames": round(float(np.mean(lens)), 1) if lens else 0,
            "ease_half": round(float(np.median(ease)), 2) if ease else None, "arc": round(float(np.median(arcs)), 3) if arcs else None,
            "holds": len(holds), "longest_hold": max(holds) if holds else 0}


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("video"); ap.add_argument("--figs", default="red,green"); ap.add_argument("--start", type=float, default=0); ap.add_argument("--end", type=float)
    ap.add_argument("--out"); ap.add_argument("--rows", help="reuse the per-frame rows saved by an earlier --out run")
    a = ap.parse_args(argv); figs = a.figs.split(",")
    if a.rows: saved = json.loads(Path(a.rows).read_text()); rows, fps = saved["rows"], saved.get("fps", 30)
    else: rows, fps = measure(a.video, figs, a.start, a.end)
    res = {f: summarize(rows, fps, f) for f in figs}
    print(json.dumps(res, indent=1))
    if a.out:
        Path(a.out).mkdir(parents=True, exist_ok=True); (Path(a.out) / "stick_motion.json").write_text(json.dumps({"summary": res, "fps": fps, "rows": rows}))
    return 0


if __name__ == "__main__":
    sys.exit(main())
