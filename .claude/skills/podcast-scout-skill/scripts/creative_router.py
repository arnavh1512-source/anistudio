#!/usr/bin/env python3
"""FounderNotes creative format router and strict shot-plan preflight.

This tool validates a production plan; it does not synthesize, render or
authorize third-party content. Only Python's standard library is required.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path, PureWindowsPath

FORMATS = {
    "3d-animation": ("3D causal explainers", ("3d", "mechanism", "myth")),
    "cartoon-episodes": ("Recurring character/world scenes", ("cartoon", "character", "series")),
    "documentary": ("Evidence-backed case reconstruction", ("documentary", "history", "investigation")),
    "commercial-pipeline": ("Commercial-format sequences", ("commercial", "promo", "advert")),
    "paper-cut-motion": ("Layered paper-cut motion", ("cutout", "paper cut", "motion design")),
    "talking-object": ("Expressive original object character", ("object", "mascot", "talking")),
    "skeleton-ads": ("Stylized articulated character analogy", ("skeleton", "anatomy")),
    "song-style-ad": ("Approved music-first creative", ("song", "jingle", "music")),
    "claymation": ("Physical clay stop-motion", ("clay", "plasticine", "stop motion")),
    "paper-animation": ("Paper collage, origami and parallax", ("paper", "collage", "origami")),
}

def _valid_seconds(value):
    return isinstance(value, (int, float)) and not isinstance(value, bool) and 0 <= value <= sys.float_info.max


def _nonempty_text(value):
    return isinstance(value, str) and bool(value.strip())

def _record_ok(record):
    return (isinstance(record, dict) and record.get("verified") is True
            and isinstance(record.get("source"), str) and bool(record["source"].strip()))

def _plan_relative_file(value, plan_path, field, errors):
    windows_path = PureWindowsPath(value) if isinstance(value, str) else None
    if not _nonempty_text(value) or "\x00" in value or "://" in value or windows_path.anchor:
        errors.append(f"{field} must be a local path relative to the plan file.")
        return None
    if plan_path is None:
        errors.append(f"{field} requires the location of the plan file.")
        return None
    return Path(plan_path).parent / value


def _validate_identity(value, plan_path, errors):
    path = _plan_relative_file(value, plan_path, "visual_identity", errors)
    if path is None:
        return
    try:
        identity = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        errors.append(f"visual_identity cannot read JSON at {value!r}: {exc}")
        return
    if not isinstance(identity, dict):
        errors.append("visual_identity JSON must be an object.")
        return
    for field in ("palette", "typography"):
        tokens = identity.get(field)
        if (not isinstance(tokens, dict) or not tokens
            or any(not _nonempty_text(role) or not _nonempty_text(token)
                   for role, token in tokens.items())):
            errors.append(f"visual_identity.{field} must map named roles to nonempty strings.")
        elif field == "palette" and any(re.fullmatch(r"#[0-9a-fA-F]{6}", token) is None for token in tokens.values()):
            errors.append("visual_identity.palette values must use #RRGGBB colors.")
    if not _nonempty_text(identity.get("direction")):
        errors.append("visual_identity.direction must explain how to apply the tokens.")


def _validate_continuity(review, plan_path, shot_times, errors):
    if not isinstance(review, dict):
        errors.append("continuity_review must be an object.")
        return
    path = _plan_relative_file(review.get("render"), plan_path, "continuity_review.render", errors)
    checksum = review.get("sha256")
    if not isinstance(checksum, str) or re.fullmatch(r"[0-9a-fA-F]{64}", checksum) is None:
        errors.append("continuity_review.sha256 must be the 64-digit SHA-256 of the reviewed render.")
    elif path is not None:
        try:
            digest = hashlib.sha256()
            if not path.is_file():
                raise FileNotFoundError(path)
            with path.open("rb") as render:
                for chunk in iter(lambda: render.read(1024 * 1024), b""):
                    digest.update(chunk)
            if digest.hexdigest() != checksum.lower():
                errors.append("continuity_review.sha256 differs from the current render. Review the current cut.")
        except OSError as exc:
            errors.append(f"continuity_review.render cannot read the reviewed render: {exc}")

    observations = review.get("observations")
    if not isinstance(observations, list) or not observations:
        errors.append("continuity_review.observations must be a nonempty array.")
        return
    phases = ("before", "action", "settled")
    seen_phases = []
    previous_time = -1
    for index, observation in enumerate(observations):
        prefix = f"continuity_review.observations[{index}]"
        if not isinstance(observation, dict):
            errors.append(f"{prefix} must be an object.")
            continue
        phase = observation.get("phase")
        if phase not in phases:
            errors.append(f"{prefix}.phase must be before, action or settled.")
        else:
            seen_phases.append(phases.index(phase))
        shot_id = observation.get("shot_id")
        window = shot_times.get(shot_id) if isinstance(shot_id, str) else None
        timestamp = observation.get("time_s")
        if window is None:
            errors.append(f"{prefix}.shot_id must identify a timed shot in the plan.")
        if not _valid_seconds(timestamp):
            errors.append(f"{prefix}.time_s must be a nonnegative finite number.")
        else:
            if window is not None and not window[0] <= timestamp < window[1]:
                errors.append(f"{prefix}.time_s must be inside shot {shot_id!r}.")
            if timestamp <= previous_time:
                errors.append(f"{prefix}.time_s must be in strictly chronological order.")
            previous_time = timestamp
        if not _nonempty_text(observation.get("note")):
            errors.append(f"{prefix}.note must describe what is visible at that time.")
    if set(seen_phases) != {0, 1, 2} or seen_phases != sorted(seen_phases):
        errors.append("continuity_review requires before, action and settled observations in that order.")


def validate_plan(plan, *, plan_path=None):
    """Return actionable error strings. Never silently waive production gates."""
    errors = []
    if not isinstance(plan, dict):
        return ["Plan must be a JSON object."]
    if "visual_identity" in plan:
        _validate_identity(plan["visual_identity"], plan_path, errors)
    narrator = plan.get("narrator")
    if not isinstance(narrator, dict):
        errors.append("narrator must be an object.")
    else:
        if narrator.get("gender") != "male":
            errors.append("narrator.gender must be 'male' for this channel.")
        if not isinstance(narrator.get("voice_id"), str) or not narrator["voice_id"].strip():
            errors.append("narrator.voice_id must identify the approved male voice.")
        if narrator.get("approved") is not True:
            errors.append("narrator.approved must be true (voice rights/owner approval).")

    duration = plan.get("narration_duration_s")
    if not _valid_seconds(duration) or duration <= 0:
        errors.append("narration_duration_s must be a measured positive finite number.")

    claims = plan.get("claims", {})
    if not isinstance(claims, dict):
        errors.append("claims must be an object keyed by claim ID.")
        claims = {}
    assets = plan.get("asset_manifest", {})
    if not isinstance(assets, dict):
        errors.append("asset_manifest must be an object keyed by asset ID.")
        assets = {}
    shots = plan.get("shots")
    if not isinstance(shots, list) or not shots:
        errors.append("shots must be a non-empty array.")
        return errors

    shot_times = {}
    previous_end = 0.0
    for number, shot in enumerate(shots, 1):
        prefix = f"shots[{number - 1}]"
        if not isinstance(shot, dict):
            errors.append(f"{prefix} must be an object.")
            continue
        sid = shot.get("id")
        if not isinstance(sid, str) or not sid.strip():
            errors.append(f"{prefix}.id must be nonempty.")
        elif sid in shot_times:
            errors.append(f"{prefix}.id is a duplicate: {sid}")
        else:
            shot_times[sid] = None

        fmt = shot.get("format")
        if not isinstance(fmt, str) or fmt not in FORMATS:
            errors.append(f"{prefix}.format must be one of: {', '.join(FORMATS)}.")
        start, end = shot.get("start_s"), shot.get("end_s")
        if not _valid_seconds(start) or not _valid_seconds(end) or end <= start:
            errors.append(f"{prefix} requires finite 0 <= start_s < end_s.")
        else:
            if number == 1 and start > 0.25:
                errors.append(f"{prefix} leaves an unexplained opening gap of {start:.2f}s.")
            if start < previous_end - 0.05:
                errors.append(f"{prefix} overlaps previous shot by {previous_end - start:.2f}s.")
            if start > previous_end + 0.25:
                errors.append(f"{prefix} leaves an unexplained picture gap of {start - previous_end:.2f}s.")
            previous_end = end
            if isinstance(sid, str) and sid.strip():
                shot_times[sid] = (start, end)

        cid = shot.get("claim_id")
        if cid not in (None, ""):
            record = claims.get(cid) if isinstance(cid, str) else None
            if not _record_ok(record):
                errors.append(f"{prefix}.claim_id '{cid}' is not independently verified with a source.")
        elif fmt == "documentary":
            errors.append(f"{prefix} documentary requires a verified claim_id.")

        asset_ids = shot.get("asset_ids")
        if not isinstance(asset_ids, list):
            errors.append(f"{prefix}.asset_ids must be an array (can be empty for procedural art).")
        else:
            for aid in asset_ids:
                if not isinstance(aid, str) or not aid.strip():
                    errors.append(f"{prefix} has an invalid asset ID.")
                    continue
                asset = assets.get(aid)
                if (not isinstance(asset, dict) or asset.get("rights_verified") is not True
                    or not isinstance(asset.get("source"), str) or not asset["source"].strip()
                    or not isinstance(asset.get("license"), str) or not asset["license"].strip()):
                    errors.append(f"{prefix} asset '{aid}' lacks source, license or verified rights.")

        if shot.get("paid") is not True and shot.get("cost_approved") is True:
            errors.append(f"{prefix} has cost_approved without paid:true.")
        if shot.get("paid") is True:
            if shot.get("cost_approved") is not True:
                errors.append(f"{prefix} paid generation requires cost_approved:true.")
            cost = shot.get("estimated_cost")
            if not _valid_seconds(cost):
                errors.append(f"{prefix} paid generation requires finite estimated_cost >= 0.")
        if shot.get("use_noncommercial_source_code") is True:
            errors.append(f"{prefix} cannot use noncommercial source code in this monetized channel.")
    if _valid_seconds(duration) and duration > 0 and abs(previous_end - duration) > 0.5:
        errors.append(f"Picture ends at {previous_end:.2f}s but measured narration is {duration:.2f}s; repair the edit.")
    if "continuity_review" in plan:
        _validate_continuity(plan["continuity_review"], plan_path, shot_times, errors)
    return errors

def example_plan():
    return {
        "narrator": {"voice_id": "founder-notes", "gender": "male", "approved": True},
        "narration_duration_s": 10.0,
        "claims": {"C1": {"verified": True, "source": "https://example.org/replace-with-real-evidence"}},
        "asset_manifest": {},
        "shots": [
            {"id": "s01", "format": "documentary", "start_s": 0, "end_s": 5,
             "claim_id": "C1", "asset_ids": [], "paid": False},
            {"id": "s02", "format": "paper-animation", "start_s": 5, "end_s": 10,
             "claim_id": "C1", "asset_ids": [], "paid": False},
        ]
    }

def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    group = parser.add_mutually_exclusive_group()
    group.add_argument("--list", action="store_true", help="Show ten adapted creative formats")
    group.add_argument("--recommend", metavar="TOPIC", help="Rank format keywords for a topic")
    group.add_argument("--validate", metavar="PLAN_JSON", type=Path, help="Preflight a JSON shot plan")
    group.add_argument("--sample", action="store_true", help="Print an illustrative plan; replace example evidence")
    args = parser.parse_args(argv)

    if args.sample:
        print(json.dumps(example_plan(), indent=2))
        return 0
    if args.validate:
        try:
            plan = json.loads(args.validate.read_text(encoding="utf-8"))
        except (OSError, ValueError) as exc:
            print(f"FAIL: Cannot read plan: {exc}", file=sys.stderr)
            return 2
        errors = validate_plan(plan, plan_path=args.validate)
        for error in errors:
            print(f"ERROR: {error}", file=sys.stderr)
        print(f"{'FAIL' if errors else 'PASS'}: {len(errors)} error(s)")
        return 1 if errors else 0
    if args.recommend:
        topic = args.recommend.lower()
        scored = [(sum(term in topic for term in terms), key, label)
                  for key, (label, terms) in FORMATS.items()]
        for score, key, label in sorted(scored, key=lambda item: (-item[0], item[1]))[:5]:
            print(f"{key:22} {label} (keyword matches: {score})")
        return 0
    for key, (label, _) in FORMATS.items():
        print(f"{key:22} {label}")
    return 0

if __name__ == "__main__":
    raise SystemExit(main())
