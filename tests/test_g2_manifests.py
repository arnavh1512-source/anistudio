"""Tests for the G2 manifests added to existing toolkits.

G2 adds toolkit.json files only. These tests check that each one passes the
static G1 validator, that broken copies fail, that validating executes nothing
and writes nothing, and that the existing toolkit files are unchanged. Run with:

    python -m unittest discover -s tests -p "test_g2_manifests.py" -v
"""

import builtins
import copy
import hashlib
import importlib.util
import json
import os
import shutil
import socket
import subprocess
import tempfile
import unittest
from unittest import mock

REPO_ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILLS = os.path.join(REPO_ROOT, ".claude", "skills")
VALIDATOR_PATH = os.path.join(REPO_ROOT, "toolkit_validate.py")
SCHEMA_PATH = os.path.join(REPO_ROOT, "toolkit.schema.json")

_spec = importlib.util.spec_from_file_location("toolkit_validate", VALIDATOR_PATH)
tv = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(tv)

# The manifests G2 adds, and a digest of every other file in each toolkit as it
# was on main at 846d784 (before G2). The digest is SHA-256 over sorted lines of
# "relative path NUL file SHA-256", skipping toolkit.json and __pycache__.
G2_MANIFESTS = {
    "huashu-art-motion": ("3ead62b062769d7e96a4af65bdff824ac7294b3c5f1c0fe764e9189f2820b273", 10),
    "stickman-video-director": ("4eaa3bf84cf15f9b0dd5486c19816c01e201d91194959487e096b2ae5d4ebecb", 34),
    "motion-design": ("15fa835fd5588200eb51c4856f12595ba003785e596c329300c7185c1aa85315", 4),
}

# Rights that G2 deliberately leaves unresolved.
EXPECTED_UNRESOLVED = {"motion-design"}

SECRET_WORDS = ("api_key", "apikey", "secret", "token", "password", "bearer", "private key")


def toolkit_dir(name):
    return os.path.join(SKILLS, name)


def load_manifest(name):
    with open(os.path.join(toolkit_dir(name), "toolkit.json"), encoding="utf-8") as f:
        return json.load(f)


def tree_digest(root, skip_manifest=True):
    h = hashlib.sha256()
    count = 0
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d != "__pycache__")
        for name in sorted(filenames):
            path = os.path.join(dirpath, name)
            rel = os.path.relpath(path, root).replace(os.sep, "/")
            if skip_manifest and rel == "toolkit.json":
                continue
            with open(path, "rb") as f:
                file_hash = hashlib.sha256(f.read()).hexdigest()
            h.update(rel.encode() + b"\0" + file_hash.encode() + b"\n")
            count += 1
    return h.hexdigest(), count


def all_errors(result):
    return [e for section in result["sections"].values() for e in section["errors"]]


def strings_in(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for k, v in value.items():
            yield k
            yield from strings_in(v)
    elif isinstance(value, list):
        for v in value:
            yield from strings_in(v)


class G2ManifestsPass(unittest.TestCase):
    def test_every_g2_manifest_passes_static_validation(self):
        for name in G2_MANIFESTS:
            with self.subTest(toolkit=name):
                result = tv.validate_toolkit(toolkit_dir(name), SCHEMA_PATH)
                self.assertEqual(result["result"], "PASS", all_errors(result))
                self.assertEqual(result["validation_stage"], "static")
                self.assertIs(result["executed_toolkit_code"], False)
                self.assertEqual(result["error_count"], 0)

    def test_manifests_are_plain_json_with_matching_ids(self):
        for name in G2_MANIFESTS:
            with self.subTest(toolkit=name):
                manifest = load_manifest(name)
                self.assertEqual(manifest["id"], name)
                self.assertEqual(manifest["schema_version"], 1)

    def test_only_the_expected_manifests_exist(self):
        found = set()
        for base in (os.path.join(REPO_ROOT, ".claude"), os.path.join(REPO_ROOT, "tools")):
            for dirpath, dirnames, filenames in os.walk(base):
                dirnames[:] = [d for d in dirnames if d not in ("node_modules", "__pycache__")]
                if "toolkit.json" in filenames:
                    found.add(os.path.relpath(dirpath, SKILLS).replace(os.sep, "/"))
        self.assertEqual(found, set(G2_MANIFESTS))

    def test_reference_packs_declare_no_runtime(self):
        for name in G2_MANIFESTS:
            with self.subTest(toolkit=name):
                manifest = load_manifest(name)
                self.assertEqual(manifest["kind"], "reference")
                self.assertEqual(manifest["dependencies"], [])
                self.assertEqual(manifest["operations"], {"validate": {"static": "core"}})
                # The G1 capabilities object is free-form and not checked, so G2 does not use it.
                self.assertNotIn("capabilities", manifest)
                self.assertNotIn("vendored", manifest)

    def test_rights_do_not_overstate(self):
        for name in G2_MANIFESTS:
            with self.subTest(toolkit=name):
                rights = load_manifest(name)["rights"]
                self.assertTrue(rights)
                for record in rights:
                    self.assertNotIn("production", record["allowed_use"])
                    self.assertNotIn("distribution", record["allowed_use"])
                statuses = {r["status"] for r in rights if r["permission_basis"] != "own-work"}
                if name in EXPECTED_UNRESOLVED:
                    self.assertEqual(statuses, {"unresolved"})
                    result = tv.validate_toolkit(toolkit_dir(name), SCHEMA_PATH)
                    warnings = [w for s in result["sections"].values() for w in s["warnings"]]
                    self.assertTrue(any("UNRESOLVED" in w for w in warnings), warnings)
                else:
                    self.assertEqual(statuses, {"resolved"})

    def test_licence_notices_exist(self):
        for name in G2_MANIFESTS:
            with self.subTest(toolkit=name):
                for rel in load_manifest(name)["license"].get("notices", []):
                    self.assertTrue(os.path.isfile(os.path.join(toolkit_dir(name), rel)), rel)

    def test_no_secret_like_keys_or_values(self):
        for name in G2_MANIFESTS:
            with self.subTest(toolkit=name):
                for text in strings_in(load_manifest(name)):
                    lowered = text.lower()
                    for word in SECRET_WORDS:
                        self.assertNotIn(word, lowered, text)


class BrokenCopiesFail(unittest.TestCase):
    """Each change is made to a copy in a temporary directory; the real files are untouched."""

    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="g2-")

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def run_changed(self, name, change):
        root = os.path.join(self.tmp, name)
        shutil.copytree(toolkit_dir(name), root)
        manifest = copy.deepcopy(load_manifest(name))
        change(manifest)
        with open(os.path.join(root, "toolkit.json"), "w", encoding="utf-8") as f:
            json.dump(manifest, f)
        return tv.validate_toolkit(root, SCHEMA_PATH)

    def assertFailsWith(self, result, fragment):
        self.assertEqual(result["result"], "FAIL")
        errors = all_errors(result)
        self.assertTrue(any(fragment in e for e in errors), errors)

    def test_unknown_operation_is_rejected(self):
        for name in G2_MANIFESTS:
            with self.subTest(toolkit=name):
                result = self.run_changed(
                    name, lambda m: m["operations"].update({"animate": {"static": "core"}}))
                self.assertFailsWith(result, "unknown field 'animate'")

    def test_render_operation_on_a_reference_pack_is_rejected(self):
        render = {"interpreter": "python3", "entry": "SKILL.md", "args": [],
                  "effects": ["read-only"], "timeout_s": 60, "network": "none", "uses": []}
        for name in G2_MANIFESTS:
            with self.subTest(toolkit=name):
                result = self.run_changed(name, lambda m: m["operations"].update({"render": render}))
                self.assertFailsWith(result, '$.operations.render (field name): must be "validate"')

    def test_dependency_on_a_reference_pack_is_rejected(self):
        dep = {"name": "node", "kind": "runtime", "need": "required",
               "used_by": ["external"], "install": "owner"}
        result = self.run_changed("huashu-art-motion", lambda m: m["dependencies"].append(dep))
        self.assertFailsWith(result, "$.dependencies")

    def test_unknown_kind_is_rejected(self):
        result = self.run_changed("stickman-video-director", lambda m: m.update({"kind": "plugin"}))
        self.assertFailsWith(result, '$.kind: "plugin" is not one of')

    def test_trust_field_is_rejected(self):
        result = self.run_changed("motion-design", lambda m: m.update({"trust": "first-party"}))
        self.assertFailsWith(result, "security-sensitive field")

    def test_unresolved_rights_cannot_allow_production(self):
        def widen(m):
            m["rights"][0]["allowed_use"] = ["production"]
        result = self.run_changed("motion-design", widen)
        self.assertFailsWith(result, "unresolved but allowed use includes production")

    def test_missing_rights_path_is_rejected(self):
        def add_path(m):
            m["rights"][0]["paths"].append("assets")
        result = self.run_changed("huashu-art-motion", add_path)
        self.assertFailsWith(result, "declared path 'assets' does not exist")


class ValidationExecutesNothing(unittest.TestCase):
    def test_validation_starts_no_process_and_opens_no_socket(self):
        def refuse(*args, **kwargs):
            raise AssertionError("validation tried to start a process or open a socket")

        patches = [
            mock.patch.object(subprocess, "Popen", refuse),
            mock.patch.object(subprocess, "run", refuse),
            mock.patch.object(os, "system", refuse),
            mock.patch.object(os, "execv", refuse),
            mock.patch.object(os, "execvp", refuse),
            mock.patch.object(socket, "socket", refuse),
            mock.patch.object(socket, "create_connection", refuse),
            mock.patch.object(builtins, "exec", refuse),
        ]
        for p in patches:
            p.start()
        try:
            for name in G2_MANIFESTS:
                with self.subTest(toolkit=name):
                    result = tv.validate_toolkit(toolkit_dir(name), SCHEMA_PATH)
                    self.assertEqual(result["result"], "PASS")
        finally:
            for p in reversed(patches):
                p.stop()

    def test_validation_writes_nothing_into_the_toolkit(self):
        for name in G2_MANIFESTS:
            with self.subTest(toolkit=name):
                before = tree_digest(toolkit_dir(name), skip_manifest=False)
                tv.validate_toolkit(toolkit_dir(name), SCHEMA_PATH)
                self.assertEqual(tree_digest(toolkit_dir(name), skip_manifest=False), before)


class ExistingFilesUnchanged(unittest.TestCase):
    def test_toolkit_files_match_main_before_g2(self):
        for name, expected in G2_MANIFESTS.items():
            with self.subTest(toolkit=name):
                self.assertEqual(tree_digest(toolkit_dir(name)), expected)


if __name__ == "__main__":
    unittest.main()
