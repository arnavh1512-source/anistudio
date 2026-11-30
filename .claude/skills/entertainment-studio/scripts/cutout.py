#!/usr/bin/env python3
"""Cut a subject out of a photo shot on a plain background (studio insect photos, museum plates, scans).

    python3 cutout.py <photo> <out.png> [--tol 28] [--ramp 22] [--pad 12] [--keep-shadow] [--source "credit text"]

The real-image route for the dossier / paper styles (owner, 2026-11-30: "I want that level of realism, not our own
animated"): the subject is a real public-domain or CC0 image, our engine does the motion. How it works:
- drops a dark caption bar at the bottom, if the photo has one (Insects Unlocked photos carry one)
- background colour = median of the border pixels
- background = pixels close to that colour AND connected to the border (flood fill), so pale parts inside the subject
  survive; alpha ramps from --tol to --tol+--ramp (soft edges, thin antennae keep their fade)
- removes the background colour from the edge pixels (no white fringe), crops to the subject plus --pad
A soft contact shadow is dropped unless --keep-shadow; --drop-holes also clears shadow enclosed by legs (our engine draws its own with dsShadow).
--halftone CELL bakes the printed dot screen of reference-ig-11 into the cutout (dots on a lighter base, 45 degrees).
--js DIR also writes DIR/img_<name>.js holding the cutout as a data URL: put it in the workspace's scenes/sprites/ so
pages load it without a file request (the browser blocks reading pixels from local files, which dsPrint needs).
Writes <out.png> and <out.json> (size, source credit). Never use an image whose licence you have not checked.
"""
import argparse, base64, json
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image


def drop_caption(a):
    """Remove a dark caption band at the bottom (rows much darker than the background)."""
    lum = a[..., :3].mean(2)
    bg = np.median(lum[:20])
    h = a.shape[0]
    y = h
    while y > h * .6 and lum[y - 1].mean() < bg * .45:
        y -= 1
    return a[:y] if y < h else a


def cutout(a, tol=28.0, ramp=22.0, keep_shadow=False, drop_holes=False):
    a = a[..., :3].astype(np.float32)
    h, w = a.shape[:2]
    border = np.concatenate([a[0], a[-1], a[:, 0], a[:, -1]])
    bg = np.median(border, 0)
    dist = np.sqrt(((a - bg) ** 2).sum(2))
    if not keep_shadow:  # a grey shadow differs from the background mostly in brightness, not hue
        lum = a.mean(2) - bg.mean()
        chroma = np.sqrt((((a - a.mean(2, keepdims=True)) - (bg - bg.mean())) ** 2).sum(2))
        dist = np.where((lum < 0) & (chroma < 24), np.minimum(dist, -lum * .35 + chroma), dist)
    near = dist < tol + ramp
    seen = np.zeros((h, w), bool)
    q = deque()
    for y in range(h):
        for xx in (0, w - 1):
            if near[y, xx] and not seen[y, xx]:
                seen[y, xx] = True; q.append((y, xx))
    for xx in range(w):
        for y in (0, h - 1):
            if near[y, xx] and not seen[y, xx]:
                seen[y, xx] = True; q.append((y, xx))
    while q:
        y, xx = q.popleft()
        for ny, nx in ((y + 1, xx), (y - 1, xx), (y, xx + 1), (y, xx - 1)):
            if 0 <= ny < h and 0 <= nx < w and near[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True; q.append((ny, nx))
    alpha = np.ones((h, w), np.float32)
    alpha[seen] = np.clip((dist[seen] - tol) / ramp, 0, 1)
    if drop_holes and not keep_shadow:  # shadow trapped between legs is not connected to the border: drop pale, colourless pixels too
        trapped = ~seen & near & (chroma < 24) & (lum > -80)
        alpha[trapped] = np.clip((dist[trapped] - tol - 14) / ramp, 0, 1)
    # unmix the background from soft edge pixels: c = (c - bg * (1 - a)) / a
    k = alpha[..., None]
    rgb = np.where(k > .02, (a - bg * (1 - k)) / np.maximum(k, .02), 0)
    return np.dstack([np.clip(rgb, 0, 255), alpha * 255]).astype(np.uint8)


def halftone(rgba, cell=7.0, mix=.6, lift=.38):
    """The dossier print look: dark dots (size from darkness) on a lifted base, on a 45-degree screen; alpha untouched."""
    a = rgba[..., :3].astype(np.float32)
    h, w = a.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    gx, gy = (xx + yy) * .7071, (yy - xx) * .7071
    fx, fy = gx / cell - np.floor(gx / cell) - .5, gy / cell - np.floor(gy / cell) - .5
    lum = (a[..., 0] * .3 + a[..., 1] * .59 + a[..., 2] * .11) / 255
    dot = np.hypot(fx, fy) < np.sqrt(np.clip(1 - lum, 0, 1)) * .62
    light = a + (np.array([255, 235, 200], np.float32) - a) * lift * .6
    dark = a * np.array([.55, .55, .5], np.float32)
    ht = np.where(dot[..., None], dark, light)
    out = rgba.copy()
    out[..., :3] = np.clip(a * (1 - mix) + ht * mix, 0, 255).astype(np.uint8)
    return out


def crop(rgba, pad):
    ys, xs = np.where(rgba[..., 3] > 8)
    if not len(ys):
        raise SystemExit("nothing left after removing the background: lower --tol")
    y0, y1 = max(0, ys.min() - pad), min(rgba.shape[0], ys.max() + pad + 1)
    x0, x1 = max(0, xs.min() - pad), min(rgba.shape[1], xs.max() + pad + 1)
    return rgba[y0:y1, x0:x1]


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("photo"); ap.add_argument("out")
    ap.add_argument("--tol", type=float, default=28); ap.add_argument("--ramp", type=float, default=22)
    ap.add_argument("--pad", type=int, default=12); ap.add_argument("--keep-shadow", action="store_true")
    ap.add_argument("--source", default="", help="credit and licence of the photo, stored next to the cutout")
    ap.add_argument("--drop-holes", action="store_true", help="also clear enclosed pale grey areas (shadow between legs); can eat pale grey parts of the subject, so check the result")
    ap.add_argument("--halftone", type=float, default=0, help="bake a print dot screen with this cell size (px)")
    ap.add_argument("--max", type=int, default=0, help="scale down so the longest side is at most this (px)")
    ap.add_argument("--js", default="", help="also write <dir>/img_<name>.js with the cutout as a data URL")
    o = ap.parse_args()
    a = drop_caption(np.asarray(Image.open(o.photo).convert("RGB")))
    out = crop(cutout(a, o.tol, o.ramp, o.keep_shadow, o.drop_holes), o.pad)
    im = Image.fromarray(out, "RGBA")
    if o.max and max(im.size) > o.max:
        k = o.max / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); out = np.asarray(im)
    if o.halftone:
        out = halftone(out, o.halftone); im = Image.fromarray(out, "RGBA")
    im.save(o.out, optimize=True)
    if o.js:
        name = Path(o.out).name
        data = base64.b64encode(Path(o.out).read_bytes()).decode()
        Path(o.js).mkdir(parents=True, exist_ok=True)
        (Path(o.js) / f"img_{Path(o.out).stem}.js").write_text(f'(window.DS_IMGDATA = window.DS_IMGDATA || {{}})["{name}"] = "data:image/png;base64,{data}";\n')
    meta = {"from": Path(o.photo).name, "size": [out.shape[1], out.shape[0]], "source": o.source}
    Path(o.out).with_suffix(".json").write_text(json.dumps(meta, indent=1))
    print(json.dumps(meta))


if __name__ == "__main__":
    main()
