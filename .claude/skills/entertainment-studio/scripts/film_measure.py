"""Film measures from the repo study (2026-12-03): Finish-tier evidence, reported and never blocking.

- still_runs(): cinetic's stillness limits. More than 15 fully still frames in a row (except in the last 1.5 s, where an
  end card may settle) or more than 15 % still frames overall reads as a slideshow; well-made films sit near 7 %.
  Declared holds are excluded: they are a choice already on the record.
- breath_gaps(): designed silences (lemo-opuscar, cinetic). A breath is the sound dropping 10 dB or more below the 0.4 s
  before it for 6 frames or longer. Two breaths before the main hit make the first sound after them land.
- low_end_db(): energy at 20-120 Hz against 120 Hz-8 kHz. Above -3 dB the mix is bass-heavy (lemo: keep it near -3 dB).
"""
import subprocess

import numpy as np

FPS = 30


def still_runs(steps, fps=FPS, limit=15, tail_s=1.5, allowed=None):
    """steps: bool per frame step (True = still). Returns {"pct", "runs": [{"start_s", "frames"}], "flags": [...]}"""
    steps = np.asarray(steps, bool) & ~(np.asarray(allowed, bool) if allowed is not None else False)
    end = len(steps) - round(tail_s * fps)
    runs, i = [], 0
    while i < len(steps):
        if not steps[i]:
            i += 1; continue
        j = i
        while j < len(steps) and steps[j]:
            j += 1
        if j - i > limit and i < end:
            runs.append({"start_s": round(i / fps, 2), "frames": j - i})
        i = j
    pct = round(float(steps.mean() * 100), 1) if len(steps) else 0.0
    flags = [f"{r['frames']} still frames from {r['start_s']} s (limit {limit}): give the hold an idle" for r in runs]
    if pct > 15:
        flags.append(f"{pct} % of frame steps are still (limit 15 %, good films about 7 %)")
    return {"pct": pct, "runs": runs, "flags": flags}


def decode_audio(video, sr=16000):
    r = subprocess.run(["ffmpeg", "-v", "error", "-i", str(video), "-map", "0:a:0?", "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"],
                       check=False, capture_output=True)
    raw = r.stdout or b"\0\0" * sr   # a silent take: one second of zeros, so the measures still run (and flag no breaths)
    return np.frombuffer(raw, "<i2").astype(np.float32) / 32768, sr


def breath_gaps(a, sr, fps=FPS, drop_db=10, min_frames=6, before_s=0.4, hit_s=None):
    """Runs of frames whose level sits drop_db or more under the mean of the before_s seconds before the run starts."""
    hop = sr // fps
    n = len(a) // hop
    db = 10 * np.log10(np.array([np.mean(a[k * hop:(k + 1) * hop] ** 2) for k in range(n)]) + 1e-10)
    back = round(before_s * fps)
    gaps, i = [], back
    while i < n:
        ref = 10 * np.log10(np.mean(10 ** (db[i - back:i] / 10)) + 1e-10)
        if ref < -50 or db[i] > ref - drop_db:   # nothing to drop from, or no drop
            i += 1; continue
        j = i
        while j < n and db[j] <= ref - drop_db:
            j += 1
        if j - i >= min_frames:
            gaps.append({"start_s": round(i / fps, 2), "frames": j - i, "drop_db": round(float(ref - db[i:j].mean()), 1)})
        i = j
    before = [g for g in gaps if hit_s is None or g["start_s"] < hit_s]
    where = "before the main hit" if hit_s is not None else "in the film"
    flags = [] if len(before) >= 2 else [f"{len(before)} breath gap(s) {where} (want 2): drop the sound 10 dB or more for "
                                         f"6-18 frames before the turn or the hit, so the next sound lands"]
    return {"gaps": gaps, "hit_s": hit_s, "flags": flags}


def low_end_db(a, sr):
    f = np.fft.rfftfreq(len(a), 1 / sr); p = np.abs(np.fft.rfft(a)) ** 2
    lo, rest = p[(f >= 20) & (f < 120)].sum(), p[(f >= 120) & (f < 8000)].sum()
    v = round(float(10 * np.log10((lo + 1e-12) / (rest + 1e-12))), 1)
    return {"low_vs_rest_db": v, "flags": [f"20-120 Hz sits {v} dB against the rest (keep it near -3 dB or below): bass-heavy"] if v > -3 else []}


def measure(video, steps, hit_s=None, allowed=None):
    a, sr = decode_audio(video)
    out = {"stillness": still_runs(steps, allowed=allowed), "breaths": breath_gaps(a, sr, hit_s=hit_s), "low_end": low_end_db(a, sr)}
    out["flags"] = out["stillness"]["flags"] + out["breaths"]["flags"] + out["low_end"]["flags"]
    return out
