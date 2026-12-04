"""Hash a take or mix before it is overwritten (owner rule: never overwrite a hash that is not recorded).

    from hash_guard import record_before_overwrite
    record_before_overwrite(path)            # call right before writing to `path`

If `path` exists, its SHA-256, size and mtime are appended to `overwrite-ledger.jsonl` next to it (or to `ledger`),
unless the ledger's last entry for that path already has the same hash. A missing file is a no-op (returns None).
"""
import datetime, hashlib, json
from pathlib import Path


def _sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            h.update(block)
    return h.hexdigest()


def record_before_overwrite(path, ledger=None, note=""):
    path = Path(path)
    if not path.is_file():
        return None
    ledger = Path(ledger) if ledger else path.parent / "overwrite-ledger.jsonl"
    st = path.stat()
    entry = {"path": str(path.resolve()), "sha256": _sha(path), "bytes": st.st_size,
             "mtime": datetime.datetime.fromtimestamp(st.st_mtime, datetime.timezone.utc).isoformat(timespec="seconds"),
             "recorded_at": datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds"), "note": note}
    last = None
    if ledger.is_file():
        for line in ledger.read_text().splitlines():
            try:
                e = json.loads(line)
            except ValueError:
                continue
            if e.get("path") == entry["path"]:
                last = e
    if last and last.get("sha256") == entry["sha256"]:
        return last
    with open(ledger, "a") as f:
        f.write(json.dumps(entry) + "\n")
    return entry
