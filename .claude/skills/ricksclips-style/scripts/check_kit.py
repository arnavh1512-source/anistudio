#!/usr/bin/env python3
"""Check that the vendored Ricks Clips style kit is complete and unchanged.

Usage: python3 .claude/skills/ricksclips-style/scripts/check_kit.py [--syntax] [--json]

- Every 'committed' file in KIT_MANIFEST.json must exist with the recorded size and SHA-256.
- 'local-only' files (third-party frames and transcripts kept out of git) may be absent;
  when present they must match too. Restore them with scripts/restore_local_reference.py.
- No unknown files may sit inside the kit folders (adapter files are listed in ADAPTER_FILES).
- --syntax also parses every kit .py file with compile() and every .js/.mjs file with
  `node --check` (skipped when node is missing). Nothing from the kit is executed.
Exit code 0 means PASS.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

KIT = Path(__file__).resolve().parents[1]
MANIFEST = KIT / "KIT_MANIFEST.json"
# Files this studio added around the kit; everything else must be in the manifest.
ADAPTER_FILES = {
    "SKILL.md",
    "KIT_MANIFEST.json",
    "reference/LOCAL_ONLY.md",
    "scripts/check_kit.py",
    "scripts/restore_local_reference.py",
    "tests/test_ricksclips_kit.py",
}
IGNORED_PARTS = {"__pycache__", "node_modules", ".pytest_cache"}
# Kit work folders its own .gitignore excludes (renders, per-video projects).
IGNORED_TOP = {"projects", "frames", "stills", "out"}


def manifest():
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if data.get("schema_version") != 1 or not isinstance(data.get("files"), list):
        raise ValueError("Bad KIT_MANIFEST.json")
    files = data["files"]
    paths = [f["path"] for f in files]
    if len(paths) != len(set(paths)):
        raise ValueError("Duplicate paths in KIT_MANIFEST.json")
    for f in files:
        if f.get("storage") not in {"committed", "local-only"}:
            raise ValueError(f"Bad storage for {f.get('path')}")
        p = Path(f["path"])
        if p.is_absolute() or ".." in p.parts:
            raise ValueError(f"Unsafe manifest path {f['path']}")
    return files


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def check_files(root: Path = KIT):
    files = manifest()
    problems, local_missing = [], []
    for f in files:
        path = root / f["path"]
        if not path.is_file():
            if f["storage"] == "committed":
                problems.append(f"missing: {f['path']}")
            else:
                local_missing.append(f["path"])
            continue
        if path.stat().st_size != f["bytes"] or sha256(path) != f["sha256"]:
            problems.append(f"changed: {f['path']}")
    known = {f["path"] for f in files} | ADAPTER_FILES
    for path in root.rglob("*"):
        if not path.is_file():
            continue
        rel = path.relative_to(root)
        if IGNORED_PARTS & set(rel.parts) or rel.parts[0] in IGNORED_TOP:
            continue
        if rel.as_posix() not in known:
            problems.append(f"unknown file: {rel.as_posix()}")
    return problems, local_missing


def check_syntax(root: Path = KIT):
    problems, skipped = [], []
    node = shutil.which("node")
    for f in manifest():
        path = root / f["path"]
        if not path.is_file():
            continue
        if path.suffix == ".py":
            try:
                compile(path.read_text(encoding="utf-8"), str(path), "exec")
            except SyntaxError as exc:
                problems.append(f"python syntax: {f['path']}: {exc}")
        elif path.suffix in {".js", ".mjs"}:
            if not node:
                skipped.append(f["path"])
                continue
            # The kit's .js files are ES modules; parse them as modules without running them.
            args = [node, "--input-type=module", "--check"]
            run = subprocess.run(args, input=path.read_bytes(), capture_output=True)
            if run.returncode:
                problems.append(f"js syntax: {f['path']}: {run.stderr.decode(errors='replace').strip()[:300]}")
    return problems, skipped


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--syntax", action="store_true", help="also parse .py/.js/.mjs files (nothing is run)")
    ap.add_argument("--json", action="store_true", help="print a JSON report")
    args = ap.parse_args(argv)
    files = manifest()
    problems, local_missing = check_files()
    syntax_problems, skipped = check_syntax() if args.syntax else ([], [])
    report = {
        "status": "FAIL" if problems or syntax_problems else "PASS",
        "files": len(files),
        "committed": sum(f["storage"] == "committed" for f in files),
        "local_only": sum(f["storage"] == "local-only" for f in files),
        "local_only_not_restored": len(local_missing),
        "problems": problems + syntax_problems,
        "syntax_skipped_no_node": skipped,
    }
    if args.json:
        print(json.dumps(report, indent=2))
    else:
        print(f"{report['status']}: {report['files']} kit files ({report['committed']} committed, "
              f"{report['local_only']} local-only, {report['local_only_not_restored']} not restored here)")
        for p in report["problems"]:
            print("  " + p)
        if skipped:
            print(f"  node not found: {len(skipped)} JS files not syntax-checked")
    return 1 if report["status"] == "FAIL" else 0


if __name__ == "__main__":
    sys.exit(main())
