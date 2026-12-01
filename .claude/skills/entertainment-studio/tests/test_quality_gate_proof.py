"""Encode controlled takes and exercise the review, ledgers and export gates."""
import json
import subprocess
import tempfile
import unittest
import wave
from pathlib import Path
from unittest.mock import patch

import numpy as np
from PIL import Image, ImageDraw

from test_ep_check import workspace
from ep_build import export, save, sha
from ep_review import review
from record_lesson import record


def make_take(ws, manifest, mode):
    frames = []
    for i in range(24 if mode == "broken" else 36):
        image = Image.new("RGB", (96, 96), (24, 26, 38))
        draw = ImageDraw.Draw(image)
        step = 0 if mode in ("frozen", "hold") else i
        draw.rectangle((8+step, 22, 22+step, 48), fill=(32, 218, 74) if (mode != "identity" or i < 18) else (210, 191, 31))
        foot = 22 + (i//2 if mode == "foot" else 0)
        draw.rectangle((foot, 62, foot+8, 69), fill=(223, 39, 43))
        frames.append(image.tobytes())
    sr = 16000
    signal = np.zeros(int(sr * 1.2), dtype="<i2")
    onset = int(sr * (.44 if mode == "audio" else .40))
    signal[onset:onset+640] = (13000 * np.sin(np.arange(640) * .41)).astype("<i2")
    wav = ws / "proof.wav"
    with wave.open(str(wav), "wb") as writer:
        writer.setparams((1, 2, sr, 0, "NONE", "not compressed"))
        writer.writeframes(signal.tobytes())
    path = ws / f"{mode}.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "96x96",
                    "-r", "30", "-i", "-", "-i", str(wav), "-c:v", "libx264", "-crf", "14",
                    "-pix_fmt", "yuv420p", "-c:a", "aac", str(path)], input=b"".join(frames), check=True)
    manifest["takes"][0].update(file=path.name, sha256=sha(path))
    save(ws, manifest)
    return path


def prove(ws):
    ws, m = workspace(ws)
    shot, = m["shots"][:1]
    shot["dur"] = 1.2
    m["shots"] = [shot]
    m["variants"] = [{"id": "proof", "overrides": {}}]
    m["takes"] = [{"id": "T-proof", "variant": "proof", "duration": 1.2,
                   "shots": [{"id": "S01", "start": 0, "dur": 1.2}]}]
    m["audio_cues"][0]["t"] = .4
    m["selected"] = {"take": "T-proof", "reason": "Controlled gate fixture", "notes": []}
    ref = make_take(ws, m, "reference")
    aid = m["assets"][0]
    m["quality_gates"] = {"references": {"fixture": {"file": ref.name, "sha256": sha(ref), "thresholds": {
        "audio_ms": 55, "freeze_s": .20, "frame_delta": .06, "foot_drift_px": 2, "color_delta": 35}}},
        "shots": {"S01": {"reference": "fixture", "thresholds": {"audio_ms": 30},
                          "foot_contacts": [{"rgb": [223,39,43], "from": .1, "to": .7}],
                          "identity_features": [{"rgb": [32,218,74], "from": .1, "to": 1.1}]}},
        "identity": [{"asset": aid["id"], "v": 1, "sha256": aid["versions"][0]["sha256"], "shots": ["S01"]}]}
    cases = {"audio": "audio_offset", "foot": "foot_contact_drift", "frozen": "frozen_render",
             "broken": "broken_render", "identity": "identity_continuity"}
    ledger = ws / "review/ledger"
    outputs = {}
    with patch("ep_review.shot_scale", return_value=("not_applicable", [])):
        for mode, expected in cases.items():
            path = make_take(ws, m, mode)
            result = review(ws)["quality_gates"]
            assert result["status"] == "blocked" and expected in {x["rule"] for x in result["findings"]}, result
            try:
                export(ws)
            except SystemExit as error:
                assert "objective quality blocks" in str(error), str(error)
            else:
                raise AssertionError(f"Broken {mode} take exported")
            outputs[mode] = {"sha256": sha(path), "gate": result["status"], "rules": [x["rule"] for x in result["findings"]]}
        good = make_take(ws, m, "good")
        result = review(ws)["quality_gates"]
        assert result["status"] == "pass", result
        export(ws)
        outputs["good"] = {"sha256": sha(good), "gate": result["status"], "exported": True}
        manifest_rule = m["quality_gates"]["shots"]["S01"]
        manifest_rule["holds"] = [{"from": 0, "to": 1.2, "reason": "Deliberate comedy pause"}]
        make_take(ws, m, "hold")
        result = review(ws)["quality_gates"]
        assert result["status"] == "needs_review" and not result["findings"], result
        export(ws)
        outputs["hold"] = {"gate": result["status"], "notes": result["notes"]}
        try:
            review(ws, "T-missing")
        except SystemExit:
            pass
        else:
            raise AssertionError("Missing take was not rejected")
    lesson = {"type": "recipe", "video_id": "M2-proof", "summary": "Restore the pinned character color",
              "cause": "A continuity color changed", "action": "Restore the pinned character palette",
              "evidence": "Controlled encoded good take", "verification": "M2 measured gate passed",
              "media_file": str(good), "media_sha256": sha(good), "shot": "S01", "time_s": .1, "improved": True}
    record(lesson, ledger)
    try:
        record({**lesson, "media_sha256": "invalid"}, ledger)
    except ValueError:
        pass
    else:
        raise AssertionError("Stale lesson evidence was not rejected")
    one = json.loads((ledger / "production_ledger.json").read_text(encoding="utf-8"))
    two = json.loads((ledger / "skill_evaluations.json").read_text(encoding="utf-8"))
    assert one["attempts"] == two["attempts"] and len(one["attempts"]) == 10
    assert [x["outcome"] for x in one["attempts"]] == ["blocked"]*5 + ["pass", "needs_review", "failed", "recorded", "failed"]
    assert one["attempts"][5]["findings"][0]["improved"] is True
    assert one["attempts"][8]["media_sha256"] == sha(good)
    assert one["videos"] == two["reviews"] == []
    return outputs


class QualityGateProof(unittest.TestCase):
    def test_encoded_gate_failures_good_take_and_both_ledgers(self):
        with tempfile.TemporaryDirectory() as scratch:
            prove(Path(scratch))
