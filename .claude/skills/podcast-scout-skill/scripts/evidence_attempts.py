"""Append evidence attempts without changing the existing approval records."""
import datetime as dt
import json
import os
import tempfile
import time
from pathlib import Path
from uuid import uuid4


def record_attempt(root, source, outcome, *, media_sha256=None, take=None, findings=(), context=None):
    root = Path(root)
    root.mkdir(parents=True, exist_ok=True)
    attempt = {"attempt_id": uuid4().hex, "timestamp": dt.datetime.now(dt.timezone.utc).isoformat(),
               "source": source, "outcome": outcome, "take": take, "media_sha256": media_sha256,
               "findings": list(findings), "context": context or {}}
    lock = root / ".attempts-lock"
    deadline = time.monotonic() + 10
    while True:
        try:
            lock.mkdir()
            break
        except FileExistsError:
            if time.monotonic() >= deadline:
                raise OSError(f"Evidence ledger lock is busy: {lock}")
            time.sleep(.05)
    pending = []
    try:
        for filename, key in (("production_ledger.json", "videos"), ("skill_evaluations.json", "reviews")):
            path = root / filename
            data = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {"schema_version": 1, key: []}
            if data.get("schema_version") != 1 or not isinstance(data.get(key), list):
                raise ValueError(f"Invalid ledger schema: {filename}")
            if key == "videos" and source == "ep_review" and outcome == "pass" and media_sha256:
                previous = next((event for event in reversed(data.get("attempts", []))
                                 if event["source"] == source and event["take"] == take
                                 and event["context"].get("workspace_key") == attempt["context"].get("workspace_key")
                                 and event["context"].get("gate_key") == attempt["context"].get("gate_key")
                                 and event["outcome"] in ("blocked", "pass")), None)
                if previous and previous["outcome"] == "blocked" and previous["media_sha256"] != media_sha256:
                    attempt["context"]["compared_attempt_id"] = previous["attempt_id"]
                    attempt["findings"].extend({**item, "improved": True} for item in previous["findings"]
                                               if item["rule"] != "review_needed")
            data.setdefault("attempts", []).append(attempt)
            with tempfile.NamedTemporaryFile(mode="w", dir=root, delete=False, encoding="utf-8") as output:
                tmp = Path(output.name)
                pending.append((tmp, path))
                json.dump(data, output, indent=2, ensure_ascii=False)
                output.write("\n")
        for tmp, path in pending:
            os.replace(tmp, path)
    finally:
        for tmp, _ in pending:
            tmp.unlink(missing_ok=True)
        lock.rmdir()
    return attempt


def finding(rule, problem, cause, fix, *, shot=None, time_s=None, improved=None):
    return {"rule": rule, "shot": shot, "time_s": time_s, "problem": problem,
            "likely_cause": cause, "fix": fix, "improved": improved}
