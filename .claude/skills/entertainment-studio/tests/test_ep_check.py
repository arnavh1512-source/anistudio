"""Entertainment checks: every link from script to export must hold, and only Entertainment IP workspaces use them."""
import hashlib, json, sys, tempfile, unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import ep_build  # noqa: E402
from ep_check import check  # noqa: E402

sha = lambda p: hashlib.sha256(Path(p).read_bytes()).hexdigest()


def workspace(td, temporary=True):
    ws = Path(td)
    for d in ("script", "assets", "scenes", "takes/clips", "export"):
        (ws / d).mkdir(parents=True, exist_ok=True)
    (ws / "script/ep.r1.md").write_text("A03-L01 The spoon slips.\n")
    (ws / "assets/HL-PROP-SPOON.v1.json").write_text('{"length": 170}')
    (ws / "scenes/_common.js").write_text("// helpers\n")
    (ws / "scenes/s01.js").write_text("S.s01=()=>{};\n")
    (ws / "scenes/s02.js").write_text("S.s02=()=>{};\n")
    uses = [{"asset": "HL-PROP-SPOON", "v": 1}]
    m = {"profile": "entertainment-ip", "series": "Half Landing", "series_slug": "half-landing", "episode": "A03",
         "script": {"path": "script/ep.r1.md", "revision": "r1", "sha256": sha(ws / "script/ep.r1.md")},
         "assets": [{"id": "HL-PROP-SPOON", "kind": "prop", "versions": [{"v": 1, "file": "assets/HL-PROP-SPOON.v1.json", "sha256": sha(ws / "assets/HL-PROP-SPOON.v1.json")}]}],
         "shots": [{"id": "S01", "scene": "s01", "dur": 1.0, "uses": uses}, {"id": "S02", "scene": "s02", "dur": 0.8, "uses": uses}],
         "audio_cues": [{"id": "C01", "shot": "S01", "t": 0.5, "kind": "thunk", "temporary": temporary, "note": "no approved sound yet" if temporary else ""}],
         "variants": [{"id": "short", "overrides": {"S02": {"dur": 0.4}}}, {"id": "long", "overrides": {"S02": {"dur": 1.2}}}]}
    m["takes"] = []
    for v in m["variants"]:
        rows = []
        for s in ep_build.resolve(m, v["id"]):
            key = ep_build.render_key(ws, m, s)
            clip = ws / f"takes/clips/{s['id']}-{key}.mp4"
            clip.write_bytes(key.encode())
            rows.append({"id": s["id"], "render_key": key, "clip": str(clip.relative_to(ws)), "clip_sha256": sha(clip)})
        take = ws / f"takes/{v['id']}.mp4"
        take.write_bytes(v["id"].encode())
        m["takes"].append({"id": f"T-{v['id']}", "variant": v["id"], "file": str(take.relative_to(ws)), "sha256": sha(take),
                           "shots": rows, "render_key_version": ep_build.RENDER_KEY_VERSION})
    m["selected"] = {"take": "T-long", "reason": "the long hold lets the relief land before the reveal reverses it",
                     "notes": [{"take": "T-long", "t": 4.6, "observation": "relief reads"}]}
    out = ws / f"export/half-landing-a03-animatic{'_TEMP-AUDIO' if temporary else ''}.mp4"
    out.write_bytes(b"long")
    m["export"] = {"file": str(out.relative_to(ws)), "from_take": "T-long", "sha256": sha(out)}
    (ws / "workspace.json").write_text(json.dumps(m))
    return ws, m


def save(ws, m):
    (ws / "workspace.json").write_text(json.dumps(m))


class EpCheck(unittest.TestCase):
    def test_linked_workspace_passes(self):
        with tempfile.TemporaryDirectory() as td:
            ws, _ = workspace(td)
            self.assertEqual(check(ws), [])

    def test_think_workspaces_are_not_entertainment(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            m["profile"] = "think"; save(ws, m)
            self.assertIn("Think!", check(ws)[0])

    def test_product_ad_pins_identity_and_product_before_render(self):
        import runpy
        make_workspace = runpy.run_path(str(Path(__file__).resolve().parents[1] / "examples/make_dial_ad.py"))["make_workspace"]
        with tempfile.TemporaryDirectory() as td:
            ws = Path(td)
            make_workspace(ws)
            m = ep_build.load(ws)
            self.assertEqual(sum(shot["dur"] for shot in m["shots"]), 30)
            self.assertEqual(check(ws, plan_only=True), [])
            m["shots"][2]["uses"].pop()
            m["shots"][3]["ad_beat"] = "need"
            save(ws, m)
            errors = check(ws, plan_only=True)
            self.assertTrue(any("A03 must use the pinned ad product version" in e for e in errors))
            self.assertTrue(any("must progress" in e for e in errors))
            with self.assertRaisesRegex(SystemExit, "Product ad plan failed"):
                ep_build.build(ws)

    def test_product_ad_export_requires_a_review_of_the_current_take(self):
        import runpy
        make_workspace = runpy.run_path(str(Path(__file__).resolve().parents[1] / "examples/make_dial_ad.py"))["make_workspace"]
        with tempfile.TemporaryDirectory() as td:
            ws = Path(td)
            make_workspace(ws)
            m = ep_build.load(ws)
            m["takes"] = [{"id": "T-spot", "sha256": "current"}]
            m["selected"] = {"take": "T-spot"}
            report = ws / "review/takes/T-spot/auto-review.json"
            report.parent.mkdir(parents=True)
            report.write_text('{"take":"T-spot","take_sha256":"previous"}', encoding="utf-8")
            save(ws, m)
            with self.assertRaisesRegex(SystemExit, "Review the current product ad take"):
                ep_build.export(ws)
            report.write_text('{"take":"T-spot","take_sha256":"current"}', encoding="utf-8")
            m["takes"][0]["qc"] = "FAIL"
            save(ws, m)
            with self.assertRaisesRegex(SystemExit, "blocking QC findings"):
                ep_build.export(ws)

    def test_edited_script_or_asset_breaks_the_pin(self):
        with tempfile.TemporaryDirectory() as td:
            ws, _ = workspace(td)
            (ws / "assets/HL-PROP-SPOON.v1.json").write_text('{"length": 200}')
            self.assertTrue(any("make a new version" in e for e in check(ws)))

    def test_malformed_asset_id_and_unregistered_version(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            m["assets"][0]["id"] = "spoon"; save(ws, m)
            errs = check(ws)
            self.assertTrue(any("stable" in e for e in errs))
            self.assertTrue(any("not a registered asset version" in e for e in errs))

    def test_variants_may_only_change_timing(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            m["variants"][0]["overrides"]["S02"]["scene"] = "s01"; save(ws, m)
            self.assertTrue(any("only change timing" in e for e in check(ws)))

    def test_temporary_sound_needs_a_note_and_a_labelled_export(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            m["audio_cues"][0]["note"] = ""; save(ws, m)
            self.assertTrue(any("no note" in e for e in check(ws)))
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            m["export"]["file"] = "export/half-landing-a03-animatic.mp4"; (ws / m["export"]["file"]).write_bytes(b"long"); save(ws, m)
            self.assertTrue(any("TEMP-AUDIO" in e for e in check(ws)))

    def test_revised_shot_marks_only_that_shot_stale(self):
        with tempfile.TemporaryDirectory() as td:
            ws, _ = workspace(td)
            (ws / "scenes/s01.js").write_text("S.s01=()=>{ /* revised */ };\n")
            errs = check(ws)
            self.assertTrue(errs)
            self.assertTrue(all(" S01:" in e for e in errs), errs)

    def test_scene_edits_block_export_of_a_current_format_take(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            export = ws / m["export"]["file"]
            original = export.read_bytes()
            (ws / "scenes/s02.js").write_text("S.s02=()=>{ /* revised */ };\n")
            with self.assertRaisesRegex(SystemExit, "S02: built from an outdated render"):
                ep_build.export(ws)
            self.assertEqual(export.read_bytes(), original)

    def test_picture_key_tracks_tag_changes_only_when_visible(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            shot = m["shots"][0]
            base = ep_build.render_key(ws, m, shot)
            m["audio_cues"][0]["temporary"] = False
            self.assertNotEqual(ep_build.render_key(ws, m, shot), base)
            m["overlay_tag"] = False
            no_tag = ep_build.render_key(ws, m, shot)
            m["audio_cues"][0]["temporary"] = True
            self.assertEqual(ep_build.render_key(ws, m, shot), no_tag)

    def test_paper_grain_override_changes_only_the_opted_out_shot(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            shot = m["shots"][0]
            base = ep_build.render_key(ws, m, shot)
            self.assertEqual(ep_build.render_key(ws, m, {**shot, "paper_grain": True}), base)
            self.assertNotEqual(ep_build.render_key(ws, m, {**shot, "paper_grain": False}), base)

    def test_replacing_a_shared_scene_image_changes_the_picture_key(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            folder = ws / "scenes/img"
            folder.mkdir()
            image = folder / "test-image.png"
            image.write_bytes(b"first")
            (ws / "scenes/_common.js").write_text("const plate = 'test-image.png';\n")
            shot = m["shots"][0]
            old = ep_build.render_key(ws, m, shot)
            legacy = ep_build.render_key(ws, m, shot, version=1)
            image.write_bytes(b"second")
            self.assertNotEqual(ep_build.render_key(ws, m, shot), old)
            self.assertEqual(ep_build.render_key(ws, m, shot, version=1), legacy)

    def test_export_must_be_the_selected_take(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            m["export"]["from_take"] = "T-short"; save(ws, m)
            self.assertTrue(any("not the selected take" in e for e in check(ws)))

    def test_selection_needs_a_reason_and_timestamped_notes(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            m["selected"]["reason"] = "better"; m["selected"]["notes"] = []; save(ws, m)
            errs = check(ws)
            self.assertTrue(any("reason" in e for e in errs))
            self.assertTrue(any("timestamps" in e for e in errs))

    def test_audio_note_edits_preserve_the_take_but_mix_edits_mark_it_stale(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            cues = m["audio_cues"]
            for take in m["takes"]:
                take["audio_provenance"] = ep_build.audio_provenance(ep_build.audio_inputs(ws, cues))
            cues[0]["note"] = "Updated review note"
            save(ws, m)
            self.assertEqual(check(ws), [])
            cues[0]["gain"] = 0.7
            save(ws, m)
            self.assertEqual(sum("audio cues changed" in err for err in check(ws)), 2)
            with self.assertRaisesRegex(SystemExit, "audio cues changed"):
                ep_build.export(ws)

    def test_replacing_a_foley_file_invalidates_the_take_even_with_same_filename(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            sound = ws / "sound"
            sound.mkdir()
            foley = sound / "thunk-local.wav"
            foley.write_bytes(b"first source")
            take = m["takes"][0]
            take["audio_provenance"] = ep_build.audio_provenance(ep_build.audio_inputs(ws, m["audio_cues"]))
            foley.write_bytes(b"second source")
            save(ws, m)
            self.assertTrue(any("foley source changed" in e for e in check(ws)))
            foley.unlink()
            self.assertTrue(any("foley source changed" in e for e in check(ws)))

    def test_failed_second_variant_does_not_replace_a_completed_build(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            manifest = ws / "workspace.json"
            original = manifest.read_bytes()
            old_take = ws / m["takes"][0]["file"]
            old_export = ws / m["export"]["file"]
            calls = []

            def build_variant(_ws, _manifest, variant, _inputs, output):
                calls.append(variant)
                if variant == "long":
                    raise RuntimeError("second variant failed after first assembled")
                output.mkdir()
                (output / "take.mp4").write_bytes(b"unpublished replacement")
                return {"id": f"T-{variant}"}, []

            with patch.object(ep_build, "build_take", side_effect=build_variant):
                with self.assertRaisesRegex(RuntimeError, "second variant failed"):
                    ep_build.build(ws)
            self.assertEqual(calls, ["short", "long"])
            self.assertEqual(manifest.read_bytes(), original)
            self.assertEqual(old_take.read_bytes(), b"short")
            self.assertEqual(old_export.read_bytes(), b"long")
            self.assertEqual(list((ws / "takes/builds").iterdir()), [])
            self.assertEqual(list((ws / "takes").glob(".stage-*")), [])



class CueFiles(unittest.TestCase):
    def test_episode_foley_comes_before_the_shared_bank(self):
        with tempfile.TemporaryDirectory() as td:
            ws = Path(td); (ws / "sound").mkdir()
            (ws / "sound/thunk-own.wav").write_bytes(b"x")
            self.assertEqual(ep_build.cue_file(ws, {"kind": "thunk"}).name, "thunk-own.wav")
            self.assertTrue(ep_build.cue_file(ws, {"kind": "whoosh"}).is_relative_to(ep_build.SFX))
            with self.assertRaises(SystemExit):
                ep_build.cue_file(ws, {"id": "C9", "kind": "nosuchsound"})

    def test_a_cue_can_stop_on_an_action(self):
        self.assertNotIn("atrim", ep_build.cue_filter(0, {"kind": "creak"}, 500))
        f = ep_build.cue_filter(2, {"kind": "creak", "dur": 0.5, "gain": 0.6}, 6750)
        self.assertTrue(f.startswith("[2]atrim=0:0.5,afade=t=out:st=0.470"))
        self.assertIn("adelay=6750|6750,volume=0.6[a2]", f)

    def test_cue_length_must_be_positive(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            m["audio_cues"][0]["dur"] = 0; save(ws, m)
            self.assertTrue(any("dur must be" in e for e in check(ws)))


class VerticalPages(unittest.TestCase):
    def test_repeated_shot_pages_reuse_unchanged_fonts(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            shot = m["shots"][0]
            ep_build.shot_page(ws, m, shot, "k1")
            with patch.object(ep_build.shutil, "copy", wraps=ep_build.shutil.copy) as copy:
                ep_build.shot_page(ws, m, shot, "k2")
                self.assertTrue(copy.called)
                self.assertFalse(any(Path(c.args[0]).suffix == ".ttf" for c in copy.call_args_list))

    def test_vertical_reel_page_and_key(self):
        with tempfile.TemporaryDirectory() as td:
            ws, m = workspace(td)
            shot = m["shots"][0]
            land = ep_build.render_key(ws, m, shot)
            html = ep_build.shot_page(ws, m, shot, "k1").read_text(encoding="utf-8")
            self.assertIn('width="1920" height="1080"', html)
            m.update(format="vertical", overlay_tag=False)
            self.assertNotEqual(ep_build.render_key(ws, m, shot), land)   # a vertical render never reuses a landscape clip
            html = ep_build.shot_page(ws, m, shot, "k2").read_text(encoding="utf-8")
            self.assertIn('width="1080" height="1920"', html)
            self.assertIn("const W=1080,H=1920", html)
            self.assertNotIn("logo.png", html)
            self.assertIn('"tag": ""', (ws / "film/shot_k2.js").read_text(encoding="utf-8"))


class ReviewMeasures(unittest.TestCase):
    def test_onsets_and_matching(self):
        import numpy as np, ep_review
        sr = 16000; a = np.zeros(sr * 2)
        for t in (0.5, 1.2):
            i = int(t * sr); a[i:i + 1600] = 0.5 * np.sin(np.arange(1600) * 0.3)
        found = ep_review.onsets(a, sr)
        self.assertEqual(found, [0.5, 1.2])
        rows = ep_review.match([("C1", 0.5), ("C2", 1.23), ("C3", 1.9)], found)
        self.assertEqual([r["ok"] for r in rows], [True, True, False])

    def test_phone_low_share(self):
        import numpy as np, wave, ep_review
        with tempfile.TemporaryDirectory() as td:
            for name, hz in (("sub", 45), ("mid", 900)):
                sr = 16000; a = (0.5 * np.sin(2 * np.pi * hz * np.arange(sr) / sr) * 32767).astype(np.int16)
                w = wave.open(f"{td}/{name}.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes(a.tobytes()); w.close()
            self.assertGreater(ep_review.low_share(f"{td}/sub.wav"), 95)
            self.assertLess(ep_review.low_share(f"{td}/mid.wav"), 5)

    def test_opening_cue_is_detected_without_a_lead_in(self):
        import numpy as np, ep_review
        samples = np.zeros(16000)
        samples[:160] = .5
        self.assertEqual(ep_review.onsets(samples, 16000), [0.0])
        self.assertEqual(ep_review.onsets(np.zeros(16000), 16000), [])

    def test_different_events_cannot_share_an_onset(self):
        from ep_review import match
        cues = [("kick", 0.500), ("chop", 0.520), ("layer", 0.500)]
        rows = match(cues, [0.500])
        self.assertEqual([r["onset"] for r in rows], [0.500, None, 0.500])

    def test_matching_prefers_two_valid_events_over_one_closer_match(self):
        from ep_review import match
        rows = match([("first", 0.050), ("second", 0.100)], [0.000, 0.060])
        self.assertEqual([r["error_ms"] for r in rows], [-50, -40])

    def test_nearby_timing_does_not_double_count_or_pass_a_late_candidate(self):
        from ep_review import diagnose_sync
        cues = [("on", .2), ("early", .5), ("late", .8), ("layer", .8), ("missing", 1.01)]
        rows = diagnose_sync(cues, [.21, .42, .87])
        self.assertEqual([r["status"] for r in rows], ["on_time", "early", "late", "late", "unmatched"])
        self.assertEqual([r.get("candidate_error_ms") for r in rows], [None, -80, 70, 70, None])
        self.assertEqual([r["ok"] for r in rows], [True, False, False, False, False])

    def test_source_overlap_accounts_for_trim_and_gain(self):
        import numpy as np
        from ep_review import cue_overlap
        inputs = [({"id": "bed", "kind": "room", "shot": "s", "t": 0, "dur": .6, "gain": .5}, "bed"),
                  ({"id": "cut", "kind": "room", "shot": "s", "t": 0, "dur": .4}, "bed"),
                  ({"id": "hit", "kind": "thunk", "shot": "s", "t": .5}, "hit"),
                  ({"id": "later", "kind": "thunk", "shot": "s", "t": .7}, "hit")]
        src = {"bed": (np.ones(1000), 1000), "hit": (np.full(50, .5), 1000)}
        rows = cue_overlap(inputs, {"s": 0}, src)
        self.assertEqual(rows["hit"], {"overlapping_cues": ["bed"], "overlap_relative_db": 0.0, "masking_risk": True})
        self.assertEqual(rows["later"]["overlapping_cues"], [])
        self.assertIsNone(rows["later"]["masking_risk"])

    def test_mux_diagnostics_skip_old_or_replaced_mix(self):
        from ep_review import mux_timing
        with tempfile.TemporaryDirectory() as td:
            video = Path(td) / "take.mp4"
            self.assertEqual(mux_timing({}, video, []), {"status": "unavailable"})
            mix = video.with_name("mix.wav")
            mix.write_bytes(b"replacement")
            self.assertEqual(mux_timing({"mix_sha256": "old"}, video, []), {"status": "stale"})

    def test_contact_sheet_does_not_stretch_square_or_landscape_frames(self):
        from PIL import Image
        from ep_review import contact_sheet
        for size, tile in [((1920, 1080), (384, 216)), ((1080, 1080), (384, 384))]:
            frame = Image.new("RGB", size, "blue")
            sheet = contact_sheet([("S01", 0.5, frame)] * 5)
            self.assertEqual(sheet.size, (tile[0] * 4, tile[1] * 2))
            self.assertEqual(sheet.getpixel((100, tile[1] - 4)), (0, 0, 255))

    def test_shot_stillness_excludes_the_cut_and_handles_short_shots(self):
        import numpy as np
        from ep_review import shot_stillness
        shots = [{"id": "A", "start": 0, "dur": 3/30},
                 {"id": "B", "start": 3/30, "dur": 3/30},
                 {"id": "C", "start": 6/30, "dur": 1/30}]
        result = shot_stillness(shots, np.array([True, True, False, True, False, False]), 1)
        self.assertEqual([row["still_steps_pct"] for row in result], [100, 50, None])

    def test_zero_motion_reference_can_be_reported(self):
        import ep_review
        ours = dict(motion_pct=4, camera_moves=0, cuts=1)
        ref = dict(motion_pct=0, camera_moves=0, cuts=0)
        report = ep_review.motion_gap(ours, ref)
        self.assertIsNone(report["gap"]["motion_pct"])
        self.assertIn("reference has zero measured motion", ep_review.motion_line(report))

    def test_loop_seam(self):
        from PIL import Image
        import ep_review
        a = Image.new("RGB", (100, 200), "white"); b = a.copy(); c = Image.new("RGB", (100, 200), "black")
        self.assertEqual(ep_review.seam(a, b), 0.0)
        self.assertEqual(ep_review.seam(a, c), 100.0)

if __name__ == "__main__":
    unittest.main()


class LoopSeam(unittest.TestCase):
    def test_a_moving_loop_is_seamless_when_the_jump_looks_like_any_step(self):
        import ep_review
        self.assertTrue(ep_review.loop_ok(0.4, 0.0))      # a hold loop: frames match
        self.assertTrue(ep_review.loop_ok(2.7, 3.5))      # constant motion: the jump is an ordinary step
        self.assertFalse(ep_review.loop_ok(12.0, 3.5))    # a real cut at the seam


class RefCompare(unittest.TestCase):
    def test_time_pairs(self):
        import ref_compare
        self.assertEqual(ref_compare.pairs(["1.3", "22.5:22.0"]), [(1.3, 1.3), (22.5, 22.0)])


class ClipCache(unittest.TestCase):
    def test_broken_clip_is_not_playable(self):
        import tempfile, importlib.util, pathlib
        spec = importlib.util.spec_from_file_location("ep_build", pathlib.Path(__file__).resolve().parents[1] / "scripts/ep_build.py")
        eb = importlib.util.module_from_spec(spec); spec.loader.exec_module(eb)
        with tempfile.TemporaryDirectory() as d:
            bad = pathlib.Path(d) / "x.mp4"; bad.write_bytes(b"not a video")
            self.assertFalse(eb.playable(bad))


class StickRules(unittest.TestCase):
    def test_elbows_fold_forward_knees_back(self):
        import subprocess, pathlib
        js = (pathlib.Path(__file__).resolve().parents[1] / "engine/shots.js").read_text(encoding="utf-8")
        code = js + ";const r=stickRules({af1:.9,af2:-.7,ab1:-1.6,ab2:-1.3,lf2:.4,lb2:-.2});console.log(JSON.stringify(r))"
        out = subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout
        r = json.loads(out)
        self.assertEqual(r["af2"], .7)      # a hanging/forward arm never bends backwards
        self.assertEqual(r["ab2"], -1.3)    # a raised arm may fold either way
        self.assertEqual(r["lf2"], -.4)     # knees bend backwards
        self.assertEqual(r["lb2"], -.2)


class Techniques(unittest.TestCase):
    def test_dive_and_camera(self):
        import subprocess, pathlib
        js = (pathlib.Path(__file__).resolve().parents[1] / "engine/techniques.js").read_text(encoding="utf-8")
        code = js + """;const z=t=>diveZoom(t,0,1,8,3), half=Math.log(Math.sqrt(8));
let kh=0; for(let i=0;i<=1000;i++){ if(Math.log(z(i/1000))>=half){ kh=i/1000; break } }
const c=camTrack([[0,0,0,1],[1,10,20,2]],.5);
console.log(JSON.stringify({kh,end:z(1),c,clock:logClock([[0,'A'],[2,'B']],1.5),po:pullOut(0.5,0,1,6)}))"""
        r = json.loads(subprocess.run(["node", "-e", code], capture_output=True, text=True, check=True).stdout)
        self.assertAlmostEqual(r["kh"], 0.794, places=2)   # half the dive lands at ~79% of the move (reference-ig-06)
        self.assertAlmostEqual(r["end"], 8)
        self.assertEqual(r["c"], {"cx": 5, "cy": 10, "z": 1.5})
        self.assertEqual(r["clock"], "A")
        self.assertLess(r["po"], 2)                        # a pull-out is mostly done by its midpoint


class MotionGap(unittest.TestCase):
    def test_gap_flags_a_still_take(self):
        import importlib.util, pathlib
        spec = importlib.util.spec_from_file_location("ep_review", pathlib.Path(__file__).resolve().parents[1] / "scripts/ep_review.py")
        er = importlib.util.module_from_spec(spec); spec.loader.exec_module(er)
        g = er.motion_gap({"motion_pct": 1.4, "camera_moves": 15}, {"motion_pct": 6.5, "camera_moves": 36})
        self.assertFalse(g["motion_ok"]); self.assertLess(g["gap"]["motion_pct"], -0.7)
        self.assertTrue(er.motion_gap({"motion_pct": 5.5, "camera_moves": 30}, {"motion_pct": 6.5, "camera_moves": 36})["motion_ok"])
