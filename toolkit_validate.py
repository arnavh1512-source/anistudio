#!/usr/bin/env python3
"""Static validator for AniStudio toolkit manifests (G1).

    python3 toolkit_validate.py path/to/toolkit [--schema toolkit.schema.json]
                                                [--json] [--report-out FILE]

This is the *static* validation stage of docs/architecture/TOOLKIT_STANDARD.md.
It reads the toolkit's files as data and never runs anything from the toolkit:
no imports of toolkit code, no subprocesses, no network, no installs, no
credential values. It writes nothing inside the toolkit directory.

A PASS means the toolkit is well formed and declares itself consistently. It
does not mean the toolkit is safe to execute; executed validation is a
separate stage with its own trust and environment requirements, not built in G1.

Exit codes: 0 = PASS, 1 = FAIL, 2 = usage error.
Standard library only.
"""

import argparse
import ast
import json
import os
import re
import stat
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_SCHEMA = os.path.join(SCRIPT_DIR, "toolkit.schema.json")
MANIFEST_NAME = "toolkit.json"
MAX_MANIFEST_BYTES = 1024 * 1024
MAX_TREE_ENTRIES = 50000
MAX_SOURCE_BYTES = 2 * 1024 * 1024

STAGE = "static"
STATEMENT = ("Static validation only. No toolkit code was executed. "
             "This result does not show that the toolkit is safe to execute.")

INTERPRETERS = ("python3", "node", "bash", "ffmpeg", "ffprobe")
PLACEHOLDERS = ("{request}", "{out_dir}", "{slug}", "{shot_id}")
TIMEOUT_MIN, TIMEOUT_MAX = 1, 7200

# Arguments that make an interpreter run inline code or load an arbitrary
# module instead of the declared entry file.
INLINE_FLAGS = {"-c", "-e", "-m", "-p", "-r", "--eval", "--print", "--require",
                "--import", "--exec", "--command", "--loader",
                "--experimental-loader"}
SHELL_CHARS = set(";|&$`<>(){}[]*?!~\\\"' \t\r\n#%^")

# Keys a manifest may never contain, at any depth (including the free-form
# `capabilities` extension object). Compared after lower-casing and turning
# '-' into '_'. Trust, maturity and permission are owner decisions held
# outside the toolkit; installs and shell commands are never declarable.
FORBIDDEN_KEYS = {
    "trust", "trusted", "trust_level", "trust_decision", "trusted_by",
    "maturity", "maturity_level", "level_override",
    "allowlist", "allowlisted", "approved", "approval", "approvals",
    "owner_approved", "pre_approved", "permission", "permissions",
    "allow_execute", "allow_execution", "can_execute", "execute",
    "executable", "execution", "run_permission", "grant", "grants",
    "auto_install", "autoinstall", "install_command", "install_script",
    "postinstall", "preinstall", "setup_script", "auto_download",
    "download", "downloads", "auto_update",
    "skip_validation", "disable_validation", "no_validate", "validation",
    "skip_checks", "shell", "shell_command", "command", "commands", "cmd",
    "exec", "eval", "script", "sudo", "env", "environment", "secret",
    "secrets", "api_key", "apikey", "token", "password",
}

# Imports reported (informationally) by static source inspection.
WATCHED_IMPORTS = {"subprocess", "socket", "urllib", "http", "requests",
                   "ftplib", "smtplib", "ctypes", "multiprocessing", "pty",
                   "webbrowser", "httpx", "aiohttp"}

USES_THAT_CONFLICT_WITH_UNRESOLVED = {"production", "distribution"}


# ---------------------------------------------------------------- results

class Section:
    def __init__(self):
        self.errors = []
        self.warnings = []
        self.notes = []
        self.skipped = False

    def error(self, where, message):
        self.errors.append("%s: %s" % (where, message))

    def warn(self, where, message):
        self.warnings.append("%s: %s" % (where, message))

    def note(self, where, message):
        self.notes.append("%s: %s" % (where, message))

    def as_dict(self):
        if self.skipped:
            status = "SKIPPED"
        else:
            status = "FAIL" if self.errors else "PASS"
        out = {"status": status, "errors": self.errors,
               "warnings": self.warnings}
        if self.notes:
            out["notes"] = self.notes
        return out


# ------------------------------------------------- JSON Schema (subset)

SUPPORTED_KEYWORDS = {
    "$schema", "$id", "$defs", "$ref", "title", "description",
    "type", "enum", "const", "properties", "required",
    "additionalProperties", "propertyNames", "maxProperties",
    "items", "minItems", "maxItems", "uniqueItems",
    "minLength", "maxLength", "pattern", "minimum", "maximum",
    "allOf", "if", "then", "not",
}


def unsupported_keywords(schema, path="$"):
    """List schema keywords this validator does not implement."""
    found = []
    if isinstance(schema, dict):
        for key, value in schema.items():
            if key not in SUPPORTED_KEYWORDS:
                found.append("%s.%s" % (path, key))
            if key in ("properties", "$defs"):
                for name, sub in value.items():
                    found += unsupported_keywords(sub, "%s.%s.%s" % (path, key, name))
            elif key in ("additionalProperties", "propertyNames", "items",
                         "if", "then", "not"):
                found += unsupported_keywords(value, "%s.%s" % (path, key))
            elif key == "allOf":
                for i, sub in enumerate(value):
                    found += unsupported_keywords(sub, "%s.allOf[%d]" % (path, i))
    return found


def _type_ok(value, expected):
    if expected == "object":
        return isinstance(value, dict)
    if expected == "array":
        return isinstance(value, list)
    if expected == "string":
        return isinstance(value, str)
    if expected == "boolean":
        return isinstance(value, bool)
    if expected == "integer":
        return isinstance(value, int) and not isinstance(value, bool)
    if expected == "number":
        return isinstance(value, (int, float)) and not isinstance(value, bool)
    if expected == "null":
        return value is None
    return False


def _equal(a, b):
    # JSON equality: true is not 1.
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    return a == b


def _child(path, key):
    if isinstance(key, int):
        return "%s[%d]" % (path, key)
    if re.match(r"^[A-Za-z_][A-Za-z0-9_]*$", key):
        return "%s.%s" % (path, key)
    return "%s[%s]" % (path, json.dumps(key))


def schema_errors(value, schema, root, path="$"):
    """Validate `value` against the supported Draft 2020-12 subset."""
    errors = []
    if schema is True:
        return errors
    if schema is False:
        return ["%s: not allowed here" % path]

    if "$ref" in schema:
        ref = schema["$ref"]
        if not ref.startswith("#/$defs/"):
            return ["%s: unsupported $ref %s in schema" % (path, ref)]
        errors += schema_errors(value, root["$defs"][ref[len("#/$defs/"):]], root, path)

    if "type" in schema and not _type_ok(value, schema["type"]):
        return errors + ["%s: expected %s, got %s" % (
            path, schema["type"], _json_type(value))]
    if "const" in schema and not _equal(value, schema["const"]):
        errors.append("%s: must be %s" % (path, json.dumps(schema["const"])))
    if "enum" in schema and not any(_equal(value, v) for v in schema["enum"]):
        errors.append("%s: %s is not one of %s" % (
            path, json.dumps(value), ", ".join(json.dumps(v) for v in schema["enum"])))

    if isinstance(value, str):
        if "minLength" in schema and len(value) < schema["minLength"]:
            errors.append("%s: shorter than %d characters" % (path, schema["minLength"]))
        if "maxLength" in schema and len(value) > schema["maxLength"]:
            errors.append("%s: longer than %d characters" % (path, schema["maxLength"]))
        if "pattern" in schema and not re.search(schema["pattern"], value):
            errors.append("%s: %s does not match the required pattern %s" % (
                path, json.dumps(value), schema["pattern"]))

    if isinstance(value, (int, float)) and not isinstance(value, bool):
        if "minimum" in schema and value < schema["minimum"]:
            errors.append("%s: %s is below the minimum %s" % (path, value, schema["minimum"]))
        if "maximum" in schema and value > schema["maximum"]:
            errors.append("%s: %s is above the maximum %s" % (path, value, schema["maximum"]))

    if isinstance(value, list):
        if "minItems" in schema and len(value) < schema["minItems"]:
            errors.append("%s: needs at least %d item(s)" % (path, schema["minItems"]))
        if "maxItems" in schema and len(value) > schema["maxItems"]:
            errors.append("%s: allows at most %d item(s)" % (path, schema["maxItems"]))
        if schema.get("uniqueItems"):
            seen = []
            for item in value:
                if any(_equal(item, s) for s in seen):
                    errors.append("%s: duplicate item %s" % (path, json.dumps(item)))
                    break
                seen.append(item)
        if "items" in schema:
            for i, item in enumerate(value):
                errors += schema_errors(item, schema["items"], root, _child(path, i))

    if isinstance(value, dict):
        for name in schema.get("required", []):
            if name not in value:
                errors.append("%s: missing required field '%s'" % (path, name))
        if "maxProperties" in schema and len(value) > schema["maxProperties"]:
            errors.append("%s: allows at most %d field(s)" % (path, schema["maxProperties"]))
        props = schema.get("properties", {})
        for key, sub in value.items():
            if "propertyNames" in schema:
                errors += [e.replace(_child(path, key), _child(path, key) + " (field name)", 1)
                           for e in schema_errors(key, schema["propertyNames"], root, _child(path, key))]
            if key in props:
                errors += schema_errors(sub, props[key], root, _child(path, key))
            elif "additionalProperties" in schema:
                extra = schema["additionalProperties"]
                if extra is False:
                    errors.append("%s: unknown field '%s' is not allowed" % (path, key))
                else:
                    errors += schema_errors(sub, extra, root, _child(path, key))

    for sub in schema.get("allOf", []):
        errors += schema_errors(value, sub, root, path)
    if "if" in schema:
        if not schema_errors(value, schema["if"], root, path):
            if "then" in schema:
                errors += schema_errors(value, schema["then"], root, path)
    if "not" in schema and not schema_errors(value, schema["not"], root, path):
        errors.append("%s: matches a pattern that is not allowed here" % path)
    return errors


def _json_type(value):
    for name in ("boolean", "integer", "number", "string", "array", "object", "null"):
        if _type_ok(value, name):
            return name
    return type(value).__name__


# ------------------------------------------------------------- loading

class ManifestError(ValueError):
    pass


def _reject_duplicates(pairs):
    seen = {}
    for key, value in pairs:
        if key in seen:
            raise ManifestError("duplicate field '%s' (a repeated key can hide a value)" % key)
        seen[key] = value
    return seen


def _reject_constant(name):
    raise ManifestError("non-standard JSON number %s" % name)


def load_json_file(path, max_bytes=MAX_MANIFEST_BYTES):
    with open(path, "rb") as handle:
        data = handle.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise ManifestError("file is larger than %d bytes" % max_bytes)
    try:
        text = data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise ManifestError("not valid UTF-8 (%s)" % exc)
    try:
        return json.loads(text, object_pairs_hook=_reject_duplicates,
                          parse_constant=_reject_constant)
    except json.JSONDecodeError as exc:
        raise ManifestError("invalid JSON at line %d column %d: %s" % (
            exc.lineno, exc.colno, exc.msg))


def load_schema(path):
    schema = load_json_file(path)
    missing = unsupported_keywords(schema)
    if missing:
        raise ManifestError("schema uses keywords this validator does not "
                            "implement: %s" % ", ".join(missing))
    return schema


# ---------------------------------------------------------------- paths

def _is_inside(path, root):
    return path == root or path.startswith(root + os.sep)


def relative_path_problem(rel):
    """Return a reason the declared path is unacceptable, or None."""
    if not isinstance(rel, str) or not rel:
        return "path must be a non-empty string"
    if "\x00" in rel:
        return "path contains a NUL byte"
    if rel.startswith(("/", "\\")) or re.match(r"^[A-Za-z]:", rel):
        return "absolute paths are not allowed; use a path relative to the toolkit root"
    if "\\" in rel:
        return "use forward slashes only"
    parts = rel.split("/")
    if ".." in parts:
        return "'..' path traversal is not allowed"
    if any(p in ("", ".") for p in parts):
        return "empty or '.' path segments are not allowed"
    return None


def check_declared_path(section, where, rel, real_root, want="file"):
    """Check a declared path without following symlinks out of the root."""
    problem = relative_path_problem(rel)
    if problem:
        section.error(where, "%s (%r)" % (problem, rel))
        return False
    current = real_root
    parts = rel.split("/")
    for i, part in enumerate(parts):
        current = os.path.join(current, part)
        try:
            info = os.lstat(current)
        except FileNotFoundError:
            section.error(where, "declared path %r does not exist" % rel)
            return False
        except OSError as exc:
            section.error(where, "cannot inspect %r: %s" % (rel, exc.strerror))
            return False
        if stat.S_ISLNK(info.st_mode):
            section.error(where, "%r is or passes through a symlink, which is not "
                                 "allowed for declared toolkit files" % rel)
            return False
        if i < len(parts) - 1 and not stat.S_ISDIR(info.st_mode):
            section.error(where, "%r: '%s' is not a directory" % (rel, part))
            return False
    if not _is_inside(os.path.realpath(current), real_root):
        section.error(where, "%r resolves outside the toolkit root" % rel)
        return False
    mode = os.lstat(current).st_mode
    if want == "file" and not stat.S_ISREG(mode):
        section.error(where, "%r must be a regular file" % rel)
        return False
    if want == "any" and not (stat.S_ISREG(mode) or stat.S_ISDIR(mode)):
        section.error(where, "%r must be a regular file or directory" % rel)
        return False
    return True


def scan_tree_symlinks(section, real_root):
    """Report every symlink in the toolkit tree without following any."""
    count = 0
    for dirpath, dirnames, filenames in os.walk(real_root, followlinks=False):
        for name in sorted(dirnames + filenames):
            count += 1
            if count > MAX_TREE_ENTRIES:
                section.error("tree", "more than %d entries; refusing to scan further"
                              % MAX_TREE_ENTRIES)
                return
            full = os.path.join(dirpath, name)
            rel = os.path.relpath(full, real_root).replace(os.sep, "/")
            try:
                info = os.lstat(full)
            except OSError:
                continue
            if not stat.S_ISLNK(info.st_mode):
                continue
            target = os.path.realpath(full)
            if not os.path.exists(full):
                section.error("tree", "broken symlink %r" % rel)
            elif not _is_inside(target, real_root):
                section.error("tree", "symlink %r points outside the toolkit root" % rel)
            else:
                section.warn("tree", "symlink %r stays inside the toolkit root; declared "
                                     "files may not use it" % rel)


# --------------------------------------------------------------- checks

def find_forbidden_keys(value, path="$"):
    found = []
    if isinstance(value, dict):
        for key, sub in value.items():
            here = _child(path, key)
            if isinstance(key, str) and key.lower().replace("-", "_") in FORBIDDEN_KEYS:
                found.append(here)
            found += find_forbidden_keys(sub, here)
    elif isinstance(value, list):
        for i, item in enumerate(value):
            found += find_forbidden_keys(item, _child(path, i))
    return found


def iter_operations(manifest):
    ops = manifest.get("operations")
    if not isinstance(ops, dict):
        return
    for name, op in ops.items():
        if name == "validate":
            if isinstance(op, dict) and isinstance(op.get("executed"), dict):
                yield "validate.executed", op["executed"]
        elif isinstance(op, dict):
            yield name, op


def _string_list(value):
    """Return `value` when it is a list of strings, else None.

    Used before set conversion, membership tests and iteration, so a
    malformed manifest value is skipped here (the schema check reports it
    with its JSON path) instead of crashing or being coerced into a valid one.
    """
    if isinstance(value, list) and all(isinstance(item, str) for item in value):
        return value
    return None


def index_dependencies(section, manifest):
    """Map each dependency name to every record that declares it.

    Duplicate names are reported before the map is used, and no record
    replaces another: a name declared twice keeps both records, so the
    checks that follow see all of them.
    """
    index = {}
    deps = manifest.get("dependencies")
    if not isinstance(deps, list):
        return index
    for i, dep in enumerate(deps):
        if not isinstance(dep, dict) or not isinstance(dep.get("name"), str):
            continue
        name = dep["name"]
        if name in index:
            section.error("$.dependencies[%d].name" % i,
                          "duplicate dependency name %r (first declared at "
                          "$.dependencies[%d]); each dependency must be declared once"
                          % (name, index[name][0][0]))
        index.setdefault(name, []).append((i, dep))
    return index


def check_operations(section, manifest, real_root):
    deps = index_dependencies(section, manifest)
    operations = manifest.get("operations")
    declared_ops = set(operations) if isinstance(operations, dict) else None

    for name, op in iter_operations(manifest):
        where = "$.operations." + name
        interp = op.get("interpreter")
        if interp not in INTERPRETERS:
            section.error(where + ".interpreter", "%r is not on the interpreter allowlist (%s)"
                          % (interp, ", ".join(INTERPRETERS)))
        entry = op.get("entry")
        if isinstance(entry, str):
            if entry.startswith("-"):
                section.error(where + ".entry", "an entry may not start with '-'")
            elif any(c in SHELL_CHARS for c in entry):
                section.error(where + ".entry", "looks like a shell command, not a file path: %r"
                              % entry)
            elif check_declared_path(section, where + ".entry", entry, real_root):
                inspect_source(section, where + ".entry", os.path.join(real_root, entry))
        args = op.get("args", [])
        if not isinstance(args, list):
            section.error(where + ".args", "must be a list of separate arguments")
            args = []
        for i, arg in enumerate(args):
            at = "%s.args[%d]" % (where, i)
            if not isinstance(arg, str):
                section.error(at, "every argument must be a string")
                continue
            if arg in INLINE_FLAGS or re.match(r"^--?(eval|exec|command|require|import)=", arg):
                section.error(at, "inline execution flag %r is not allowed" % arg)
            elif "{" in arg or "}" in arg:
                if arg not in PLACEHOLDERS:
                    section.error(at, "%r is not a whole placeholder (%s)"
                                  % (arg, ", ".join(PLACEHOLDERS)))
            elif any(c in SHELL_CHARS for c in arg):
                section.error(at, "shell syntax or whitespace in %r; arguments are passed "
                                  "as separate argv items and never through a shell" % arg)
        timeout = op.get("timeout_s")
        if not (isinstance(timeout, int) and not isinstance(timeout, bool)
                and TIMEOUT_MIN <= timeout <= TIMEOUT_MAX):
            section.error(where + ".timeout_s", "must be a whole number of seconds from %d to %d"
                          % (TIMEOUT_MIN, TIMEOUT_MAX))
        effects = op.get("effects")
        if isinstance(effects, list) and "read-only" in effects and len(effects) > 1:
            section.error(where + ".effects", "'read-only' cannot be combined with other effects")
        uses = op.get("uses", [])
        needs_network = False
        for dep_name in uses if isinstance(uses, list) else []:
            if not isinstance(dep_name, str):
                continue  # reported by the schema check with its path
            records = deps.get(dep_name)
            if not records:
                section.error(where + ".uses", "dependency %r is not declared" % dep_name)
                continue
            op_key = name.split(".")[0]
            # A duplicated name keeps every record; each is checked, so the
            # stricter declaration (for example a networked one) always counts.
            for _, dep in records:
                if dep.get("network") is True:
                    needs_network = True
                used_by = _string_list(dep.get("used_by"))
                if used_by is not None and op_key not in used_by:
                    section.warn(where + ".uses", "dependency %r does not list %r in used_by"
                                 % (dep_name, op_key))
        network = op.get("network")
        if needs_network and network != "required":
            section.error(where + ".network", "uses a networked dependency but declares "
                                              "network %r" % network)
        if network == "required" and not needs_network:
            section.warn(where + ".network", "declares network but names no networked "
                                             "dependency in uses")
        if name == "validate.executed" and network == "required":
            section.warn(where + ".network", "executed validation that needs the network can "
                                             "never run for an untrusted toolkit")

    dependencies = manifest.get("dependencies")
    if declared_ops is None or not isinstance(dependencies, list):
        return  # cross-reference cannot be checked; the schema reports the type
    for i, dep in enumerate(dependencies):
        if not isinstance(dep, dict):
            continue
        used_by = dep.get("used_by")
        if not isinstance(used_by, list):
            continue
        for op_name in used_by:
            if not isinstance(op_name, str):
                continue
            if op_name != "external" and op_name not in declared_ops:
                section.error("$.dependencies[%d].used_by" % i,
                              "names operation %r, which is not declared" % op_name)


def inspect_source(section, where, full_path):
    """Informational static inspection of a Python entry. Parses only."""
    if not full_path.endswith(".py"):
        return
    try:
        with open(full_path, "rb") as handle:
            data = handle.read(MAX_SOURCE_BYTES + 1)
    except OSError:
        return
    if len(data) > MAX_SOURCE_BYTES:
        section.note(where, "source too large to inspect")
        return
    try:
        tree = ast.parse(data, filename=os.path.basename(full_path))
    except (SyntaxError, ValueError) as exc:
        section.warn(where, "Python source does not parse: %s" % exc)
        return
    seen = set()
    for node in ast.walk(tree):
        names = []
        if isinstance(node, ast.Import):
            names = [alias.name for alias in node.names]
        elif isinstance(node, ast.ImportFrom) and node.module:
            names = [node.module]
        for module in names:
            top = module.split(".")[0]
            if top in WATCHED_IMPORTS:
                seen.add(top)
    if seen:
        section.note(where, "imports modules that can reach the network or start "
                            "processes: %s (informational; static inspection cannot "
                            "show what the code does)" % ", ".join(sorted(seen)))


def check_rights(section, manifest, real_root, fs_section):
    records = manifest.get("rights")
    if not isinstance(records, list):
        return
    if manifest.get("vendored") and not records:
        section.warn("$.rights", "vendored toolkit has no rights records")
    for i, rec in enumerate(records):
        if not isinstance(rec, dict):
            continue
        where = "$.rights[%d]" % i
        for field in ("source", "owner", "permission_basis", "allowed_use", "status"):
            if field not in rec:
                section.error(where, "missing %s" % field)
        basis = rec.get("permission_basis")
        status = rec.get("status")
        allowed = _string_list(rec.get("allowed_use"))
        uses = set(allowed) if allowed is not None else None
        paths = rec.get("paths")
        paths = paths if isinstance(paths, list) else []
        unresolved = basis == "unresolved" or status == "unresolved"
        if basis == "unresolved" and status == "resolved":
            section.error(where, "status is 'resolved' but the permission basis is 'unresolved'")
        if uses is not None and "study-only" in uses and len(uses) > 1:
            section.error(where + ".allowed_use", "'study-only' cannot be combined with other uses")
        if unresolved:
            conflict = sorted(uses & USES_THAT_CONFLICT_WITH_UNRESOLVED) if uses else []
            if conflict:
                section.error(where + ".allowed_use",
                              "rights are unresolved but allowed use includes %s"
                              % ", ".join(conflict))
            section.warn(where, "UNRESOLVED rights: %s. Flagged as not for production or "
                                "distribution (no legal conclusion is drawn)"
                         % ", ".join(p if isinstance(p, str) else repr(p) for p in paths))
        for j, rel in enumerate(paths):
            check_declared_path(fs_section, "%s.paths[%d]" % (where, j), rel, real_root, want="any")


def check_filesystem(section, manifest, real_root):
    entrypoints = manifest.get("entrypoints")
    if isinstance(entrypoints, dict):
        for name, rel in entrypoints.items():
            check_declared_path(section, _child("$.entrypoints", name), rel, real_root)
    license_block = manifest.get("license")
    if isinstance(license_block, dict):
        notices = license_block.get("notices")
        for i, rel in enumerate(notices if isinstance(notices, list) else []):
            check_declared_path(section, "$.license.notices[%d]" % i, rel, real_root)
    vendored = manifest.get("vendored")
    if isinstance(vendored, dict) and "integrity_manifest" in vendored:
        if check_declared_path(section, "$.vendored.integrity_manifest",
                               vendored["integrity_manifest"], real_root):
            section.note("$.vendored.integrity_manifest",
                         "present; hashes are compared with the owner-pinned copy only "
                         "once the allowlist exists (G3), not in G1")
    scan_tree_symlinks(section, real_root)


# ----------------------------------------------------------------- main

def validate_toolkit(toolkit_dir, schema_path=DEFAULT_SCHEMA):
    sections = {name: Section() for name in ("manifest", "filesystem", "operations", "rights")}
    result = {
        "validation_stage": STAGE,
        "result": "FAIL",
        "toolkit": {"id": None, "kind": None, "root": toolkit_dir},
        "executed_toolkit_code": False,
        "statement": STATEMENT,
    }

    def finish():
        result["sections"] = {k: v.as_dict() for k, v in sections.items()}
        result["error_count"] = sum(len(s.errors) for s in sections.values())
        result["warning_count"] = sum(len(s.warnings) for s in sections.values())
        result["result"] = "PASS" if result["error_count"] == 0 else "FAIL"
        return result

    def skip_rest(*names):
        for name in names:
            sections[name].skipped = True

    try:
        schema = load_schema(schema_path)
    except (OSError, ManifestError) as exc:
        sections["manifest"].error("schema", "cannot load %s: %s" % (schema_path, exc))
        skip_rest("filesystem", "operations", "rights")
        return finish()

    try:
        root_info = os.lstat(toolkit_dir)
    except OSError as exc:
        sections["filesystem"].error("root", "cannot inspect %s: %s" % (toolkit_dir, exc.strerror))
        skip_rest("manifest", "operations", "rights")
        return finish()
    if stat.S_ISLNK(root_info.st_mode):
        sections["filesystem"].error("root", "the toolkit directory itself is a symlink")
        skip_rest("manifest", "operations", "rights")
        return finish()
    if not stat.S_ISDIR(root_info.st_mode):
        sections["filesystem"].error("root", "not a directory")
        skip_rest("manifest", "operations", "rights")
        return finish()
    real_root = os.path.realpath(toolkit_dir)
    result["toolkit"]["root"] = real_root

    manifest_path = os.path.join(real_root, MANIFEST_NAME)
    try:
        info = os.lstat(manifest_path)
    except FileNotFoundError:
        sections["manifest"].error(MANIFEST_NAME, "not found in the toolkit root")
        skip_rest("filesystem", "operations", "rights")
        return finish()
    if stat.S_ISLNK(info.st_mode) or not stat.S_ISREG(info.st_mode):
        sections["manifest"].error(MANIFEST_NAME, "must be a regular file, not a symlink")
        skip_rest("filesystem", "operations", "rights")
        return finish()
    try:
        manifest = load_json_file(manifest_path)
    except (OSError, ManifestError) as exc:
        sections["manifest"].error(MANIFEST_NAME, str(exc))
        skip_rest("filesystem", "operations", "rights")
        return finish()
    if not isinstance(manifest, dict):
        sections["manifest"].error("$", "the manifest must be a JSON object")
        skip_rest("filesystem", "operations", "rights")
        return finish()

    if isinstance(manifest.get("id"), str):
        result["toolkit"]["id"] = manifest["id"]
    if isinstance(manifest.get("kind"), str):
        result["toolkit"]["kind"] = manifest["kind"]

    for err in schema_errors(manifest, schema, schema):
        sections["manifest"].errors.append(err)
    for where in find_forbidden_keys(manifest):
        sections["manifest"].error(where, "security-sensitive field is not allowed: a manifest "
                                          "cannot set trust, maturity, permissions, approvals, "
                                          "installs, downloads, shell commands, secrets or "
                                          "switch off validation")

    check_filesystem(sections["filesystem"], manifest, real_root)
    check_operations(sections["operations"], manifest, real_root)
    check_rights(sections["rights"], manifest, real_root, sections["filesystem"])
    return finish()


def format_text(result):
    toolkit = result["toolkit"]
    lines = [
        "validation_stage: %s" % result["validation_stage"],
        "Result: %s" % result["result"],
        "Toolkit: %s (kind: %s)" % (toolkit.get("id") or "unknown", toolkit.get("kind") or "unknown"),
        "Root: %s" % toolkit.get("root"),
    ]
    labels = {"manifest": "Manifest", "filesystem": "Filesystem",
              "operations": "Operation declarations", "rights": "Rights metadata"}
    for key, label in labels.items():
        sec = result["sections"][key]
        lines.append("%s: %s" % (label, sec["status"]))
        lines += ["  ERROR   " + e for e in sec["errors"]]
        lines += ["  WARNING " + w for w in sec["warnings"]]
        lines += ["  NOTE    " + n for n in sec.get("notes", [])]
    lines.append("Errors: %d, warnings: %d" % (result["error_count"], result["warning_count"]))
    lines.append(result["statement"])
    return "\n".join(lines)


def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Static validation of an AniStudio toolkit. Executes nothing from the toolkit.")
    parser.add_argument("toolkit_dir", help="path to the toolkit directory containing toolkit.json")
    parser.add_argument("--schema", default=DEFAULT_SCHEMA, help="path to toolkit.schema.json")
    parser.add_argument("--json", action="store_true", help="print the machine-readable result")
    parser.add_argument("--report-out", help="also write the JSON result to this file "
                                             "(must be outside the toolkit directory)")
    args = parser.parse_args(argv)

    if args.report_out:
        target = os.path.realpath(os.path.abspath(args.report_out))
        root = os.path.realpath(os.path.abspath(args.toolkit_dir))
        if _is_inside(target, root):
            print("toolkit_validate: --report-out must be outside the toolkit directory",
                  file=sys.stderr)
            return 2

    result = validate_toolkit(args.toolkit_dir, args.schema)
    print(json.dumps(result, indent=2) if args.json else format_text(result))
    if args.report_out:
        with open(args.report_out, "w", encoding="utf-8") as handle:
            json.dump(result, handle, indent=2)
            handle.write("\n")
    return 0 if result["result"] == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
