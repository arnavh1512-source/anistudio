#!/usr/bin/env python3
"""An original score from a cue plan, synthesised in code (no samples, no licences): plucked strings, a bass, a soft kit
and a glockenspiel for stings. Studied from mg-styles-15 (each film writes its own music in code) and cinetic (music on
the same frames as the picture).

    python3 score.py plan.json out.wav

plan = {"tempo": 112, "root": 60, "duration": 30.1,
        "sections": [{"from": 0, "to": 5.4, "mood": "tiptoe"}, ...],      # moods: tiptoe, build, chase, tender, rest
        "hits": [{"t": 16.1, "kind": "stop"}, {"t": 23.9, "kind": "sting"}, {"t": 27.0, "kind": "button"}],
        "duck": [0.15, 10.47, ...]}                                         # foley hit times: the score dips under them
A "stop" silences the score from t until the next section starts (the comedy freeze before an impact). Notes start on
the beat grid; a section starts on its first beat at or after "from". Every voice keeps energy above 150 Hz (phone rule).
"""
import json, sys, wave
from pathlib import Path

import numpy as np

RATE = 48000
PROG = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]]   # I vi IV V, in semitones above the root


def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def pluck(f, dur, bright=.5):
    """Karplus-Strong string, deterministic."""
    n = int(dur * RATE); period = max(2, int(RATE / f))
    buf = np.random.default_rng(int(f * 100)).uniform(-1, 1, period); out = np.empty(n)
    for i in range(n):
        out[i] = buf[i % period]
        buf[i % period] = (1 - bright * .5) * .5 * (buf[i % period] + buf[(i + 1) % period]) + bright * .25 * buf[i % period]
    return out * np.exp(-np.arange(n) / RATE * 3)


def tone(f, dur, decay=4.0, partials=((1, 1), (2, .35), (3, .15))):
    t = np.arange(int(dur * RATE)) / RATE
    return sum(a * np.sin(2 * np.pi * f * k * t) for k, a in partials) * np.exp(-t * decay) * np.minimum(1, t * 400)


def drum(kind, dur=.25):
    t = np.arange(int(dur * RATE)) / RATE; n = np.random.default_rng(len(kind)).uniform(-1, 1, len(t))
    if kind == "kick":
        return np.sin(2 * np.pi * (60 + 140 * np.exp(-t * 40)) * t) * np.exp(-t * 18) + .25 * np.sin(2 * np.pi * 240 * t) * np.exp(-t * 40)
    if kind == "snare":
        return .6 * n * np.exp(-t * 30) + .3 * np.sin(2 * np.pi * 220 * t) * np.exp(-t * 25)
    return .35 * n * np.exp(-t * 90)   # hat


def add(buf, sig, at, gain):
    i = int(at * RATE)
    if i >= len(buf):
        return
    sig = sig[:len(buf) - i]; buf[i:i + len(sig)] += sig * gain


def render(plan):
    beat = 60 / plan["tempo"]; root = plan.get("root", 60); dur = plan["duration"]
    buf = np.zeros(int(dur * RATE) + RATE)
    stops = sorted(h["t"] for h in plan.get("hits", []) if h["kind"] == "stop")
    starts = sorted(s["from"] for s in plan["sections"])
    def silenced(t):
        for s0 in stops:
            nxt = next((x for x in starts if x > s0), dur)
            if s0 <= t < nxt:
                return True
        return False
    for sec in plan["sections"]:
        mood = sec["mood"]; b = int(np.ceil(sec["from"] / beat - 1e-6))
        while b * beat < sec["to"] - 1e-6:
            t = b * beat; chord = PROG[(b // 4) % 4]
            if not silenced(t):
                if mood == "tiptoe":    # staccato pizzicato on the beat, bass on 1 and 3
                    add(buf, pluck(hz(root + chord[b % 3] + 12), .3, .2), t, .32)
                    if b % 2 == 0: add(buf, pluck(hz(root + chord[0] - 12), .5, .1), t, .38)
                elif mood == "build":   # eighths climbing through the chord, a hat ticking
                    for k in range(2):
                        add(buf, pluck(hz(root + chord[(b * 2 + k) % 3] + 12 + (b % 8)), .2, .3), t + k * beat / 2, .26)
                    add(buf, drum("hat", .08), t, .18)
                elif mood == "chase":   # driving bass eighths, kick and snare
                    for k in range(2):
                        add(buf, pluck(hz(root + chord[0] - 12), .22, .2), t + k * beat / 2, .4)
                    add(buf, drum("kick" if b % 2 == 0 else "snare"), t, .45)
                    add(buf, pluck(hz(root + chord[b % 3] + 24), .15, .4), t + beat / 2, .2)
                elif mood == "tender":  # one soft sustained chord per bar
                    if b % 4 == 0:
                        for n in chord: add(buf, tone(hz(root + n + 12), beat * 4, 1.0), t, .12)
            b += 1
    for h in plan.get("hits", []):
        if h["kind"] == "sting":    # a falling glockenspiel gliss: the bonk
            for k, n in enumerate([24, 19, 16, 12]): add(buf, tone(hz(root + n), .5, 6, ((1, 1), (4.2, .3))), h["t"] + k * .06, .35)
        if h["kind"] == "button":   # the two-note ending
            add(buf, pluck(hz(root + 19), .3, .3), h["t"], .5); add(buf, pluck(hz(root + 12), .8, .2), h["t"] + beat / 2, .55)
            add(buf, drum("kick"), h["t"] + beat / 2, .4)
    t = np.arange(len(buf)) / RATE; gain = np.ones(len(buf))
    for h in plan.get("duck", []):   # dip under each foley hit so the timed sounds stay clear (verified on the ad)
        d = t - h; m = (d > -.12) & (d < .45)
        gain[m] *= .15 + .85 * np.clip(np.maximum((-d[m] - .04) / .08, (d[m] - .18) / .27), 0, 1)
    buf *= gain
    buf = buf[:int(dur * RATE)]
    return buf / (np.abs(buf).max() + 1e-9) * .8


def save(path, x):
    with wave.open(str(path), "wb") as w:
        w.setparams((1, 2, RATE, 0, "NONE", "not compressed")); w.writeframes((x * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    plan = json.loads(Path(sys.argv[1]).read_text()); save(sys.argv[2], render(plan))
    print(f"{sys.argv[2]}: {plan['duration']}s at {plan['tempo']} bpm")
