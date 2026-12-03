"""Build (or refresh) the Half Landing A07 "Top Shelf" workspace: the M4 reference episode.

    python3 make_a07.py <workspace> [--mocap studio-output/mocap/cmu]

Copies the versioned assets, embeds the captured motion windows (CMU Graphics Lab Motion Capture Database, scaled to
Dev's hip height), probes the scene for its solved event times, and writes workspace.json with the shots (camera windows
on one world timeline), the foley cues and the M2 quality-gate plan. Re-running keeps the workspace's takes and history.
Motion data is read from the local mocap folder and is never committed.
"""
import argparse, json, math, shutil, statistics, subprocess, sys, wave
import numpy as np
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[1] / "scripts"))
from ep_build import save, sha  # noqa: E402

CLIPS = {"walk": ("23_12", 0.0, 2.5), "stand": ("86_01", 14.6, 21.2), "hop": ("86_01", 4.3, 7.4),
         "back": ("143_39", 5.6, 8.4), "bigjump": ("90_16", 1.8, 6.0), "run": ("88_04", 5.9, 7.3)}
NAMES = ["hip", "chest", "neck", "head", "shR", "elR", "haR", "shL", "elL", "haL", "hipR", "knR", "anR", "toR", "hipL", "knL", "anL", "toL"]
ASSETS = [("HL-CHAR-DEV", "character"), ("HL-WARD-DEV-APRON", "wardrobe"), ("HL-WARD-DEV-SHOES", "wardrobe"),
          ("HL-LOC-KITCHEN", "location"), ("HL-PROP-SHELF", "prop")]


def clip_js(mocap, name, subj, a, b):
    frames = json.loads((mocap / f"{subj}.json").read_text())["frames"]
    scale = 0.95 / statistics.median(f["j"]["hip"][1] for f in frames[:30])   # every performer at Dev's hip height
    # standing toes on the floor: subtract the clip's resting toe height, so jumps keep their real captured height
    # (the rig's ground lock would flatten them) and the episode can run with ground:false
    toe0 = statistics.median(min(f["j"]["toL"][1], f["j"]["toR"][1], f["j"]["anL"][1], f["j"]["anR"][1]) for f in frames[:30])
    rows = [[round((v - (toe0 if k == 1 else 0)) * scale, 4) for n in NAMES for k, v in enumerate(f["j"][n])] for f in frames[int(a * 30):int(b * 30) + 1]]
    return f'"{name}":{{"fps":30,"t0":{a},"src":"CMU {subj}","names":{json.dumps(NAMES)},"frames":{json.dumps(rows, separators=(",", ":"))}}}'


def make_ambience(path, dur, hits, rate=48000):
    """Kitchen during the dinner rush, synthesised (original): extractor-fan air, a mains-hum family with harmonics above
    150 Hz (phone rule), and the venue's sound check thumping faintly through the wall (the series motif from A03).
    Ducked briefly under every timed hit so the bed never masks an onset (the method verified on the Arc Dial Lamp ad)."""
    n = int(dur * rate); t = np.arange(n) / rate; rng = np.random.default_rng(7)
    noise = rng.standard_normal(n)
    fan = np.convolve(noise, np.ones(24) / 24, mode="same") - np.convolve(noise, np.ones(400) / 400, mode="same")   # band-limited air
    hum = sum(a * np.sin(2 * np.pi * f * t) for f, a in ((120, .35), (240, .5), (360, .3), (480, .18)))
    beat = (t * 92 / 60) % 1, (t * 92 / 60) % 2
    kick = np.exp(-beat[0] * 14) * np.sin(2 * np.pi * (70 + 120 * np.exp(-beat[0] * 30)) * t)
    knock = np.exp(-((beat[1] - 1) % 2) * 30) * np.sin(2 * np.pi * 220 * t) * .5    # the wall knocks on the backbeat
    bed = .55 * fan / (np.abs(fan).max() + 1e-9) + .05 * hum + .22 * kick + .12 * knock
    gain = np.minimum(1, np.minimum(t / .6, (dur - t) / .6))
    for h in hits:
        d = t - h; m = (d > -.13) & (d < .48)
        gain[m] *= .18 + .82 * np.clip(np.maximum((-d[m] - .05) / .08, (d[m] - .19) / .29), 0, 1)
    out = (bed * gain * .32 * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setparams((1, 2, rate, 0, "NONE", "not compressed")); w.writeframes(out.tobytes())


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("ws"); ap.add_argument("--mocap", default="studio-output/mocap/cmu")
    o = ap.parse_args(); ws = Path(o.ws); mocap = Path(o.mocap)
    for d in ("assets", "scenes", "script", "sound", "references"):
        (ws / d).mkdir(parents=True, exist_ok=True)
    assets = []
    for aid, kind in ASSETS:
        src = HERE / "assets" / f"{aid}.v1.json"; dst = ws / "assets" / src.name; shutil.copyfile(src, dst)
        assets.append({"id": aid, "kind": kind, "name": json.loads(src.read_text())["name"],
                       "versions": [{"v": 1, "file": f"assets/{src.name}", "sha256": sha(dst)}]})
    clips = ",\n".join(clip_js(mocap, n, *v) for n, v in CLIPS.items())
    (ws / "scenes/_common.js").write_text("// motion windows embedded by make_a07.py (CMU Graphics Lab Motion Capture Database)\n"
                                          f"const CLIPS={{\n{clips}\n}};\n" + (HERE / "common.js").read_text())
    for f in ("a07.js", "a07card.js"):
        shutil.copyfile(HERE / f, ws / "scenes" / f)
    for f in ("a07.r1.md", "a07.r2.md"):
        if (HERE / "script" / f).exists():
            shutil.copyfile(HERE / "script" / f, ws / "script" / f)
    shutil.copyfile(HERE / "foley.sh", ws / "sound/foley.sh"); subprocess.run(["bash", str(ws / "sound/foley.sh")], check=True)
    A = json.loads(subprocess.check_output(["node", str(HERE / "probe.mjs"), str((ws / "scenes").resolve())], text=True))
    sh, G = A["SH_Y"], 820
    # shots: [id, world from, world to, camera keys (world t, cx, cy, zoom), framing, uses, args extra]
    jx = 905
    X = A["X"]; hx, hy = X["head"][0], X["head"][1]
    plan = [
        ("S01", 0.0, 4.75, [[0, 120, G - 470, 1.25], [1.6, 160, G - 470, 1.25], [3.6, X["walkEnd"] - 40, G - 470, 1.25], [4.75, X["walkEnd"], sh + 160, 1.25]], "WS: the ticket, the empty pot, he walks to the shelf and looks up"),
        ("S02", 4.75, 6.35, [[4.75, jx + 52, sh - 95, 3.4], [6.35, jx + 52, sh - 95, 3.6]], "insert: the two jars on the top shelf (the second at the edge)"),
        ("S03", 6.35, A["HOLD"][1] + 1.0, [[6.35, X["reach"] - 20, (sh + G) / 2 - 20, 1.45], [A["HOLD"][1] + 1.0, X["reach"] - 20, (sh + G) / 2 - 20, 1.45]], "MS: tiptoe reach, a hand short [HOLD] (r5: camera locked at its opening framing so the foot-drift gate can measure the planted clogs)"),
        ("S04", A["HOLD"][1] + 1.0, A["T"]["react"], [[A["HOLD"][1] + 1.0, X["hop"] - 40, (sh + G) / 2 - 30, 1.62], [A["T"]["react"], X["hop"] - 40, (sh + G) / 2 - 30, 1.66]], "MWS: the hop, a fingertip tap, the jar wobbles (r9: framed 20 % tighter, Becker study 2)"),
        ("S05", A["T"]["react"], A["T"]["back"] + .2, [[A["T"]["react"], X["hop"] - 20, G - 360, 2.1], [A["T"]["back"] + .2, X["hop"] - 20, G - 380, 2.2]], "MS: he looks back up at the jar"),
        ("S06", A["T"]["back"] + .2, A["T_SMACK"] + .55, [[A["T"]["back"] + .2, X["hop"] - 120, (sh + G) / 2 - 60, 1.05], [A["T"]["runIn"], X["back"] + 140, (sh + G) / 2 - 60, 1.05], [A["T_SMACK"] + .55, X["jump"] + 40, (sh + G) / 2 - 80, 1.05]], "WS: backs up, runs in, leaps, smacks the jar"),
        ("S07", A["T_SMACK"] + .55, A["T_CATCH"] + .7, [[A["T_SMACK"] + .55, X["jump"] + 40, (sh + G) / 2 - 90, 1.31], [A["T_CATCH"] + .7, (hx + X["hands"][0]) / 2, G - 420, 1.5]], "MWS low: he crashes flat; the jar drops into his hands (r9: framed 25 % tighter)"),
        ("S08", A["T_CATCH"] + .7, A["T_TIP"] - .2, [[A["T_CATCH"] + .7, (hx + X["hands"][0]) / 2, G - 170, 2.3], [A["T_TIP"] - .2, (hx + X["hands"][0]) / 2, G - 180, 2.45]], "CU: relief, he lifts the jar [HOLD]"),
        ("S09", A["T_TIP"] - .2, A["T_BONK"] + 3.6, [[A["T_TIP"] - .2, hx + 40, (sh + G) / 2 - 20, 1.12], [A["T_BONK"] + .5, hx + 80, (sh + G) / 2 + 30, 1.05], [A["T_BONK"] + 3.6, hx - 90, G - 240, 1.75]], "MS tall: the second jar tips, falls, bonk; he goes limp (r9: wide enough through the bonk to see his legs kick)"),
    ]
    end = plan[-1][2]
    uses_all = [{"asset": a, "v": 1} for a, _ in ASSETS]
    shots = [{"id": sid, "scene": "a07", "dur": round(b - a, 3), "framing": fr, "time": {"from": round(a, 3), "to": round(b, 3), "scene_dur": round(end + .5, 3)},
              "args": {"cam": [[round(k[0], 3), round(k[1], 1), round(k[2], 1), k[3]] for k in cam]}, "uses": uses_all, "lines": []}
             for sid, a, b, cam, fr in plan]
    shots.append({"id": "S10", "scene": "a07card", "dur": 3.4, "framing": "end card: series name", "args": {}, "uses": [], "lines": ["A07-L09"]})
    start = {s["id"]: s["time"]["from"] for s in shots if "time" in s}
    def cue(cid, world_t, kind, what, gain=1.0):
        sid = max((s for s in start if start[s] <= world_t + 1e-6), key=lambda s: start[s])
        return {"id": cid, "shot": sid, "t": round(world_t - start[sid], 3), "kind": kind, "what": what, "gain": gain}
    T = A["T"]
    cues = [cue("C01", 0.15, "ding", "the order ticket clips onto the rail", .7), cue("C02", A["T_HOP"] + .02, "tink", "fingertip taps the jar"),
            cue("C03", A["T_SMACK"], "smack", "his hand smacks the jar off the shelf"), cue("C04", A["T_SMACK"] + .05, "rattle", "the shelf shakes", .6),
            cue("C05", A["T_FLAT"], "thud", "he lands flat"), cue("C06", A["T_CATCH"], "catch", "the jar drops into his hands"),
            cue("C07", A["T_BONK"], "bonk", "the second jar bonks his head"), cue("C08", A["T_BONK"] + .45, "tink", "the second jar lands upright", .6)]
    for i, tt in enumerate([T["walkIn"] + .45, T["walkIn"] + 1.0, T["walkIn"] + 1.55, T["walkIn"] + 2.1]):
        cues.append(cue(f"F{i+1:02}", tt, "step", "footstep", .45))
    total = sum(s["dur"] for s in shots)
    sharp_world = [0.15, A["T_HOP"], A["T_SMACK"], A["T_FLAT"], A["T_CATCH"], A["T_BONK"], A["T_BONK"] + .45] + [T["walkIn"] + k for k in (.45, 1.0, 1.55, 2.1)]
    make_ambience(ws / "sound/amb-kitchen.wav", total, sharp_world)   # world time = take time until the end card
    card = sum(s["dur"] for s in shots if s["id"] != "S10")
    plan = {"tempo": 112, "root": 60, "duration": round(total, 3), "duck": sharp_world,
            "sections": [{"from": 0, "to": T["reach"], "mood": "tiptoe"}, {"from": T["reach"], "to": T["hop"], "mood": "tiptoe"},
                         {"from": T["hop"], "to": T["react"], "mood": "build"}, {"from": T["react"], "to": T["back"], "mood": "tiptoe"},
                         {"from": T["back"], "to": A["T_SMACK"], "mood": "chase"}, {"from": A["T_CATCH"], "to": A["T_TIP"] - .2, "mood": "tender"},
                         {"from": A["T_BONK"] + .5, "to": card, "mood": "tiptoe"}],
            "hits": [{"t": A["T_SMACK"] - .25, "kind": "stop"}, {"t": A["T_BONK"], "kind": "sting"}, {"t": card + .6, "kind": "button"}]}
    (ws / "sound/score-plan.json").write_text(json.dumps(plan, indent=1))
    sys.path.insert(0, str(HERE.parents[1] / "scripts")); import score
    score.save(ws / "sound/music-score.wav", score.render(plan))
    cues.insert(0, {"id": "MUS", "shot": "S01", "t": 0, "kind": "music", "what": "original score (scripts/score.py): tiptoe, build, chase, stop, tender, sting, button", "gain": .55})
    cues.insert(0, {"id": "AMB", "shot": "S01", "t": 0, "kind": "amb", "what": "kitchen ambience bed with the sound check through the wall", "gain": 1.0})
    holds = {"S03": [{"from": round(A["HOLD"][0] - start["S03"], 3), "to": round(A["HOLD"][1] - start["S03"], 3), "reason": "comic beat: the stretch held a hand short of the jar"}],
             "S10": [{"from": .55, "to": 3.35, "reason": "end card: the series title holds after its fade-in"}],
             "S08": [{"from": .3, "to": round(A["T_TIP"] - .2 - start["S08"] - .2, 3), "reason": "emotional beat: relief, lying still with the jar"}]}
    ref = Path("studio-output/reference-ig-03/ref.mp4")
    # r5 (owner): a planted-foot window on the tiptoe reach (locked camera), so the foot-drift gate measures the red clogs
    feet = {"S03": {"foot_contacts": [{"rgb": [210, 58, 47], "from": round(A["HOLD"][0] - start["S03"] + .05, 3), "to": round(A["HOLD"][1] - start["S03"] - .05, 3)}]}}
    gates = {"references": {"ref-ig03": {"file": "references/ig03.mp4", "sha256": None,
                                         "thresholds": {"audio_ms": 55, "freeze_s": .35, "frame_delta": .06, "foot_drift_px": 3, "color_delta": 35}}},
             "shots": {s["id"]: {"reference": "ref-ig03", **({"holds": holds[s["id"]]} if s["id"] in holds else {}), **feet.get(s["id"], {})} for s in shots},
             "identity": [{"asset": "HL-CHAR-DEV", "v": 1, "sha256": assets[0]["versions"][0]["sha256"], "shots": [s["id"] for s in shots if s["id"] not in ("S02", "S10")]}]}
    if ref.exists():
        dst = ws / "references/ig03.mp4"
        if not dst.exists():
            shutil.copyfile(ref, dst)
        gates["references"]["ref-ig03"]["sha256"] = sha(dst)
    old = json.loads((ws / "workspace.json").read_text()) if (ws / "workspace.json").exists() else {}
    script = ws / "script/a07.r2.md"
    m = {"profile": "entertainment-ip", "series": "Half Landing", "series_slug": "half-landing", "episode": "A07", "title": "Top Shelf",
         "format": "vertical", "overlay_tag": False, "loop": False,
         "script": {"path": "script/a07.r2.md", "revision": "r2", "sha256": sha(script)},
         "assets": assets, "shots": shots, "variants": [{"id": "ep", "overrides": {}}],
         "audio_cues": cues, "quality_gates": gates, "takes": old.get("takes", [])}
    for k in ("selected", "history"):
        if k in old:
            m[k] = old[k]
    save(ws, m)
    print(json.dumps({"runtime_s": round(end + 3.4, 2), "events": {k: A[k] for k in ("T_HOP", "T_SMACK", "T_FLAT", "T_CATCH", "T_TIP", "T_BONK")}, "shelf_y": sh, "R1": A["R1"], "R2": A["R2"], "R3": A["R3"], "tiptoe_gap_px": A["GAP"]}, indent=1))


if __name__ == "__main__":
    main()
