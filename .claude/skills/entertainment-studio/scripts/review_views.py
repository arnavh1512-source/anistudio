"""Two review pictures for a take (studied from cinetic's join images and video-use's timeline view):

- joins(): every cut as a pair, the last frame of the outgoing shot beside the first frame of the incoming shot, with
  the mean picture change across the cut. Continuity breaks and jumpy cuts live exactly there, and mid-shot contact
  sheets never show them.
- timeline(): one picture of the whole take: a filmstrip (one frame a second), the waveform, the cut lines and every
  audio cue at its time, so audio-to-picture sync can be seen, not only read from numbers.
Both are measurements to look at; neither judges.
"""
import subprocess, wave
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


def _frame(video, t, path):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{max(0, t):.3f}", "-i", str(video), "-frames:v", "1", str(path)], check=True)
    return Image.open(path).convert("RGB")


def joins(video, take, out, tmp, fps=30):
    """Save joins.jpg; return [{"from", "to", "time_s", "change_pct"}]."""
    rows, tiles = [], []
    shots = take["shots"]
    for a, b in zip(shots, shots[1:]):
        cut = b["start"]
        last, first = _frame(video, cut - 1.5 / fps, Path(tmp) / "a.png"), _frame(video, cut + .5 / fps, Path(tmp) / "b.png")
        change = float(np.abs(np.asarray(last, np.int16) - np.asarray(first, np.int16)).mean() / 255 * 100)
        rows.append({"from": a["id"], "to": b["id"], "time_s": round(cut, 3), "change_pct": round(change, 1)})
        h = 480; w = round(last.width * h / last.height)
        tile = Image.new("RGB", (w * 2 + 12, h + 34), (40, 40, 44))   # dark frame: pairs read as pairs, not one strip
        tile.paste(last.resize((w, h)), (0, 34)); tile.paste(first.resize((w, h)), (w + 12, 34))
        dr = ImageDraw.Draw(tile); dr.text((6, 8), f"{a['id']} -> {b['id']}  at {cut:.2f}s  change {change:.1f}%", fill="white")
        for x0, label in ((4, f"OUT {a['id']}"), (w + 16, f"IN {b['id']}")):
            dr.rectangle([x0, 38, x0 + 62, 54], fill="black"); dr.text((x0 + 4, 40), label, fill="yellow")
        tiles.append(tile)
    if tiles:
        cols = 3; W = tiles[0].width + 16; H = tiles[0].height + 16
        sheet = Image.new("RGB", (W * cols, H * ((len(tiles) + cols - 1) // cols)), "white")
        for i, t in enumerate(tiles):
            sheet.paste(t, ((i % cols) * W + 8, (i // cols) * H + 8))
        sheet.save(Path(out) / "joins.jpg", quality=86)
    return rows


def _wave(video, tmp, rate=8000):
    p = Path(tmp) / "wave.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(video), "-ac", "1", "-ar", str(rate), str(p)], check=True)
    with wave.open(str(p)) as w:
        return np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768, rate


def timeline(video, take, cues, out, tmp, px_per_s=120):
    """Save timeline.png: filmstrip, waveform, cut lines and cue labels on one time axis."""
    dur = take["duration"]; W = int(dur * px_per_s) + 40; strip_h = 200; wave_h = 140
    img = Image.new("RGB", (W, strip_h + wave_h + 90), "white"); d = ImageDraw.Draw(img)
    x0 = 20
    for s in range(int(dur) + 1):
        f = _frame(video, min(s + .5, dur - .05), Path(tmp) / "s.png")
        w = round(f.width * strip_h / f.height); img.paste(f.resize((w, strip_h)), (x0 + int((s + .5) * px_per_s) - w // 2, 0))
    a, rate = _wave(video, tmp)
    mid = strip_h + wave_h // 2
    per = max(1, rate // px_per_s)
    for i in range(0, len(a) - per, per):
        x = x0 + i // per; v = float(np.abs(a[i:i + per]).max())
        d.line([(x, mid - v * wave_h / 2), (x, mid + v * wave_h / 2)], fill=(60, 90, 140))
    for s in take["shots"]:
        x = x0 + int(s["start"] * px_per_s); d.line([(x, 0), (x, strip_h + wave_h)], fill=(220, 40, 40), width=2)
        d.text((x + 3, strip_h + 4), s["id"], fill=(220, 40, 40))
    for i, (cid, t) in enumerate(cues):
        x = x0 + int(t * px_per_s); y = strip_h + wave_h + 8 + (i % 4) * 20
        d.line([(x, strip_h), (x, y)], fill=(30, 140, 60)); d.text((x + 2, y), cid, fill=(30, 140, 60))
    for s in range(int(dur) + 1):
        d.text((x0 + s * px_per_s, strip_h + wave_h + 74), f"{s}s", fill="gray")
    img.save(Path(out) / "timeline.png")
