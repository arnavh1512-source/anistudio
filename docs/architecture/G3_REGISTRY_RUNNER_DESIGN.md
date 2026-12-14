# G3: Toolkit Registry and Disabled Runner (design)

Status: **DESIGN ONLY, revision 2, waiting for explicit owner approval.** This document proposes how G3 would work. Nothing in it is implemented. No registry, policy or runner code exists, no approvals file exists, and no toolkit code was executed while writing it.

Branch: `feature/g3-secure-toolkit-registry`, created from `main` at `2e50ea8` (the merge of PR #28, G2). Revision 1 was commit `fdaff40`. Revision 2 applies the owner's review of 14 Dec 2026: it separates registry, runner and whole-studio security; hardens the approvals file; specifies the execution snapshot a future runner needs; separates provider readiness levels; fixes the G3 implementation boundary; and adds the milestone roadmap and the owner decisions.

**Headline proposal:** G3 builds read-only discovery, manifest validation, integrity hashing, the trust and approval policy, refusal reports and a runner that checks every precondition and then **always refuses**. No isolation provider could be implemented and verified (section D), so no toolkit code runs. A toolkit stays inspectable but not executable.

**What G3 does not do:** G3 does **not** secure the studio as a whole. Every existing script, render pipeline and integration listed in 0.2 keeps running directly on the host, exactly as today. G3 only secures the new registry and the new runner path (0.4, K).

Principles carried from the owner's briefs and the toolkit standard:

- A manifest describes a toolkit. It does not make that toolkit trusted.
- A static PASS from `toolkit_validate.py` does not authorize execution.
- G3 fails closed: anything it cannot prove allowed is refused.
- Nothing is installed, downloaded or fetched, and no credential value is read.
- A security claim counts only when evidence for it exists.

---

## 0. Preflight findings

### 0.1 Repository state

| Check | Result |
|---|---|
| Repository | `arnavh1512-source/anistudio` |
| PR #28 (G2) | Still merged; `main` = `2e50ea8280eef73be17b2c93e7ad8b63229183b4` (checked again for revision 2) |
| PR #29 | Open, draft; head before revision 2 = `fdaff40d3b95decd0672819242d8b625748babfe` |
| Working tree before editing | Clean; no unrelated work to preserve |
| Manifests on `main` | 3, all G2, all `kind: reference`: `huashu-art-motion`, `stickman-video-director`, `motion-design` (under `.claude/skills/`) |

Files read for this design: `docs/architecture/TOOLKIT_STANDARD.md`, `toolkit.schema.json`, `toolkit_validate.py`, `docs/architecture/G2_TOOLKIT_INVENTORY.md`, the three manifests, `tests/test_toolkit_validate.py`, `tests/test_g2_manifests.py`, and the Core files `podcast-scout-skill/scripts/studio_loop.py`, `animation_backends.py` and `creative_router.py`. Revision 2 also re-read this whole document and the roadmap table in `ANISTUDIO_ARCHITECTURE_AUDIT_2026-12-13.md`.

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

### 0.3 Is the G1/G2 contract enough for safe execution?

No contract defect forces a change to the G1 schema or validator for G3, because G3 keeps execution disabled. The gaps that matter for a *future* executing runner are listed in section G as proposals only; nothing here changes G1.

### 0.4 Three security layers, and what G3 covers

| Layer | Question it answers | Covered by G3? |
|---|---|---|
| **1. Registry security** | Can Core list toolkits, check manifests and compute integrity without running, importing or installing anything, and without being fooled by duplicates, symlinks or traversal? | **Yes**, after approval and implementation (section A) |
| **2. Runner security** | When something asks to run a toolkit operation through Core, is every request checked against owner approval, integrity and isolation, and refused unless all pass? | **Partly.** G3 implements every check and the refusal path. Because no provider is verified, the runner refuses everything, so the "run safely" half does not exist yet (sections C, D) |
| **3. Whole-studio execution security** | Is *all* code the studio runs (render pipelines, scripts, network clients, setup scripts) contained? | **No.** Nothing in 0.2 is changed or wrapped. Any person or agent can still run those paths directly. This is a separate future track (section K) |

Anything that says "secure" in this document means layers 1 and 2 only.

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

The digest is computed **before and after** validation; if the two differ, the toolkit is rejected as `changed-during-scan`. This only detects changes during the scan. It does **not** close the time-of-check gap for execution, which needs the snapshot in C.4.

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
| `untrusted` | Default for every toolkit and every operation | No matching approval exists, or the approvals file is missing, unsafe or invalid (B.4) |
| `review-required` | An approval exists for this toolkit and operation, but the version or a hash no longer matches | Computed automatically when anything changes; never set by the toolkit |
| `approved` | An owner approval matches the exact scope (B.3) and no revocation matches | Only by an owner entry in the approvals file |
| `revoked` | The owner withdrew trust | A revocation entry (B.5); always wins |

Trust is **never** inferred from a valid manifest, a GitHub repository, a licence, a toolkit's name, passing tests, or an upstream author's reputation. None of those are inputs to the policy code.

### B.2 Where the approvals file lives, and who may write it

**Outside the repository, always.** Proposed exact location:

| System | Default path |
|---|---|
| Linux, macOS | `~/.anistudio/approvals/toolkits.lock.json` (expanded with `os.path.expanduser`) |
| Windows | `%USERPROFILE%\.anistudio\approvals\toolkits.lock.json` (same expansion) |

- Core may also be given an explicit `--approvals PATH` argument. There is **no environment-variable override**, because a toolkit or a script could set one.
- The resolved real path (after `os.path.realpath`) must not be inside the repository root, any toolkit root, or a run workspace. If it is, the file is refused as `approvals-path-unsafe` and everything is untrusted.
- **Ownership and permissions (Linux, macOS), checked on every load:**
  - the file is a regular file, not a symlink (`os.lstat`);
  - it is owned by the user running Core (`st_uid == os.getuid()`);
  - it is not writable by group or others (`mode & 0o022 == 0`); recommended mode `0600`;
  - the `approvals` and `.anistudio` directories are owned by the same user and not writable by group or others; recommended mode `0700`.
  Any failure refuses the whole file as `approvals-file-unsafe`.
- **Windows:** G3 can check only that the file is a regular file, not a symlink or junction, and outside the repository. Checking NTFS access lists needs more than the Python standard library, so it is **not done in G3**. The owner is asked to keep the folder readable and writable only by their own account. This gap is listed in F.
- **G3 never writes, creates, moves or repairs this file.** There is no approve command, no automatic approval and no approval derived from a test run. A test checks that no G3 module opens any file for writing.
- No secret, credential or approval token goes in any manifest. The approvals file holds scope and the *names* of allowed environment variables, never values.

### B.3 Approval scope

File format (illustrative; no real file is added to the repository):

```json
{
  "schema_version": 1,
  "approvals": [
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
  ],
  "revocations": [
    {"toolkit_id": "example-toolkit", "revoked_by": "owner", "revoked_on": "YYYY-MM-DD", "note": "free text"}
  ]
}
```

One approval entry authorizes exactly one combination:

- **Exact match** on `toolkit_id`, `version`, `content_sha256`, `manifest_sha256` and `operation`. A new version or any changed byte invalidates the approval (`review-required`).
- The operation's declared `effects` must be a subset of `allowed_effects`.
- The declared `network` must equal the approved `network`; `required` is refused unless the approval says `required`.
- `credentials` lists environment variable **names** the run may receive. Default is empty. A name must also be declared as a `dependency.credential` in the manifest. G3 never reads a value.
- `limits.timeout_s` may only be equal to or lower than the manifest's `timeout_s`.

### B.4 Loading fails closed

The file is read once per decision, capped at 1 MiB, and parsed with duplicate-key rejection (the validator's existing JSON loader). The outcome is all-or-nothing:

| Condition | Result | Reason code |
|---|---|---|
| File does not exist | No approvals; everything `untrusted` | `approvals-missing` |
| Path inside the repository or a toolkit | File ignored; everything `untrusted` | `approvals-path-unsafe` |
| Wrong owner, group/world-writable, symlink, not a regular file | File ignored | `approvals-file-unsafe` |
| Cannot be read (permission, I/O error), too large | File ignored | `approvals-unreadable` |
| Not valid JSON, duplicate keys, wrong `schema_version` | File ignored | `approvals-invalid` |
| **Any** entry malformed (missing field, unknown key, bad hash format, bad date, unknown effect) | **Whole file** ignored, not just the entry, so a typo can never widen or shift trust | `approvals-invalid` |

Ignoring the file never makes anything *more* trusted, because the default is `untrusted`. Every report names the reason code, so the owner can see why.

### B.5 Revocation takes precedence

- Revocations are evaluated **before** approvals.
- A revocation naming only `toolkit_id` revokes every version, hash and operation of that toolkit.
- It may be narrowed with `content_sha256` and/or `operation`; a narrowed revocation still wins over any approval it matches.
- If an approval and a revocation both match, the result is `revoked`. There is no "newer entry wins" rule, because entry order or dates in an unsigned file prove nothing.
- To restore trust the owner deletes the revocation; G3 cannot do this.

### B.6 Nobody but the owner may grant approval

- **A toolkit must never approve itself.** In G3 no toolkit code runs, so it cannot. For any future executing runner, the approvals directory must never be mounted, copied or otherwise visible inside a sandbox, and a provider that cannot guarantee this is not verifiable (D.5).
- **An agent must never approve a toolkit.** This includes Claude Code sessions working on this repository. G3 contains no code that writes approvals. But an agent running under the owner's operating-system account has the same file permissions as the owner, so **file permissions alone cannot stop an agent from editing the file**. That protection is a process rule today, not a technical control. Only signed approvals (B.7) can turn it into one.
- The reason is simple: approval is the decision that untrusted code may run on the owner's machine. If the thing being judged, or an automated helper acting on text it read, can make that decision, the decision is worthless.

### B.7 Unsigned approvals: limitation and future work

- In G3 the file is **unsigned**. Anything that can write to it as the owner's user (the owner, an agent session, malware running as the owner) can approve a toolkit. Ownership and permission checks stop other *users*, not other *processes of the same user*.
- **Future work (not in G3, not implemented, not designed in detail here):** signed approvals. Each entry (or the whole file) is signed with a key the owner holds outside any agent's reach, for example a hardware security key or a passphrase-protected key that agent sessions are never given. Core verifies the signature against a public key pinned in the repository; an unsigned or wrongly signed file fails closed exactly like `approvals-invalid`. Key rotation, revocation of the key itself and recovery need their own design.

---

## C. Runner

### C.1 Shape

`run(toolkit_id, operation, request)` **always returns a structured decision report (C.3)**, whether the request is malformed, refused or (in future) run. It never raises into a fallback and never returns nothing. It takes an injected isolation provider (D.3). There is no code path from the runner to `subprocess`, `os.system`, `os.exec*`, `os.spawn*`, `socket` or `importlib` of toolkit code; a static test scans the runner sources for them, as G1's tests do for the validator.

In G3 the runner is constructed with `DisabledProvider` and an empty verified-provider list, so every report has `decision: "refused"`.

### C.2 Preconditions, checked in order, first failure stops

1. **Registered:** the toolkit is in the registry and statically valid. Otherwise `not-registered` / `invalid`.
2. **Declared operation:** the operation is declared and is not a `reference` toolkit's. Otherwise `undeclared-operation`.
3. **Approvals file usable:** B.4 passes. Otherwise the B.4 reason code.
4. **Not revoked:** no revocation matches (B.5). Otherwise `revoked`.
5. **Integrity:** Core recomputes `content_sha256` and `manifest_sha256` now; they must equal the registry record. Otherwise `integrity-mismatch`. (In a future executing runner this check is repeated on the snapshot, C.4.)
6. **Approved for this exact scope:** an approval matches B.3 exactly. Otherwise `not-approved` or `review-required`.
7. **Policy fits the declaration:** effects subset, network, credentials and limits as in B.3. Otherwise `policy-mismatch`.
8. **Dependencies present, not installed:** each required dependency the operation `uses` is visible (A.7). Otherwise `dependency-missing` with names. Nothing is installed.
9. **Production-approved isolation available:** the provider is on Core's verified-provider list at level 5 (D.4) for the exact profile the approval names, **and** its probe confirms that profile now. A successful probe alone is never enough. Otherwise `isolation-unavailable`.
10. **Request is safe to pass:** placeholders resolve only to Core-generated paths inside a fresh per-run workspace; no request value can add an argument, a flag or a path outside it. Otherwise `bad-request`.

Only if all ten pass would the runner hand a provider a frozen run plan. In G3 step 9 always fails, so **no run plan is ever handed to a real provider**.

There is **no fallback to normal host execution**, ever: no "try the sandbox, else subprocess", no "dry run that actually runs", no flag to skip a step.

(Revision 1 listed nine preconditions; revision 2 adds step 3, the approvals-file check, as its own step so its failure has its own reason code.)

### C.3 Decision report

Every call produces one JSON report. It contains no secret values and no environment dump.

| Field | Content |
|---|---|
| `report_version` | `1` |
| `toolkit_id`, `version` | From the registry, or `null` if not registered |
| `content_sha256`, `manifest_sha256` | Recomputed at decision time |
| `operation` | Requested name |
| `decision` | `refused` or `ran` (`ran` is impossible in G3) |
| `reason` | One code from C.2 or B.4 (or a post-run failure code), plus a human sentence |
| `approval` | `none`, or the matching approval entry |
| `approvals_file` | `{path, status}`; status is `ok` or a B.4 reason code |
| `isolation` | `{provider, provider_version, profile, level (D.4), probe_evidence}` |
| `snapshot` | `null` in G3; for a future run: `{snapshot_id, content_sha256_verified, verified_at, read_only_evidence, post_run_sha256}` (C.4) |
| `effects` | `{declared: [...], enforced: [...]}`; `enforced` is what the provider proved, not what it was asked |
| `network_policy`, `credential_policy` | Approved policy; credentials by name only |
| `started_at`, `finished_at` | UTC timestamps |
| `exit_code` | Integer or `null` when refused |
| `stdout_ref`, `stderr_ref` | Paths to capped log files, or `null` |
| `cleanup` | `ok`, `failed` (with detail) or `not-needed` |
| `executed_toolkit_code` | `false` for every G3 report |

### C.4 Execution snapshot for a future runner (design requirement, not implemented in G3)

**Why hashing the working directory is not enough.** If Core hashes the toolkit folder and then starts the toolkit from that same folder, the check and the use are two separate reads of mutable files:

- Another process (an agent session, a sync tool, `git checkout`, an editor) can replace a file between the hash and the start.
- Interpreters load files late. Python imports modules when they are first used, Node `require`s on demand, and shell scripts are read as they run, so a file can change after the run has started and still be loaded.
- The toolkit itself, once running, could rewrite its own later-loaded files.
- A path can be swapped for a symlink or a different file between checks.

So a hash taken before execution proves what the folder looked like at one moment, not what was executed.

**Requirements for any future provider that is allowed to execute:**

1. **Calculate** the toolkit's content hash with Core's own digest (A.4).
2. **Create an immutable or read-only snapshot**: copy the tree into a fresh location that Core owns and nothing else writes (or build an equivalent read-only image layer).
3. **Verify the snapshot** by hashing the *copy* (not the original) and comparing it with the approved `content_sha256`. Any mismatch refuses the run.
4. **Execute only from the snapshot**, never from the repository folder.
5. **Prevent modification during execution**: the snapshot is mounted read-only inside the sandbox (for example a read-only bind mount or image layer), and the toolkit's user cannot change it.
6. **Keep outputs outside the snapshot**: the only writable places are a fresh per-run workspace and an output folder, both separate from the snapshot.
7. **Record evidence** in the report: snapshot identity, the verified hash and time, proof the mount was read-only (for example a refused write attempt by the provider's own check), and a hash of the snapshot taken again after the run.

The snapshot is part of what a provider must demonstrate during verification (D.5). **None of this exists in G3.**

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
| bubblewrap / nsjail / firejail | Good with a strict seccomp profile | Absent; installing needs owner approval | Candidate for G3.5 |
| Rootless Podman or Docker (`--network none`, read-only root, `--cap-drop ALL`, default seccomp, pids/memory/CPU limits, single writable workspace) | Good, shares the host kernel | Docker daemon not running; Podman absent | **Best near-term candidate** for G3.5 on a Linux host or VM the owner controls |
| gVisor (`runsc`) under Podman/Docker | Stronger: system calls go to a user-space kernel | Absent | Strong G3.5 candidate with the above |
| Firecracker / Kata microVM | Strongest practical: separate kernel | No `/dev/kvm` | Not possible here; possible on a suitable Linux host |
| Full VM (Hyper-V, WSL2 VM, VirtualBox) on the owner's machine | Strong, heavy | Unknown | Possible later on Windows; heavy for each run |
| Windows Sandbox / AppContainer | Reasonable on Windows | Unknown | Not evaluated; Windows-only |
| Hosted sandboxes (third-party services) | Varies | Out of scope | Excluded: network, accounts and possible cost |

### D.3 Decision for G3 (unchanged)

**No verified isolation provider means no toolkit execution.**

- **Selected provider: none.** No option could be implemented *and* verified within G3's limits (no installs, no downloads, no running of untrusted code, no claim without evidence).
- G3 defines a small provider interface: `name`, `version`, `probe(profile) -> evidence`, `run(plan) -> result`.
- G3 ships exactly one implementation, `DisabledProvider`: `probe()` returns `available: false` with the reason, and `run()` refuses without doing anything.
- Core's **verified-provider list is empty** in G3 and nothing in G3 can add to it.
- Tests use a fake provider that records the plan it was given and returns canned results. It never starts a process. Tests inject it with a test-only list to exercise the other preconditions; the production entry point is constructed with `DisabledProvider` and the empty list, and a test checks that.

### D.4 Provider readiness levels

These five levels are different facts. Only level 5 lets the runner pass step 9.

| Level | Meaning | What it proves | Who decides |
|---|---|---|---|
| 1. **Installed** | The program exists on the machine (for example the `docker` CLI) | Nothing about safety. This container is at level 1 for Docker | Observed |
| 2. **Available** | It can be started now (for example the daemon answers) | Only that it runs | Observed |
| 3. **Probe passed** | The provider's own `probe()` says the requested profile is configured | **Self-reported.** A buggy or misconfigured provider can report success falsely | Provider code |
| 4. **Independently verified** | The evidence suite in D.5 was run on a disposable environment for this exact provider version, profile and host type, and the evidence was reviewed by someone other than the provider's author | That the specific claims tested held at that time | Reviewer, recorded in the repository |
| 5. **Approved for production** | The owner has reviewed the level-4 evidence and added the provider (name, version, profile, host type) to the owner-held verified-provider list | The owner accepts the remaining risk | Owner only |

Rules:

- A provider **never** reaches level 4 or 5 because `probe()` returns success. Probe success is necessary at run time but never sufficient.
- A new provider version, a changed profile or a different host type drops the provider back to level 3 until it is verified again.
- The verified-provider list is owner-held and fails closed like the approvals file. In G3 it is empty.

### D.5 Independent evidence required before a provider can be trusted (G3.5 and later)

All tests run on a **disposable** environment (a throwaway VM or machine destroyed afterwards), never the developer's or owner's working machine. Test payloads are purpose-written probes, not third-party toolkits.

| Area | Evidence required |
|---|---|
| **Filesystem** | From inside: cannot read the host home, the repository, the approvals file, SSH keys or browser profiles; cannot write outside the workspace and output folder; a write to the snapshot is refused (C.4); path tricks (symlinks, `..`, `/proc/self/root`) do not escape |
| **Network** | No DNS; no TCP or UDP to the internet, to the host, to `localhost` services or to cloud metadata addresses such as `169.254.169.254`; no access to host sockets such as `docker.sock` |
| **Credentials** | A canary secret placed in the host environment and in a host file is not visible inside; the environment contains only the allowed names; no host credential files are mounted |
| **Processes and resources** | CPU, memory, disk and process-count limits are enforced (a memory hog is killed, a fork bomb is contained, a disk filler stops at quota); the timeout kills the whole process tree, including children |
| **Escape attempts** | Privilege escalation, mounting, `ptrace` of host processes, device access, kernel module loading and known container-escape classes all fail, on the pinned provider version and kernel |
| **Cleanup and failure handling** | After success, timeout, crash and cleanup failure: no leftover processes, containers or mounts; partial outputs are quarantined; failures are reported, never silent |
| **Snapshot** | The seven C.4 requirements hold and their evidence appears in the report |
| **Review** | All evidence (scripts, logs, versions, hashes) is committed and reviewed by someone other than the provider implementation's author before the owner considers level 5 |

---

## E. Threat model

**Assets:** the owner's machine and files; credentials in the environment (the eight names in 0.2); money through paid APIs; the repository's integrity; outputs that later reach YouTube.

**Actors:** a malicious or compromised upstream toolkit; a compromised dependency; a malicious pull request; an agent session acting on prompt-injected text; a mistaken owner action.

| Threat | Mitigation in G3 design | Residual risk |
|---|---|---|
| Manifest claims trust or permission | Validator rejects forbidden keys; policy ignores the manifest for trust | None known |
| Valid manifest treated as safe | Static PASS never feeds the decision; approval required | None known |
| Toolkit changed after approval (new version, edited file, added `.pyc`) | Approval bound to content and manifest hashes over every file; recomputed at decision time | Time-of-check gap for any future execution; closed only by the snapshot in C.4 (not in G3) |
| Same ID in two places shadows a toolkit | Both rejected | None known |
| Path traversal or symlink escape | Validator checks plus registry rejecting every symlink | None known |
| Approval for one operation reused for another | Scope requires exact operation | None known |
| Approvals file placed in the repository by a pull request | Path inside the repository is refused (B.2) | None known |
| Malformed or partly edited approvals file widens trust | Whole file rejected on any error (B.4) | None known |
| Revocation ignored or overridden | Revocations evaluated first and always win (B.5) | None known |
| **Agent or toolkit grants itself approval** | No G3 code writes approvals; directory never exposed to a sandbox (B.6) | **Open for agents** running as the owner's user: file permissions cannot tell them apart. Needs signed approvals (B.7) |
| Network or credential leak | Default none; approval must name each; G3 never runs anything | Future providers must prove enforcement (D.5) |
| Resource exhaustion | Limits in approval; enforced only by a future provider | Not enforced in G3 because nothing runs |
| Provider lies about isolation | Levels in D.4; probe success never sufficient; owner-held list, empty in G3 | A verified provider with a bug can still fail; independent verification reduces, never removes, this |
| **Bypass via existing direct paths** (`studio_loop.produce`, `tools/build.sh`, any script run directly) | Documented in 0.2 and 0.4; G3 does not touch them; migration plan in K | **Open.** Everything in 0.2 still runs on the host with full access |
| Installer runs during discovery | Registry never installs; `shutil.which` only | None known |

---

## F. Security limitations

1. **G3 does not secure the studio as a whole.** It secures the registry and the runner path only (0.4).
2. **Execution is disabled.** G3 cannot run any toolkit operation. That is the intent.
3. **Existing direct execution paths are untouched** and stay unprotected (0.2, K).
4. **No isolation technology is verified.** Every isolation option in section D is a candidate, not evidence.
5. Resource limits, network blocking and credential blocking are **designed but not enforced**, because nothing runs.
6. **Approvals are unsigned.** Any process running as the owner's user, including an agent session, can edit the file (B.6, B.7).
7. **On Windows, approvals-file permissions are not checked** beyond file type and location (B.2).
8. The **time-of-check gap** remains for any future execution until a provider implements the snapshot in C.4.
9. A static scan for `subprocess` and similar in G3's own sources guards against accidents, not proof of absence (dynamic imports could hide a call). Code review remains necessary.
10. Nothing here has been independently verified.

---

## G. Contract notes for G1/G2 (proposals, not changes)

No change to `toolkit.schema.json` or `toolkit_validate.py` is proposed in G3. If the owner wants these, each would be a separate, small G1 correction:

1. **Optional resource hints per operation** (for example `memory_mb`), used only to warn when an approval sets lower limits. Not required, because limits live in the approval.
2. **Typed `capabilities`** instead of free-form, so `{"render": true}` cannot pass. G3 ignores `capabilities` for every decision, so this is cosmetic for safety.
3. **Reject `__pycache__` and compiled files in toolkits**, or document that they count toward the digest (G3 counts them).
4. **`effects` that can't be enforced** (`spawns-browser`, `spawns-process`) should be described in the standard as "declared, not enforced" until a provider can measure them.

---

## H. G3 implementation boundary and files (only after approval)

### H.1 What G3 may and must not do

G3 **may** implement, after approval:

- read-only toolkit discovery;
- manifest validation (through the existing validator);
- duplicate ID rejection;
- content integrity calculations;
- trust and approval evaluation, including fail-closed loading of the approvals file;
- revocation checks;
- execution decision reports;
- a disabled runner that always refuses execution;
- read-only registry inspection commands (`list`, `explain`).

G3 **must not**:

- execute toolkit code;
- install dependencies;
- download models;
- access paid APIs;
- read credential values;
- enable network access;
- modify existing rendering workflows;
- claim whole-studio protection;
- automatically approve toolkits, or write the approvals file at all.

**Every execution attempt returns a structured decision report**, including malformed and refused requests (C.1).

### H.2 Files

New, all standard library only:

| File | Purpose |
|---|---|
| `core/__init__.py` | Empty package marker (no `core/` directory exists today) |
| `core/toolkit_registry/__init__.py` | Public functions only |
| `core/toolkit_registry/models.py` | Plain dataclasses: toolkit record, approval, revocation, decision, report |
| `core/toolkit_registry/discovery.py` | A.2, A.3: fixed roots, calls `toolkit_validate.validate_toolkit` |
| `core/toolkit_registry/integrity.py` | A.4: tree and manifest digests |
| `core/toolkit_registry/policy.py` | B: read-only approvals loading (B.2, B.4), revocation (B.5), state decision |
| `core/toolkit_registry/runner.py` | C: preconditions, `DisabledProvider`, empty verified-provider list |
| `core/toolkit_registry/reports.py` | C.3: report building and JSON output |
| `core/toolkit_registry/__main__.py` | Read-only `list` and `explain <id> <operation>`; prints registry records and the decision report a request would get. Cannot run anything |
| `tests/test_toolkit_registry.py` | Discovery, validation, duplicates, integrity |
| `tests/test_toolkit_policy.py` | Approvals file loading, approval scope, revocation |
| `tests/test_toolkit_runner.py` | Preconditions, fake provider, no-execution guards, CLI |

Changed (small, each needs the owner's yes):

| File | Change |
|---|---|
| `.github/workflows/python-qc.yml` | Add one `unittest discover` line for `test_toolkit_*.py` |
| `docs/architecture/TOOLKIT_STANDARD.md` | One status line saying the registry and policy exist and execution is disabled |

Not touched: `studio_loop.py`, `creative_router.py`, `animation_backends.py`, `assets/animation-backends.json`, `tools/build.sh`, every toolkit, the G1 schema and validator, the G2 manifests. No approvals file and no provider list file is added to the repository. The existing backend catalogue keeps working exactly as now; nothing in Core calls the registry yet, so nothing is duplicated.

---

## I. Test plan

Rules for every test: fixtures are built in temporary directories (never under `.claude/` or `tools/`, so G2's "only the expected manifests exist" test keeps passing); fixture "toolkit code" is a harmless text file that is never run; approvals files are written only into temporary directories by the test itself; `subprocess.Popen/run`, `os.system`, `os.exec*`, `os.spawn*`, `socket.socket`, `socket.create_connection` and `builtins.exec` are patched to fail the test if called; the only provider used is a fake that records the plan and starts nothing.

| Case | Test |
|---|---|
| Malformed manifests | Bad JSON, wrong types, forbidden keys: registry marks `invalid`, exposes no operations |
| Duplicate IDs | Two roots with one `id`: both rejected |
| Duplicate dependencies | Validator error surfaces; toolkit `invalid` |
| Path traversal | `..` and absolute paths in entry/args/entrypoints: `invalid` |
| Symlink escape | Root symlink, manifest symlink, in-tree symlink (escaping and internal): rejected |
| Modified content after approval | Change one byte after approval: `review-required` |
| Revoked approval | Revocation wins over a matching approval, broad and narrowed forms |
| Different operation | Approval for `render`, request `prepare`: `not-approved` |
| Different version | Version string changed: `review-required` |
| Unapproved execution | No approval: `not-approved`, fake provider never called |
| Unapproved network | Manifest `network: required`, approval `none`: `policy-mismatch` |
| Credential leakage | Credential name not in approval, or not declared: refused; a fake secret set in the test environment appears nowhere in the report |
| Resource limits | Approval timeout above manifest timeout: file `approvals-invalid` |
| Timeout | Fake provider returns a timeout result: report `failed`, outputs quarantined |
| Cleanup failure | Fake provider reports cleanup failed: report `failed`, `cleanup: failed` |
| Isolation unavailable | Production runner (`DisabledProvider`, empty list): every request refused with `isolation-unavailable` |
| Isolation falsely reporting success | Fake provider whose probe succeeds but is not on the list: refused; on the list but reports a different enforced profile: `failed` |
| Approvals file missing | `approvals-missing`, everything untrusted |
| Approvals file unreadable or too large | `approvals-unreadable` |
| Approvals file malformed | Bad JSON, duplicate keys, one bad entry among good ones: whole file `approvals-invalid` |
| Approvals file inside repository | `approvals-path-unsafe` |
| Approvals file permissions (POSIX) | Group- or world-writable file or folder, symlink: `approvals-file-unsafe` (skipped on Windows with a stated reason) |
| No approval writing | Static scan: no G3 module opens any file in a write mode |
| Structured decision always | Unknown toolkit, unknown operation, malformed request: each returns a full report, never an exception or empty result |
| Bypass via direct execution paths | Static scan of `core/toolkit_registry/*.py` for `subprocess`, `os.system`, `os.exec`, `os.spawn`, `socket`, `importlib`, `exec(`, `eval(`; runner API has no parameter that skips a precondition |
| Never installs | Missing dependency: `dependency-missing`, and the patched install paths are never called |
| Read-only CLI | `list` and `explain` print records and refusal reports; patched execution paths are never called |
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
| Approvals file location, permission checks, fail-closed loading | Yes | No | No | No |
| Trust states, scoped approvals, revocation precedence | Yes | No | No | No |
| Runner preconditions and decision reports | Yes | No | No | No |
| Execution disabled (`DisabledProvider`, empty list) | Yes | No | No | No |
| Signed approvals | Future work only (B.7) | No | No | No |
| Execution snapshot (C.4) | Requirements only | No | No | No |
| Real isolation provider | Options and evidence requirements only | No | No | No |
| Network, credential, resource enforcement | Yes (policy) | No | No | No |
| Whole-studio execution security | Out of scope; migration plan only (K) | No | No | No |

After G3 implementation, the first six rows would move to implemented and tested. None would be independently verified unless the owner arranges a separate review.

---

## K. Whole-studio execution security (separate future track, not G3)

G3 does not secure the studio. This section is a plan only. **No path in 0.2 is rewritten, wrapped or migrated in G3.**

### K.1 Steps

1. **Inventory every direct execution path.** Start from 0.2 and complete it: every script, `subprocess` or `child_process` call, shell entrypoint, network client, credential read and setup or install script, with its file and line.
2. **Classify each path by capability and risk.** Capabilities: runs local code, spawns a browser, uses the network, calls a paid API, reads credentials, installs or downloads, writes outside its workspace. Risk tiers, for example: low (local, no network, no credentials, writes only its own output), medium (spawns processes or a browser), high (network, credentials, paid APIs, installers).
3. **Route approved execution through one common execution boundary**, the runner from G3 with a provider approved at level 5, one path at a time, lowest risk first.
4. **Remove or disable a bypass path only after its replacement workflow is tested** end to end.
5. **Preserve existing production functionality.** A migration that breaks a working episode pipeline is rolled back, not forced through.
6. **Require regression evidence before retiring any old path:** the same input rendered through the old and new path, compared outputs and QC results, recorded in the proof ledger (G5).

### K.2 Gates

- This track cannot start routing anything until G3.5 has a provider at level 5.
- Network and credential paths (paid APIs, uploads) migrate last and need their own owner approval per path.
- Until this track is complete, no document may describe AniStudio as having whole-studio execution security.

---

## L. Milestone roadmap

| Milestone | Scope | Security gate before it may start | Executes toolkit code? |
|---|---|---|---|
| **G3: Registry and disabled runner** | Registry, trust policy, integrity, refusal reports. Execution disabled | Owner approves this design | **No** |
| **G3.5: Isolation research and verification** | Evaluate candidate providers (D.2) on a disposable environment, build the D.5 evidence suite, implement the C.4 snapshot in a candidate provider | G3 merged; owner approves any install on the disposable environment | Only purpose-written test probes on a disposable environment. **No production toolkit execution** |
| **G4: Picture contract adapters** | Define how different rendering engines expose consistent outputs to AniStudio Core | G3 merged | Defining the contract and static checks: no. Any adapter that runs an engine goes through the runner and needs a level-5 provider from G3.5 and an owner approval; until then such adapters stay unbuilt or keep using today's direct paths unchanged |
| **G5: Proof ledger** | Track source, model/version, parameters, raw output, QC evidence, reviewer feedback and maturity | G4 contract defined | Records evidence; runs nothing itself |
| **G6 onward** | Workspace, profiles, asset registry, production integration and controlled autonomy (this absorbs the audit's G6–G8) | Each needs its own design and approval; anything that executes needs a level-5 provider | Only through the runner |
| **WS: Whole-studio execution security** (separate track) | Section K | G3.5 provider at level 5 | Migrates existing paths one at a time |

Differences from the audit's roadmap (`ANISTUDIO_ARCHITECTURE_AUDIT_2026-12-13.md`, section on milestones), stated so nothing is skipped silently:

- The audit's G3 included runner execution tests and `animation_backends.py` reading the registry. Here, execution moves to G3.5 and later, and `animation_backends.py` is **not** changed in G3 (the owner's G3 brief forbids modifying existing workflows). Connecting the registry to `animation_backends.py` is proposed for G4 or later, as its own approved change.
- G3.5 and the WS track are new. No milestone after G3 may run toolkit code without passing the G3.5 gate.

---

## M. Owner decisions

### M.1 Already decided by the owner (from the briefs; not reopened here)

- G3 must fail closed: no verified isolation provider means no toolkit execution.
- No automatic approval; trust is never inferred from a manifest, repository, licence, name, tests or reputation.
- No installs, downloads, paid APIs, credential access or network by default.
- `studio_loop.py` and `creative_router.py` are not rewritten, and the existing animation architecture is not replaced.
- The approvals file stays outside the repository (14 Dec brief). Decision 2 below asks you to confirm the exact location and permission rules in B.2.

### M.2 Proposals awaiting your approval

None of these is approved yet. This document and the brief that asked for it are not approval.

| # | Proposed default | Status |
|---|---|---|
| 1 | Execution remains disabled in G3 | Awaiting approval |
| 2 | The approvals file stays outside Git, at `~/.anistudio/approvals/toolkits.lock.json` with the permission rules in B.2 | Awaiting approval |
| 3 | The registry lives in `core/toolkit_registry/` | Awaiting approval |
| 4 | The read-only `list` and `explain` commands are kept | Awaiting approval |
| 5 | One CI line may be added to run the registry and policy tests | Awaiting approval |
| 6 | No existing production execution path is modified | Awaiting approval |
| 7 | No real isolation provider is introduced in G3 | Awaiting approval |
