# G3: Toolkit Registry and Secure Runner (design)

Status: **DESIGN ONLY, waiting for owner approval (Phase 2 gate).** This document proposes how G3 would work. Nothing in it is implemented. No registry, policy or runner code exists, no approvals file exists, and no toolkit code was executed while writing it.

Branch: `feature/g3-secure-toolkit-registry`, created from `main` at `2e50ea8` (the merge of PR #28, G2).

**Headline decision proposed for approval:** G3 builds the registry, the trust and approval policy, the report format and a runner that checks every precondition, but **toolkit execution stays disabled**. No isolation provider could be implemented and verified (section D), so the only provider G3 ships always refuses. A toolkit stays inspectable but not executable.

Principles carried from the owner's brief and the toolkit standard:

- A manifest describes a toolkit. It does not make that toolkit trusted.
- A static PASS from `toolkit_validate.py` does not authorize execution.
- G3 fails closed: anything it cannot prove allowed is refused.
- Nothing is installed, downloaded or fetched, and no credential value is read.

---

## 0. Preflight findings (Phase 0)

### 0.1 Repository state

| Check | Result |
|---|---|
| Repository | `arnavh1512-source/anistudio` |
| PR #28 (G2) | Merged; `main` = `2e50ea8280eef73be17b2c93e7ad8b63229183b4` |
| Working tree before branching | Clean, no user changes to preserve |
| G3 branch | `feature/g3-secure-toolkit-registry` from `2e50ea8`, new |
| Manifests on `main` | 3, all G2, all `kind: reference`: `huashu-art-motion`, `stickman-video-director`, `motion-design` (under `.claude/skills/`) |

Files read for this design: `docs/architecture/TOOLKIT_STANDARD.md`, `toolkit.schema.json`, `toolkit_validate.py`, `docs/architecture/G2_TOOLKIT_INVENTORY.md`, the three manifests, `tests/test_toolkit_validate.py`, `tests/test_g2_manifests.py`, and the Core files `podcast-scout-skill/scripts/studio_loop.py`, `animation_backends.py` and `creative_router.py`.

### 0.2 How code is executed today (current implementation, read from source)

The earlier audit described a *proposed* runner (`toolkit_run.py`) and allowlist (`toolkits.lock.json`). Neither exists. Today every execution path runs directly on the host, with the caller's environment, network and filesystem:

| Path | What it does | Isolation |
|---|---|---|
| `studio_loop.py` `produce()` (`execute()`, lines ~412–415) | `subprocess.run` of `node <remotion cli> render …` in `.claude/skills/motion/remotion`, then `assemble.py` and `qc_video.py` with `sys.executable`; `ffprobe` at line ~88; timeout 7200 s; logs to `<label>.log` | None. Host process, inherited environment, no network or filesystem limits |
| `animation_backends.py` | Reads `assets/animation-backends.json`; `validate_import()` checks an imported picture path stays inside the root and has provenance fields | No execution |
| `creative_router.py` | Validates a creative plan (`json`, `math`, `sys` only) | No execution |
| Toolkit and Core scripts using `subprocess` | claude-youtube `fetch_transcript.py`; collage-director (`aroll_assemble`, `aroll_clips`, `asr_beats`, `assemble`, `audio`, `muapi_client`); painted-philosopher (`compare_references`, `ink_pilot`); podcast-scout-skill (`anatomy_backend`, `assemble`, `elevenlabs_narrate`, `lemo_backend`, `lint_scenes`, `narrate`, `qc_video`, `raea_backend`, `research_gateway`, `review_frames`, `studio_loop`, `voicestudio_narrate`); think-stick (`engine/sfx.py`, `tools/compare_external_shot.py`, `music_cc0.py`, `patch_splice.py`); `tools/philosopher_motion_study.py` | None |
| Node `child_process` | `motion/scripts/render.mjs`, `podcast-scout-skill/assets/ink-gold-kit/still.mjs`, `podcast-scout-skill/scripts/obscura-research.mjs` (and a motion test) | None |
| Network clients | collage `asr_beats`, `muapi_client`; podcast-scout `elevenlabs_narrate`, `fetch_sfx`, `gen_media`, `narrate`, `provision_voicebox_cast`, `research_gateway`, `voicestudio_narrate` | None |
| Credentials read from the environment (names only, no values read) | `OPENAI_API_KEY`, `ELEVENLABS_API_KEY`, `MUAPI_KEY`, `MUAPI_API_KEY`, `MUAPI_KEY_PROXY`, `YOUTUBE_API_KEY`, `OMNIVOICE_API_KEY`, `CLIENT_SECRETS_PATH` | Whole environment inherited |
| Setup and install behaviour | `motion/setup.sh` (apt, `npm ci`, `npx playwright install`), podcast-scout `install_obscura.sh`, `setup_studio.sh`, `voicebox_server.sh`, `rea-video/setup.sh` (pinned `git clone` into a venv), think-stick `fetch_music.sh` (curl with SHA-256 checks), claude-youtube OAuth helper | Run by hand or by an agent session on the host |
| Shell entrypoints | think-stick `new_episode.sh`, `tools/build.sh`, `precheck.sh`, `rerender.sh`, `patch.sh` and others; motion `check.sh` | None |

`toolkit_validate.py` matches a `subprocess` grep only because it lists module names it watches for; it imports no such module.

**Consequence for G3:** a runner only protects what goes through it. Every path above can still be run directly by a person or an agent session. G3 does not change these paths (that is out of scope), so the threat model (section E) treats them as an open bypass, and the report says so.

### 0.3 Is the G1/G2 contract enough for safe execution?

No contract defect forces a change to the G1 schema or validator for G3, because G3 keeps execution disabled. The gaps below matter for a *future* executing runner. They are listed as proposals only; nothing here changes G1 (section G has detail).

1. No resource limits per operation beyond `timeout_s` (no CPU, memory, disk, process count).
2. No isolation profile concept in the manifest. (Correctly so: the profile belongs to the owner's approval, not to the toolkit.)
3. `capabilities` is free-form and accepts any key (`{"render": true}` passes). G3 never uses it for a decision.
4. `effects` such as `spawns-process` and `spawns-browser` are declarations that no current provider can enforce or measure.
5. No content hash in the manifest. G3 does not need one: Core computes its own (section A.4), as the standard already requires.

---

## A. Toolkit registry

### A.1 What it is

A read-only, in-memory index built from `toolkit.json` files. It answers "which toolkits exist, what do they declare, and did they pass static validation". It never runs, imports or installs anything, and it writes nothing inside a toolkit.

### A.2 Discovery

- **Fixed roots, one level deep:** `.claude/skills/*/toolkit.json` and `tools/*/toolkit.json` relative to the repository root. No recursive walk, no glob from configuration, no paths from a manifest.
- A root entry that is a symlink, or whose `toolkit.json` is a symlink or not a regular file, is rejected and listed as an error, not followed.
- A directory without `toolkit.json` is listed as `unregistered` (as G2's inventory does) and ignored for every other purpose.
- Discovery reads files only with `os.lstat`, `os.scandir` and `open(..., "rb")`. It imports nothing from a toolkit.

### A.3 Validation

- Each candidate goes through the existing `toolkit_validate.validate_toolkit(dir, schema)` unchanged. That already covers structure, forbidden keys, paths, `..` traversal, symlinks inside the tree, duplicate dependency names, the operation grammar and rights.
- A toolkit whose static result is `FAIL` is recorded as `invalid` with the validator's errors. It is visible but has no operations.
- **Duplicate IDs:** if two roots declare the same `id`, **both** are rejected (`duplicate-id`), not "first wins", so a later copy cannot shadow or be shadowed silently.
- Directory name and `id` must match. A mismatch is rejected, so a manifest cannot claim another toolkit's identity from a different folder.

### A.4 Identity and integrity

For every valid toolkit the registry records:

| Field | Source |
|---|---|
| `id`, `name`, `kind`, `version` | Manifest |
| `source` | Repository-relative root path |
| `manifest_sha256` | SHA-256 of the exact `toolkit.json` bytes |
| `content_sha256` | Core's tree digest: SHA-256 over sorted lines `relative_path \0 sha256(file) \n` for **every** regular file in the tree, `toolkit.json` included. Symlinks, devices and sockets make the toolkit invalid (the validator already rejects escaping symlinks; the registry rejects all of them). `__pycache__` is **not** skipped, because Python can load bytecode from it |
| `file_count`, `byte_count` | Counted during the digest, capped by the validator's existing `MAX_TREE_ENTRIES` |
| `static_result` | `PASS`/`FAIL` and counts from the validator |

To narrow a time-of-check gap, the digest is computed **before and after** validation; if the two differ, the toolkit is rejected as `changed-during-scan`. The runner recomputes it again at decision time (C.2 step 4).

A toolkit's own checker or `MANIFEST.json` never replaces Core's digest. For `vendored` toolkits, the integrity manifest is compared with Core's own hashes as an extra check, never instead of them.

### A.5 Kinds and operations

- The registry exposes **only operations declared in `operations`** (using the validator's own `iter_operations`, so `validate.executed` is named the same way).
- `reference`: only the static `validate` (Core's validator). No executable operation is exposed, whatever the manifest contains.
- `renderable`, `external-provider`, `service`: declared operations are listed with interpreter, entry, args, effects, timeout and network, exactly as declared. Listing an operation grants nothing.
- An operation name that is not declared does not exist. There is no default or fallback operation.

### A.6 Static and runtime validation stay separate

The registry only ever produces the static stage (`validation_stage: "static"`, `executed_toolkit_code: false`). An executed `validate` is just another operation and goes through the runner and its approval like any other.

### A.7 Never auto-install

The registry reports declared dependencies and whether a binary of that name is visible on `PATH` (`shutil.which`, no execution, no version probe). It never installs, downloads or runs a version check. A missing dependency is a reported fact, never a trigger.

---

## B. Trust and approval model

### B.1 States

| State | Meaning | How it is reached |
|---|---|---|
| `untrusted` | Default for every toolkit and every operation | No matching approval exists |
| `review-required` | An approval exists for this toolkit and operation, but the version or content hash no longer matches | Computed automatically when anything changes; never set by the toolkit |
| `approved` | An owner approval matches the exact scope (B.3) | Only by an owner entry in the approvals file |
| `revoked` | The owner withdrew an approval | Owner entry; a revocation always wins over an approval for the same toolkit, and applies to every hash and operation unless the owner narrows it |

Trust is **never** inferred from a valid manifest, a GitHub repository, a licence, a toolkit's name, passing tests, or an upstream author's reputation. None of those are inputs to the policy code.

### B.2 Where approvals live

- An owner-held JSON file (`toolkits.lock.json`, the name the standard already reserves) with `approvals` and `revocations` lists.
- **Proposed location: outside the repository** (for example `~/.anistudio/toolkits.lock.json`), passed to Core as an explicit path argument, so a pull request, a toolkit or an agent session editing the repository cannot add an approval by changing a tracked file. This is a decision for the owner (question 2 in section K).
- G3 code **reads** this file and never writes it. There is no "approve" command, no automatic approval and no approval derived from a test run. A test checks that no G3 module opens it for writing.
- No secret, credential or approval token goes in any manifest. The approvals file holds scope and the names of allowed environment variables only, never their values.
- Limitation, stated plainly: in G3 the file is unsigned. Anyone who can write to it can approve. Signing is listed as future work (F.6).

### B.3 Approval scope

One approval entry authorizes exactly one combination. Every field must match the registry's current record and the requested run, or the decision is `untrusted`/`review-required`:

```json
{
  "toolkit_id": "example-toolkit",
  "version": "1.2.0",
  "content_sha256": "<64 hex, Core's tree digest>",
  "manifest_sha256": "<64 hex>",
  "operation": "render",
  "allowed_effects": ["read-only", "writes-workspace"],
  "network": "none",
  "credentials": [],
  "isolation_profile": "<profile id>",
  "limits": {"cpu_seconds": 600, "memory_mb": 2048, "disk_mb": 1024, "timeout_s": 900, "max_processes": 64},
  "approved_by": "owner",
  "approved_on": "YYYY-MM-DD",
  "note": "free text, never interpreted"
}
```

Rules:

- **Exact match** on `toolkit_id`, `version`, `content_sha256`, `manifest_sha256` and `operation`. A new version or any changed byte in the toolkit invalidates the approval (it becomes `review-required`).
- The operation's declared `effects` must be a subset of `allowed_effects`.
- The declared `network` must equal the approved `network`; `required` is refused unless the approval says `required` explicitly, and even then a provider must enforce the narrower policy it claims.
- `credentials` lists environment variable **names** the run may receive. Default is empty. A name must also be declared as a `dependency.credential` in the manifest. G3 never reads a value.
- `limits.timeout_s` may only be equal to or lower than the manifest's `timeout_s`.
- Unknown keys in an approval entry make the entry invalid (not ignored), so a typo can't widen it.

---

## C. Secure runner

### C.1 Shape

`run(toolkit_id, operation, request)` returns a structured report (C.3) and **never raises into a fallback**. It takes an injected isolation provider (D.3). There is no code path from the runner to `subprocess`, `os.system`, `os.exec*`, `os.spawn*`, `socket` or `importlib` of toolkit code; a static test scans the runner sources for them, as G1's tests do for the validator.

### C.2 Preconditions, checked in order, first failure stops

1. **Registered:** the toolkit is in the registry and statically valid. Otherwise `not-registered` / `invalid`.
2. **Declared operation:** the operation is declared and is not a `reference` toolkit's. Otherwise `undeclared-operation`.
3. **Not revoked:** no revocation matches. Otherwise `revoked`.
4. **Integrity:** Core recomputes `content_sha256` and `manifest_sha256` now; they must equal the registry record. Otherwise `integrity-mismatch`.
5. **Approved for this exact scope:** an approval matches B.3 exactly. Otherwise `not-approved` or `review-required`.
6. **Policy fits the declaration:** effects subset, network, credentials and limits as in B.3. Otherwise `policy-mismatch`.
7. **Dependencies present, not installed:** each required dependency the operation `uses` is visible (A.7). Otherwise `dependency-missing` with names. Nothing is installed.
8. **Verified isolation available:** the provider is in Core's **verified provider list** (empty in G3) and its `probe()` confirms the exact profile the approval names. Otherwise `isolation-unavailable`.
9. **Request is safe to pass:** placeholders resolve only to Core-generated paths inside a fresh per-run workspace; no request value can add an argument, a flag or a path outside it. Otherwise `bad-request`.

Only if all nine pass does the runner hand the provider a frozen run plan (interpreter, entry, args, workspace, profile, limits, allowed variable names). In G3 step 8 always fails, so **no run plan is ever handed to a real provider**.

There is **no fallback to normal host execution**, ever: no "try the sandbox, else subprocess", no "dry run that actually runs", no flag to skip a step.

After a run (future providers only), the runner checks the provider's result: exit code, captured stdout/stderr (size-capped, stored as files, not inlined), the profile the provider says it enforced (must equal the approved one), and that the workspace was cleaned up. Any mismatch marks the run `failed` with the reason, and outputs are quarantined rather than used.

### C.3 Execution report

Every call, refused or not, produces one JSON report. It contains no secret values and no environment dump.

| Field | Content |
|---|---|
| `report_version` | `1` |
| `toolkit_id`, `version` | From the registry |
| `content_sha256`, `manifest_sha256` | Recomputed at decision time |
| `operation` | Requested name |
| `decision` | `refused` or `ran` |
| `reason` | One code from C.2 (or a post-run failure code), plus a human sentence |
| `approval` | `none`, or the matching approval entry with its scope (no secrets exist in it) |
| `isolation` | `{provider, profile, verified: bool, probe_evidence}` |
| `effects` | `{declared: [...], enforced: [...]}`; `enforced` is what the provider proved, not what it was asked |
| `network_policy`, `credential_policy` | Approved policy; credentials by name only |
| `started_at`, `finished_at` | UTC timestamps |
| `exit_code` | Integer or `null` when refused |
| `stdout_ref`, `stderr_ref` | Paths to capped log files, or `null` |
| `cleanup` | `ok`, `failed` (with detail) or `not-needed` |
| `executed_toolkit_code` | `false` for every G3 report |

---

## D. Isolation

### D.1 What was checked in this environment (presence probes only)

These checks ran in the cloud development container used for this work. They looked for programs and kernel features. No toolkit code, container image or sandbox was run.

| Probe | Result |
|---|---|
| Kernel | Linux 6.18 x86_64 inside a Firecracker-style VM, running as root (uid 0) |
| `docker` | CLI present, **no daemon** (no `/var/run/docker.sock`) |
| `podman`, `bwrap`, `firejail`, `nsjail`, `minijail0`, `runsc` (gVisor), `firecracker`, `qemu` | **Absent** |
| `/dev/kvm` | **Absent** (no nested virtualization) |
| `unshare`, `systemd-run`, `prlimit` | Present |
| User namespaces | `max_user_namespaces` = 64269 |
| LSM list (`/sys/kernel/security/lsm`) | Not readable |
| This process | `Seccomp: 0`, `NoNewPrivs: 0` |

The owner's own machine (the audit notes native Windows for at least one runtime) was not examined. Nothing is known about isolation there.

### D.2 Options evaluated

| Option | Strength | Status here | Verdict for G3 |
|---|---|---|---|
| Plain subprocess, venv, working-directory restriction | None against hostile code | Available | **Not isolation** (owner's brief). Never used |
| GitHub Actions runner | Disposable machine, but has network and job tokens, and runs PR code | n/a | **Not isolation by itself.** Never used to execute toolkits |
| `unshare` namespaces + `prlimit` by hand | Partial: separate mount, net, PID namespaces; limits per process | Possible as root | Hand-built, no seccomp, no LSM confirmed, easy to get wrong. **Not verifiable in G3** |
| bubblewrap / nsjail / firejail | Good with a strict seccomp profile | Absent; installing needs owner approval | Candidate later, after install approval and verification |
| Rootless Podman or Docker (`--network none`, read-only root, `--cap-drop ALL`, default seccomp, pids/memory/CPU limits, single writable workspace) | Good, shares the host kernel | Docker daemon not running; Podman absent | **Best near-term candidate** on a Linux host or VM the owner controls. Needs install approval and an independent verification suite |
| gVisor (`runsc`) under Podman/Docker | Stronger: system calls go to a user-space kernel | Absent | Strong candidate with the above |
| Firecracker / Kata microVM | Strongest practical: separate kernel | No `/dev/kvm` | Not possible here; possible on a suitable Linux host |
| Full VM (Hyper-V, WSL2 VM, VirtualBox) on the owner's machine | Strong, heavy | Unknown | Possible later on Windows; heavy for each run |
| Windows Sandbox / AppContainer | Reasonable on Windows | Unknown | Not evaluated; Windows-only |
| Hosted sandboxes (third-party services) | Varies | Out of scope | Excluded: network, accounts and possible cost |

### D.3 Decision for G3

- **Selected provider: none.** No option could be implemented *and* verified within G3's limits (no installs, no downloads, no running of untrusted code, no claim without evidence).
- G3 defines a small provider interface: `name`, `probe(profile) -> evidence`, `run(plan) -> result`.
- G3 ships exactly one implementation, `DisabledProvider`: `probe()` returns `available: false` with the reason, and `run()` refuses without doing anything.
- Core's **verified provider list is empty** in G3. A provider that reports success but is not on that list is still refused (this covers "isolation falsely reporting success").
- Tests use a fake provider that records the plan it was given and returns canned results. It never starts a process. Tests inject it together with a test-only verified list to exercise steps 1–9; the production entry point is constructed with `DisabledProvider` and the empty list, and a test checks that.
- Adding a real provider later is its own milestone: owner-approved install, a written profile, and an independent verification suite run on a disposable machine (never the developer's), with the evidence committed before the provider joins the verified list.

---

## E. Threat model

**Assets:** the owner's machine and files; credentials in the environment (the eight names in 0.2); money through paid APIs; the repository's integrity; outputs that later reach YouTube.

**Actors:** a malicious or compromised upstream toolkit; a compromised dependency; a malicious pull request; an agent session acting on prompt-injected text; a mistaken owner action.

| Threat | Mitigation in G3 design | Residual risk |
|---|---|---|
| Manifest claims trust or permission | Validator rejects forbidden keys; policy ignores the manifest for trust | None known |
| Valid manifest treated as safe | Static PASS never feeds the decision; approval required | None known |
| Toolkit changed after approval (new version, edited file, added `.pyc`) | Approval bound to content and manifest hashes over every file; recomputed at decision time | Change between the last hash and a future run (time-of-check gap); narrowed by hashing again, closed only by running from a hashed snapshot (future) |
| Same ID in two places shadows a toolkit | Both rejected | None known |
| Path traversal or symlink escape | Validator checks plus registry rejecting every symlink | None known |
| Approval for one operation reused for another | Scope requires exact operation | None known |
| Network or credential leak | Default none; approval must name each; G3 never runs anything | Future providers must enforce it; G3 can't |
| Resource exhaustion | Limits in approval; enforced only by a future provider | Not enforced in G3 because nothing runs |
| Provider lies about isolation | Verified list in Core, empty in G3; enforced profile compared with approved profile | A future verified provider with a bug can still lie; only independent verification reduces this |
| Approvals file tampered with | Proposed outside the repository; G3 never writes it | Unsigned in G3; anyone with write access to that file can approve |
| Agent session approves something | No approve command exists; tests check no G3 code writes the file | An agent with shell access could still edit the file by hand; this is a process rule, not a technical one |
| **Bypass via existing direct paths** (`studio_loop.produce`, `tools/build.sh`, any script run directly) | Documented in 0.2; G3 does not touch them; runner exposes no way to run code outside the provider | **Open.** Everything in 0.2 still runs on the host with full access. Closing this needs a later milestone that routes those paths through the runner |
| Installer runs during discovery | Registry never installs; `shutil.which` only | None known |

---

## F. Security limitations (honest list)

1. **Execution is disabled.** G3 cannot run any toolkit operation. That is the intent, not a bug.
2. **Existing direct execution paths are untouched** and stay unprotected (0.2, E).
3. **No isolation technology is verified.** Every isolation claim in section D is a candidate, not evidence.
4. Resource limits, network blocking and credential blocking are **designed but not enforced**, because there is nothing to enforce them on yet.
5. A static scan for `subprocess` and similar in G3's own sources is a guard against accidents, not proof of absence (for example, dynamic imports could hide a call). Code review remains necessary.
6. The approvals file is unsigned. Signing (for example with a key the owner holds) is future work.
7. The tree digest has a time-of-check gap until a future runner executes from a hashed, read-only snapshot.
8. Nothing here has been independently verified.

---

## G. Contract notes for G1/G2 (proposals, not changes)

No change to `toolkit.schema.json` or `toolkit_validate.py` is proposed in G3. If the owner wants these, each would be a separate, small G1 correction:

1. **Optional resource hints per operation** (for example `memory_mb`), used only to warn when an approval sets lower limits. Not required, because limits live in the approval.
2. **Typed `capabilities`** instead of free-form, so `{"render": true}` cannot pass. G3 ignores `capabilities` for every decision, so this is cosmetic for safety.
3. **Reject `__pycache__` and compiled files in toolkits**, or document that they count toward the digest (G3 counts them).
4. **`effects` that can't be enforced** (`spawns-browser`, `spawns-process`) should be described in the standard as "declared, not enforced" until a provider can measure them.

---

## H. Files proposed (Phase 3, only after approval)

New, all standard library only:

| File | Purpose |
|---|---|
| `core/__init__.py` | Empty package marker (no `core/` directory exists today) |
| `core/toolkit_registry/__init__.py` | Public functions only |
| `core/toolkit_registry/models.py` | Plain dataclasses: toolkit record, approval, decision, report |
| `core/toolkit_registry/discovery.py` | A.2, A.3: fixed roots, calls `toolkit_validate.validate_toolkit` |
| `core/toolkit_registry/integrity.py` | A.4: tree and manifest digests |
| `core/toolkit_registry/policy.py` | B: read-only approvals parsing and the state decision |
| `core/toolkit_registry/runner.py` | C: preconditions, `DisabledProvider`, empty verified list |
| `core/toolkit_registry/reports.py` | C.3: report building and JSON output |
| `tests/test_toolkit_registry.py` | Discovery, validation, duplicates, integrity |
| `tests/test_toolkit_policy.py` | Approval scope and invalidation |
| `tests/test_toolkit_runner.py` | Preconditions, fake provider, no-execution guards |

Changed (small, each named here so the owner can approve or refuse it):

| File | Change |
|---|---|
| `.github/workflows/python-qc.yml` | Add one `unittest discover` line for `test_toolkit_*.py` (owner approval needed, as for G2) |
| `docs/architecture/TOOLKIT_STANDARD.md` | One status line saying the registry and policy exist and execution is disabled |

Not touched: `studio_loop.py`, `creative_router.py`, `animation_backends.py`, `assets/animation-backends.json`, every toolkit, the G1 schema and validator, the G2 manifests. The existing backend catalogue keeps working exactly as now; G3 adds no second way for Core to find render engines, so nothing is duplicated. The registry is read-only and nothing in Core calls it yet.

A small read-only command, `python -m core.toolkit_registry list` and `explain <id> <operation>`, is proposed so the owner can inspect the registry and see why a run would be refused. It cannot run anything. It can be dropped if the owner prefers fewer files.

---

## I. Test plan (Phase 4)

Rules for every test: fixtures are built in temporary directories (never under `.claude/` or `tools/`, so G2's "only the expected manifests exist" test keeps passing); fixture "toolkit code" is a harmless text file that is never run; `subprocess.Popen/run`, `os.system`, `os.exec*`, `os.spawn*`, `socket.socket`, `socket.create_connection` and `builtins.exec` are patched to fail the test if called; the only provider used is a fake that records the plan and starts nothing.

| Adversarial case (brief) | Test |
|---|---|
| Malformed manifests | Bad JSON, wrong types, forbidden keys: registry marks `invalid`, exposes no operations |
| Duplicate IDs | Two roots with one `id`: both rejected |
| Duplicate dependencies | Validator error surfaces; toolkit `invalid` |
| Path traversal | `..` and absolute paths in entry/args/entrypoints: `invalid` |
| Symlink escape | Root symlink, manifest symlink, in-tree symlink (escaping and internal): rejected |
| Modified content after approval | Change one byte after approval: `review-required` |
| Revoked approval | Revocation wins over a matching approval |
| Different operation | Approval for `render`, request `prepare`: `not-approved` |
| Different version | Version string changed: `review-required` |
| Unapproved execution | No approval: `not-approved`, fake provider never called |
| Unapproved network | Manifest `network: required`, approval `none`: `policy-mismatch` |
| Credential leakage | Credential name not in approval, or not declared: refused; report contains no environment values (test sets a fake secret value and asserts it appears nowhere in the report) |
| Resource limits | Approval timeout above manifest timeout: entry invalid |
| Timeout | Fake provider returns a timeout result: report `failed` with reason, outputs quarantined |
| Cleanup failure | Fake provider reports cleanup failed: report `failed`, `cleanup: failed` |
| Isolation unavailable | Production runner (`DisabledProvider`, empty verified list): every request refused with `isolation-unavailable` |
| Isolation falsely reporting success | Fake provider claims success but is not on the verified list: refused; on the list but reports a different enforced profile: `failed` |
| Bypass via direct execution paths | Static scan of `core/toolkit_registry/*.py` for `subprocess`, `os.system`, `os.exec`, `os.spawn`, `socket`, `importlib`, `exec(`, `eval(`; runner API has no parameter that skips a precondition; no G3 module opens the approvals file for writing |
| Never installs | Missing dependency: `dependency-missing`, and the patched install paths are never called |
| G1/G2 untouched | Existing `test_toolkit_validate.py` and `test_g2_manifests.py` still pass |

Commands to reproduce, from the repository root:

```
python -m unittest discover -s tests -p "test_toolkit_*.py" -v
python -m unittest discover -s tests -p "test_g2_manifests.py" -v
```

---

## J. Capability status

| Capability | Designed | Implemented | Tested | Independently verified |
|---|---|---|---|---|
| Registry discovery, validation, duplicate rejection | Yes | No | No | No |
| Content and manifest digests | Yes | No | No | No |
| Trust states and scoped approvals | Yes | No | No | No |
| Runner preconditions and reports | Yes | No | No | No |
| Execution disabled (`DisabledProvider`) | Yes | No | No | No |
| Real isolation provider | Options evaluated only | No | No | No |
| Network, credential, resource enforcement | Yes (policy) | No | No | No |
| Protection of existing direct execution paths | Out of scope, documented | No | No | No |

After Phase 3, the first five rows would move to implemented and tested. None would be independently verified unless the owner arranges a separate review.

---

## K. Questions for the owner (approval gate)

1. Approve this design with **execution disabled** in G3?
2. Where should the approvals file live: outside the repository (proposed) or tracked in it?
3. Package location: `core/toolkit_registry/` (as the brief suggests, new top-level `core/`) or next to `toolkit_validate.py`?
4. Keep or drop the read-only `list`/`explain` command?
5. May Phase 3 add one CI line for the new tests?
