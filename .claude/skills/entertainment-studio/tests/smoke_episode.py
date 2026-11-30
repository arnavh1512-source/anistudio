"""Run one real build, review, and export using the existing pixel storyboard scene."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
from ep_build import load, save
from ep_check import check
from pixel_storyboard import plan, write_workspace


def run(script, workspace, *args):
    subprocess.run([sys.executable, str(SCRIPTS / script), str(workspace), *args], check=True)


with tempfile.TemporaryDirectory(prefix="foundernotes-episode-") as tmp:
    ws = Path(tmp)
    manifest = write_workspace(ws, plan("Hello there. General idea.", min_dur=2.6), kit="night")
    manifest["audio_cues"] = [
        {"id": f"C{i}", "shot": shot["id"], "t": t, "kind": "thunk",
         "temporary": True, "note": "Shared-bank cue for pipeline test"}
        for i, (shot, t) in enumerate(
            ((shot, t) for shot in manifest["shots"] for t in (0, 0.6, 1.2, 1.8)), 1)
    ]
    save(ws, manifest)
    run("ep_build.py", ws, "--precheck")
    assert (ws / "review/precheck/take.jpg").is_file()
    run("ep_build.py", ws)
    result = load(ws)
    take, = result["takes"]
    qc = json.loads((ws / "takes/take-qc.json").read_text(encoding="utf-8"))
    assert take["qc"] == qc["status"] == "PASS", qc
    run("ep_review.py", ws, "--take", take["id"], "--ref", str(ws / take["file"]))
    report = json.loads((ws / "review/auto-review.json").read_text(encoding="utf-8"))
    assert report["take"] == take["id"] and report["sync_total"] == len(manifest["audio_cues"]), report
    assert report["sync_events_total"] == len(manifest["audio_cues"]), report
    assert report["sync_events_ok"] == report["sync_events_total"], report
    motion = report["motion_vs_ref"]
    assert motion["ours"] == motion["ref"], motion
    assert (ws / "review/safezones.jpg").is_file()
    result["selected"] = {
        "take": take["id"],
        "reason": "The pipeline smoke test produced one take for export.",
        "notes": [{"take": take["id"], "t": 0, "observation": "Automated pipeline test only"}],
    }
    save(ws, result)
    run("ep_build.py", ws, "--export")
    export = load(ws)["export"]
    assert export["sha256"] == take["sha256"] and "TEMP-AUDIO" in export["file"], export
    assert not (problems := check(ws)), problems
