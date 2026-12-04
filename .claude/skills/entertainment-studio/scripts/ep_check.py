#!/usr/bin/env python3
"""Entertainment checks for an episode workspace: every link from script to export must hold.

    python3 ep_check.py <workspace>     exit 1 and list every broken link
"""
import json, re, sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from ep_build import asset_file, audio_inputs, picture_problems, require_current_audio, resolve, sha  # noqa: E402

ASSET_ID = re.compile(r"^[A-Z]{2,4}-(CHAR|WARD|PROP|LOC|STYLE)-[A-Z0-9]+(-[A-Z0-9]+)*$")
AD_BEATS = ("need", "reveal", "demonstration", "payoff", "brand")


def ad_checks(m):
    ad = m.get("ad")
    if not isinstance(ad, dict):
        return ["product-ad requires an ad brief"]
    errors = []
    for field in ("audience", "benefit", "call_to_action"):
        if not isinstance(ad.get(field), str) or not ad[field].strip():
            errors.append(f"ad.{field} is required")
    shots = m.get("shots", [])
    beats = [s.get("ad_beat") for s in shots]
    if any(b not in AD_BEATS for b in beats) or tuple(dict.fromkeys(beats)) != AD_BEATS or beats != sorted(beats, key=AD_BEATS.index):
        errors.append("ad shots must progress through need, reveal, demonstration, payoff and brand")
    for field, kind in (("identity", "style"), ("product", "prop")):
        pin = ad.get(field)
        if not isinstance(pin, dict) or not any(
            a.get("kind") == kind and a.get("id") == pin.get("asset")
            and any(v.get("v") == pin.get("v") for v in a.get("versions", [])) for a in m.get("assets", [])
        ):
            errors.append(f"ad.{field} needs a registered {kind} asset version")
            continue
        for shot in shots:
            versions = [u.get("v") for u in shot.get("uses", []) if u.get("asset") == pin["asset"]]
            required = field == "identity" or shot.get("ad_beat") != "need"
            if (required or versions) and versions != [pin["v"]]:
                errors.append(f"{shot['id']} must use the pinned ad {field} version")
    return errors


def treatment_notes(text):
    """Warnings for the script's treatment (lemo-opuscar, cinetic: decide the story before drawing). Not a failure:
    older episodes predate it. Expected block:
        ## Treatment
        Story: one sentence that uses until, then and so
        Structures: a | b | c          (three candidates, so the first idea is not taken by habit)
        Chosen: b, because ...
        Benchmark: learn ...; do not take ...
    """
    block = re.search(r"^##\s*Treatment\s*$(.*?)(?=^##\s|\Z)", text, re.M | re.S | re.I)
    if not block:
        return ["no '## Treatment' block: write the story sentence, three candidate structures, the choice and the benchmark before drawing"]
    lines = {k.lower(): v.strip() for k, v in re.findall(r"^\s*(Story|Structures|Chosen|Benchmark)\s*:\s*(.+)$", block.group(1), re.M | re.I)}
    out = [f"treatment has no {k}: line" for k in ("story", "structures", "chosen", "benchmark") if k not in lines]
    story = lines.get("story", "").lower()
    if story and not all(re.search(rf"\b{w}\b", story) for w in ("until", "then", "so")):
        out.append("story sentence lacks until / then / so: it reads as a list, not a chain of cause and effect")
    if "structures" in lines and len([x for x in lines["structures"].split("|") if x.strip()]) < 3:
        out.append("treatment lists fewer than three candidate structures")
    return out


def check(ws, *, plan_only=False):
    ws = Path(ws)
    err = []
    try:
        m = json.loads((ws / "workspace.json").read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        return [f"workspace.json unreadable: {e}"]
    if m.get("profile") not in ("entertainment-ip", "product-ad"):
        return [f"profile is {m.get('profile')!r}: Think! (educational) work uses the Think! tools and gates, not these checks"]

    if m["profile"] == "product-ad":
        err.extend(ad_checks(m))

    sc = m.get("script", {})
    p = ws / sc.get("path", "")
    if not sc.get("path") or not p.is_file():
        err.append(f"script revision missing: {sc.get('path')}")
    elif sha(p) != sc.get("sha256"):
        err.append(f"script {sc['path']} changed since revision {sc.get('revision')} was pinned (sha256 differs)")

    ids = set()
    for a in m.get("assets", []):
        legacy_pixel_kit = a.get("id") == "PX-KIT" and a.get("kind") == "style"
        if not legacy_pixel_kit and not ASSET_ID.fullmatch(a.get("id", "")):
            err.append(f"asset id {a.get('id')!r} is not a stable <SERIES>-<CHAR|WARD|PROP|LOC|STYLE>-<NAME> id")
        if a.get("id") in ids:
            err.append(f"duplicate asset id {a['id']}")
        ids.add(a.get("id"))
        for v in a.get("versions", []):
            f = ws / v.get("file", "")
            if not f.is_file():
                err.append(f"{a['id']} v{v.get('v')}: file missing {v.get('file')}")
            elif sha(f) != v.get("sha256"):
                err.append(f"{a['id']} v{v['v']}: {v['file']} changed after it was versioned (make a new version)")

    shots = {s["id"]: s for s in m.get("shots", [])}
    if len(shots) != len(m.get("shots", [])):
        err.append("duplicate shot ids")
    for s in m.get("shots", []):
        if not (ws / f"scenes/{s.get('scene')}.js").is_file():
            err.append(f"{s['id']}: scene file scenes/{s.get('scene')}.js missing")
        if not s.get("dur", 0) > 0:
            err.append(f"{s['id']}: duration must be positive")
        for u in s.get("uses", []):
            try:
                asset_file(ws, m, u["asset"], u["v"])
            except KeyError:
                err.append(f"{s['id']} uses {u.get('asset')} v{u.get('v')}, which is not a registered asset version")

    variants = [v["id"] for v in m.get("variants", [])]
    for v in m.get("variants", []):
        for sid, ov in v.get("overrides", {}).items():
            if sid not in shots:
                err.append(f"variant {v['id']} overrides unknown shot {sid}")
            if set(ov) - {"dur"}:
                err.append(f"variant {v['id']} changes {sorted(set(ov) - {'dur'})} on {sid}: variants may only change timing, so framing and performance stay identical")
    for c in m.get("audio_cues", []):
        if c.get("shot") not in shots:
            err.append(f"cue {c.get('id')} points at missing shot {c.get('shot')}")
            continue
        for vid in variants:
            d = next(s["dur"] for s in resolve(m, vid) if s["id"] == c["shot"])
            if not 0 <= c.get("t", -1) < d:
                err.append(f"cue {c['id']} at {c.get('t')}s falls outside {c['shot']} ({d}s) in variant {vid}")
        if "dur" in c and not (isinstance(c["dur"], (int, float)) and c["dur"] > 0):
            err.append(f"cue {c['id']}: dur must be a positive number of seconds")
        if c.get("temporary") and not c.get("note"):
            err.append(f"cue {c['id']} is temporary but has no note saying why")
    if err or plan_only:
        return err  # later checks rely on the plan being sound

    takes = {t["id"]: t for t in m.get("takes", [])}
    for vid in variants:
        t = next((t for t in takes.values() if t["variant"] == vid), None)
        if not t:
            err.append(f"variant {vid} has no take: run ep_build.py")
            continue
        f = ws / t["file"]
        if not f.is_file() or sha(f) != t["sha256"]:
            err.append(f"take {t['id']}: file missing or changed since the build")
        if t.get("audio_provenance") is not None:
            try:
                require_current_audio(t, audio_inputs(ws, m["audio_cues"]))
            except (ValueError, OSError) as exc:
                err.append(f"take {t['id']}: {exc}")
        err.extend(f"take {t['id']} {problem}" for problem in picture_problems(ws, m, t, verify_clips=True))

    sel = m.get("selected")
    if sel:
        if sel.get("take") not in takes:
            err.append(f"selected take {sel.get('take')} does not exist")
        if len(sel.get("reason", "")) < 40:
            err.append("selected take needs a reason based on what the review observed")
        if not sel.get("notes"):
            err.append("selected take has no review notes with timestamps")
    exp = m.get("export")
    if exp:
        f = ws / exp.get("file", "")
        if not sel or sel.get("take") not in takes or exp.get("from_take") != sel.get("take"):
            err.append("export is not the selected take")
        elif not f.is_file() or sha(f) != exp.get("sha256") or sha(f) != takes[sel["take"]]["sha256"]:
            err.append("export file missing or out of date with the selected take: re-run ep_build.py --export")
        if any(c.get("temporary") for c in m["audio_cues"]) and "TEMP-AUDIO" not in exp.get("file", ""):
            err.append("export carries temporary sound but its filename does not say TEMP-AUDIO")
    return err


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    problems = check(sys.argv[1])
    try:
        _m = json.loads((Path(sys.argv[1]) / "workspace.json").read_text(encoding="utf-8"))
        for w in treatment_notes((Path(sys.argv[1]) / _m["script"]["path"]).read_text(encoding="utf-8")):
            print("WARN", w)
    except (OSError, ValueError, KeyError, TypeError):
        pass   # a missing script is already a FAIL above
    for p in problems:
        print("FAIL", p)
    print("PASS: script, assets, shots, cues, takes, selection and export are linked" if not problems else f"{len(problems)} problem(s)")
    sys.exit(1 if problems else 0)
