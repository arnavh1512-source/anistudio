#!/usr/bin/env python3
"""Compare an episode workspace with its series design spec (series/<slug>.json): profile, format, runtime, locked asset
tokens, end card and gate coverage. Prints mismatches; exit 1 if any. Measurements of the plan, not of taste.

    python3 series_check.py <workspace> [--series series/half-landing.json]
"""
import argparse, json, sys
from pathlib import Path

HERE = Path(__file__).resolve().parent


def check(ws, spec):
    ws = Path(ws); m = json.loads((ws / "workspace.json").read_text()); bad = []
    if m.get("profile") != spec["profile"]:
        bad.append(f"profile is {m.get('profile')!r}, the series needs {spec['profile']!r}")
    if m.get("format") != spec["format"]["orientation"]:
        bad.append(f"format is {m.get('format')!r}, the series is {spec['format']['orientation']}")
    total = sum(s["dur"] for s in m["shots"]); lo, hi = spec["format"]["runtime_s"]
    if not lo <= total <= hi:
        bad.append(f"runtime {total:.2f}s is outside {lo}-{hi}s")
    for aid, tokens in spec["assets"].items():
        a = next((x for x in m["assets"] if x["id"] == aid), None)
        if a is None:
            bad.append(f"{aid} missing"); continue
        data = json.loads((ws / a["versions"][-1]["file"]).read_text())
        for k, v in tokens.items():
            if str(data.get(k, "")).lower() != v.lower():
                bad.append(f"{aid}.{k} is {data.get(k)!r}, the series locks {v!r}")
    if not any("card" in s["scene"] for s in m["shots"]):
        bad.append("no end card shot")
    gates = m.get("quality_gates", {}).get("shots", {})
    missing = [s["id"] for s in m["shots"] if s["id"] not in gates]
    if missing:
        bad.append(f"shots missing from the gate plan: {', '.join(missing)}")
    return bad


if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("workspace"); ap.add_argument("--series", default=str(HERE.parent / "series/half-landing.json"))
    a = ap.parse_args(); bad = check(a.workspace, json.loads(Path(a.series).read_text()))
    print("\n".join(bad) if bad else "matches the series spec"); sys.exit(1 if bad else 0)
