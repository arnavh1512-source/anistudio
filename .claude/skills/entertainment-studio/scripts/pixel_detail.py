#!/usr/bin/env python3
"""How detailed is a pixel-art frame? Measured on the art grid, so it compares our renders with the owner's pixel references.

Owner rule (2026-11-29): the pixel style must stay detailed whatever the topic is. Plain frames (big single-colour areas,
few colours) are the failure this catches before anyone watches.

  pixel_detail.py VIDEO [--art 3] [--every 1.0] [--ref REFVIDEO --ref-art 3]

Per sampled frame it downsamples by the art-pixel size (nearest), then reports:
  colours  distinct colours (after merging near-identical ones, 4-bit per channel), covering 95% of art pixels
  flat     share of 6x6 art-pixel blocks that are one single colour (flat fill; the references keep this low)
  edges    share of art pixels whose colour differs from the right or lower neighbour (texture and detail)
  purity   share of art-pixel cells whose screen pixels are all one colour (within video-compression tolerance), at the
           best grid phase: 1.0 = clean pixel art; grain, blur, smoothing, smooth text or uneven zoom pull it down. The owner
           wants output "pixelated nicely": our renders must reach 0.95 (tolerance 12). References are compressed video, so
           their purity is printed as context only.
With --ref it measures the reference the same way and fails (exit 1) when our median has fewer than 24 colours, edges below
70% of the reference's, a flat share more than 15 points above the reference's, or purity below 0.95. The near-black interface band and
letterboxes count like any other area, so compare like with like (both inside shots, or both outside shots).
"""
import argparse, json, subprocess, sys
import numpy as np


def frames(video, every):
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", video]).decode())
    w, h = map(int, subprocess.check_output(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", video]).decode().split(",")[:2])
    t = every / 2
    while t < dur:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", video, "-frames:v", "1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
        if len(raw) == w * h * 3:
            yield t, np.frombuffer(raw, np.uint8).reshape(h, w, 3)
        t += every


def purity(img, art, tol=12):
    """Best-phase share of art cells that are flat inside (max channel range <= tol, generous for H.264 ringing)."""
    best = 0.0
    for oy in range(art):
        for ox in range(art):
            a = img[oy:, ox:].astype(np.int16); H = a.shape[0] // art * art; W = a.shape[1] // art * art
            c = a[:H, :W].reshape(H // art, art, W // art, art, 3)
            rng = (c.max(axis=(1, 3)) - c.min(axis=(1, 3))).max(-1)
            best = max(best, float((rng <= tol).mean()))
    return round(best, 3)


def measure(img, art):
    a = img[art // 2::art, art // 2::art].astype(np.int32) >> 4          # nearest sample per art pixel, 4-bit channels
    code = (a[..., 0] << 8) | (a[..., 1] << 4) | a[..., 2]
    vals, counts = np.unique(code, return_counts=True)
    order = np.sort(counts)[::-1]; colours = int(np.searchsorted(np.cumsum(order), .95 * code.size) + 1)
    H, W = code.shape; b = 6; flat = tot = 0
    for y in range(0, H - b + 1, b):
        for x in range(0, W - b + 1, b):
            blk = code[y:y + b, x:x + b]; tot += 1; flat += int((blk == blk[0, 0]).all())
    edges = float(((code[:, 1:] != code[:, :-1])[:-1] | (code[1:, :] != code[:-1, :])[:, :-1]).mean())
    return {"colours": colours, "flat": round(flat / max(1, tot), 3), "edges": round(edges, 3), "purity": purity(img, art)}


def summary(video, art, every):
    rows = [dict(t=round(t, 2), **measure(f, art)) for t, f in frames(video, every)]
    med = {k: float(np.median([r[k] for r in rows])) for k in ("colours", "flat", "edges", "purity")} if rows else {}
    return rows, med


def verdict(ours, ref):
    bad = []
    # references are compressed video: their colour count is inflated by in-between shades, so ours has an absolute floor
    if ours["colours"] < 24: bad.append(f"colours {ours['colours']:.0f} < 24 (clean pixel art uses about 24-64; ramps too short)")
    if ours["edges"] < .7 * ref["edges"]: bad.append(f"edges {ours['edges']:.3f} < 70% of reference {ref['edges']:.3f}")
    if ours["flat"] > ref["flat"] + .15: bad.append(f"flat {ours['flat']:.2f} > reference {ref['flat']:.2f} + 0.15")
    if ours.get("purity", 1) < .95: bad.append(f"purity {ours['purity']:.2f} < 0.95: pixels are not clean (grain, blur, smooth overlays or uneven zoom)")
    return bad


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("video"); ap.add_argument("--art", type=int, default=4, help="screen px per art pixel in VIDEO (ours: 4 at 1080x1920)")
    ap.add_argument("--every", type=float, default=1.0); ap.add_argument("--ref"); ap.add_argument("--ref-art", type=int, default=3)
    a = ap.parse_args(argv)
    rows, med = summary(a.video, a.art, a.every)
    for r in rows: print(f"{r['t']:6.2f}s  colours {r['colours']:3d}  flat {r['flat']:.2f}  edges {r['edges']:.3f}  purity {r['purity']:.2f}")
    print("median", json.dumps(med))
    if not a.ref and med and med["purity"] < .95:
        print(f"PIXELS NOT CLEAN: purity {med['purity']:.2f} < 0.95"); return 1
    if a.ref:
        _, rmed = summary(a.ref, a.ref_art, a.every); print("reference median", json.dumps(rmed))
        bad = verdict(med, rmed)
        print("DETAIL OK" if not bad else "DETAIL TOO LOW: " + "; ".join(bad))
        return 1 if bad else 0
    return 0


if __name__ == "__main__":
    sys.exit(main())
