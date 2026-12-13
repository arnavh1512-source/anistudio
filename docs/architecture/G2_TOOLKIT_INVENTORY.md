# G2 toolkit inventory

Date: 2026-12-13. Base: `main` at `846d784` (PR #27, the G1 standard and validator).

G2 adds `toolkit.json` manifests to existing toolkits where the repository proves what the
manifest says. A manifest describes a toolkit; it does not give permission to run it. Nothing in
G2 runs, installs, downloads or calls any toolkit, model or service, and no existing toolkit file
changes. A static validator PASS is **not** runtime, render or production proof (Toolkit Standard,
section F).

## Summary

| | Count |
|---|---|
| Candidates inspected on `main` | 19 (18 folders under `.claude/skills/` plus `tools/`) |
| Suitable now, manifest added | 3 |
| Deferred | 16 |
| Known kits not on `main`, not inspected | 2 (`ricksclips-style`, PR #25; entertainment studio work, PRs #21 and #24) |

Manifests added, all `kind: "reference"`, static validation only:

| Toolkit | Licence of its text | Rights status | Validator |
|---|---|---|---|
| `huashu-art-motion` | MIT | resolved, `development` only | PASS, 0 warnings |
| `stickman-video-director` | MIT | resolved, `development` only | PASS, 0 warnings |
| `motion-design` | Apache-2.0 | **unresolved**, `development` only | PASS, 1 warning (unresolved rights) |

## How candidates were judged

Evidence came only from files on `main`: the folder contents, `SKILL.md`, licence and notice
files, `package.json`, the entry scripts' argument parsing, and `git log`. Nothing was executed.

A toolkit is suitable for G2 only when every field can be filled from that evidence:

- **Kind.** `reference` needs no runtime at all. `service`, `renderable` and `external-provider`
  need operations whose entry, arguments and effects fit the G1 operation grammar. That grammar
  allows only whole placeholders and plain tokens, not `--flag value` pairs, so a script whose
  real interface is flag-based cannot be declared without changing the script.
- **Operations.** Only what existing code does today. G1 requires `renderable` kits to produce the
  picture-only contract (`prepare`, `render`, `inspect`, `report`, `render_report.json`), and no
  existing engine does that yet; that is G4 adapter work.
- **Licence and rights.** The licence of the toolkit's own code must be stated in the repository.
  Third-party material keeps its own status, and anything not recorded stays `unresolved`.

Where any of these is missing, the candidate is deferred with the reason below rather than given a
manifest that guesses.

## Candidates

### Manifests added

**`huashu-art-motion`** (`.claude/skills/huashu-art-motion/`)
- Evidence: `LICENSE` (MIT, alchaincyf), `SOURCES.md` (upstream `alchaincyf/huashu-art-motion` at
  `d861767`; renderer, characters, fonts and assets excluded), `SKILL.md`, 7 Markdown references.
  No code, no images. Added in PR #19 (`fb0505a`).
- Capabilities: craft guidance read by an agent. No runtime.
- Manifest: `reference`, no dependencies, `validate` (static) only, entrypoint `guide` →
  `SKILL.md`. Rights `resolved` with basis `licence` (MIT) and allowed use `development` only.
- Missing: the local copy has not been compared with upstream (that needs network access, which G2
  does not use). `vendored` is not declared: the standard reserves it for third-party *code* and
  requires an integrity manifest file, which this text pack does not have.

**`stickman-video-director`** (`.claude/skills/stickman-video-director/`)
- Evidence: `LICENSE` (MIT, Stickman Video Director contributors), `SKILL.md` with a local scope
  note recording the upstream `kaomei/stickman-video-director` at `7af3957`, vendored 2026-11-11,
  `SKILL.md` and `references/` only. 33 Markdown references. No code, no images.
- Capabilities: craft rules. The upstream generators and `autopilot.mjs` are not present.
- Manifest: as above, MIT, rights `resolved`, `development` only.
- Missing: same upstream comparison and `vendored` note as above.

**`motion-design`** (`.claude/skills/motion-design/`)
- Evidence: `LICENSE` (Apache-2.0 text with no named copyright holder), `SOURCES.md` ("an original
  Open Design skill"; no engine, assets, film or style cards vendored), `SKILL.md` with `od:`
  frontmatter, one Markdown reference. No code.
- Capabilities: motion craft guidance. No runtime.
- Manifest: `reference`, Apache-2.0, rights **`unresolved`** with allowed use `development`, so the
  validator flags it as not for production or distribution.
- Missing: the upstream repository, commit and copyright holder.

### Deferred

| Candidate | What it is (evidence) | Why deferred | What G2 would need |
|---|---|---|---|
| `motion` | Shared HTML→MP4 render service: `scripts/render.mjs` (Playwright Chromium + ffmpeg), `scripts/check.sh` (ffprobe QC), `scripts/setup.sh`, a `remotion/` subproject, 4 Node test files | Licence of its own code is not stated (`package.json` says `ISC`, npm's default; `NOTICE.md` covers only the adapted MIT parts and names AGPL, CC BY-NC and unlicensed idea sources). `render.mjs` and `check.sh` take `--out`/`--draft` style flags the G1 grammar cannot express. `setup.sh` installs packages with `sudo`, `npm ci` and `npx playwright install`. A `service` manifest with only static `validate` would describe none of what it does | Owner's licence decision; an adapter with placeholder arguments (G4) |
| `think-stick-engine` | Stick-figure engine: `engine/*.js`, `tools/build.sh` (voice merge, timings, sfx, render, assemble, QC in one script), `new_episode.sh`, `fetch_music.sh`, 30 CC0 `.wav` files credited in `assets/CREDITS.md`, `tests/test_engine.py` | `build.sh` is one combined pipeline that calls Core scripts outside the folder and ElevenLabs output; it does not produce the picture-only `prepare/render/inspect/report` contract. `fetch_music.sh` downloads | G4 renderable adapter; per-file rights records for the CC0 audio |
| `painted-character-motion` | Painted character engine: `engine.js`, `scripts/build_from_timings.py`, a `philosopher` production with a PNG study, Python and Node tests; renders through `motion/scripts/render.mjs` | Renders through another toolkit with flag arguments; no `render_report.json`; provenance of `productions/philosopher/assets/study-painted.png` not recorded | G4 adapter; a rights record for the production assets |
| `collage-director` | MuAPI paid video pipeline: 15 Python scripts, `muapi_client.py` reads `MUAPI_API_KEY` and `OPENAI_API_KEY`; `package.json` says MIT, upstream `muapiapp/muapi-director` | `external-provider` requires `import` and `report` operations; the scripts are a generation pipeline, not an import step. Paid API, network and two credentials. No tests in the folder | An import/report adapter and an owner decision on the paid provider |
| `animation-styles` | Style catalogue: 17 style files, catalogue JSONs indexing 592 upstream entries, `scripts/animation_library.py` (a flag-based CLI), a 2.4 MB `How-to-Guide.pdf` | Has runnable code, so `reference` would understate it, and its CLI interface cannot be expressed as a G1 operation. Rights are mixed: the PDF came from a third-party free pack with no licence file, style files are named after third-party creators, and the catalogues index outside sources with their own terms | Owner review of the PDF and catalogue rights; a decision on how a catalogue with a search tool should be described |
| `anatomy-figures` | `SKILL.md` only; its adapter is `podcast-scout-skill/scripts/anatomy_backend.py` | The code lives outside the toolkit root, which G1 paths cannot point to | Move or wrap the adapter (not allowed in G2) |
| `raea-renderer` | `SKILL.md` only; adapter is `podcast-scout-skill/scripts/raea_backend.py` | Same as above | Same as above |
| `rea-video` | `NOTICE`, `SKILL.md`, `setup.sh` that clones `JuneYaooo/rea-video` at a pinned commit into a venv | An installer for an outside tool; no rea-video code is here | Owner decision; an installed copy outside the repo |
| `claude-youtube` | Vendored MIT YouTube strategy pack with 6 Python files in `execution/` that use the YouTube APIs (auth and quota helpers included) | Not an animation toolkit; network and API-key scripts with no G1 operation shape | Out of studio-toolkit scope |
| `podcast-scout-skill` | De-facto Core: 75 code files including `studio_loop.py`, `animation_backends.py`, `creative_router.py` | Core, not a toolkit (audit A.2) | Not applicable |
| `design-me` | `SKILL.md` only, a router to other design and motion skills | Not a studio toolkit | Not applicable |
| `humanizer` | `LICENSE`, `SKILL.md`, writing guidance | Not a studio toolkit | Not applicable |
| `i-have-adhd` | `LICENSE`, `SKILL.md`, writing guidance | Not a studio toolkit | Not applicable |
| `marketing-growth` | `LICENSE`, `SKILL.md`, 24 references, marketing guidance | Not a studio toolkit | Not applicable |
| `ponytail` | `LICENSE`, `SKILL.md`, guidance | Not a studio toolkit | Not applicable |
| `tools/` | `philosopher_motion_study.py` and its test | A study script, not a toolkit | Not applicable |

## Open questions for the owner

1. **`capabilities` is free-form in G1.** The validator accepts any key there, so a manifest could
   write `"capabilities": {"render": true}` and still PASS. Operations are strictly checked, and no
   G2 manifest uses `capabilities`. This is reported as a possible G1 contract question; G1 was not
   changed in G2.
2. **`vendored` for text-only packs.** Standard section G says a vendored package's manifest
   declares `vendored`, but section C limits `vendored` to third-party code and requires an
   integrity manifest file. The three text packs omit `vendored`; adding integrity manifests would be
   a packaging change outside G2.
3. **`motion-design` provenance.** Which Open Design repository and commit it came from, and who
   holds the copyright.
4. **Allowed use.** The MIT packs are recorded for `development` only. Widening that is the owner's
   decision.
5. **`motion` licence.** What licence covers its own (non-adapted) code.
6. **CI.** `python-qc.yml` runs named test files only. On the owner's approval, one line was added
   to its G1 validator step so that `tests/test_g2_manifests.py` runs in CI too.

## Implemented and planned

Implemented in G2: this inventory, three `toolkit.json` files, `tests/test_g2_manifests.py`, and
the one CI line that runs it.

Planned, not done: an owner-held allowlist, any runner or registry, adapters for the render
engines (G4), and every runtime, render, integration or production check. Every toolkit, including
the three with manifests, stays untrusted, and none moves up a maturity level because of G2.
