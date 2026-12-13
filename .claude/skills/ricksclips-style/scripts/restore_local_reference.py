#!/usr/bin/env python3
"""Restore the kit's local-only study files (third-party video frames and transcripts) from the original zip.

Usage: python3 .claude/skills/ricksclips-style/scripts/restore_local_reference.py --from ricksclips-style-kit.zip [--dry-run]

This public repository does not hold them (see reference/LOCAL_ONLY.md). The script copies ONLY the
files that KIT_MANIFEST.json marks 'local-only', and only when the size and SHA-256 match the manifest,
to their original paths inside the kit. Those paths are git-ignored, so they stay on this machine.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import zipfile
from pathlib import Path

KIT = Path(__file__).resolve().parents[1]
PREFIX = "ricksclips-style/"
MAX_BYTES = 5 * 1024 * 1024  # the largest study sheet is under 1 MB


def local_only_entries():
    data = json.loads((KIT / "KIT_MANIFEST.json").read_text(encoding="utf-8"))
    return [f for f in data["files"] if f["storage"] == "local-only"]


def restore(zip_path: Path, dest: Path = KIT, dry_run: bool = False):
    wanted = {f["path"]: f for f in local_only_entries()}
    restored, missing, mismatched = [], [], []
    with zipfile.ZipFile(zip_path) as zf:
        names = set(zf.namelist())
        for rel, entry in sorted(wanted.items()):
            member = PREFIX + rel
            if member not in names:
                missing.append(rel)
                continue
            info = zf.getinfo(member)
            if info.file_size != entry["bytes"] or info.file_size > MAX_BYTES:
                mismatched.append(rel)
                continue
            data = zf.read(member)
            if hashlib.sha256(data).hexdigest() != entry["sha256"]:
                mismatched.append(rel)
                continue
            target = (dest / rel).resolve()
            if not target.is_relative_to(dest.resolve()):
                mismatched.append(rel)
                continue
            if not dry_run:
                target.parent.mkdir(parents=True, exist_ok=True)
                target.write_bytes(data)
            restored.append(rel)
    return restored, missing, mismatched


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--from", dest="zip", required=True, type=Path, help="the original ricksclips-style-kit.zip")
    ap.add_argument("--dry-run", action="store_true", help="check the zip without writing anything")
    args = ap.parse_args(argv)
    if not args.zip.is_file():
        ap.error(f"not a file: {args.zip}")
    restored, missing, mismatched = restore(args.zip, dry_run=args.dry_run)
    verb = "would restore" if args.dry_run else "restored"
    print(f"{verb} {len(restored)} of {len(restored) + len(missing) + len(mismatched)} local-only files")
    for rel in missing:
        print("  not in zip: " + rel)
    for rel in mismatched:
        print("  size/hash mismatch, skipped: " + rel)
    return 1 if missing or mismatched else 0


if __name__ == "__main__":
    sys.exit(main())
