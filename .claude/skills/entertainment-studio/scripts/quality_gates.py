"""Objective checks on the encoded Entertainment IP take."""
import hashlib
import json
import math
import subprocess

import numpy as np

from ep_build import FPS, asset_file, sha
from evidence_attempts import finding

SIZE = (180, 180)


def gate_key(manifest):
    return hashlib.sha256(json.dumps(manifest.get("quality_gates"), sort_keys=True).encode()).hexdigest()


def finite(value, low, high):
    return type(value) in (int, float) and low <= value <= high


def thresholds(ws, manifest, take):
    plan = manifest["quality_gates"]
    settings = {}
    for shot in take["shots"]:
        entry = plan["shots"][shot["id"]]
        ref = plan["references"][entry["reference"]]
        path = (ws / ref["file"]).resolve()
        if not path.is_relative_to(ws.resolve()) or not path.is_file() or sha(path) != ref["sha256"]:
            raise ValueError(f"{shot['id']}: quality reference is missing or changed")
        rule = {**ref["thresholds"], **entry.get("thresholds", {})}
        for key, low, high in (("audio_ms", 10, 150), ("freeze_s", 1/FPS, 60),
                               ("frame_delta", 0, 3), ("foot_drift_px", 0, 180), ("color_delta", 0, 120)):
            if not finite(rule.get(key), low, high):
                raise ValueError(f"{shot['id']}: invalid or missing {key}")
        settings[shot["id"]] = {**entry, **rule, "reference_sha256": ref["sha256"]}
    return settings


def decode(video):
    width, height = SIZE
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-xerror", "-i", str(video), "-map", "0:v:0",
                                   "-vf", f"scale={width}:{height}", "-pix_fmt", "rgb24", "-fps_mode", "passthrough", "-f", "rawvideo", "-"])
    return np.frombuffer(raw, np.uint8).reshape(-1, height, width, 3)


def marker_positions(frames, feature, tolerance):
    color = feature["rgb"]
    if len(color) != 3 or not all(finite(value, 0, 255) for value in color):
        raise ValueError("A tracked feature needs an RGB triplet")
    color = np.asarray(color, dtype=np.int16)
    box = feature.get("box")   # optional [x0, y0, x1, y1] as fractions of the frame: track only there (a same-coloured prop elsewhere won't count)
    if box is not None and (len(box) != 4 or not all(finite(v, 0, 1) for v in box) or box[2] <= box[0] or box[3] <= box[1]):
        raise ValueError("A feature box needs [x0, y0, x1, y1] fractions with x0 < x1 and y0 < y1")
    for frame in frames:
        ox = oy = 0
        if box is not None:
            h, w = frame.shape[:2]; ox, oy = int(box[0] * w), int(box[1] * h); frame = frame[oy:int(box[3] * h), ox:int(box[2] * w)]
        y, x = np.nonzero((np.abs(frame.astype(np.int16) - color).max(axis=2) <= tolerance))
        yield (float(x.mean()) + ox, float(y.mean()) + oy) if len(x) >= 4 else None


def windows(items, duration):
    for row in items:
        start, end = row["from"], row["to"]
        if not finite(start, 0, duration) or not finite(end, start, duration) or end <= start:
            raise ValueError("Shot evidence needs a positive interval within the shot")
        yield round(start * FPS), round(end * FPS), row


def picture(video, take):
    try:
        frames = decode(video)
    except (subprocess.CalledProcessError, ValueError):
        return None, [finding("broken_render", "Video did not decode", "Missing or corrupt encoded video",
                              "Rebuild the take")]
    expected = round(take["duration"] * FPS)
    if len(frames) != expected:
        shot = next((s["id"] for s in take["shots"] if round((s["start"] + s["dur"]) * FPS) > len(frames)), None)
        return None, [finding("broken_render", f"Decoded {len(frames)} frames instead of {expected}",
                              "Render was truncated or encoded at the wrong rate",
                              "Rebuild at the authored duration and frame rate",
                              shot=shot, time_s=round(len(frames) / FPS, 3))]
    return frames, []


def measure(ws, manifest, take, frames, sync, gate):
    settings, defects, notes = gate["settings"], gate["findings"], gate["notes"]
    cues = {row["id"]: row for row in manifest["audio_cues"]}
    planned_shots = {row["id"]: row for row in manifest["shots"]}
    pins = manifest["quality_gates"].get("identity", [])
    for shot in take["shots"]:
        sid, start, duration = shot["id"], shot["start"], shot["dur"]
        rule = settings[sid]

        def fail(key, problem, cause, fix, frame=0):
            defects.append(finding(key, problem, cause, fix, shot=sid, time_s=round(start + frame/FPS, 3)))

        first = round(start * FPS)
        clip = frames[first:first + round(duration * FPS)]
        if len(clip) != round(duration * FPS):
            fail("broken_render", "Shot frame range is incomplete", "Missing encoded frames", "Rebuild the shot and take")
            continue
        allowed = np.zeros(len(clip), dtype=bool)
        for a, b, hold in windows(rule.get("holds", []), duration):
            if not str(hold.get("reason", "")).strip():
                raise ValueError(f"{sid}: intentional hold requires a reason")
            allowed[a:b] = True
            notes.append({"shot": sid, "time_s": round(start+a/FPS, 3), "reason": hold["reason"], "status": "needs_review"})
        frozen = np.abs(np.diff(clip.astype(np.int16), axis=0)).mean(axis=(1, 2, 3)) <= rule["frame_delta"]
        count = 0
        for i, is_frozen in enumerate(frozen & ~(allowed[:-1] & allowed[1:])):
            count = count + 1 if is_frozen else 0
            if count >= math.ceil(rule["freeze_s"] * FPS):
                fail("frozen_render", "Picture remained frozen outside declared holds", "Stuck or unanimated shot", "Restore the missing motion or correct the hold declaration", i-count+1)
                break

        for a, b, foot in windows(rule.get("foot_contacts", []), duration):
            positions = list(marker_positions(clip[a:b], foot, rule["color_delta"]))
            if not positions or any(position is None for position in positions):
                notes.append({"shot": sid, "time_s": round(start+a/FPS, 3), "status": "needs_review", "reason": "Foot feature could not be tracked throughout contact"})
                continue
            for index, position in enumerate(positions):
                drift = math.dist(positions[0], position)
                if drift > rule["foot_drift_px"]:
                    fail("foot_contact_drift", f"Support foot drifted {drift:.2f} px", "Support position moves during the plant", "Pin the support against the floor in the fixed camera view", a+index)
                    break

        for pin in pins:
            if sid not in pin["shots"]:
                continue
            uses = planned_shots[sid].get("uses", [])
            try:
                same = sha(asset_file(ws, manifest, pin["asset"], pin["v"])) == pin["sha256"]
            except (KeyError, OSError):
                same = False
            expected = {"asset": pin["asset"], "v": pin["v"]}
            if not same or expected not in uses:
                fail("identity_continuity", "Shot does not carry the pinned character asset", "Asset version or shot continuity changed", "Restore the approved character asset and rebuild")
        for a, b, feature in windows(rule.get("identity_features", []), duration):
            missing = next((index for index, position in enumerate(
                marker_positions(clip[a:b], feature, rule["color_delta"])) if position is None), None)
            if missing is not None:
                fail("identity_continuity", "Required visible identity color is absent", "Character palette or model changed",
                     "Restore the pinned visible identity in the shot", a + missing)

        for row in sync:
            if cues[row["cue"]]["shot"] != sid:
                continue
            error = row["error_ms"] if row["ok"] else row.get("candidate_error_ms")
            if error is None:
                notes.append({"shot": sid, "time_s": row["t"], "status": "needs_review", "reason": f"No measured onset for {row['cue']}"})
            elif abs(error) > rule["audio_ms"]:
                fail("audio_offset", f"Cue {row['cue']} offset {error:+d} ms exceeds {rule['audio_ms']} ms", "Cue onset is displaced from authored picture contact", "Trim the sound lead-in or move the cue and remix", round((row["t"]-start)*FPS))
        for a, b, read in windows(rule.get("reads", []), duration):   # text, a sign or a gag the viewer must read
            words = read.get("words")
            if type(words) is not int or words < 1:
                raise ValueError(f"{sid}: a read needs a positive whole number of words")
            need = words / 3 + 0.5   # cinetic's reading time: words / 3 + 0.5 s
            if (b - a) / FPS < need - 1e-6:
                fail("read_time", f"{read.get('what', 'text')} is on screen {(b-a)/FPS:.2f} s; {words} words need {need:.2f} s",
                     "The line leaves before a viewer can read it", "Hold it longer or cut words", a)
    gate["status"] = "blocked" if defects else "needs_review" if notes else "pass"


# Gate tiers (studied from hallmark): Floor findings never ship and cannot be waived; every other finding is Reflex: it blocks
# unless the plan records a waiver with its guard (the evidence that makes the exception safe) and the reason. A waived
# finding stays visible as a note. A waiver that matches nothing is reported, so stale waivers do not pile up.
FLOOR = {"broken_render", "identity_continuity"}


def settle(manifest, gate):
    """Tier every finding, apply the plan's waivers, and set the status. Call after all findings are in."""
    waivers = manifest["quality_gates"].get("waivers", [])
    for w in waivers:
        if not all(str(w.get(k, "")).strip() for k in ("rule", "shot", "guard", "reason")):
            raise ValueError("A waiver needs rule, shot, guard and reason")
        if w["rule"] in FLOOR:
            raise ValueError(f"{w['rule']} is a Floor gate and cannot be waived")
    used, kept = set(), []
    for d in gate["findings"]:
        d["tier"] = "floor" if d["rule"] in FLOOR else "reflex"
        w = next((i for i, w in enumerate(waivers) if w["rule"] == d["rule"] and w["shot"] in (d.get("shot"), "*")), None)
        if w is None or d["tier"] == "floor":
            kept.append(d); continue
        used.add(w)
        gate["notes"].append({"shot": d.get("shot"), "time_s": d.get("time_s"), "status": "waived",
                              "reason": f"waived {d['rule']}: {d['problem']} | guard: {waivers[w]['guard']} | reason: {waivers[w]['reason']}"})
    for i, w in enumerate(waivers):
        if i not in used:
            gate["notes"].append({"shot": w["shot"], "time_s": None, "status": "needs_review",
                                  "reason": f"waiver for {w['rule']} matched no finding: remove it or check the rule still runs"})
    gate["findings"] = kept
    gate["status"] = "blocked" if kept else "needs_review" if gate["notes"] else "pass"
