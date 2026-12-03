"""Encode two original Beat Relay cuts from one native picture render and compare cue timing."""
import json
import re
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np

SKILLS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(SKILLS / "entertainment-studio/scripts"))
from ep_review import decode_mono, diagnose_sync, onsets

RATE = 48_000
DURATION = 30
SCENE = SKILLS / "motion/examples/beat-relay.html"
SCALE = (220, 261.63, 293.66, 329.63, 392)
LEADS = (60, 100, 140)


def add(signal, position, audio):
    start = round(position * RATE)
    count = min(len(audio), len(signal) - start)
    signal[start:start + count] += audio[:count]


def make_score(contacts, corrected):
    signal = np.zeros(RATE * DURATION)
    pulse = np.arange(RATE // 5) / RATE
    for beat in np.arange(0, DURATION, .5):
        tone = np.sin(2 * np.pi * 110 * pulse) * np.exp(-pulse * 24)
        add(signal, beat, .008 * tone)
    for i, contact in enumerate(contacts):
        freq = SCALE[(i if i < 10 else len(contacts) - i) % len(SCALE)]
        attack = np.minimum(1, pulse * 800) * np.exp(-pulse * 22)
        tone = (np.sin(2 * np.pi * freq * pulse) + .65 * np.sin(2 * np.pi * freq * 2 * pulse)) * attack
        delay = 0 if corrected else LEADS[i % len(LEADS)] / 1000
        add(signal, contact + delay, tone * .39)
    return signal


def main(picture, out):
    raw = re.search(r"const contacts = (\[[^\]]+\]);", SCENE.read_text(encoding="utf-8"))
    if raw is None:
        raise RuntimeError("Beat Relay scene is missing its contact timeline")
    contacts = json.loads(raw[1])
    out.mkdir(parents=True, exist_ok=True)
    report = {}
    for label, corrected in (("clip-start", False), ("transient-aligned", True)):
        audio = out / f"{label}.wav"
        with wave.open(str(audio), "wb") as output:
            output.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
            output.writeframes((make_score(contacts, corrected) * 32767).astype("<i2").tobytes())
        video = out / f"{label}.mp4"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(picture), "-i", str(audio),
                        "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                        "-movflags", "+faststart", str(video)], check=True)
        expected = [(f"beat-{i+1:02}", t) for i, t in enumerate(contacts)]
        report[label] = diagnose_sync(expected, onsets(*decode_mono(video)))
    assert all(row["status"] == "late" for row in report["clip-start"]), report
    assert all(row["ok"] and abs(row["error_ms"]) <= 10 for row in report["transient-aligned"]), report
    (out / "timing.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(f"{len(contacts)} accents tested in each cut. Timing diagnostics saved to {out}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
