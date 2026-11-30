"""Create the original 30-second Mica Field ad benchmark workspace."""
import array
import json
import math
import shutil
import sys
import wave
from pathlib import Path

EXAMPLES = Path(__file__).resolve().parent
sys.path.insert(0, str(EXAMPLES.parent / "scripts"))
from ep_build import save, sha

IDENTITY = {"name": "MICA FIELD", "wall": "#192923", "ink": "#f1ecde", "accent": "#ffd18f"}
PRODUCT = {"name": "Arc Dial Lamp", "body": "#59665b", "highlight": "#a0a793", "shadeWidth": 294}
SHOTS = [
    ("need", 5, ["Hard to read", "after dark?"], "A little light changes the desk."),
    ("reveal", 6, ["Meet Arc."], "A desk lamp with one dial."),
    ("demonstration", 7, ["Turn the dial."], "Light rises as the dial turns."),
    ("payoff", 6, ["Make room", "for one more page."], "From a quiet glow to reading light."),
    ("brand", 6, ["Arc Dial Lamp"], "Meet Arc by Mica Field."),
]
ACCENTS = [("reveal", "A02", 0, "ding"), ("dial", "A03", 1.45, "thunk"), ("brand", "A05", 0, "ding")]


RATE = 48000


def write_sound(path, samples):
    samples = array.array("h", samples)
    if sys.byteorder == "big":
        samples.byteswap()
    with wave.open(str(path), "wb") as target:
        target.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        target.writeframes(samples.tobytes())


def make_sound(path, frequencies):
    def sample(i):
        t = i / RATE
        tone = sum(math.sin(2 * math.pi * f * t) for f in frequencies) / len(frequencies)
        return round(17000 * min(t * 3000, 1) * math.exp(-22 * t) * tone)

    write_sound(path, (sample(i) for i in range(RATE // 4)))


def make_bed(path, duration, accents):
    def sample(i):
        t = i / RATE
        shimmer = .58 + .23 * math.sin(2 * math.pi * t / 7.5)
        tone = (.4 * math.sin(2 * math.pi * 196 * t) + .3 * math.sin(2 * math.pi * 293.66 * t)
                + shimmer * .38 * math.sin(2 * math.pi * 392 * t))
        gain = min(1, t / .65, (duration - t) / .65)
        for accent in accents:
            # Leave room for the synchronized cue, then recover gently to avoid a false onset.
            delta = t - accent
            if -.13 < delta < .48:
                gain *= .10 + .90 * min(1, max(0, (-delta - .05) / .08, (delta - .19) / .29))
        return round(3600 * gain * tone)

    write_sound(path, (sample(i) for i in range(duration * RATE)))


def make_workspace(ws):
    ws = Path(ws)
    ws.mkdir(parents=True, exist_ok=True)
    if any(ws.iterdir()):
        raise ValueError("Choose an empty workspace to preserve existing production files.")
    for folder in ("assets", "scenes", "script", "sound"):
        (ws / folder).mkdir()
    assets, pins = [], {}
    for key, aid, kind, data in (("identity", "MF-STYLE-ARC", "style", IDENTITY),
                                  ("product", "MF-PROP-ARC", "prop", PRODUCT)):
        path = ws / "assets" / f"{aid}.v1.json"
        path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
        pins[key] = {"asset": aid, "v": 1}
        assets.append({"id": aid, "kind": kind, "versions": [{"v": 1, "file": path.relative_to(ws).as_posix(), "sha256": sha(path)}]})
    script = ws / "script/ad.r1.md"
    script.write_text("# Arc Dial Lamp\n\nOriginal fictional product and proof artwork.\n\n" +
                      "\n".join(f"- {beat} ({dur} s): {' '.join(title)} {subline}" for beat, dur, title, subline in SHOTS), encoding="utf-8")
    (ws / "scenes/_common.js").write_text("// Shared studio scene hooks.\n", encoding="utf-8")
    shutil.copyfile(EXAMPLES / "dial-ad.js", ws / "scenes/dialAd.js")
    make_sound(ws / "sound/thunk-dial.wav", (260, 530, 1470))
    make_sound(ws / "sound/ding-arc.wav", (659.25, 987.77))
    starts = {f"A{i+1:02}": sum(row[1] for row in SHOTS[:i]) for i in range(len(SHOTS))}
    make_bed(ws / "sound/music-arc.wav", sum(row[1] for row in SHOTS), [starts[sid] + time for _, sid, time, _ in ACCENTS])
    shots = [{"id": f"A{i:02}", "scene": "dialAd", "dur": dur, "ad_beat": beat, "paper_grain": False,
              "args": {"beat": beat, "headline": title, "subline": subline, **{k: v["asset"] for k, v in pins.items()}},
              "uses": [pins["identity"]] if beat == "need" else list(pins.values())}
             for i, (beat, dur, title, subline) in enumerate(SHOTS, 1)]
    manifest = {"profile": "product-ad", "series": IDENTITY["name"], "series_slug": "mica-field", "episode": "ARC",
                "format": "vertical", "overlay_tag": False, "loop": False,
                "ad": {"audience": "Nighttime readers at a shared desk", "benefit": "Raise task lighting with one dial",
                       "call_to_action": "Meet Arc by Mica Field", **pins},
                "script": {"path": "script/ad.r1.md", "revision": "r1", "sha256": sha(script)},
                "assets": assets, "shots": shots, "variants": [{"id": "spot", "overrides": {}}], "takes": [],
                "audio_cues": [{"id": "bed", "shot": "A01", "t": 0, "kind": "music"},
                               *({"id": cue, "shot": shot, "t": time, "kind": kind}
                                 for cue, shot, time, kind in ACCENTS)]}
    save(ws, manifest)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit("Usage: make_dial_ad.py <empty workspace>")
    make_workspace(sys.argv[1])
