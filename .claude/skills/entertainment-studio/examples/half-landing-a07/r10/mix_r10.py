#!/usr/bin/env python3
"""A07 r10 "Bass Drop" sound: recorded CC0 sounds placed at the beat sheet's times (docs/m4/A07-bassdrop-step3.md), no
synthesis. Placement and mastering reuse mix_a07.py (onset-aligned placement; -14 LUFS without crushing the hits; true peak
verified on the AAC MP4).

    python3 mix_r10.py <picture.mp4> <sources dir with meta.json and src/> <out dir>

Writes <out>/A07_bass_drop_take_r10.mp4 (picture stream copied), mix.wav, cues.json, provenance.json, CREDITS.md.
"""
import json, subprocess, sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
from mix_a07 import SR, place, segment, master, sha, onset_in  # noqa: E402

BEAT = .6
T_LAND, T_TAKE, T_JTAKE, T_FLAT = 10.7333, 10.1333, 16.025, 16.9667
SINGLE = [(7.8, 1.1), (T_LAND, 1.0), (12.6, 1.3), (18.0, .8), (19.2, .8), (20.4, .8)]
STEADY = [(round(n * BEAT, 2), .9) for n in range(35, 49)]
CALL = [(39.6, .9), (40.2, .9), (40.8, .9)]
T_BOOM, T_PLOP, T_POLITE, T_DING2, END, CARD = 34.5, 35.3, 38.66, 39.3, 41.4, 3.4


def load(path, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)] + (["-af", af] if af else []) + ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()


def main(picture, srcdir, out):
    srcdir, out = Path(srcdir), Path(out); out.mkdir(parents=True, exist_ok=True)
    meta = json.loads((srcdir / "meta.json").read_text()); f = lambda i: srcdir / f"src/fs{i}.mp3"
    total = END + CARD; tr = np.zeros((int(total * SR) + SR, 2)); cues, used = [], set()
    def put(t, s, db, what, src, pan=0.0):
        st, lead = place(tr, s, t, db, pan); cues.append({"t": round(t, 3), "what": what, "source": f"Freesound {src}", "gain_db": db, "placed_start_s": st}); used.add(src)
    wall = "lowpass=f=190,lowpass=f=190,aecho=0.8:0.5:28:0.25"                    # next door: lows only, a little room
    kick = segment(load(f(375287), wall), 0, .7)
    rattle = load(f(232244)); jar_tick = segment(load(f(235496)), 0, .25)
    for t, a in SINGLE + STEADY + CALL:
        put(t, kick, -1 + 6 * np.log10(a / 1.3) * 3, "venue kick through the wall", 375287, .35)
        put(t + .01, segment(rattle, .1, .35), -22 + 4 * (a > 1), "shelf answers the thud", 232244, .2)
        if t <= 28.85: put(t + .03, jar_tick, -28, "the jar shifts", 235496, .1)
    bass = load(f(485087), "lowpass=f=260,volume=1"); n = int(4.8 * SR)
    for t0, t1 in ((21.0, 29.05), (39.6, END + .4)):                           # loop, cut dead after the last thud
        t = t0
        while t < t1:
            s = bass[:min(n, int((t1 - t) * SR))].copy(); k = min(len(s), int(.02 * SR)); s[-k:] *= np.linspace(1, 0, k)
            i = int(t * SR); tr[i:i + len(s), 0] += s * .47; tr[i:i + len(s), 1] += s * .56;   # pass 2: +3 dB (QC loudness) t += 4.8
        cues.append({"t": t0, "what": f"bass line through the wall, {t0}-{min(t1, END)} s (8-beat loop on the grid)", "source": "Freesound 485087"}); used.add(485087)
    room = load(f(565534)); used.add(565534)
    # pass 2 (QC: dead air): film silence keeps the room tone. The freeze loses the bass, thuds and rattles but keeps the
    # kitchen hum; the room tone also carries under the end card
    reps = int(np.ceil(total * SR / len(room))) + 1; s = np.tile(room, reps)[:int(total * SR)].copy(); k = int(.15 * SR); s[-k:] *= np.linspace(1, 0, k)
    s *= 10 ** (-33 / 20) / (np.sqrt((s ** 2).mean()) + 1e-9); tr[:len(s), 0] += s; tr[:len(s), 1] += s
    cues.append({"t": 0, "what": "kitchen room tone, start to end (the freeze keeps only this hum)", "source": "Freesound 565534"})
    put(.15, segment(load(f(464302)), 0, .5), -12, "the ticket slaps onto the rail", 464302)
    put(.45, load(f(879808)), -8, "DING (service bell)", 879808)
    clog = load(f(649131)); clog_s = segment(clog, onset_in(clog) * 0 + 0, .35)
    for t in (1.05, 1.6, 2.15, 2.7): put(t, clog_s, -20, "footstep (walk-in)", 649131, -.1)
    floor = load(f(732813))
    put(T_TAKE, segment(floor, 0, .3), -18, "hop takeoff", 732813); put(T_LAND, segment(floor, 0, .4), -12, "hop lands (on the thud)", 732813)
    for t in (14.7, 15.05, 15.4, 15.75): put(t, clog_s, -16, "run-in step", 649131)
    put(T_JTAKE, segment(floor, 0, .3), -14, "leap takeoff", 732813)
    put(T_FLAT, segment(load(f(235701)), 0, 1.0), -4, "he crashes flat", 235701)
    put(24.0, segment(floor, 0, .35), -14, "goalkeeper lands", 732813)
    boom = load(f(255111)); kick_low = segment(load(f(375287), "asetrate=48000*0.7,aresample=48000," + wall), 0, 1.0)
    put(T_BOOM, boom, 0, "BOOM through the wall (off the beat)", 255111, .3); put(T_BOOM, kick_low, -3, "the BOOM's kick", 375287, .35)
    put(T_BOOM + .02, segment(load(f(329555)), 0, 1.2), -10, "the whole shelf rattles", 329555, .2)
    put(T_PLOP, load(f(882265)), -6, "PLOP into the pot", 882265, -.4); put(T_PLOP + .03, segment(load(f(171939)), 0, .4), -18, "glass clink in the pot", 171939, -.4)
    put(T_POLITE, kick, -26, "the polite little thud", 375287, .35)
    put(T_DING2, load(f(879808)), -8, "DING", 879808); put(T_DING2 + .22, load(f(879808)), -11, "DING (second: a long order)", 879808)
    put(T_DING2 + .05, segment(load(f(464302)), 0, .8), -16, "the long ticket unrolls", 464302)
    tr = tr[:int(total * SR)]
    i, tp, got, tpm = master(tr, out / "mix.wav", out / "pre.wav", picture, out / "A07_bass_drop_take_r10.mp4")
    prov = {"freesound": [{"id": int(k), "title": meta[str(k)]["title"], "author": meta[str(k)]["author"], "page": meta[str(k)]["page"], "license": "CC0 1.0",
                           "license_url": meta[str(k)]["license_url"], "file_sha256": sha(f(k))} for k in sorted(used)],
            "note": "No synthesised sound. Freesound files are each sound's HQ preview (MP3) of a CC0 original; license read from each page."}
    (out / "provenance.json").write_text(json.dumps(prov, indent=1)); (out / "cues.json").write_text(json.dumps(sorted(cues, key=lambda c: c["t"]), indent=1))
    (out / "CREDITS.md").write_text("# A07 r10 sound credits (all CC0 1.0)\n\n" + "\n".join(f"- \"{p['title']}\" by {p['author']}, {p['page']}" for p in prov["freesound"]) + "\n")
    print(json.dumps({"mix_lufs": i, "mix_tp": tp, "mp4_lufs": got, "mp4_tp": tpm, "cues": len(cues), "sources": len(used)}))


if __name__ == "__main__":
    main(*sys.argv[1:4])
