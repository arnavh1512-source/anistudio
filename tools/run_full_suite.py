"""Run tracked Python unittest and Node test files from a Git checkout."""
import ast
import subprocess
import sys
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def main():
    tracked = subprocess.check_output(["git", "ls-files", "-z"], cwd=ROOT).decode("utf-8")
    python_dirs = set()
    standalone = []
    node_tests = []
    for entry in tracked.split("\0"):
        path = Path(entry)
        if path.match("test*.py"):
            python_dirs.add(path.parent)
            tree = ast.parse((ROOT / path).read_text(encoding="utf-8-sig"), filename=entry)
            if any(isinstance(item, ast.FunctionDef) and item.name.startswith("test_") for item in tree.body):
                standalone.append(entry)
        elif any(path.match(pattern) for pattern in ("*.test.js", "*.test.mjs", "*.test.cjs", "test_*.cjs")):
            node_tests.append(entry)
    if not python_dirs or not node_tests:
        raise SystemExit("Expected both Python and Node tests in the Git checkout.")
    commands = [[sys.executable, "-m", "unittest", "discover", "-s", str(folder), "-v"] for folder in sorted(python_dirs)]
    commands.extend([sys.executable, script] for script in sorted(standalone))
    commands.append(["node", "--test", *sorted(node_tests)])
    failed = False
    for command in commands:
        print(f"\n> {' '.join(command)}", flush=True)
        failed |= subprocess.run(command, cwd=ROOT, check=False).returncode != 0
    return int(failed)


if __name__ == "__main__":
    raise SystemExit(main())
