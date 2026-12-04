#!/usr/bin/env python3
"""Inside a Snakebite storyboard workspace: one 1-s shot per still (10 stills + the end card).

    python3 make_board.py <ws made by pixel_storyboard.py>
"""
import json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parents[2] / "scripts"))
from ep_build import save  # noqa: E402


def main(ws):
    ws = Path(ws); m = json.loads((ws / "workspace.json").read_text())
    (ws / "scenes/board.js").write_text((HERE.parent / "drills/drills.js").read_text() + "\n" + (HERE / "board.js").read_text())
    (ws / "scenes/story.js").unlink(missing_ok=True)
    m["shots"] = [{"id": f"B{n:02d}", "scene": "board", "dur": 1.0, "framing": f"storyboard still {n}", "lines": [], "args": {"p": n},
                   "uses": [{"asset": "PX-STYLE-KIT", "v": 1}]} for n in range(1, 12)]
    m["title"] = "Snakebite storyboard"; save(ws, m); print(len(m["shots"]), "stills")


if __name__ == "__main__":
    main(sys.argv[1])
