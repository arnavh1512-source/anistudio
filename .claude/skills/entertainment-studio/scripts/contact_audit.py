#!/usr/bin/env python3
"""Contact and penetration audit: the scene's own geometric promises, checked on every sampled frame of every shot.

    python3 contact_audit.py <workspace> [--step 0.0667]

Studied from Anatomy's verification (nothing passes through anything, every end sits on a mount): in A07's first take,
four of six defects found by eye were contact failures (an arm through the head, a held jar on the chest, a jar floating
off the hand, a jar landing on the body). A scene opts in by defining, in scene coordinates,

    window.AUDIT = t => [
      {kind: 'attach', what: 'jar in the right hand', a: [x, y], b: [x, y], max: 40},          // a must stay within max px of b
      {kind: 'clear',  what: 'right arm clear of the head', seg: [[x1, y1], [x2, y2]], circle: [cx, cy, r]},   // segment misses circle
      {kind: 'floor',  what: 'feet on or above the floor', y: 830, floor: 820, max: 4},          // y may not sink below floor + max
      {kind: 'safe',   what: 'face and hands in the phone-safe band', pts: [[x, y], ...], top: .12, bottom: .80},
    ]

'safe' is measured on screen: the runner maps the points through the shot camera. Platform UI covers the top 12 % and
the bottom 20 % of a vertical Reel (studied from cinetic), so the action that tells the story stays between them.

Return only the checks that apply at time t (scene seconds). Each failure becomes a blocking `contact` finding with shot,
take time, the measured value and the limit. Pages without window.AUDIT are skipped.
"""
import argparse, json, math, subprocess, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
import ep_build as E  # noqa: E402

RUNNER = HERE / "contact_audit.mjs"


def seg_circle_gap(p, q, c, r):
    """Distance from the segment pq to the circle's edge (negative = the segment enters the circle)."""
    (x1, y1), (x2, y2), (cx, cy) = p[:2], q[:2], c[:2]   # joints may carry depth as a third value
    dx, dy = x2 - x1, y2 - y1
    L2 = dx * dx + dy * dy
    u = 0.0 if L2 == 0 else max(0.0, min(1.0, ((cx - x1) * dx + (cy - y1) * dy) / L2))
    return math.hypot(x1 + u * dx - cx, y1 + u * dy - cy) - r


def evaluate(check):
    """(ok, measured, limit) for one declared check."""
    k = check.get("kind")
    if k == "attach":
        d = math.dist(check["a"][:2], check["b"][:2])
        return d <= check["max"], round(d, 1), check["max"]
    if k == "clear":
        g = seg_circle_gap(*check["seg"], check["circle"][:2], check["circle"][2])
        return g >= 0, round(g, 1), 0
    if k == "floor":
        sink = check["y"] - check["floor"]
        return sink <= check.get("max", 3), round(sink, 1), check.get("max", 3)
    if k == "safe":   # screen fractions from the runner; measured: how far outside the band the worst point sits, in % of height
        top, bottom = check.get("top", .12), check.get("bottom", .80)
        out = max(max(top - y, y - bottom) for _, y in check["screen"])
        return out <= 0, round(out * 100, 1), 0
    raise ValueError(f"unknown audit kind {k!r}")


def audit(ws, m=None, take=None, step=1 / 15):
    """Findings for every shot whose page defines window.AUDIT. take: the built take (for take-relative times)."""
    ws = Path(ws).resolve(); m = m or E.load(ws)
    starts = {r["id"]: r["start"] for r in take["shots"]} if take else {}
    findings, checked = [], 0
    for shot in m["shots"]:
        page = E.shot_page(ws, m, shot, E.render_key(ws, m, shot))
        if "window.AUDIT" not in (ws / f"scenes/{shot['scene']}.js").read_text():
            continue
        r = subprocess.run(["node", str(RUNNER), str(page.resolve()), "0", str(shot["dur"] - 1 / 30), str(step)], capture_output=True, text=True, check=True)
        data = json.loads(r.stdout.strip().splitlines()[-1])
        if data["errors"]:
            findings.append({"rule": "contact", "shot": shot["id"], "time_s": starts.get(shot["id"]), "problem": f"page error during audit: {data['errors'][0]}",
                             "likely_cause": "scene AUDIT threw", "fix": "Fix the scene's AUDIT function", "improved": None})
            continue
        seen = set()
        for s in data["samples"]:
            for c in s["checks"]:
                checked += 1
                ok, val, lim = evaluate(c)
                if ok or c["what"] in seen:
                    continue
                seen.add(c["what"])   # first failing frame per promise per shot
                findings.append({"rule": "contact", "shot": shot["id"], "time_s": round(starts.get(shot["id"], 0) + s["t"], 3),
                                 "problem": (f"{c['what']}: {val} % of the frame height outside the safe band" if c["kind"] == "safe"
                                             else f"{c['what']}: measured {val} px against a limit of {lim} px") + f" (scene t {s['scene_t']:.2f} s)",
                                 **({"likely_cause": "the camera frames the action under the platform's caption or header area",
                                     "fix": "reframe the shot (camera centre or zoom) so the action sits between 12 % and 80 % of the height"}
                                    if c["kind"] == "safe" else
                                    {"likely_cause": "a prop or limb is placed without regard to the body it touches",
                                     "fix": "attach the prop to the measured joint, or move the limb target clear of the body"}), "improved": None})
    return findings, checked


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("workspace"); ap.add_argument("--step", type=float, default=1 / 15)
    a = ap.parse_args(); f, n = audit(a.workspace, step=a.step)
    print(json.dumps({"checks": n, "failures": f}, indent=1))
