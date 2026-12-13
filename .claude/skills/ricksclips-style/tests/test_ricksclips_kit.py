"""Checks that the vendored Ricks Clips style kit is whole and wired into the studio.

Nothing from the kit is executed: files are hashed, Python is parsed with compile(),
and the restore script is exercised on a synthetic zip.
"""
import hashlib
import importlib.util
import io
import json
import subprocess
import tempfile
import unittest
import zipfile
from pathlib import Path

KIT = Path(__file__).resolve().parents[1]
REPO = KIT.parents[2]


def load(name):
    spec = importlib.util.spec_from_file_location(name, KIT / "scripts" / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


check_kit = load("check_kit")
restore = load("restore_local_reference")


class ManifestTests(unittest.TestCase):
    def setUp(self):
        self.files = check_kit.manifest()

    def test_manifest_covers_the_whole_kit(self):
        self.assertEqual(len(self.files), 140)
        self.assertEqual(sum(f["storage"] == "committed" for f in self.files), 87)
        self.assertEqual(sum(f["storage"] == "local-only" for f in self.files), 53)
        for path in ("RULEBOOK.md", "CLAUDE.md", "README.md", "LICENSE", "characters/rick.js",
                     "engine/web/lib/three.module.js", "tools/study/qa_motion.py", "blender/build.py",
                     "kit/vendor/toon.ts", "tools/RENDER.bat", "tools/fonts/LilitaOne.ttf"):
            self.assertIn(path, {f["path"] for f in self.files})

    def test_committed_files_are_present_and_unchanged(self):
        problems, _ = check_kit.check_files()
        self.assertEqual(problems, [])

    def test_python_parses_without_running(self):
        problems = []
        for f in self.files:
            path = KIT / f["path"]
            if path.suffix == ".py" and path.is_file():
                try:
                    compile(path.read_text(encoding="utf-8"), str(path), "exec")
                except SyntaxError as exc:
                    problems.append(f"{f['path']}: {exc}")
        self.assertEqual(problems, [])

    def test_local_only_files_are_git_ignored_and_committed_ones_are_not(self):
        paths = [str(Path(".claude/skills/ricksclips-style") / f["path"]) for f in self.files]
        try:
            run = subprocess.run(["git", "-C", str(REPO), "check-ignore", "--no-index", "--stdin"],
                                 input="\n".join(paths), capture_output=True, text=True, check=False)
        except FileNotFoundError:
            self.skipTest("git not available")
        if run.returncode not in (0, 1):
            self.skipTest("not a git checkout")
        ignored = set(run.stdout.split())
        for f, path in zip(self.files, paths):
            self.assertEqual(path in ignored, f["storage"] == "local-only", f["path"])


class RestoreTests(unittest.TestCase):
    def test_restores_only_matching_local_only_files(self):
        entries = restore.local_only_entries()
        good = entries[0]
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            dest = root / "kit"
            data = b"fake frame"
            # Point a copy of the manifest at a fake payload so the real files are not needed.
            fake = dict(good, bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
            archive = root / "kit.zip"
            with zipfile.ZipFile(archive, "w") as zf:
                zf.writestr(restore.PREFIX + fake["path"], data)
                zf.writestr(restore.PREFIX + entries[1]["path"], b"wrong bytes")
                zf.writestr(restore.PREFIX + "tools/tts.py", b"not local-only")
                zf.writestr("../escape.txt", b"climbing path")
            original = restore.local_only_entries
            restore.local_only_entries = lambda: [fake, entries[1]]
            try:
                done, missing, mismatched = restore.restore(archive, dest)
            finally:
                restore.local_only_entries = original
            self.assertEqual(done, [fake["path"]])
            self.assertEqual(missing, [])
            self.assertEqual(mismatched, [entries[1]["path"]])
            self.assertEqual((dest / fake["path"]).read_bytes(), data)
            self.assertFalse((dest / "tools/tts.py").exists())
            self.assertFalse((root / "escape.txt").exists())

    def test_dry_run_writes_nothing(self):
        entry = restore.local_only_entries()[0]
        data = b"x"
        fake = dict(entry, bytes=1, sha256=hashlib.sha256(data).hexdigest())
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            archive = root / "kit.zip"
            with zipfile.ZipFile(archive, "w") as zf:
                zf.writestr(restore.PREFIX + fake["path"], data)
            original = restore.local_only_entries
            restore.local_only_entries = lambda: [fake]
            try:
                done, _, _ = restore.restore(archive, root / "kit", dry_run=True)
            finally:
                restore.local_only_entries = original
            self.assertEqual(done, [fake["path"]])
            self.assertFalse((root / "kit").exists())


class WiringTests(unittest.TestCase):
    def test_registered_as_render_import_backend(self):
        backends = json.loads((REPO / ".claude/skills/podcast-scout-skill/assets/animation-backends.json")
                              .read_text(encoding="utf-8"))["backends"]
        self.assertEqual(backends["ricksclips-style"]["connection"], "render-import")
        self.assertEqual(backends["ricksclips-style"]["status"], "bundled-optional")

    def test_adapter_and_repo_docs_point_to_the_kit(self):
        skill = (KIT / "SKILL.md").read_text(encoding="utf-8")
        self.assertTrue(skill.startswith("---\nname: ricksclips-style\n"))
        self.assertIn("This page overrides them", skill)
        for doc in ("CLAUDE.md", "README.md", ".claude/skills/podcast-scout-skill/NOTICE.md",
                    ".claude/skills/podcast-scout-skill/references/animation-backends.md",
                    ".claude/skills/animation-styles/references/style-selection-guide.md"):
            self.assertIn("ricksclips-style", (REPO / doc).read_text(encoding="utf-8"), doc)


if __name__ == "__main__":
    unittest.main()
