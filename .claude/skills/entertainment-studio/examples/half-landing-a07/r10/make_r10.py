#!/usr/bin/env python3
"""Build the Half Landing A07 r10 "Bass Drop" workspace (script r3). The approved r9C workspace is read, never changed.

    python3 make_r10.py <new workspace> [--r9 studio-output/half-landing-a07/ws]

The scene file is a07.js (r9C's performance, byte for byte) + drills/drills.js (the owner-reviewed drills) + r10/r10.js
(the r10 timeline: handoff after the crash, the thud schedule, the jar, the wall). Camera keys for the shots r10 keeps from
r9C are copied from r9C's workspace. Beat sheet: docs/m4/A07-bassdrop-step3.md.
"""
import argparse, json, shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
EP = HERE.parent
sys.path.insert(0, str(EP.parents[1] / "scripts"))
from ep_build import save, sha  # noqa: E402

G, SH = 820, 199.6
ASSETS = [("HL-CHAR-DEV", "character"), ("HL-WARD-DEV-APRON", "wardrobe"), ("HL-WARD-DEV-SHOES", "wardrobe"),
          ("HL-LOC-KITCHEN", "location"), ("HL-PROP-SHELF", "prop")]


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("ws"); ap.add_argument("--r9", default="studio-output/half-landing-a07/ws")
    o = ap.parse_args(); ws, r9 = Path(o.ws), Path(o.r9)
    for d in ("assets", "scenes", "script", "sound", "references"):
        (ws / d).mkdir(parents=True, exist_ok=True)
    m9 = json.loads((r9 / "workspace.json").read_text()); cam9 = {s["id"]: s["args"]["cam"] for s in m9["shots"] if "cam" in s.get("args", {})}
    assets = []
    for aid, kind in ASSETS:
        src = EP / "assets" / f"{aid}.v1.json"; dst = ws / "assets" / src.name; shutil.copyfile(src, dst)
        assets.append({"id": aid, "kind": kind, "name": json.loads(src.read_text())["name"], "versions": [{"v": 1, "file": f"assets/{src.name}", "sha256": sha(dst)}]})
    shutil.copyfile(r9 / "scenes/_common.js", ws / "scenes/_common.js")          # r9C's motion windows + common.js
    (ws / "scenes/r10.js").write_text("window.FZ_G_OVERRIDE = 4.2;   // the freeze's groove phase, matched to the r10 timeline\n"
                                      + (EP / "a07.js").read_text() + "\n" + (EP / "drills/drills.js").read_text() + "\n" + (HERE / "r10.js").read_text())
    shutil.copyfile(HERE / "a07cardr10.js", ws / "scenes/a07cardr10.js")
    shutil.copyfile(EP / "script/a07.r3.md", ws / "script/a07.r3.md")
    shutil.copyfile(r9 / "references/ig03.mp4", ws / "references/ig03.mp4")
    mid = (SH + G) / 2
    plan = [   # id, from, to, camera keys [world t, cx, cy, zoom], framing
        ("S01", 0.0, 4.75, cam9["S01"], "WS: ticket and DING, the empty pot, he walks to the shelf and looks up (r9C)"),
        ("S02", 4.75, 6.35, [[4.75, 830, SH - 140, 3.4], [6.35, 830, SH - 140, 3.6]], "insert: the one jar, already overhanging the shelf edge"),   # r10 pass 3: framed 45 px higher (his head crept into the bottom corner)
        ("S03", 6.35, 9.2, cam9["S03"], "MS: tiptoe reach, a hand short; 7.8 s a THUD behind his back: dust, the jar slides (r9C reach)"),
        ("S04", 9.2, 11.3, cam9["S04"], "MWS: the hop lands on a THUD (r9C hop)"),
        ("S05", 11.3, 13.5, [[11.3, 960, G - 420, 1.3], [13.5, 975, G - 420, 1.36]], "MS: he glares at the wall; 12.6 s the wall THUDS back, he flinches"),
        ("S06", 13.5, 16.917, cam9["S06"], "WS: run-in and leap, he misses (r9C)"),
        ("S07", 16.917, 20.9, [[16.917, 799.9, 419.8, 1.31], [18.0, 740, 470, 1.36], [20.9, 730, 470, 1.4]], "MWS low: crash; three thuds twitch the jar, his head tracks; the idea"),
        ("S08", 20.9, 24.6, [[20.9, 840, 470, 1.32], [24.6, 900, 470, 1.3]], "MS: the bass starts; he gets up; goalkeeper under the jar, lands on the 24.0 s thud"),
        ("S09", 24.6, 28.8, [[24.6, 900, 470, 1.3], [28.8, 905, 470, 1.36]], "MS: head bob, shoulders, full groove; the jar creeps every beat (main laugh)"),
        ("S10", 28.8, 34.45, [[28.8, 905, 480, 1.36], [34.45, 910, 470, 1.6]], "MS, slow push-in: the bass cuts; the freeze; look up, brace, nothing, shrug, turn away"),
        ("S11", 34.45, 35.65, [[34.45, 540, 450, .7], [35.65, 520, 450, .72]], "WS: BOOM off the beat; the jar flips over into the pot behind him: plop"),
        ("S12", 35.65, 37.22, [[35.65, 520, 460, .78], [37.22, 540, 460, .8]], "WS: pot, shelf, wall"),
        ("S13", 37.22, 39.45, [[37.22, 1000, 470, 1.25], [39.45, 1010, 470, 1.3]], "MS: he bows to the wall; a polite little thud back"),
        ("S14", 39.45, 41.4, [[39.45, 560, 440, .7], [41.4, 600, 440, .74]], "WS: DING, a longer ticket; the beat returns, he grooves"),
    ]
    end = plan[-1][2]; uses = [{"asset": a, "v": 1} for a, _ in ASSETS]
    shots = [{"id": sid, "scene": "r10", "dur": round(b - a, 3), "framing": fr, "time": {"from": round(a, 3), "to": round(b, 3), "scene_dur": round(end + .5, 3)},
              "args": {"cam": [[round(k[0], 3), round(k[1], 1), round(k[2], 1), k[3]] for k in cam]}, "uses": uses, "lines": []} for sid, a, b, cam, fr in plan]
    shots.append({"id": "S15", "scene": "a07cardr10", "dur": 3.4, "framing": "end card: series name, A07 · BASS DROP", "args": {}, "uses": [], "lines": []})
    start = {s["id"]: s["time"]["from"] for s in shots if "time" in s}
    rel = lambda sid, a, b: {"from": round(a - start[sid], 3), "to": round(b - start[sid], 3)}
    holds = {   # the script's declared holds (owner: hold only where I declare a hold), and the drilled moving holds
        "S03": [{**rel("S03", 7.4, 8.2), "reason": "comic beat: the stretch held a hand short of the jar (r9C)"}],
        "S07": [{**rel("S07", 17.3, 20.5), "reason": "on the floor watching the jar: still body, head tracks each twitch"}],
        "S10": [{**rel("S10", 29.4, 34.45), "reason": "comic freeze in silence (script L06 HOLD): a moving hold with single small changes"}],
        "S12": [{**rel("S12", 35.65, 37.22), "reason": "three looks, each a definite held pause"}],
        "S13": [{**rel("S13", 37.6, 38.3), "reason": "the bow, held"}],
        "S15": [{"from": .55, "to": 3.35, "reason": "end card: the series title holds after its fade-in"}]}
    # planted-foot windows, measured in steady-camera frames: each thud jars the camera for 0.25 s (r10 pass 2: the first
    # windows took in a thud's camera jar, which moves the whole frame, and read 5.9 / 6.0 px of "drift")
    feet = {"S03": {"foot_contacts": [{"rgb": [210, 58, 47], "box": [0, .62, 1, .95], **rel("S03", 7.45, 7.78)}]},           # r9C's tiptoe hold, before the 7.8 s thud
            "S09": {"foot_contacts": [{"rgb": [210, 58, 47], "box": [0, .62, 1, .95], **rel("S09", 24.87, 25.17)}]}}          # goalkeeper planted, between two thuds' camera jars
    ref = m9["quality_gates"]["references"]
    gates = {"references": ref, "shots": {s["id"]: {"reference": "ref-ig03", **({"holds": holds[s["id"]]} if s["id"] in holds else {}), **feet.get(s["id"], {})} for s in shots},
             "identity": [{"asset": "HL-CHAR-DEV", "v": 1, "sha256": assets[0]["versions"][0]["sha256"], "shots": [s["id"] for s in shots if s["id"] not in ("S02", "S15")]}]}
    old = json.loads((ws / "workspace.json").read_text()) if (ws / "workspace.json").exists() else {}
    m = {"profile": "entertainment-ip", "series": "Half Landing", "series_slug": "half-landing", "episode": "A07", "title": "Bass Drop",
         "format": "vertical", "overlay_tag": False, "loop": False,
         "script": {"path": "script/a07.r3.md", "revision": "r3", "sha256": sha(ws / "script/a07.r3.md")},
         "assets": assets, "shots": shots, "variants": [{"id": "ep", "overrides": {}}], "audio_cues": [], "quality_gates": gates, "takes": old.get("takes", [])}
    for k in ("selected", "history"):
        if k in old: m[k] = old[k]
    save(ws, m)
    print(json.dumps({"runtime_s": round(end + 3.4, 2), "shots": len(shots)}))


if __name__ == "__main__":
    main()
