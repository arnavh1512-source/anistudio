"""Run one real build, review, and export using the existing pixel storyboard scene."""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1] / "scripts"
sys.path.insert(0, str(SCRIPTS))
from ep_build import load, save, sha
from ep_check import check
from pixel_storyboard import plan, write_workspace


def run(script, workspace, *args):
    subprocess.run([sys.executable, str(SCRIPTS / script), str(workspace), *args], check=True)


with tempfile.TemporaryDirectory(prefix="foundernotes-episode-") as tmp:
    ws = Path(tmp)
    manifest = write_workspace(ws, plan("Hello there. General idea.", min_dur=2.6), kit="night")
    effect_shot = manifest["shots"][1]
    effect_shot["args"]["effects"] = {"testFlash": {"at": .5, "hold": .15, "release": .15, "intensity": .25}}
    scene = ws / "scenes" / f"{effect_shot['scene']}.js"
    handler = f"S[{json.dumps(effect_shot['scene'])}]"
    with scene.open("a", encoding="utf-8") as script:
        script.write(f"""
(() => {{
  const draw = {handler};
  {handler} = (p, t, d, args) => {{
    draw(p, t, d, args);
    colourSwap(x, effectLevel(t, args.effects?.testFlash), '#ffffff');
  }};
}})();
""")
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
    original_media = ws / take["file"]
    qc = json.loads(original_media.with_name("qc.json").read_text(encoding="utf-8"))
    assert take["qc"] == qc["status"] == "PASS", qc
    shot = take["shots"][1]
    window = (shot["start"], shot["start"] + shot["dur"])
    run("ep_review.py", ws, "--take", take["id"], "--ref", str(ws / take["file"]),
        "--shot", shot["id"], "--window", *map(str, window))
    evidence = ws / "review/takes" / take["id"]
    report = json.loads((evidence / "auto-review.json").read_text(encoding="utf-8"))
    assert report["take"] == take["id"] and report["sync_total"] == len(manifest["audio_cues"]), report
    assert report["take_sha256"] == take["sha256"], report
    assert report["audio_provenance_status"] == "verified", report
    assert len(take["audio_provenance"]["sources"]) == len(manifest["audio_cues"]), take
    assert [row["shot"] for row in report["shot_stillness"]] == [s["id"] for s in take["shots"]], report
    assert report["shot_scale_status"] == "not_applicable", report
    assert len(report["shot_scale"]) == len(take["shots"]), report
    assert report["sync_events_total"] == len(manifest["audio_cues"]), report
    assert report["sync_events_ok"] == report["sync_events_total"], report
    assert report["mux_timing"]["status"] == "measured", report
    assert report["mux_timing"]["mix_sha256"] == take["mix_sha256"], report
    assert report["mux_timing"]["max_abs_shift_ms"] <= 10, report
    motion = report["motion_vs_ref"]
    assert motion["ours"] == motion["ref"], motion
    assert motion["take_shot"] == shot["id"] and motion["take_window"] == motion["reference_window"], motion
    assert (evidence / "safezones.jpg").is_file()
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

    result = load(ws)
    result["audio_cues"][0]["gain"] = 0.7
    save(ws, result)
    previous = (evidence / "auto-review.json").read_bytes()
    for script, args in [("ep_review.py", []), ("ep_build.py", ["--export"])]:
        stale = subprocess.run([sys.executable, str(SCRIPTS / script), str(ws), *args],
                               capture_output=True, text=True)
        assert stale.returncode != 0 and "audio cues changed" in stale.stderr, stale
    assert (evidence / "auto-review.json").read_bytes() == previous

    del result["audio_cues"][0]["gain"]
    result["shots"][1]["args"]["effects"]["testFlash"]["intensity"] = .5
    save(ws, result)
    for script, args in [("ep_review.py", []), ("ep_build.py", ["--export"])]:
        stale = subprocess.run([sys.executable, str(SCRIPTS / script), str(ws), *args],
                               capture_output=True, text=True)
        assert stale.returncode != 0 and "P02: built from an outdated render" in stale.stderr, stale
    rebuilt = subprocess.run([sys.executable, str(SCRIPTS / "ep_build.py"), str(ws)],
                             capture_output=True, text=True, check=True)
    assert "P01: reused" in rebuilt.stdout and "P02: RENDERED" in rebuilt.stdout, rebuilt.stdout
    result = load(ws)
    updated, = result["takes"]
    assert updated["qc"] == "PASS", updated
    assert updated["shots"][0]["clip_sha256"] == take["shots"][0]["clip_sha256"]
    assert updated["shots"][1]["clip_sha256"] != take["shots"][1]["clip_sha256"]
    assert updated["sha256"] != take["sha256"]
    assert updated["file"] != take["file"]
    assert sha(original_media) == take["sha256"]
    assert "selected" not in result and "export" not in result
    assert (evidence / "auto-review.json").read_bytes() == previous
    assert not (problems := check(ws)), problems
    print(rebuilt.stdout)
