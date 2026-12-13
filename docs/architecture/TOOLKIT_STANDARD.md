# AniStudio Toolkit Standard (G1)

Status: **G1, static validation only.** This document, `toolkit.schema.json` and `toolkit_validate.py` are the three G1 deliverables. The runner (`toolkit_run.py`), the owner allowlist (`toolkits.lock.json`), the registry, executed validation and every other execution control are **future milestones (G2–G8) and do not exist yet**. Nothing in G1 runs toolkit code.

This standard turns the proposal in `docs/architecture/ANISTUDIO_ARCHITECTURE_AUDIT_2026-12-13.md` (sections F.1–F.7a and I.3) into a contract. Where the two differ, this document says so and why (see "Differences from the audit" at the end).

Files:

| File | What it is |
|---|---|
| `docs/architecture/TOOLKIT_STANDARD.md` | This contract |
| `toolkit.schema.json` | JSON Schema (Draft 2020-12) for a toolkit's `toolkit.json` |
| `toolkit_validate.py` | Core's static validator. Standard library only |
| `tests/test_toolkit_validate.py` | Its tests; every test runs the real validator on a toolkit built in a temporary folder |

Run it:

```
python3 toolkit_validate.py path/to/toolkit            # human-readable result
python3 toolkit_validate.py path/to/toolkit --json     # machine-readable result
python3 toolkit_validate.py path/to/toolkit --report-out /tmp/result.json
```

Exit code 0 means PASS, 1 FAIL, 2 a usage error (for example a report path inside the toolkit).

---

## A. Toolkit categories and operations

Every toolkit has exactly one `kind`.

| Kind | Meaning | Operations the manifest must declare | May also declare |
|---|---|---|---|
| `renderable` | Makes original pictures locally from a shot spec | `validate`, `prepare`, `render`, `inspect`, `report`, and an `outputs` block with `picture_only: true` | `doctor` |
| `external-provider` | Pictures made by a separately installed app or a paid cloud service | `validate`, `import`, `report` | `doctor`, `render` (only if the provider has a local command-line tool), `prepare`, `inspect` |
| `service` | A shared capability used by Core or toolkits (renderer, voice, assembly, measurement) | `validate` | any of the operations below |
| `reference` | Rules, catalogues, research; no runtime | `validate` with the static stage only | nothing else; `dependencies` must be empty |

The operations and their contracts (from audit F.4; unchanged):

| Operation | Contract | Must never |
|---|---|---|
| `validate` | Default: the **static** stage, performed by Core's `toolkit_validate.py`. A manifest may *describe* an executed stage (`validate.executed`), which a future runner may start only under the trust and isolation rules in E | In the static stage, execute anything the toolkit provides. Present a static pass as proof that execution is safe |
| `doctor` | Read-only environment check. Core performs the dependency probes itself from the manifest's `dependencies`. A toolkit's own doctor script is optional and is toolkit code | Install, download, use the network, a paid API, a sign-in or a credential value |
| `prepare` | Scaffold working files from a render request. Idempotent | Overwrite existing work |
| `render` | Produce `picture.mp4` plus `render_report.json` | Burn captions, mix final audio, publish |
| `inspect` | Stills, contact sheets, the toolkit's own QA | Claim artistic approval |
| `report` | Write `render_report.json`, hashing every output. The report is a claim that Core verifies | Invent unmeasured fields; mark its own output as passed |
| `import` | Validate an externally made picture and its provenance | Accept a file without rights provenance |

`service` toolkits that need commands beyond these seven cannot declare them in schema version 1. A later schema version will add them; until then such a toolkit declares the closest standard operation or none.

## B. Standard structure

New toolkits should use the layout from audit F.2:

```
<toolkit>/
  toolkit.json          the manifest (section C), required for every kind
  SKILL.md              instructions for agents, with dated owner rules
  ARCHITECTURE.md       how the parts connect (renderable and service)
  engine/               rendering code (renderable)
  scripts/              adapters for the operations
  assets/               original assets, with credits per file group
  reference/            research and studies
  examples/             at least one small original example
  tests/                automated tests
  proofs/               small committed proof stills and records
  LICENSE, NOTICE       licence and third-party notices
  MANIFEST.json         file hashes (required for vendored code)
```

**Existing toolkits keep their layouts.** Nothing is moved, renamed or restructured. A manifest *maps* the existing layout: every path in it (`entrypoints`, operation `entry` files, `license.notices`, `vendored.integrity_manifest`, `rights[].paths`) is relative to the toolkit root, wherever those files already live. The only file the standard places is `toolkit.json`, at the toolkit root. G1 adds no manifest to any existing toolkit (section G).

## C. Manifest contract (`toolkit.json`)

`toolkit.schema.json` is the source of truth; this section explains it. Every object in the schema uses `additionalProperties: false` except the one named extension point (`capabilities`), so an unknown or misspelt field is an error, not silently ignored.

### C.1 Top-level fields

| Field | Required | Type and allowed values | Notes |
|---|---|---|---|
| `schema_version` | yes | the integer `1` | Bumped only by Core when the schema changes incompatibly |
| `id` | yes | lowercase letters, digits and hyphens, starting with a letter or digit, up to 64 characters | Stable identifier, for example `think-stick-engine` |
| `name` | yes | string, 1–80 characters | Human-readable name |
| `description` | yes | string, 1–500 characters | |
| `version` | yes | string, up to 40 characters of letters, digits and `. + _ -` | The toolkit's own version, for example `0.3.1` |
| `kind` | yes | `renderable`, `external-provider`, `service`, `reference` | Section A |
| `license` | yes | object (C.5) | Licence of the toolkit's own code |
| `rights` | yes | array of rights records (C.6), up to 256; may be empty | Provenance of assets and third-party material |
| `dependencies` | yes | array of dependency objects (C.3), up to 64; may be empty | Must be empty for `reference` |
| `operations` | yes | object (C.4) | Must contain `validate` |
| `outputs` | renderable only | `{ "picture_only": true, "report": "render_report.json", "cues": "<name>.json" }` | `picture_only` and `report` required when present; `cues` optional |
| `entrypoints` | no | map of identifier → relative path, up to 32 | Named files that must exist and be regular files (for example `SKILL.md`). Protected: never symlinks |
| `vendored` | no | `{ "upstream", "author", "license", "integrity_manifest" }`, all required | Only for third-party code copied into the repository |
| `profiles` | no | array of identifiers, up to 16, unique | Style profiles the toolkit offers |
| `qa_profiles` | no | array of identifiers, up to 16, unique | QA profiles its `inspect` operation applies |
| `owner_rules` | no | array of `{ "rule": string, "date": "YYYY-MM-DD" }` | Dated rules the owner gave, copied for agents. Describes; grants nothing |
| `capabilities` | no | object, up to 32 keys | **The extension point** (C.7) |

### C.2 Common value formats

| Name | Format |
|---|---|
| identifier | `^[a-z0-9][a-z0-9-]{0,63}$` |
| relative path | starts with a letter, digit or `_`; then letters, digits and `. _ / -`; up to 240 characters. No leading `/`, no `\`, no drive letter. The validator also rejects `..`, `.` and empty segments |
| argument | either a whole placeholder (`{request}`, `{out_dir}`, `{slug}`, `{shot_id}`) or a plain token of letters, digits and `. _ / = : @ + , -`, up to 200 characters |
| environment variable name | `^[A-Z][A-Z0-9_]{1,63}$` (the **name** only; a manifest never holds a value) |
| date | `YYYY-MM-DD` |

### C.3 Dependencies

Each entry in `dependencies`:

| Field | Required | Values | Meaning |
|---|---|---|---|
| `name` | yes | up to 64 characters of letters, digits and `@ . _ / + -` | For example `node`, `ffmpeg`, `playwright`, `@remotion/cli` |
| `kind` | yes | `runtime`, `system`, `python`, `npm`, `browser`, `app`, `paid-api`, `service` | |
| `need` | yes | `required`, `optional` | `optional`: a feature degrades without it |
| `used_by` | yes | one or more of `doctor`, `validate`, `prepare`, `render`, `inspect`, `report`, `import`, `external` | Which operations need it. `external` means used outside the declared operations (for example by an owner-run setup step). Each named operation must be declared |
| `install` | yes | `owner`, `owner-approval` | Who may install it. **There is no automatic value.** `owner-approval` means Claude may install it only after the owner's explicit yes for that install |
| `version` | no | constraint string, for example `>=22`, `^1.64.1`, `==2.4.4` | Checked by a future `doctor`, not by G1 |
| `browser_download` | no | boolean | Installing it also downloads a browser. If `true`, `install` must be `owner-approval` |
| `network` | no | boolean | Using it reaches the network. If `true`, `use` must be `owner-approval-per-run`, and any operation that `uses` it must declare `network: "required"` |
| `cost` | no | string, up to 120 characters | It can spend money or credits. Requires `use: owner-approval-per-run` |
| `credential` | no | environment variable name | Which variable holds its key. Requires `use: owner-approval-per-run` |
| `use` | no (required by the rules above) | `free`, `owner-approval-per-run` | |
| `note` | no | string, up to 300 characters | |

A `paid-api` dependency must declare `cost`, `network: true` and `use: owner-approval-per-run`.

### C.4 Operations

`operations` is an object whose keys may only be the seven standard operation names. Undeclared names (for example `deploy` or `setup`) are rejected.

`operations.validate` is special:

```
"validate": {
  "static": "core",
  "executed": { "...an operation object, optional..." }
}
```

`static` is fixed to `"core"`: the static stage is always Core's own validator and can never be replaced by a toolkit script. `executed` only **describes** what an executed stage would run; declaring it grants nothing (section E).

Every other operation, and `validate.executed`, is an operation object:

| Field | Required | Values | Notes |
|---|---|---|---|
| `interpreter` | yes | `python3`, `node`, `bash`, `ffmpeg`, `ffprobe` | The interpreter allowlist. Anything else is rejected |
| `entry` | yes | relative path to a regular file inside the toolkit root | Never a command string, never a symlink |
| `args` | no | up to 32 arguments (C.2), each a separate argv item | Inline-code flags (`-c`, `-e`, `-m`, `-p`, `-r`, `--eval`, `--print`, `--require`, `--import`, `--exec`, `--command`, `--loader`) are rejected. Placeholders must be whole arguments |
| `effects` | yes | one or more of `read-only`, `writes-workspace`, `spawns-browser`, `spawns-process`, `uses-gpu`, unique | `read-only` cannot be combined with another effect |
| `timeout_s` | yes | integer 1–7200 | Seconds. A future runner applies a Core ceiling on top |
| `network` | yes | `none`, `required` | A declaration only; for untrusted code it is never evidence (E.6) |
| `uses` | no | names of declared dependencies, unique | Each must exist in `dependencies` |

Operations never contain a shell, a command string, an environment block, or any approval or permission field.

### C.5 Licence

```
"license": { "code": "MIT", "notices": ["LICENSE", "NOTICE"] }
```

`code` is an SPDX identifier, or `original` for AniStudio's own unlicensed work. `notices` (optional) lists notice files that must exist.

### C.6 Rights and provenance records

Each entry in `rights` (audit I.3):

| Field | Required | Values |
|---|---|---|
| `paths` | yes | 1–64 relative paths (files or folders) inside the toolkit |
| `source` | yes | where the material came from |
| `owner` | yes | who holds the rights, as far as is known |
| `permission_basis` | yes | `own-work`, `licence`, `written-permission`, `public-domain`, `unresolved` |
| `allowed_use` | yes | one or more of `study-only`, `development`, `production`, `distribution` |
| `status` | yes | `resolved`, `unresolved` |
| `licence` | if basis is `licence` | the licence identifier |
| `permission_ref` | if basis is `written-permission` | where the written permission is kept |
| `recorded` | no | date the record was made |
| `notes` | no | free text |

The validator **flags** unresolved material; it draws no legal conclusion. Rules it enforces:

- A record with basis or status `unresolved` produces a warning: "not for production or distribution".
- An unresolved record may not allow `production` or `distribution`: that is an error.
- `status: resolved` with `permission_basis: unresolved` is contradictory: an error.
- `study-only` cannot be combined with another use.
- Every listed path must exist inside the root and not be a symlink.

### C.7 Extension points

Only `capabilities` is open. It is a free-form object (up to 32 keys) describing what the toolkit can make, for example output formats or frame rates. Core does not interpret it in schema version 1. Security-sensitive keys are rejected **anywhere in the manifest, including inside `capabilities`** (section E.1), so the extension point cannot be used to smuggle in trust, maturity, permission, install or shell fields.

Everything else is closed. New fields are added by Core in a new `schema_version`, never by a toolkit.

### C.8 What a manifest cannot do

By design, no field exists for any of these, and the validator rejects the obvious names for them at any depth:

- declare itself trusted, or set a trust level
- set its own maturity level
- grant itself permission to execute, or mark anything as approved
- override the interpreter allowlist or any owner allowlist
- switch off or skip validation, or replace the static validator
- install anything automatically (there is no auto value for `install`)
- download browsers, models or software automatically
- embed shell command strings, environment blocks, secrets or credential values

### C.9 Valid example

```json
{
  "schema_version": 1,
  "id": "demo-kit",
  "name": "Demo kit",
  "description": "A small renderable toolkit.",
  "version": "0.1.0",
  "kind": "renderable",
  "license": {"code": "original", "notices": ["NOTICE.txt"]},
  "entrypoints": {"agent-guide": "AGENTS.md"},
  "outputs": {"picture_only": true, "report": "render_report.json", "cues": "cues.json"},
  "qa_profiles": ["picture-default"],
  "capabilities": {"formats": ["1920x1080"], "fps": 24},
  "dependencies": [
    {"name": "python3", "kind": "runtime", "need": "required", "version": ">=3.11",
     "used_by": ["prepare", "render", "inspect", "report"], "install": "owner"},
    {"name": "voice-api", "kind": "paid-api", "need": "optional", "used_by": ["external"],
     "install": "owner", "cost": "credits per minute of audio", "network": true,
     "credential": "VOICE_API_KEY", "use": "owner-approval-per-run"}
  ],
  "operations": {
    "validate": {"static": "core"},
    "prepare": {"interpreter": "python3", "entry": "bin/run.py", "args": ["prepare", "{request}", "{out_dir}"],
                "effects": ["writes-workspace"], "timeout_s": 600, "network": "none", "uses": ["python3"]},
    "render":  {"interpreter": "python3", "entry": "bin/run.py", "args": ["render", "{out_dir}"],
                "effects": ["writes-workspace"], "timeout_s": 3600, "network": "none", "uses": ["python3"]},
    "inspect": {"interpreter": "python3", "entry": "bin/run.py", "args": ["inspect", "{out_dir}"],
                "effects": ["writes-workspace"], "timeout_s": 600, "network": "none", "uses": ["python3"]},
    "report":  {"interpreter": "python3", "entry": "bin/run.py", "args": ["report", "{out_dir}"],
                "effects": ["writes-workspace"], "timeout_s": 120, "network": "none", "uses": ["python3"]}
  },
  "rights": [
    {"paths": ["assets/hero.png"], "source": "drawn in-house", "owner": "AniStudio",
     "permission_basis": "own-work", "allowed_use": ["production"], "status": "resolved"}
  ]
}
```

### C.10 Invalid examples and what the validator says

Each fragment below is a change to the valid example.

| Change | Result |
|---|---|
| `"kind": "plugin"` | `$.kind: "plugin" is not one of "renderable", ...` |
| `"trust": "first-party"` | `$: unknown field 'trust' is not allowed` and `$.trust: security-sensitive field is not allowed` |
| `"capabilities": {"maturity": "L6"}` | `$.capabilities.maturity: security-sensitive field is not allowed` |
| `"install": "auto"` on a dependency | `$.dependencies[0].install: "auto" is not one of "owner", "owner-approval"` |
| `"entry": "bin/run.py && curl ... \| sh"` | `$.operations.render.entry: looks like a shell command, not a file path` |
| `"args": ["-c", "print(1)"]` | `$.operations.render.args[0]: inline execution flag '-c' is not allowed` |
| `"interpreter": "perl"` | `"perl" is not one of ...` and `'perl' is not on the interpreter allowlist` |
| `"timeout_s": 0` | `$.operations.render.timeout_s: must be a whole number of seconds from 1 to 7200` |
| `"entry": "../other/run.py"` | `'..' path traversal is not allowed` |
| `"uses": ["blender"]` with no such dependency | `$.operations.render.uses: dependency 'blender' is not declared` |
| an unresolved rights record allowing `production` | `rights are unresolved but allowed use includes production` |
| `{"id": "a", "id": "b"}` | `duplicate field 'id' (a repeated key can hide a value)` |

## D. Validation contract

Two stages, never merged into one result (audit F.4a):

| | Static validation | Executed validation |
|---|---|---|
| Status in G1 | **Implemented** (`toolkit_validate.py`) | **Not built.** Future milestone |
| How it is asked for | Always the default | A separate, explicit mode, never a default |
| Who performs it | Core, reading the toolkit's files as data | The toolkit's own code, started by a future runner |
| Executes toolkit code | **Never** | Yes |
| Allowed for | Every toolkit, including untrusted ones | Only after an owner trust decision **and** in an approved environment; for untrusted code, an isolated environment with technically enforced network isolation (E.6) |
| What a pass means | The toolkit is well formed and declares itself consistently | The declared tests passed in the named environment |
| What a pass never means | **That running the toolkit is safe** | That the toolkit has been security-reviewed |

### D.1 What the static validator checks

| Section of the result | Checks |
|---|---|
| `manifest` | Safe parsing (size limit 1 MB, UTF-8, rejects duplicate keys and `NaN`/`Infinity`); the manifest is a JSON object; every schema rule, reported as missing, invalid or unknown fields with JSON paths (`$.operations.render.timeout_s`); security-sensitive keys anywhere, including inside `capabilities` |
| `filesystem` | The toolkit root is a real directory and not a symlink; `toolkit.json` is a regular file and not a symlink; every declared path (entrypoints, operation entries, licence notices, integrity manifest, rights paths) is relative, has no `..`, exists, does not pass through a symlink and resolves inside the root; the whole tree is walked without following links, and broken or escaping symlinks are errors (internal ones are warnings) |
| `operations` | Interpreter on the allowlist; entries are files, not command strings; no shell syntax, whitespace or inline-execution flags in arguments; placeholders are whole and known; timeout within bounds; `read-only` not mixed with other effects; `uses` names declared dependencies; dependencies' `used_by` names declared operations; an operation using a networked dependency declares `network: required`. Python entries are parsed with `ast` (never imported or run) and imports that can reach the network or start processes are listed as notes |
| `rights` | Section C.6 |

### D.2 Result format

```json
{
  "validation_stage": "static",
  "result": "PASS",
  "toolkit": {"id": "demo-kit", "kind": "renderable", "root": "/abs/path/to/kit"},
  "executed_toolkit_code": false,
  "statement": "Static validation only. No toolkit code was executed. This result does not show that the toolkit is safe to execute.",
  "sections": {
    "manifest":   {"status": "PASS", "errors": [], "warnings": []},
    "filesystem": {"status": "PASS", "errors": [], "warnings": []},
    "operations": {"status": "PASS", "errors": [], "warnings": [], "notes": []},
    "rights":     {"status": "PASS", "errors": [], "warnings": []}
  },
  "error_count": 0,
  "warning_count": 0
}
```

`validation_stage` is always `"static"`. A section is `SKIPPED` when an earlier failure (for example malformed JSON) means it cannot be checked. Warnings never change PASS to FAIL; they are things the owner should see, such as unresolved rights.

### D.3 What the static validator never does

- import, run or `exec` any toolkit file, or start any process
- run a declared operation, including `validate.executed` and `doctor`
- install, download, use the network, call a paid API or sign in
- read environment variables or any credential value
- write anything inside the toolkit directory. Results go to stdout, or with `--report-out` to a file that must be outside the toolkit; a path inside it is refused with exit code 2

The validator imports only the Python standard library (`argparse`, `ast`, `json`, `os`, `re`, `stat`, `sys`). A test checks that its source contains no `subprocess`, `socket`, `os.environ`, `os.system`, `exec(`, `eval(` or similar.

## E. Trust and security

G1 implements **only static validation**. Everything else in this section is the contract that future milestones must meet; none of it exists yet, and no toolkit may be executed under this standard until it does.

### E.1 Trust belongs to the owner, not the manifest

Trust levels (`first-party`, `reviewed-vendored`, `external-provider`, `untrusted`) are set by the owner in a Core-held allowlist (`toolkits.lock.json`, future). A manifest has no field for trust, maturity, approval or permission, and the validator rejects keys such as `trust`, `trusted`, `trust_level`, `maturity`, `approved`, `approval`, `permission(s)`, `allow_execute`, `execute`, `allowlist`, `skip_validation`, `auto_install`, `install_command`, `postinstall`, `download`, `shell`, `command`, `cmd`, `script`, `env`, `secret(s)`, `token` and `password` at any depth (case-insensitive, `-` treated as `_`). Until the allowlist exists, **every toolkit is untrusted**.

### E.2 Manifest hash pinning (future)

The allowlist will pin each trusted toolkit's manifest SHA-256 and, for vendored code, the hashes in its integrity manifest. Any change drops the toolkit to `untrusted` until the owner reviews it again. Core computes these hashes itself; a toolkit's own checker is toolkit code and does not count. G1 only checks that a vendored toolkit's integrity manifest exists; comparing it with pinned hashes needs the allowlist.

### E.3 Paths and symlinks

Declared paths must be relative, inside the root, free of `..`, and must not be or pass through a symlink. Broken symlinks and symlinks pointing outside the root anywhere in the tree fail validation. (Implemented in G1.)

### E.4 Commands

No shell, ever. An operation is an interpreter from a fixed allowlist, an entry file inside the root, and a list of separate arguments. Command strings, pipes, shell metacharacters and inline-execution flags are rejected. (Declaration checks implemented in G1; a runner that enforces `shell=False`, an empty environment and timeouts is future.)

### E.5 Installs, downloads, credentials and paid APIs

- Nothing is installed automatically. `install` has only `owner` and `owner-approval`.
- Browser downloads count as installs and need `owner-approval`.
- A manifest names a credential **variable**, never a value. Any dependency with a credential, a cost or network use needs `use: owner-approval-per-run`.
- Paid APIs need the owner's approval for each run, as the existing paid gates already require.
- An untrusted toolkit never receives any credential, key, token or secret.

### E.6 Network isolation states (future)

Every executed run will record exactly one state, decided by Core from the environment, never from the manifest:

| State | Meaning | Who may run |
|---|---|---|
| `disabled` | Network access is technically prevented and Core confirmed it before the run | Any toolkit, including an untrusted one under a one-run owner decision |
| `permitted` | Network allowed for this run by the owner, with a declared purpose and scope | Trusted toolkits only, never untrusted |
| `isolation-unavailable` | Isolation cannot be enforced or confirmed | Trusted toolkits whose operation declares no network. **Untrusted code is blocked** |

A manifest's `network: "none"` is a claim, not evidence. Logging, review, a plain CI job and environment scrubbing are not isolation. Untrusted code never runs on the normal host; if no isolated, network-disabled environment is available, execution is blocked and only the static result is offered.

## F. Maturity levels

Maturity is recorded by Core in a proof ledger (future), never declared in a manifest. Levels from audit F.5:

| Level | Name | Entry evidence (summary) |
|---|---|---|
| L0 | Proposed | An idea or a folder |
| L1 | Research validated | Sources and licences recorded; owner agreed to package it |
| L2 | Packaged | Valid manifest; static validation passes; **executed validation passes in an approved environment**; licences and notices present; dependencies declared |
| L3 | Runtime verified | `doctor` passes on a named host; an original example runs and produces frames |
| L4 | Render validated | An original example renders at target size and fps through `render`, with matching hashes, inspected frames and QA results |
| L5 | Studio integrated | Core rendered a shot through the registry and the picture contract, and it passed assembly and QC, recorded in the ledger |
| L6 | Production proven | A delivered video using the toolkit passed every gate and was approved by the owner |

**Documentation, a manifest, a static validation pass or syntax checks alone never prove production readiness.** A static pass is part of L2 and is never enough for L2 on its own. Nothing in G1 raises any toolkit's level.

## G. Compatibility with existing work

- **No migration is required now.** Existing skills, engines and backend registrations (`animation_backends.py`, `creative_router.py`, `studio_loop.py`, the engines under `.claude/skills/`) keep working exactly as they do; G1 changes none of them and adds no manifest to them.
- A toolkit without `toolkit.json` is simply not yet under this standard. The validator reports "toolkit.json: not found" for it; nothing else reads that result in G1.
- When manifests are added later (a future milestone, with the owner's approval), they map each toolkit's existing layout (section B). Folders are not moved or renamed.
- Existing backend registrations remain the way Core finds engines until a registry exists (future). A manifest does not replace or override a registration.
- Vendored packages keep their own files untouched; their manifest, when one is added, sits beside them and declares `vendored`.

---

## Differences from the audit

| Audit | This standard | Why |
|---|---|---|
| F.1 lists `doctor` as required for renderable, external-provider and service toolkits | `doctor` is optional in the manifest | Core performs the dependency probes itself from `dependencies` (audit F.4); a toolkit doctor script is toolkit code and should not be forced on every toolkit |
| F.3 draft `validate` shape | `{"static": "core", "executed": {...}}` | Matches audit revision 3; `static` is fixed so a toolkit cannot replace the static stage |
| F.7 placeholders `{request}`, `{out_dir}`, `{slug}` | adds `{shot_id}` | Shot-level operations need it; it is a whole, validated placeholder like the others |
| I.3 permission bases | adds `public-domain`, and the `development` and `distribution` uses | Needed to record common cases without forcing them into `unresolved` |

## Limitations of G1

- The schema is checked by a small built-in engine that supports only the JSON Schema keywords the schema uses; the validator refuses to start if the schema uses any other keyword. When the `jsonschema` package is installed, a test cross-checks the two engines; CI does not install it, so that test is skipped there.
- Static source inspection is informational: it lists imports, it cannot show what code does.
- Dependency versions are not checked against the host (that is `doctor`, future).
- Integrity hashes are not compared with pinned values (allowlist, future).
- Security-sensitive key detection works on field names; a value can still hold anything a free-text field allows (for example `note`), but no free-text field is ever interpreted as an instruction by Core.
