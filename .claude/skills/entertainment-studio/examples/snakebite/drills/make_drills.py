#!/usr/bin/env python3
"""Inside a Snakebite drill workspace: one shot per drill attempt, on a pixel storyboard workspace.

    python3 make_drills.py <ws made by pixel_storyboard.py> [drill:v:seconds ...]

Default: every drill's current attempt. drills.js is copied to scenes/snk.js (render keys hash it).
"""
import json, shutil, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "scripts"))
from ep_build import save  # noqa: E402

DEFAULT = ["cutaway:1:4.2", "lymph:A:4.0", "lymph:B:4.0", "viper:1:6.2", "nerve:1:6.0", "antibody:1:4.0"]


def main(ws, specs):
    ws = Path(ws); m = json.loads((ws / "workspace.json").read_text())
    shutil.copyfile(HERE / "drills.js", ws / "scenes/snk.js")
    (ws / "scenes/story.js").unlink(missing_ok=True)
    shots = []
    for i, s in enumerate(specs or DEFAULT, 1):
        drill, v, dur = s.split(":")
        shots.append({"id": f"D{i:02d}-{drill}-{v}", "scene": "snk", "dur": float(dur), "framing": f"drill {drill} attempt {v}", "lines": [],
                      "args": {"drill": drill, "v": v}, "uses": [{"asset": "PX-STYLE-KIT", "v": 1}]})
    m["shots"] = shots; m["title"] = "Snakebite drills"; save(ws, m)
    print(json.dumps([s["id"] for s in shots]))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2:])
