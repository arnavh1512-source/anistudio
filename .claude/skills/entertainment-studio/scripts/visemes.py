#!/usr/bin/env python3
"""Mouth shapes (visemes) for lip sync from word timings, one shape per frame.

    python3 visemes.py words.json out.json [--fps 30] [--lead 0.06]

words.json: [[start_s, end_s, "word"], ...] from faster-whisper, or tighter from WhisperX's wav2vec2 alignment
(installed 2026-12-03 in ~/.cache/venv-whisperx; see references/runtime-registry.md). Each word's letters are mapped to a small
shape set by rule (no pronunciation dictionary): closed (M B P), lip-teeth (F V), round (O U W), wide (E I Y),
open (A), and mid for the rest; the shapes are spread across the word and lead the sound by --lead seconds, because
the mouth forms before the sound is heard. Between words the mouth rests. A shortcut: letters are not phonemes
("though" is mis-shaped); upgrade to a phoneme aligner for dialogue-heavy close-ups.
Output: {"fps", "frames": [shape, ...], "open": [0..1, ...]}: the shape names and an openness value per frame.
"""
import argparse, json
from pathlib import Path

OPEN = {"rest": 0.0, "closed": 0.0, "lipteeth": 0.15, "wide": 0.35, "mid": 0.5, "round": 0.55, "open": 0.9}


def letter_shape(ch):
    ch = ch.lower()
    if ch in "mbp": return "closed"
    if ch in "fv": return "lipteeth"
    if ch in "ouw": return "round"
    if ch in "eiy": return "wide"
    if ch == "a": return "open"
    return "mid" if ch.isalpha() else None


def word_shapes(word):
    """Shape runs for a word, merging repeats; silent final 'e' dropped."""
    w = word.strip(".,!?;:'\"").lower()
    if len(w) > 2 and w.endswith("e"):
        w = w[:-1]
    out = []
    for ch in w:
        s = letter_shape(ch)
        if s and (not out or out[-1] != s):
            out.append(s)
    return out or ["mid"]


def track(words, fps=30, lead=0.06):
    end = max((e for _, e, _ in words), default=0)
    frames = ["rest"] * (int((end + 0.5) * fps) + 1)
    for s, e, w in words:
        shapes = word_shapes(w); a, b = max(0.0, s - lead), max(s - lead + 1 / fps, e - lead)
        for f in range(int(a * fps), min(len(frames), int(b * fps) + 1)):
            k = min(len(shapes) - 1, int((f / fps - a) / max(1e-6, b - a) * len(shapes)))
            frames[f] = shapes[k]
    return {"fps": fps, "frames": frames, "open": [OPEN[f] for f in frames]}


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("words"); ap.add_argument("out")
    ap.add_argument("--fps", type=int, default=30); ap.add_argument("--lead", type=float, default=0.06)
    a = ap.parse_args(); t = track(json.loads(Path(a.words).read_text()), a.fps, a.lead)
    Path(a.out).write_text(json.dumps(t)); print(f"{a.out}: {len(t['frames'])} frames")
