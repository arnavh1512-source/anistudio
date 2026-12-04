#!/usr/bin/env python3
"""Inside a Snakebite film workspace (step 6), on a pixel storyboard workspace.

    python3 make_film.py <ws made by pixel_storyboard.py>

scenes/snkfilm.js = drills/drills.js + board/board.js + film/film.js. One shot per beat; each plays its stretch of the 62-s scene.
Quality gates: reference ig-07 (the pixel reference studied for the cutaway), declared holds, no character identity asset (the
palette identity check lives in the scene's window.AUDIT, read by the contact audit).
"""
import json, shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
EX = HERE.parent
sys.path.insert(0, str(EX.parents[1] / "scripts"))
from ep_build import save, sha  # noqa: E402

REPO = EX.parents[4]
BEATS = [("S01", 0.0, 5.0, "hook: the strike"), ("S02", 5.0, 12.0, "injection: fangs, venom into tissue"), ("S03", 12.0, 20.0, "spread: lymph, still vs moving"),
         ("S04", 20.0, 26.0, "vipers: tissue"), ("S05", 26.0, 32.0, "vipers: clotting snaps"), ("S06", 32.0, 38.0, "cobras and kraits: the gap"),
         ("S07", 38.0, 44.0, "cobras and kraits: face and breathing"), ("S08", 44.0, 52.0, "antivenom"), ("S09", 52.0, 58.5, "takeaway: hours, hospital"),
         ("S10", 58.5, 62.0, "source card")]


def main(ws):
    ws = Path(ws); m = json.loads((ws / "workspace.json").read_text())
    (ws / "scenes/snkfilm.js").write_text("\n".join((EX / f).read_text() for f in ("drills/drills.js", "board/board.js", "film/film.js")))
    (ws / "scenes/story.js").unlink(missing_ok=True)
    (ws / "references").mkdir(exist_ok=True); ref = ws / "references/ig07.mp4"; shutil.copyfile(REPO / "studio-output/reference-ig-07/ref.mp4", ref)
    shots = [{"id": i, "scene": "snkfilm", "dur": round(b - a, 3), "framing": f, "lines": [], "args": {},
              "time": {"from": a, "to": b, "scene_dur": 62.0}, "uses": [{"asset": "PX-STYLE-KIT", "v": 1}]} for i, a, b, f in BEATS]
    holds = {"S10": [{"from": .3, "to": 3.4, "reason": "source card: text held for reading"}],
             "S09": [{"from": 0.0, "to": 6.5, "reason": "the clock steps every 0.5 s (a stepped clock, held between ticks)"}]}
    m["quality_gates"] = {"references": {"ref-ig07": {"file": "references/ig07.mp4", "sha256": sha(ref),
                          "thresholds": {"audio_ms": 55, "freeze_s": 0.35, "frame_delta": 0.06, "foot_drift_px": 3, "color_delta": 35}}},
                          "shots": {s["id"]: {"reference": "ref-ig07", **({"holds": holds[s["id"]]} if s["id"] in holds else {})} for s in shots}}
    m.update({"shots": shots, "title": "Inside a Snakebite", "series": "Think! pixel pilot", "series_slug": "think-pixel", "episode": "P01"})
    save(ws, m); print(json.dumps({"shots": len(shots), "runtime_s": 62.0}))


if __name__ == "__main__":
    main(sys.argv[1])
