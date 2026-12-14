"""Checks that the vendored Ricks Clips style kit is whole and wired into the studio.

Nothing from the kit is executed: files are hashed and Python is parsed with compile().
"""
import importlib.util
import json
import subprocess
import unittest
from pathlib import Path

KIT = Path(__file__).resolve().parents[1]
REPO = KIT.parents[2]


def load(name):
    spec = importlib.util.spec_from_file_location(name, KIT / "scripts" / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


check_kit = load("check_kit")


class ManifestTests(unittest.TestCase):
    def setUp(self):
        self.files = check_kit.manifest()

    def test_manifest_covers_the_whole_kit(self):
        self.assertEqual(len(self.files), 140)
        self.assertTrue(all(f["storage"] == "committed" for f in self.files))
        for path in ("RULEBOOK.md", "CLAUDE.md", "README.md", "LICENSE", "characters/rick.js",
                     "engine/web/lib/three.module.js", "tools/study/qa_motion.py", "blender/build.py",
                     "kit/vendor/toon.ts", "tools/RENDER.bat", "tools/fonts/LilitaOne.ttf",
                     "reference/ricks-study/data/scripts.txt", "reference/celyxi/sheet0.jpg",
                     "characters/sheets/faces_vs_ricks.jpg", "reference/triple_hook_transcript.txt"):
            self.assertIn(path, {f["path"] for f in self.files})

    def test_committed_files_are_present_and_unchanged(self):
        problems = check_kit.check_files()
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

    def test_no_kit_file_is_git_ignored(self):
        paths = [str(Path(".claude/skills/ricksclips-style") / f["path"]) for f in self.files]
        try:
            run = subprocess.run(["git", "-C", str(REPO), "check-ignore", "--no-index", "--stdin"],
                                 input="\n".join(paths), capture_output=True, text=True, check=False)
        except FileNotFoundError:
            self.skipTest("git not available")
        if run.returncode not in (0, 1):
            self.skipTest("not a git checkout")
        self.assertEqual(run.stdout.split(), [])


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
