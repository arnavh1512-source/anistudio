#!/usr/bin/env python3
"""A07 sound rebuild (owner review of r3, 2026-12-03): real recorded foley at the measured contact frames, no synthesis.

    python3 mix_a07.py <ws> <sources dir with meta.json> <out dir> <picture.mp4> <vcsl dir> [tag r4] [mixes ABC]

Audio-only: the picture is r3's video stream, copied bit for bit (no re-render). Writes to <out dir>:
  stems/foley.wav, stems/roomtone.wav, stems/stings.wav      (48 kHz stereo, 24-bit, unmastered, same timeline)
  mix_A_foley.wav, mix_B_foley_room.wav, mix_C_foley_room_stings.wav   (mastered: -14 LUFS; the MP4 holds true peak <= -1 dBTP)
  A07_top_shelf_take_r4A.mp4 / r4B / r4C                    (r3 picture + each mix)
  cues.json (every placed sound: take time, contact it answers, source segment), provenance.json, CREDITS.md
Contact times come from contacts.mjs (the scene's own geometry, the same geometry the contact audit checks), never from
guessing. Each recorded hit is placed so its measured onset lands on the contact time.
"""
import hashlib, json, shutil, subprocess, sys
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "scripts")); sys.path.insert(0, str(HERE.parents[3] / ".claude/skills/podcast-scout-skill/scripts"))
from ep_review import onsets, low_share_samples  # noqa: E402
from hash_guard import record_before_overwrite  # noqa: E402

SR = 48000


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def write(path, stereo):
    raw = np.ascontiguousarray(stereo.astype(np.float32)).tobytes()
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "pcm_s24le", str(path)], input=raw, check=True)


def segment(a, start, dur, fade=.04, decay=None):
    s = a[int(start * SR):int((start + dur) * SR)].copy()
    n = min(len(s), int(fade * SR))
    if n: s[-n:] *= np.linspace(1, 0, n)
    s[:48] *= np.linspace(0, 1, 48)                       # 1 ms fade-in: no click at the cut
    if decay:
        s *= np.exp(-decay * np.arange(len(s)) / SR)
    return s


def onset_in(s, below_db=20, block=.005):
    """Where the sound becomes audible: the first 5 ms block whose level is within 20 dB of the segment's loudest block.
    That is what must meet the contact frame. (r4 attempts: an onset detector on the bare clip fired on the noise at the
    cut, up to 0.12 s off; the point 6 dB under the peak sat after a clog's heel click and put steps 60 ms early.)"""
    n = int(block * SR); k = len(s) // n
    db = 20 * np.log10(np.sqrt((s[:k * n].reshape(k, n) ** 2).mean(axis=1)) + 1e-9)
    return round(int(np.argmax(db >= db.max() - below_db)) * block, 4)


def place(track, s, t, gain_db, pan=0.0):
    """Add mono segment s so its onset lands at take time t; returns the start time actually used."""
    lead = onset_in(s); start = t - lead; i = int(round(start * SR))
    if i < 0: s, i = s[-i:], 0
    s = s / (np.abs(s).max() + 1e-9) * 10 ** ((gain_db - 1) / 20)   # each sound peak-normalised to -1 dBFS, then its gain
    end = min(len(track), i + len(s))
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    track[i:end, 0] += s[:end - i] * l * np.sqrt(2); track[i:end, 1] += s[:end - i] * r * np.sqrt(2)
    return round(start, 4), round(lead, 4)


def loudness(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True)
    i = float(r.stderr.split("Integrated loudness:")[1].split("I:")[1].split("LUFS")[0])
    tp = float(r.stderr.split("True peak:")[1].split("Peak:")[1].split("dBFS")[0])
    return i, tp


def master(stereo, out, tmp, r3, mp4, lufs=-14.0, ceiling=-1.0, max_gr=4.0):
    """Gain toward -14 LUFS but never more than max_gr dB of limiting on the loudest hit, then mux onto r3's picture
    (AAC 256k) and verify the encoded file holds true peak <= ceiling. r4 attempt 4 forced -14 LUFS on sparse foley: the
    limiter took ~8 dB off every hit, a quiet clog step sat 2.7 dB under the bonk and the room tone rose to -18 dBFS.
    Sparse foley keeps its dynamics; its integrated loudness lands where it lands and is reported, not forced."""
    record_before_overwrite(out, note="mix before master"); record_before_overwrite(mp4, note="take before master")
    write(tmp, stereo); i, tp0 = loudness(tmp)
    lim_db = ceiling - 1.0
    gain_db = min(lufs - i, lim_db - tp0 + max_gr)
    for attempt in range(8):
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af",
                        f"volume={gain_db:.3f}dB,aresample={SR*4},alimiter=limit={10 ** (lim_db / 20):.4f}:attack=1:release=60:level=false,aresample={SR}",
                        "-c:a", "pcm_s24le", str(out)], check=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(r3), "-i", str(out), "-map", "0:v:0", "-map", "1:a:0", "-c:v", "copy",
                        "-c:a", "aac", "-b:a", "256k", "-ar", "48000", "-shortest", str(mp4)], check=True)
        got, tp = loudness(mp4)
        if tp <= ceiling: break
        lim_db -= .3; gain_db -= .3
    return loudness(out) + (got, tp)


def main(ws, srcdir, out, r3, vcsl, tag="r4", which="ABC"):
    ws, srcdir, out, vcsl = Path(ws), Path(srcdir), Path(out), Path(vcsl)
    (out / "stems").mkdir(parents=True, exist_ok=True); tmp = out / "tmp.wav"
    meta = json.loads((srcdir / "meta.json").read_text())
    C = json.loads(subprocess.run(["node", str(HERE / "contacts.mjs"), str(ws / "scenes")], capture_output=True, text=True, check=True).stdout)
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(r3)], capture_output=True, text=True, check=True).stdout)
    n = int(round(dur * SR))
    src = {k: load(srcdir / f"src/fs{k}.mp3") for k in meta}
    used, cues = {}, []

    def put(track, key, start, length, t, gain, what, contact, pan=0.0, fade=.04, decay=None, audio=None, tight=True):
        a = audio if audio is not None else src[key]
        s = segment(a, start, length, fade, decay)
        if tight:   # start 3 ms before the main transient: no pre-click that room tone would hide (r4 attempt 3: steps 68 ms late in B)
            k = max(0, int(np.argmax(np.abs(s) >= .5 * np.abs(s).max())) - int(.003 * SR))
            start, length = round(start + k / SR, 4), round(length - k / SR, 4)
            s = segment(a, start, length, fade, decay)
        at, lead = place(track, s, t, gain, pan)
        used[key] = used.get(key, 0) + 1
        cues.append({"t": round(t, 3), "what": what, "contact": contact, "source": key, "segment_s": [start, round(start + length, 3)],
                     "onset_in_segment_s": lead, "placed_start_s": at, "gain_db": gain})

    foley = np.zeros((n, 2), np.float32)
    # every visible footfall (contacts.mjs); none while S02's jar insert hides the feet (4.75-6.35 s)
    clog = [(.31, .16), (1.00, .17), (2.08, .17), (2.66, .17), (3.73, .17), (5.86, .18), (4.81, .17), (3.17, .17)]
    steps = [s for s in C["steps"] if not 4.75 <= s["t"] < 6.35]
    steps = [s for i, s in enumerate(steps) if not (i and s["t"] - steps[i - 1]["t"] < .08)]   # one sound for a double plant
    for i, s in enumerate(steps):
        a, l = clog[i % len(clog)]
        g = -6 if 10.6 < s["t"] < 11.0 else -9 if s["t"] > 13.4 else -12     # hop landing heavier; backing and running firmer
        put(foley, "649131", a - .02, l, s["t"], g, f"clog footfall ({s['foot']})", "foot plant (contacts.mjs steps)", pan=-.1 if s["foot"] == "L" else .1)
    for t in C["takeoffs"]:
        put(foley, "149302", 1.2, .35, t, -12, "shoe scuff on takeoff", "both feet leave the floor (contacts.mjs takeoffs)")
    put(foley, "464302", .10, .22, .15 + .02, -22, "paper ticket slides down onto the rail", "ticket enters (scene: t .15-.35)", tight=False)
    put(foley, "344396", .08, .10, C["ticket_seat"], -12, "ticket clip seats on the rail", "ticket seats (scene: t .35)")
    put(foley, "610392", .22, .25, C["T_HOP"] + .02, -8, "fingertip taps the glass jar", "T_HOP + 0.02 (fingertip reaches the jar)")
    put(foley, "668383", .12, .3, C["T_HOP"] + .14, -20, "the jar rocks back once on the shelf", "jar wobble returns (scene: sin(26 u) half period)")
    put(foley, "787456", 0, .3, C["T_SMACK"], -9, "hand smacks the jar", "T_SMACK")
    put(foley, "565724", .28, .35, C["T_SMACK"] + .01, -12, "glass jar knocked", "T_SMACK")
    put(foley, "329555", .95, 2.6, C["T_SMACK"] + .03, -16, "shelf and jars rattle, dying away", "shelf shake starts (scene: decays exp(-0.55 u))", fade=.6, decay=1.1, tight=False)
    put(foley, "235701", 28.98, .7, C["T_FLAT"], -6, "Dev lands flat on the tile floor", "T_FLAT (head reaches the floor)", fade=.25)
    put(foley, "706115", .08, .3, C["T_CATCH"], -7, "the jar drops into his hands", "T_CATCH", fade=.1)
    # the bonk is the loudest moment of the film (the payoff); the smack sits under it (r4 attempt 5 had it louder)
    # nothing between the tip and the bonk: the silence before the payoff (room tone only)
    put(foley, "565724", 3.33, .4, C["T_BONK"], -1, "glass jar knocks his head", "T_BONK")
    put(foley, "271169", 2.44, .4, C["T_BONK"] + .005, -2, "head takes the hit", "T_BONK")
    put(foley, "171939", 0, .5, C["T_BONK"] + .45, -8, "the jar lands upright on the floor", "jar 2 lands (scene: T_BONK + .45)")

    room = np.zeros((n, 2), np.float32)
    bed = load(srcdir / "src/fs565534.mp3")[int(22 * SR):int(22 * SR) + n]
    bed = np.pad(bed, (0, max(0, n - len(bed))))
    bed[:int(.3 * SR)] *= np.linspace(0, 1, int(.3 * SR)); bed[-int(.6 * SR):] *= np.linspace(1, 0, int(.6 * SR))
    used["565534"] = 1
    cues.append({"t": 0, "what": "kitchen room tone (steady AC and fridge), whole take", "contact": "bed", "source": "565534", "segment_s": [22.0, round(22 + dur, 3)]})

    stings = np.zeros((n, 2), np.float32)
    xy = vcsl / "Idiophones/Struck Idiophones/Xylophone/Hard Mallets"; wb = vcsl / "Idiophones/Struck Idiophones/Woodblock/wood_click_ff.wav"
    card = sum(s["dur"] for s in json.loads((ws / "workspace.json").read_text())["shots"] if s["id"] != "S10")
    for f, t, g, what in ((xy / "Xylo_Hard_C5_ff_01_far.wav", C["T_BONK"] + .10, -12, "bonk sting: xylophone C5"),
                          (xy / "Xylo_Hard_C4_ff_01_far.wav", C["T_BONK"] + .26, -12, "bonk sting: xylophone C4 (octave drop)"),
                          (wb, card + .40, -17, "button: woodblock pickup"),
                          (xy / "Xylo_Hard_C5_ff_01_far.wav", card + .55, -15, "button: xylophone C5 as the title lands"),
                          (xy / "Xylo_Hard_C4_ff_01_far.wav", card + .55, -17, "button: xylophone C4 under it")):
        a = load(f); s = segment(a, 0, 1.2, fade=.4); at, lead = place(stings, s, t, g)
        cues.append({"t": round(t, 3), "what": what, "contact": "sting (mix C only)", "source": f"VCSL/{f.relative_to(vcsl)}", "placed_start_s": at, "gain_db": g})

    # room tone level: about 22 dB under the foley's loudness, never below QC's -35 dB silence floor in B and C
    write(tmp, foley); fi, _ = loudness(tmp)
    rms = np.sqrt(np.mean(bed ** 2)) + 1e-9
    room[:, 0] = room[:, 1] = bed / rms * 10 ** ((fi - 22 + 3) / 20)
    for name, track in (("foley", foley), ("roomtone", room), ("stings", stings)):
        write(out / f"stems/{name}.wav", track)
    mixes = {"A": ("mix_A_foley.wav", foley), "B": ("mix_B_foley_room.wav", foley + room), "C": ("mix_C_foley_room_stings.wav", foley + room + stings)}
    report = {"duration_s": round(dur, 3), "cues": cues, "mixes": {}, "stems": {}}
    for k, (fname, track) in mixes.items():
        if k not in which: continue
        mp4 = out / f"A07_top_shelf_take_{tag}{k}.mp4"
        lufs, tp, el, etp = master(track, out / fname, tmp, r3, mp4)
        report["mixes"][k] = {"wav": fname, "wav_lufs": lufs, "wav_true_peak_dbtp": tp, "mp4": mp4.name, "mp4_lufs": el, "mp4_true_peak_dbtp": etp}
    tmp.unlink(missing_ok=True)
    for f in sorted((out / "stems").glob("*.wav")):
        a = load(f); report["stems"][f.name] = {"low_below_150hz_pct": round(low_share_samples(a, SR), 1)}
    # provenance: every source file, its licence and hash
    prov = {"freesound": [], "vcsl": [], "note": "No synthesised sound. Freesound files are the site's HQ preview (MP3, 128 kbps) of each CC0 original."}
    (ws / "sound/real").mkdir(parents=True, exist_ok=True)
    for k in sorted(used):
        m = meta[k]; dst = ws / f"sound/real/fs{k}.mp3"; shutil.copyfile(srcdir / f"src/fs{k}.mp3", dst)
        prov["freesound"].append({"id": int(k), "title": m["title"], "author": m["author"], "page": m["page"], "license": "CC0 1.0", "license_url": m["license_url"],
                                  "file": f"sound/real/fs{k}.mp3", "sha256": sha(dst), "uses": used[k]})
    for f in sorted({c["source"] for c in cues if c["source"].startswith("VCSL/")}):
        p = vcsl / f[5:]; dst = ws / "sound/real" / Path(f).name; shutil.copyfile(p, dst)
        prov["vcsl"].append({"file": f"sound/real/{dst.name}", "source": "https://github.com/sgossner/VCSL " + f[5:], "license": "CC0 1.0 (VCSL LICENSE)", "sha256": sha(dst)})
    (out / "provenance.json").write_text(json.dumps(prov, indent=1)); shutil.copyfile(out / "provenance.json", ws / "sound/real/provenance.json")
    (out / "cues.json").write_text(json.dumps(report, indent=1))
    lines = ["# A07 sound credits", "", "All sounds are recorded (no synthesis) and CC0 1.0 (public domain dedication).", ""]
    lines += [f"- \"{x['title']}\" by {x['author']}, Freesound {x['page']} (CC0 1.0)" for x in prov["freesound"]]
    lines += [f"- VCSL (Versilian Community Sample Library), {x['source'].split(' ', 1)[1]} (CC0 1.0)" for x in prov["vcsl"]]
    (out / "CREDITS.md").write_text("\n".join(lines) + "\n")
    print(json.dumps(report["mixes"], indent=1)); print(json.dumps(report["stems"]))


if __name__ == "__main__":
    main(*sys.argv[1:8])
