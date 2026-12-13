# AniStudio architecture audit and Toolkit Standard

Date: 2026-12-13. Status: **proposal for owner review. Nothing in this document has been implemented.**

This is a research and design document only. It changes no production file, moves nothing, merges nothing, installs nothing and spends no credits. Every implementation step in sections G and H waits for the owner's explicit approval.

**Revision 2 (2026-12-13), after owner review of PR #26.** A focused correction, not a redesign. It addresses six review findings:

| # | Finding | Where it is addressed |
|---|---|---|
| R1 | Maturity ratings did not follow the F.5 definitions (for example think-stick-engine at L5 while not integrated with Core) | F.5 (evidence classes, formal vs provisional), F.6 (corrected table), A.2 and C.1 cross-references |
| R2 | The proposed runner executes commands from `toolkit.json` without a security model | New F.7 (trust model, runner hardening, approvals, logging) |
| R3 | Copyright and licensing guidance was too weak, and the size of the third-party material was misstated | B.6 item 5 corrected; new I.3 |
| R4 | Proof requirements were applied inconsistently and the evidence register was not auditable | F.5 evidence classes; J rebuilt with evidence type, branch and commit |
| R5 | `render_report.json` was trusted as written | E.4 marked untrusted; new E.5 (independent Core verification) |
| R6 | Dependency and approval semantics in the example `toolkit.json` were wrong | F.3 example and new F.3a (dependency model); F.4 `doctor` contract |

The architecture, comparisons, PR #25 analysis and roadmap are unchanged except where these findings required a correction. Every new statement that could not be checked from this container is labelled **UNVERIFIED**.

**Revision 3 (2026-12-13), final security clarification.** Narrowly scoped; revision 2's six corrections stand unchanged.

| # | Finding | Where it is addressed |
|---|---|---|
| R7 | `validate` was described as running unit tests, while F.7 said untrusted toolkits may only be validated "with nothing executed" | New F.4a (two validation stages: static by default, executed only on an explicit trust decision in an approved environment); F.1, F.3 example, F.4, F.5 L2, F.7 and G3 aligned with it |
| R8 | Network blocking for untrusted toolkits was described as "enforced by review" where the host cannot enforce it | New F.7a (network states and the isolation requirement: no enforceable isolation means no execution); F.7 network row and closing paragraph, I.1 and I.2 aligned with it |

Everything in F.4a, F.7 and F.7a is an **architectural requirement**. None of it exists in AniStudio today: there is no runner, no allowlist, no static validator, no isolated environment and no network control. Today the owner and the host AI run each skill's own scripts directly.

## How this audit was done

| Item | Value |
|---|---|
| `main` commit audited | `fb0505a` (merge of PR #19, 2026-11-27) |
| PR #25 commit audited | `e35e81d` on `feature/ricksclips-style-kit` (2 commits, 156 files, +72,615 / −3) |
| Unmerged line also inspected | `claude/entertainment-studio` (PR #21, open, with PRs #22 and #23 merged into it) and `claude/m4-reference-episode` (PR #24, open, `200e276`) |
| Method | Source read directly (not inferred from names or READMEs), test suites run, kit integrity checker run, CI runs and artifacts listed through the GitHub API |
| Environment | Linux cloud container: Python 3.13, Node 22.23, FFmpeg present. **No Playwright, no Chromium, no Blender, no OpenCV, no Whisper, no GPU.** Nothing was installed. |
| What was run | Only offline checks and unit tests (no renders, no network calls, no paid APIs) |

Labels used throughout:

- **Implemented**: code exists and was read; behaviour shown by a test run here or by a CI artifact.
- **Partial**: code exists but a path is missing, hard-coded, untested or only works on one machine.
- **Documented**: described in Markdown with no executable code behind it.
- **Proposed**: new in this document.
- **Unverified**: could not be checked here; says why.

### Test results observed in this audit (2026-12-13)

| Suite | Command | Result |
|---|---|---|
| Root QC tests | `python3 -m unittest discover -s tests` | 23 tests, OK |
| podcast-scout-skill | `python3 -m unittest discover -s .claude/skills/podcast-scout-skill/tests` | 314 tests, OK (1 skipped) |
| think-stick-engine | `... -s .claude/skills/think-stick-engine/tests` | 2 tests, OK |
| painted-character-motion (Python) | `... -s .claude/skills/painted-character-motion/tests` | 6 tests, OK |
| painted-character-motion (Node) | `node --test painted-character-motion/tests/*.cjs` | 13 tests, OK |
| motion (Node) | `node --test motion/tests/*.test.mjs` | 19 tests, OK |
| tools/ | `... -s tools` | 5 tests, OK |
| PR #25 kit tests | `... -s .claude/skills/ricksclips-style/tests` (on the PR branch) | 6 tests, OK |
| PR #25 integrity | `check_kit.py --syntax` (on the PR branch) | PASS: 140 kit files, all JS parsed by `node --check` |
| entertainment-studio (PR #24 branch) | `... -s .claude/skills/entertainment-studio/tests` | 105 tests: 102 OK, 2 skipped, 1 error (needs Playwright, not installed here) |

Note: several podcast-scout tests print lines such as `FAIL: 4 fail, 0 warn`. These are the *expected* output of the linters under test on bad fixtures, not test failures.

---

## A. Current-state inventory

### A.1 Repository shape on `main`

- 487 tracked files, 25 MB. Root: `CLAUDE.md` (studio rules, "FounderNotes v4.0", channel **Think!**), `README.md`, `channel-profile.md`, `elevenlabs_client.py`, `requirements*.txt`, `docs/` (18 study and review documents), `tests/`, `tools/`.
- `.claude/skills/`: 18 skills. `.claude/agents/`: 11 crew agents. `.claude/memory/`: lessons, recipes, a production ledger and a skill-evaluation ledger.
- `.github/workflows/`: `python-qc.yml`, `creative-loop.yml`, `philosopher-preview.yml`.
- All production output goes to git-ignored `studio-output/<slug>/`, so **no rendered episode is stored in the repo**.

### A.2 Component inventory

Code lines count `.py .js .mjs .cjs .ts .tsx .sh` files, tests and vendored code included.

| Component | Type | Code | What it actually does (from source) | Executable? | Own engine? | Tests | Demonstrated output | Wired into the main pipeline? | Maturity (F.6: formal today / provisional on evidence) |
|---|---|---|---|---|---|---|---|---|---|
| `podcast-scout-skill` | **De-facto Core** (orchestration + shared services) | ~12.9k lines, 66 .py | Research gateway, viewer-first gate, narration (6 engines), dialogue adapters, assembly, captions, QC, scene lint, frame review, SFX fetch, paid media gate, backend registry, creative loop state machine, lesson recording, packaging lint | Yes | No picture engine of its own; renders TSX through Remotion in `studio_loop.produce()` | 36 files, 314 tests pass | QC and assembly are exercised in CI; real episodes per memory notes | It *is* the pipeline | Core services, not rated as a toolkit (see A.3) |
| `think-stick-engine` | **Renderable toolkit** (default engine by owner rule) | ~1.3k lines | Canvas stick rig (`engine/stick.html`), scene library `scenes*.js`, faces, backgrounds, SFX bank, beat/expression tools, chunked render via `motion/scripts/render.mjs`, then `assemble.py` and `qc_video.py` | Yes | Yes | 2 (SFX placement, stressed-beat finder) | Claimed only: `.claude/memory/positive_recipes.md` (session-recorded entry, 2026-11-23) says Night 1 Part 2 was "Rendered 2026-11-22, QC 3.90% fast motion; awaiting owner viewing feedback", with frame evidence cited up to 791 s. The same file states "No tested recipes recorded yet". No video, QC JSON or hash is in the repo, no runtime is recorded, and no CI job renders this engine. **UNVERIFIED.** | By direct script paths in `tools/build.sh` only; **not** in the backend registry and not through the picture contract | L1 / L2 provisional (a long render is claimed in a session note: UNVERIFIED) |
| `motion` | **Shared render service** + general motion skill | ~0.8k lines | `scripts/render.mjs`: headless Chromium page → MP4 under the "render contract" (`window.MOTION`, `window.seek(t)`, optional `motionAudio`), stills, contact sheets, workers, motion blur; Remotion proof composition | Yes | The renderer every HTML toolkit uses | 4 files, 19 tests pass | CI artifacts `original-motion-proof`, `internal-stick-performance-rebuild` (the latter is rendered by `motion/scripts/build-stick-performance.mjs`, not by think-stick-engine) | Yes (used by stick, painted, entertainment-studio) | L1 / L4 provisional (CI artifacts, expiring) |
| `painted-character-motion` | **Renderable toolkit** (opt-in) | ~1.05k lines | SVG/2.5D painted character scenes from measured timings (`build_from_timings.py`, `engine.js`), philosopher production folder | Yes | Yes | 6 Python + 13 Node pass | CI artifact `painted-character-technical-proof`; `philosopher-preview.yml` renders a 75 s silent pilot on change | Registered as `render-import` in `animation-backends.json` | L1 / L3 provisional (CI renders are draft size only) |
| `collage-director` | **External-provider toolkit** (paid cloud generation) | ~2.0k lines | Paper-collage keyframes (Flux) and image-to-video (Veo/Kling) through MuAPI, plus ASR beats, assembly, overlays | Yes, but needs MuAPI credit | No (generation is remote) | None in its folder; `test_collage_provider.py` and `test_paid_gates.py` in podcast-scout | None found in repo or CI | Not registered as a backend | L1 / L2 partial |
| `animation-styles` | **Reference library** with a small tool | ~0.7k lines | 17 native style docs, 592 catalogue entries, ratings, selection guide, `animation_library.py` (search and Lemo export) | Library search only | No | `test_animation_library.py` | n/a (reference) | Read by visual director | R2 |
| `huashu-art-motion` | Reference | 0 | 35 art-style recipes, explainer grammars, Canvas helper *source in Markdown* | No | No | None | n/a | Read when chosen | R1 |
| `stickman-video-director` | Reference (vendored MIT) | 0 | Acting, contact, caption and sound rules | No | No | None | n/a | Cited by stick work | R1 |
| `motion-design` | Reference (vendored Apache-2.0) | 0 | Beat maps, choreography, timing ranges | No | No | None | n/a | Read when chosen | R1 |
| `anatomy-figures` | **External-provider adapter** | 0 in folder; `podcast-scout/scripts/anatomy_backend.py` (141 lines) | Preview of isometric mechanism figures through a separately installed Anatomy | Adapter only | No | `test_anatomy_backend.py` (mocked) | None | Optional | L1 / L2 partial (mocked tests) |
| `raea-renderer` | **External-provider adapter** | 0 in folder; `raea_backend.py` (189 lines) | Status and render calls to an owner-installed FSL engine | Adapter only | No | `test_raea_backend.py` (mocked) | None | Optional | L1 / L2 partial (mocked tests) |
| `rea-video` | **External analysis tool** | `setup.sh` (19 lines) | Installs pinned JuneYaooo/rea-video for shot breakdown of references and our cuts | After install | No | None | None in repo | Review step | L1 (external tool) |
| `claude-youtube` | Packaging toolkit (vendored MIT) | ~1.3k lines | SEO, hooks, metadata, Shorts, thumbnails; read-only YouTube API scripts | Yes | n/a | `test_youtube_scripts.py` | n/a | Packaging step, required by owner rule | Service |
| `marketing-growth`, `humanizer`, `ponytail`, `i-have-adhd`, `design-me` | Non-animation guidance | 0 | Marketing, copy editing, code-change discipline, reply format, design routing | No | No | `test_integrated_writing_marketing_skills.py` checks wiring | n/a | Advisory | Reference |
| `.claude/agents/` (11) | Crew roles | Markdown | Researcher, scriptwriter, visual director, animator, sound engineer, editor, packager, reality checker, viewer analyst, source indexer, QC log reader, with Opus/Sonnet/Haiku routing | No | n/a | `test_model_routing.py` | n/a | Yes | Roles |
| `.claude/memory/` | Learning store | JSON + Markdown | 145-line mistakes file, 23-line recipes, creative knowledge export; **`production_ledger.json` and `skill_evaluations.json` are empty** | Written by `record_lesson.py`, `evaluate_skills.py` | n/a | `test_skill_evaluation_memory.py` | n/a | Read before every video | n/a |
| `tools/philosopher_motion_study.py` | Study tool | small | Motion study used in a past review | Yes | No | 5 tests | n/a | No | n/a |

### A.3 What `podcast-scout-skill` contains (the de-facto Core)

| Service | Scripts (main) | Notes |
|---|---|---|
| Research | `research_gateway.py` (Agent-Reach first, yt-dlp fallback), `vendor/youtube-agent/` | Offline-mocked tests |
| Viewer and editorial gates | `viewer_first_gate.py`, `viewer_value.py`, `validate_report.py` | The "HARD STOP" in `CLAUDE.md` |
| Plan validation | `creative_router.py` | **Despite its name it does not route.** It validates a shot plan: narrator approved and male, shots contiguous within 0.05/0.25 s, claims verified, assets with rights, paid shots cost-approved, no noncommercial code. Its 10 `FORMATS` (`3d-animation`, `cartoon-episodes`, `documentary`, …) map to no toolkit. |
| Narration and voice | `narrate.py` (1,063 lines; engines `parler`, `kokoro`, `piper`, `edge`, `voicebox`, `files`), `elevenlabs_narrate.py`, `voicestudio_narrate.py`, `provision_voicebox_cast.py`, `parler_worker.py`, `voicebox_server.sh` | Owner narrator on Voicebox is the standing rule |
| Assembly and captions | `assemble.py` (concat, narration, ducked music, burned captions, loudness −14 LUFS, landscape/vertical), `karaoke_ass.py` | Used by stick engine and `studio_loop` |
| Technical QC | `qc_video.py` (1,103 lines: metadata, duration, silence, motion score, blank frames, colour dominance, contact sheet), `lint_scenes.py`, `review_frames.py` | Fails closed on missing NumPy or decode errors |
| Backends | `animation_backends.py` + `assets/animation-backends.json` (10 entries), `lemo_backend.py`, `anatomy_backend.py`, `raea_backend.py`, `gen_media.py` (MuAPI, paid) | `validate_import()` checks a rendered picture exists inside the episode with rights provenance |
| Creative loop | `studio_loop.py` (513 lines) | Evidence-bound state machine `references → knowledge → production → critique → revision → approval`, hashes every artifact, enforces cut budget (1–5) and duration by mode (`pilot` 60–90 s, `short-film` 90–480 s, `full` ≥ 480 s). `produce()` renders Remotion TSX or imports a registered backend picture, then runs `assemble.py` and `qc_video.py`. |
| Memory | `record_lesson.py`, `evaluate_skills.py` | Ledgers exist but are empty |
| Delivery | `package_lint.py` | Final package check |

### A.4 Unmerged production line (not on `main`)

`main` has not moved since 2026-11-27. A large body of later work sits in open PRs:

| PR | State | Base | Size | Adds |
|---|---|---|---|---|
| #21 `claude/entertainment-studio` | open | `main` | 114 files, +11,603 | `entertainment-studio` skill, `animation-learning-engine`, `studio-motion`, creative studies |
| #22, #23 | merged **into #21's branch** on 2026-12-03 | #21 | — | Reliable takes, evidence, production benchmarks; proof-first integration through M3 |
| #24 `claude/m4-reference-episode` | open | #21's branch | 62 files, +3,816 | M4 reference episode "Half Landing A07" (r10), Arc Dial Lamp fix |
| #25 `feature/ricksclips-style-kit` | open | `main` | 156 files, +72,615 | The Ricks Clips Style Kit (section B) |

`entertainment-studio` (read at file level, tests run, nothing rendered here) is the most Core-like design in the whole repository:

- one `workspace.json` per episode pinning the script revision and its SHA-256, versioned assets (`<SERIES>-<KIND>-<NAME>.v<N>.json`), shots that declare exactly which asset versions they `use`, audio cues, variants, takes, selection with reviewer notes, and export;
- a **render key** per shot (`ep_build.py::render_key`): a hash of the rig, shared scene code, the shot's own scene file, its definition and its asset versions, so only changed shots re-render;
- profiles: `"profile": "entertainment-ip"` episodes carry their own series brand and are checked by `ep_check.py`; Think! keeps its educational gates;
- a runtime registry (`references/runtime-registry.md`) recording what was verified on which machine (native Windows: FFmpeg, Node 24 + Playwright 1.64.1 + Chrome, Python 3.11; a 5.2 s two-shot fixture built, reviewed and exported; a single-shot edit took 16.42 s and reused one cached clip). This is a session-written record on an unmerged branch (`claude/m4-reference-episode`, `200e276`). No rendered file from it is committed, and it was not reproduced here. **UNVERIFIED**, and not evidence of any capability on `main`.

The future architecture depends heavily on whether this line is merged, so it is treated as an input throughout, with its unmerged status stated.

---

## B. PR #25 architecture analysis (Ricks Clips Style Kit)

### B.1 What the PR changes

- Adds `.claude/skills/ricksclips-style/`: **140 kit files** listed with byte size and SHA-256 in `KIT_MANIFEST.json`, plus **4 adapter files** written for this studio (`SKILL.md`, `KIT_MANIFEST.json`, `scripts/check_kit.py`, `tests/test_ricksclips_kit.py`).
- Modifies 12 existing files additively: registers `ricksclips-style` in `animation-backends.json` as `render-import` / `bundled-optional`; adds one rule line each to `CLAUDE.md`, `README.md`, `docs/PRODUCTION_ROUTE.md`, the style-selection guide, `animation-styles/SKILL.md`, the backend reference and `NOTICE.md`; adds one CI step; adjusts `.gitattributes`, `.gitignore` and one assertion in `test_animation_backends.py`. Deletions total 3 lines.

### B.2 Internal structure

| Layer | Files | What the code does | Status |
|---|---|---|---|
| Rules and craft docs | `RULEBOOK.md` (mandatory rules and pre-delivery checklist), kit `CLAUDE.md`, `docs/01`–`08` | Style bible, script formula, triple hook, pipeline, lessons, a measured study of 19 Ricks Clips videos (~33,000 frames), a set-quality study | Documented, unusually specific (numeric targets) |
| Adapter and precedence | `SKILL.md` | States precedence: root `CLAUDE.md` > adapter > kit docs; a table of where kit and channel rules differ (narrator, branding, length, default engine, genre, process, rendering) with "channel rule wins" | Implemented as documentation; enforced only by agents reading it |
| Character system | `characters/rick.js` (233 lines, "LOCKED"), `rick_ext.js`, `sheets/roster.jpg` | Canvas 2D bean-head renderer: head, brush outline, body, limbs, ten-plus expressions, poses, props, hats; units head radius 100 | Implemented (code read; not executed here) |
| Web engine | `engine/web/main_template.js` (31 KB), `toonbase.js` (66 KB, stripped `toon.ts`), `paint.js`, `motion.js`, `roman.js`, `index.html`, `lib/three.module.js` (r160, 1.27 MB) | three.js world: materials, ink/normal-depth pass, helpers, sky, lights, **world**, cards, render targets with depth of field and grade, per-frame state; exposes `window.renderFrame(f)` and `window.ready` | Partial: see B.4 |
| Blender stage | `blender/build.py` (joins `parts/a_lib.py`–`f_drive.py` into `scene.py`), `export.mjs` + `web/` (exports `frames.json`, card images and textures from the browser story), `RENDER_BLENDER.bat`, two demo JPGs | Builds sets from primitives with toon materials and ink outline, places 2D cards, drives camera per frame, EEVEE/Cycles/Workbench | Implemented as code; never run here (no Blender) |
| Pipeline tools | `tools/new_project.py`, `build_toon.py`, `tts.py`, `tighten_voice.py`, `timing.py`, `captions.py`, `sheet.py`, `render.mjs`, `render_pc.mjs`, `RENDER.bat`, `fonts/LilitaOne.ttf` | Scaffold → ElevenLabs voice (prints cost, needs `--yes`) → silence-only tightening → faster-whisper word times (falls back to silence detection and syllable alignment) → 1–2 word ASS captions → bundle cast → cloud stills (SwiftShader) or Windows GPU frames → FFmpeg glow, captions and mix | Implemented as code; never run here |
| Measurement and QA | `tools/study/motion.py`, `pass2.py`, `stats.py`, `aud.py`, `trans.py`, `transcribe.py`, **`qa_motion.py`** | Frame-by-frame camera/local motion, dead-frame runs, composition-change events; `qa_motion.py` prints PASS/FAIL against thresholds that 75 % of the 19 studied videos meet | Implemented as code; needs `opencv-python` (`cv2`), not installed here |
| Reference library | `reference/kit-reports/` (7 look reports, ~280 KB), `reference/ricks-study/data/` (measurements, transcripts), 9 study sheets of other creators' frames, triple-hook transcript | Evidence behind the rules | Documented; third-party material (B.6) |
| Predecessor kit | `kit/` (`engine/`, `tools/`, `example/soldier/`, `vendor/toon.ts`) | The cartoon-short-kit the style kit grew from, with a worked example | Partial; 5 files are byte-identical copies of `engine/web/` and `tools/` files |
| Integrity | `KIT_MANIFEST.json`, `scripts/check_kit.py` | Every manifest file present with recorded size and SHA-256; no unknown files inside the kit; `--syntax` compiles Python and runs `node --check` on JS. Runs nothing from the kit. | **Implemented and verified here: PASS** |
| Tests and CI | `tests/test_ricksclips_kit.py` (6 tests), one step in `python-qc.yml` | Manifest coverage (140), presence and hashes, Python parses, no kit file git-ignored, backend registration, docs mention the kit | **Implemented and verified here: 6/6 pass**; CI green on 4 runs on 2026-12-13 |

### B.3 What makes it a "complete specialised toolkit"

Compared with anything else in the repository, PR #25 is the only package that has **all** of these together:

1. A precise, measured style target (numeric motion targets from 19 videos) and a gate that measures our render against it (`qa_motion.py`).
2. A full vertical pipeline in one folder: script craft → voice → timing → captions → cast → world → stills → render → finish.
3. Two render backends for the same story (three.js browser, Blender EEVEE) sharing one frame plan (`export.mjs` → `frames.json`).
4. An explicit adapter that resolves conflicts with house rules instead of silently overriding them.
5. Integrity verification of a vendored package (manifest + checker + test + CI step).
6. Provenance and licence records (`LICENSE`, `THIRD_PARTY_NOTICES.md`, adapter rules for third-party study material).

### B.4 What is implemented, partial, documented or unverified

| Capability | Classification | Evidence |
|---|---|---|
| Kit is whole and unmodified | **Implemented, verified here** | `check_kit.py --syntax` PASS, 140 files |
| JS and Python syntactically valid | **Implemented, verified here** | same run; `test_python_parses_without_running` |
| Registered with the studio | **Implemented, verified here** | `test_registered_as_render_import_backend` |
| A runnable primary engine out of the box | **Partial** | `engine/web/index.html` loads `main.js`; `main_template.js` imports `./toon.js` and `./story.js`, and **neither file exists in `engine/web/`**. A project must be scaffolded (`new_project.py`), bundled (`build_toon.py`) and a `story.js` hand-written. |
| Parametric world | **Partial** | `main_template.js` lines 90–247 (`// ---------- world ----------` to `// ---------- cards ----------`) hard-code the previous video's set (river shader, deck, a helmet prop). `new_project.py` tells the author to *replace* that section per video. The world is per-video code, not data. |
| Worked example for the primary engine | **Partial** | The only story example is `kit/example/soldier/story.js`, written for the predecessor engine (`roman.js` cast). Whether it runs unchanged on `main_template.js` is unverified. |
| Cloud stills (`tools/render.mjs`) | **Unverified** | Needs Playwright + Chromium (not installed; installing needs approval). Kit claims ~3.5 s/frame. |
| PC GPU render (`render_pc.mjs`, `RENDER.bat`) | **Unverified; Windows only** | Edge/Brave with `--use-angle=d3d11`; `RENDER.bat` runs `npm i playwright@1.49.1` on first use (an install at render time). |
| Blender route | **Unverified** | No Blender here; `export.mjs` needs Playwright and a Windows browser path. |
| Voice (`tts.py`) | **Implemented as code; unverified** | ElevenLabs, paid, cost-first with `--yes`. Conflicts with the channel narrator rule (adapter resolves: channel rule wins). |
| Word timing (`timing.py`) | **Implemented as code; unverified** | faster-whisper or openai-whisper if importable, else silence segmentation + syllable alignment. |
| Motion gate (`qa_motion.py`) | **Implemented as code; unverified** | Needs `cv2`, `numpy`, FFmpeg. Thresholds come from Ricks Clips; they measure resemblance to *that* channel's pacing. |
| Rendered output | **Not demonstrated in this repo** | Only author-supplied stills exist: `blender/demo_street.jpg`, `blender/demo_study.jpg`, `kit/example/soldier/stills.jpg`, `characters/sheets/roster.jpg`. No AniStudio-made frame or video. |
| CI proves the pipeline | **No** | The PR's CI step runs only integrity/syntax/wiring checks. The three CI artifacts on the PR branch (`original-motion-proof`, `painted-character-technical-proof`, `internal-stick-performance-rebuild`) come from **existing** toolkits, not from the kit. |
| Integration with `studio_loop` | **Partial, with a contract mismatch** | Registered as `render-import`, so `studio_loop.produce()` would import a kit MP4 as `picture.mp4` and then run `assemble.py`, which burns captions and lays the narration again. But the kit's `RENDER.bat` already burns captions, adds glow and mixes sound into its MP4. Importing its finished file would double the captions. A picture-only export path does not exist yet. |

### B.5 Strengths

- Measured targets and a measuring gate, instead of adjectives.
- Story-to-frame traceability through word timings (`BEATS`) driving acting.
- Two interchangeable render back ends behind one frame plan.
- Conflict table between imported rules and house rules.
- Byte-level integrity of vendored code, checked in CI.
- Honest cost handling in `tts.py` (prints cost, needs `--yes`).

### B.6 Limitations and risks

1. **No runnable default.** Every video starts by editing the previous video's world code.
2. **Platform split.** The production render path is Windows-only (Edge/Brave via D3D11); cloud renders are stills only by design.
3. **Dependency drift.** `RENDER.bat` pins `playwright@1.49.1`; `motion/package.json` uses `^1.64.1`; the entertainment-studio runtime registry verified 1.64.1. Two Playwright versions in one studio.
4. **Duplication inside the kit.** `engine/web/main_template.js`, `motion.js`, `paint.js`, `roman.js` duplicate `kit/engine/*`; `tools/render.mjs`, `timing.py`, `sheet.py` duplicate `kit/tools/*`; `motion.js` appears three times. Harmless while vendored byte-for-byte, but a maintenance trap if anyone edits one copy.
5. **Third-party study material committed.** About 22 MB in 50 JPEG frame and contact sheets under `reference/ricks-study/` (19 MB on disk including its `data/` folder) and `reference/celyxi/` (2.9 MB), plus transcripts and script text (`reference/ricks-study/data/scripts.txt`, `trans.json`, `reference/triple_hook_transcript.txt`) and `characters/sheets/faces_vs_ricks.jpg`. (Revision 1 said "about 9 MB"; that figure was wrong.) The kit's MIT licence covers the kit author's own code and text; it does not, on the evidence in the repo, cover frames and transcripts of other creators' videos, and no permission from those creators is recorded. The owner chose on 2026-12-13 to keep this material for craft study, and the adapter forbids using it in any video, thumbnail or description. That is a use restriction, not a permission. Its rights status is **unresolved**; section I.3 sets out how to treat it.
6. **Style lock to another creator's look.** The character renderer is described as "matched to Ricks Clips frames". The adapter forbids copying characters, props, shots or scripts, but the *look* itself is the product. For original entertainment IP, the studio should treat this as a learning reference and derive its own house look before building recurring IP on it.
7. **Genre mismatch.** The kit says "never an explainer"; Think! is an explainer channel. The adapter keeps story craft inside explainers.

---

## C. Comparative analysis

### C.1 Capability matrix

Legend: ● implemented and evidenced · ◐ partial or unverified · ○ absent · — not applicable

| Capability | PR #25 kit | think-stick-engine | painted-character-motion | motion (shared) | collage-director | entertainment-studio (unmerged) | Core (podcast-scout) |
|---|---|---|---|---|---|---|---|
| Measured style targets + gate | ● docs; ◐ gate unverified | ◐ motion-score estimator calibrated on one episode | ○ | ○ | ○ | ● `ref_motion.py`, `quality_gates.py` | ◐ `qc_video.py` fast-motion % |
| Character system | ● canvas bean-heads, locked | ● stick rig, 10 faces, female variants | ● painted SVG poses | ○ | ○ (generated) | ● versioned asset files + shared stick rig | ○ |
| Environment / world | ● three.js + Blender (per-video code) | ● 6 canvas backgrounds | ◐ parallax layers | ○ | ○ (generated) | ◐ per-episode `_common.js` | ○ |
| 3D | ● | ○ | ○ | ◐ Remotion/Three via contract | ○ | ○ | ○ |
| Camera system | ● continuous flight, DOF | ◐ per-scene | ◐ | ○ | ○ | ◐ shot framing | ○ |
| Word-level timing | ● Whisper/fallback | ● measured timings + stressed beats | ● from timings | ○ | ● ASR beats | ● visemes | ● `narrate.py` timings |
| Narration / voice | ◐ ElevenLabs (conflicts with house rule) | ● owner narrator + ElevenLabs characters | uses Core | ○ | ◐ own TTS (conflicting narrator rule) | ◐ scratch Flite; Voicebox unavailable on test host | ● 6 engines |
| Captions | ● 1–2 word ASS | uses Core | uses Core | ○ | ● overlays | uses Core | ● `assemble.py`, `karaoke_ass.py` |
| SFX / music | ◐ manual cue table | ● CC0 bank + cue rotation | ○ | ◐ page audio | ◐ | ● foley cues with sync check | ● `fetch_sfx.py`, ducking |
| Renderer | own (Playwright) | shared `motion/render.mjs` | shared | **is the renderer** | remote API | shared | Remotion in `studio_loop` |
| Parallel / incremental render | ◐ RESUME frames | ● 6 chunks + patch splice | ○ | ● `--workers` | ○ | ● per-shot render-key cache | ○ |
| Pre-render frame check | ● mid-shot stills rule | ● `precheck.sh` contact sheets (owner rule) | ● stills | ● `--stills`, `--sheet` | ○ | ● `--precheck` | ● `review_frames.py` |
| Technical QC | ◐ `finish.sh` freeze/black detect (predecessor) | ● `qc_video.py` (but `\|\| true`, see D) | ● CI decode check | ● CI | ○ | ● `ep_check.py` + `qc_video.py` | ● |
| Integrity manifest | ● | ○ | ○ | ○ | ○ | ◐ hashes per workspace | ◐ `studio_loop` hashes artifacts |
| Tests | ◐ integrity only | ◐ 2 helper tests | ● 19 | ● 19 | ◐ provider tests elsewhere | ● 105 | ● 314 |
| CI render proof | ○ | ○ (the CI stick proof is `motion`'s) | ◐ draft size only | ● | ○ | ○ in CI; ◐ claimed on a Windows host (unmerged, UNVERIFIED) | — |
| Real episode output | ○ | ◐ claimed in a session note, UNVERIFIED | ◐ silent draft-size pilot (CI artifact) | ● short proofs (CI artifacts) | ○ | ◐ A07 reference episode claimed on unmerged branch, UNVERIFIED | — |
| Registered as backend | ● | ○ | ● | ● (`remotion`) | ○ | ○ | — |
| Licence / provenance | ● MIT + notices + manifest | ● CC0 credits | ● original | ● NOTICE | ◐ upstream MIT noted | ● attribution file | ● NOTICE |

### C.2 What PR #25 does better

1. Packages a style as a **complete, measurable unit**: targets, gate, tools, examples and rules in one place.
2. **Integrity of vendored code** (no other vendored skill has a hash manifest: `claude-youtube`, `stickman-video-director`, `huashu-art-motion`, `motion-design`, `humanizer`, `marketing-growth` all rely on a NOTICE or nothing).
3. **Explicit rule precedence and conflict table.** Other vendored skills say "the adapter overrides upstream" but none lists the conflicts.
4. **Real 3D world with inked look**, which no existing toolkit has.
5. **Shared frame plan feeding two renderers** (browser and Blender).

### C.3 Where existing systems are ahead of PR #25

1. **Output evidence.** `motion` and painted produce CI artifacts on `main` (painted at draft size only). think-stick-engine has a long-form render *claimed* in a session note, and entertainment-studio has a reference episode *claimed* on an unmerged branch; neither is verified here. PR #25 has produced nothing in this studio yet, so even the weaker existing evidence is ahead of it.
2. **Incremental rendering.** think-stick's `patch.sh` (re-render changed shots, splice: ~15 min vs ~75 min) and entertainment-studio's per-shot render-key cache are far more advanced than the kit's frame-level `RESUME`.
3. **Episode data model.** entertainment-studio's `workspace.json` (pinned script hash, versioned assets, shots → asset versions, takes, selection, export) is the right model for recurring characters and series. The kit has a folder convention only.
4. **Voice and narration.** Core's `narrate.py` with the owner narrator, ASR checks and retakes is the house standard; the kit's ElevenLabs path is paid and off-policy.
5. **Shared renderer contract.** `motion/render.mjs` (`window.MOTION` + `seek(t)`, workers, stills, sheets, alpha, motion blur) is more general than the kit's two near-copy scripts.
6. **Evidence-bound review.** `studio_loop.py` hashes every reference, render and critique and refuses re-registering the same cut; the kit's checklist is manual.
7. **Platform.** Existing toolkits render on Linux CI and on Windows (entertainment-studio verified); the kit's production render is Windows-only.

### C.4 Equivalents, overlaps and what should be shared

| Function | Where it exists today | Recommendation |
|---|---|---|
| HTML/Canvas page → frames → MP4 | `motion/scripts/render.mjs`; kit `tools/render.mjs`, `render_pc.mjs`, `kit/tools/render.mjs` | **Share** `motion/render.mjs`. The kit's page exposes `renderFrame(f)` not `seek(t)`; a 10-line shim page can satisfy the contract without editing kit files. Keep the kit's scripts untouched (vendored). |
| Word timing | Core `narrate.py` timings; kit `timing.py` (Whisper); collage `asr_beats.py`; entertainment `visemes.py` | **Share** one timing artifact format (`timings.json` with segments and words). Toolkits consume it; they do not each run ASR. |
| Captions | Core `assemble.py`/`karaoke_ass.py`; kit `captions.py`; collage `text_overlay.py` | **Core owns burned captions.** A toolkit may offer a caption *style* (font, size, words per card) as data. |
| Mix and loudness | Core `assemble.py`; stick `music_cc0.py` + `sfx.py`; kit `RENDER.bat` FFmpeg; collage `audio.py` | **Core owns the final mix.** Toolkits may emit `cues.json` (time, sound id, level). |
| Contact sheets / stills | `motion/render.mjs --sheet`; stick `precheck.sh`; kit `sheet.py`; `review_frames.py` | **Share** Core inspection; keep toolkit-specific prechecks as `inspect` operations. |
| Motion measurement | Core `qc_video.py` (fast-motion %); stick `tools/est.mjs`; kit `qa_motion.py`; entertainment `ref_motion.py`, `film_measure.py` | **Share** one measurement library with **per-style target profiles** (Ricks targets become one profile; Think! stick targets another). Proposed, not built. |
| Character drawing | stick `stick.html` + `faces.js`; kit `rick.js`; painted `engine.js`; entertainment rig | **Keep independent.** These are genuinely different art styles. Share only the *registry* (identity, versions, turnaround/design sheet, licence), not the drawing code. |

### C.5 Which systems should remain independent

- **think-stick-engine**: the owner's default, and the only engine with a long-form render claimed in the studio's notes (UNVERIFIED, F.6). Wrap it; do not restructure it.
- **ricksclips-style**: vendored byte-for-byte; edits would break its integrity check. Wrap it from outside.
- **painted-character-motion** and **collage-director**: distinct looks with distinct runtimes (local SVG vs paid remote generation).
- **Reference skills** (`animation-styles`, `huashu-art-motion`, `stickman-video-director`, `motion-design`): stay reference-only; they need a manifest entry, not an engine.

---

## D. Architecture gap analysis

| # | Gap | Evidence | Impact |
|---|---|---|---|
| D1 | **No single toolkit registry.** `animation-backends.json` lists 9 external tools + painted (+ ricksclips in PR #25), but not `think-stick-engine` (the default), `motion`, `collage-director` or `entertainment-studio`. | `assets/animation-backends.json`; `grep think-stick-engine` finds no registry entry | Core cannot discover what the studio can actually render |
| D2 | **"Router" does not route.** `creative_router.py` validates plans against 10 abstract formats that map to no toolkit. | `creative_router.py::FORMATS`, `validate_plan` | Shot plans cannot name the engine that renders them |
| D3 | **No common toolkit output contract.** think-stick builds a finished video itself; the kit outputs a finished MP4 with captions and mix; painted outputs picture; `studio_loop.produce()` expects picture-only. | `think-stick-engine/tools/build.sh`; kit `RENDER.bat`; `studio_loop.py::produce` | Double captions or bypassed QC when composing toolkits |
| D4 | **Three orchestration paths.** `studio_loop.produce()` (Remotion/import), stick `build.sh` (direct script calls), `ep_build.py` (unmerged). | files above | Rules and gates applied inconsistently |
| D5 | **QC failure does not stop the stick build.** The last line of `build.sh` ends `qc_video.py ... \|\| true`. | `think-stick-engine/tools/build.sh` | A failing video can be reported as built; review relies on humans reading `qc.json` |
| D6 | **No shared character / IP registry.** Characters live inside engine code (`drawBeard` in `stick.html`, casts in `rick.js`, painted poses). Only the unmerged entertainment-studio has versioned asset files. | files above | Recurring characters across episodes and styles are not possible |
| D7 | **No maturity or proof records.** `production_ledger.json` and `skill_evaluations.json` are empty; proof videos exist only as CI artifacts (which expire) and session notes (unverified claims). | `.claude/memory/*.json`; Actions artifacts | "Production ready" cannot be checked |
| D8 | **Integrity checks exist for one package only.** | only PR #25 has a manifest | Vendored skills can drift silently |
| D9 | **Profiles are implicit.** Think! rules (8 min, owner narrator, logo, viewer-first gate) are global in `CLAUDE.md`. The entertainment-IP profile exists only on the unmerged branch. | `CLAUDE.md`; entertainment-studio `SKILL.md` | The stated vision (original IP, branded entertainment, Shorts) cannot be served without bending Think! rules |
| D10 | **Runtime matrix not recorded per toolkit.** Only entertainment-studio records which runtime was verified where. | `references/runtime-registry.md` (unmerged) | Agents rediscover missing Playwright/Voicebox on every run (see `docs/PRODUCTION_ROUTE.md` "Current runtime blockers") |
| D11 | **Dependency setup is scattered.** `setup_studio.sh` (pip: kokoro, piper, edge-tts, faster-whisper, yt-dlp; apt), `motion/scripts/setup.sh`, `rea-video/setup.sh`, kit `RENDER.bat` (npm at render time), think-stick `~/.cache/studio-venv`. Two Playwright versions. | files above | Non-reproducible environments |
| D12 | **Conflicting standing rules.** `collage-director/SKILL.md` says narration is Kokoro `am_michael`; `CLAUDE.md` says always the owner narrator on Voicebox. | both files | Agents can pick the wrong voice |
| D13 | **`main` is behind the real studio.** The newest architecture (workspace manifests, render keys, learning engine) is on PR #21/#24, unmerged for 10 days. | PR list | Any new standard built on `main` alone would duplicate or conflict with it |

---

## E. Proposed master architecture

### E.1 Principles

1. **Wrap, don't rewrite.** Working engines stay where they are. A toolkit joins the studio by adding a manifest and, where needed, a thin adapter script. No file moves.
2. **One Core, a few shared services, many toolkits.** No microservices. Core is Python scripts and JSON files in this repository, run by the host AI and CI.
3. **Toolkits make pictures; Core makes films.** A renderable toolkit delivers a picture-only clip (plus optional cue data). Narration, captions, final mix, QC, review, approval and delivery belong to Core.
4. **Evidence or it did not happen.** Maturity is earned by hashed artifacts recorded in a ledger, never by docs or syntax checks.
5. **Profiles, not forks.** Think! education and Entertainment IP are profiles of one Core with different gates and brands.

### E.2 Diagram

```mermaid
flowchart TB
  subgraph CORE["AniStudio Core (evolves from podcast-scout-skill + entertainment-studio)"]
    WS["Episode workspace<br/>workspace.json: profile, pinned script hash,<br/>shots, asset versions, takes, approvals"]
    REG["Toolkit registry<br/>reads every toolkit.json"]
    PLAN["Plan validation and routing<br/>(creative_router.py grows a toolkit field)"]
    LOOP["Creative loop + approvals<br/>(studio_loop.py)"]
    GATES["Gates<br/>viewer_first_gate, lint_scenes,<br/>qc_video, package_lint"]
    LEDGER["Ledgers<br/>production, toolkit proofs, lessons"]
  end

  subgraph SHARED["Shared services (used by Core and toolkits)"]
    VOICE["Voice + timing<br/>narrate.py, dialogue adapters → timings.json"]
    RENDER["Page renderer<br/>motion/render.mjs (render contract)"]
    ASSY["Assembly + captions + mix<br/>assemble.py, karaoke_ass.py"]
    INSPECT["Inspection + measurement<br/>review_frames, contact sheets,<br/>motion metrics with per-style target profiles"]
    ASSETS["Character / asset registry<br/>versioned IDs, design sheets, licences"]
  end

  subgraph TK["Toolkits (self-contained, each with toolkit.json)"]
    STICK["think-stick-engine<br/>renderable · default"]
    PAINT["painted-character-motion<br/>renderable"]
    RICKS["ricksclips-style (vendored)<br/>renderable · opt-in"]
    ENT["entertainment-studio rig<br/>renderable (if PR #21 merges)"]
    COLL["collage-director<br/>external provider · paid"]
    EXT["anatomy, raea, synfig, natron, …<br/>external providers"]
    REF["animation-styles, huashu, stickman,<br/>motion-design<br/>reference only"]
  end

  WS --> PLAN --> REG
  REG -- "doctor / validate" --> TK
  PLAN -- "render(shot spec, timings)" --> STICK & PAINT & RICKS & ENT
  PLAN -- "import(picture + provenance)" --> COLL & EXT
  STICK & PAINT & RICKS & ENT -- "picture.mp4 + render_report.json" --> ASSY
  COLL & EXT -- "picture + provenance" --> ASSY
  VOICE --> ASSY
  STICK & PAINT & ENT --> RENDER
  ASSY --> GATES --> LOOP --> LEDGER
  INSPECT --> LOOP
  ASSETS --> STICK & PAINT & RICKS & ENT
  REF -. "guides choices" .-> PLAN
```

Plain-text version:

```
            ┌───────────────────────── AniStudio Core ─────────────────────────┐
 owner ───▶ │ workspace.json → plan validation/routing → creative loop → gates │ ──▶ ledger → delivery package
            └──────┬─────────────────────────┬────────────────────────▲────────┘
                   │ discover/validate        │ render or import       │ picture + report
                   ▼                          ▼                        │
            toolkit registry      renderable toolkits ── page renderer ┘
            (toolkit.json)        external providers (import only)
                                  reference skills (guide only)
       shared services: voice+timing · assembly/captions/mix · inspection/measurement · asset registry
```

### E.3 Responsibilities

**Core** (thin, owns the film):

| Responsibility | Today | Proposed |
|---|---|---|
| Project and episode management | `studio-output/<slug>/` folders; `workflow.json` from `studio_loop` | One `workspace.json` per episode, adopting entertainment-studio's schema, with a `profile` field (`think-education`, `entertainment-ip`, later `branded`) |
| Creative direction | Agents + docs + `animation-styles` | Unchanged; agents record the chosen toolkit per shot |
| Toolkit discovery and routing | `animation-backends.json` (partial) | Registry built from `toolkit.json` files; `creative_router.py` gains an optional `toolkit` field per shot and checks it against the registry and the toolkit's declared capabilities |
| Scene and shot management | Per engine (`shots.js`, `story.js`, storyboard JSON) | Shot list in `workspace.json` with `toolkit`, time range, asset versions; engine-specific shot data stays in the toolkit's own format |
| Rendering orchestration | `build.sh`, `studio_loop.produce()`, `ep_build.py` | One orchestration path that calls the toolkit's `render` operation per shot and caches by render key (from `ep_build.py`) |
| Audio, narration, timing, captions, editing, compositing | `narrate.py`, `assemble.py` | Unchanged; becomes the only path for final narration, captions and mix |
| Quality control | `qc_video.py`, `lint_scenes.py`, `review_frames.py` | Unchanged, plus per-toolkit QA as a declared `inspect` operation and per-style motion target profiles |
| Independent creative review | `studio_loop.py critic`, reality-checker agent, `rea-video` | Unchanged |
| Approvals and production history | `studio_loop approve`; empty ledgers | Ledger entry required for every delivered video and every toolkit proof |
| Final delivery | `package_lint.py`, `claude-youtube` | Unchanged; profile decides branding |

**Shared services** (libraries and scripts several toolkits call): page renderer, voice and timing, assembly/captions/mix, inspection and measurement, character/asset registry. They stay where they live today; the registry gives them stable names.

**Toolkits** (own their look): drawing code, rigs, sets, style rules, style-specific QA, examples, their own dependencies, and an adapter that satisfies the Toolkit Standard.

### E.4 Integration contracts

**Render request** (Core → renderable toolkit), proposed `render_request.json`:

```json
{
  "schema_version": 1,
  "episode": "studio-output/<slug>",
  "shot_id": "s07",
  "time_range_s": [42.10, 47.85],
  "format": {"width": 1080, "height": 1920, "fps": 30},
  "timings": "mix/timings.json",
  "assets": [{"id": "TH-CHAR-PHILOSOPHER", "version": 3}],
  "toolkit_input": "shots/s07.story.js",
  "out_dir": "takes/clips/s07-<render_key>/"
}
```

**Render result** (toolkit → Core), proposed `render_report.json`. The report is **untrusted input**: it is the toolkit's claim about what it did, and Core verifies every field it relies on independently (E.5). The `qa` block below records what the toolkit says it ran; it never counts as a pass by itself.

```json
{
  "schema_version": 1,
  "toolkit": {"id": "ricksclips-style", "version": "kit-2026-12-13", "manifest_sha256": "…"},
  "shot_id": "s07",
  "picture": {"path": "picture.mp4", "sha256": "…", "frames": 173, "fps": 30, "width": 1080, "height": 1920,
              "audio": false, "captions_burned": false},
  "cues": "cues.json",
  "inspect": {"stills": ["still_mid.png"], "contact_sheet": "sheet.png"},
  "qa": [{"tool": "qa_motion.py", "profile": "ricksclips", "status": "PASS", "report": "qa_motion.txt"}],
  "runtime": {"host": "owner-windows-pc", "browser": "msedge", "node": "…", "duration_s": 184.2},
  "command": ["…exact argv…"]
}
```

Rules: the picture carries **no burned captions and no final audio**; any toolkit-specific look (for example the kit's face glow) is part of the picture; sound ideas go to `cues.json`; Core verifies the result as E.5 sets out before anything is assembled.

**Import** (external providers): unchanged from `animation_backends.validate_import()` (picture inside the episode, `rights_verified`, `creator`, `source`, `license`, `export_method`), plus the same `render_report.json` with `runtime.host` describing where it was made.

### E.5 Independent verification of render reports (proposed)

A toolkit cannot certify its own success. Writing `"status": "PASS"` changes nothing: Core accepts a clip only after its own checks below, and rejects the clip, with the reason recorded, on any missing, inconsistent or unverifiable field. All checks are read-only and offline.

| # | What Core checks | How (proposed) | Reject when |
|---|---|---|---|
| V1 | Report is well formed | Parse with a schema that has `additionalProperties: false`, required fields, and size limits; `schema_version` known | Parse error, unknown field, missing field, wrong type |
| V2 | Every referenced file exists and is inside the episode workspace | Resolve each path with `os.path.realpath`; require it to stay under the request's `out_dir`; refuse absolute paths, `..` segments and symlinks (`os.lstat`) | Missing file, path outside `out_dir`, symlink, device or FIFO |
| V3 | Hashes match | Core computes SHA-256 of `picture.mp4`, every still, the contact sheet, `cues.json` and every QA report itself | Any hash in the report differs from Core's |
| V4 | Real video properties | `ffprobe -v error -show_streams -show_format -of json`; full decode with `ffmpeg -v error -i picture.mp4 -f null -` (the same method the existing CI jobs use) | Decode error; width, height, frame rate, frame count or duration differ from the **request** (duration tolerance one frame; frame count exact where the container reports it, otherwise counted with `-count_frames`) |
| V5 | Report agrees with reality | Compare the report's own `width`, `height`, `fps`, `frames`, `audio` with V4 | Any disagreement, even if the real file matches the request (a wrong report is a broken toolkit) |
| V6 | No audio when picture-only | ffprobe stream list | Any audio stream when the contract says picture-only |
| V7 | No captions where verifiable | No subtitle stream (ffprobe). Burned-in text cannot be proven absent from pixels; Core records `captions_burned` as **toolkit-declared, not verified**, and the human frame review stays the check | A subtitle stream is present |
| V8 | Stills and contact sheet are real and from this clip | Decode each image (`ffprobe`); check dimensions match the clip; where the report names a timestamp, Core extracts its own frame at that time and stores it beside the toolkit's | Missing or undecodable image; dimensions differ |
| V9 | Provenance | The runner (F.7), not the toolkit, writes the command, toolkit id and manifest hash, start and end time, exit code and host into a separate `run_record.json`; Core compares the report's `toolkit`, `command` and `runtime` with it | Report names another toolkit, manifest hash or command than the run record |
| V10 | QA results | Each QA entry must point to a report file inside `out_dir` with a matching hash. Where Core owns the QA tool (for example `qc_video.py`, or `qa_motion.py` once approved), Core **reruns it itself** and uses its own result | QA file missing; Core's rerun disagrees; the toolkit claims a QA tool that the manifest does not declare |
| V11 | Freshness | `out_dir` contains the render key (E.4); the run record's start time is after the request was written | Stale or reused output passed off as new |

Only a clip that passes V1–V11 enters assembly or the proof ledger. A failed check is recorded in the ledger as a failed attempt, not deleted.

---

## F. Universal Toolkit Standard (proposed)

### F.1 Toolkit kinds

| Kind | Meaning | Required operations |
|---|---|---|
| `renderable` | Makes original pictures locally from a shot spec | `doctor`, `validate`, `prepare`, `render`, `inspect`, `report` (`validate` means the static stage by default, F.4a) |
| `external-provider` | Pictures made by a separately installed app or paid cloud service | `doctor`, `validate`, `import`, `report`; `render` only if the provider has a local CLI |
| `service` | Shared capability used by Core or toolkits (renderer, voice, assembly, measurement) | `doctor`, `validate`, plus its own commands |
| `reference` | Rules, catalogues, research; no runtime | `validate` only, static stage (integrity and links); nothing to execute |

### F.2 Standard layout

Applies to new toolkits. Existing toolkits keep their current layout and **map** it in their manifest; nothing is moved.

```
<toolkit>/
  toolkit.json          manifest (F.3) — required for every kind
  SKILL.md              instructions for agents; precedence statement; owner rules with dates
  ARCHITECTURE.md       production workflow and how the parts connect (renderable/service)
  engine/               actual rendering code (renderable)
  scripts/              executable tools, including the adapter for the operations
  assets/               original assets and templates, with CREDITS/licence per file group
  reference/            research, measurements, studies (documented as such)
  examples/             at least one small original example that renders end to end
  tests/                automated tests (unit + integrity + wiring)
  proofs/               small committed proof stills and proof records (not full videos)
  LICENSE, NOTICE       licence and third-party notices
  MANIFEST.json         file hashes (required for vendored code; optional for our own)
```

### F.3 `toolkit.json` schema (draft)

```json
{
  "schema_version": 1,
  "id": "think-stick-engine",
  "kind": "renderable",
  "version": "2026-11-27",
  "summary": "Think! canvas stick animation with faces, gestures on stressed words, CC0 sound",
  "owner_rules": ["Characters speak their own lines (2026-11-21)", "No zoom pulsing (2026-11-22)"],
  "profiles": ["think-education", "entertainment-ip"],
  "capabilities": {"formats": ["16:9", "9:16"], "fps": [30], "characters": "stick", "3d": false,
                   "max_tested_duration_s": 840, "incremental": "patch-ranges"},
  "license": {"code": "original", "assets": "assets/CREDITS.md"},
  "vendored": null,
  "trust": "first-party",
  "dependencies": [
    {"name": "node", "kind": "runtime", "need": "required", "version": ">=22",
     "used_by": ["render", "inspect"], "install": "owner"},
    {"name": "ffmpeg", "kind": "system", "need": "required", "used_by": ["render", "report"], "install": "owner"},
    {"name": "playwright", "kind": "npm", "need": "required", "version": "^1.64.1",
     "used_by": ["render", "inspect"], "install": "owner-approval",
     "browser_download": true, "note": "needs a Chromium download the first time; never fetched by doctor or render"},
    {"name": "elevenlabs", "kind": "paid-api", "need": "optional", "used_by": ["character voices, outside this toolkit's render"],
     "network": true, "cost": "per character", "credential": "ELEVENLABS_API_KEY", "use": "owner-approval-per-run"}
  ],
  "operations": {
    "doctor":   {"interpreter": "python3", "entry": "scripts/toolkit_adapter.py", "args": ["doctor"],
                 "effects": ["read-only"], "timeout_s": 60},
    "validate": {"static": "core",
                 "executed": {"interpreter": "python3", "entry": "scripts/toolkit_adapter.py", "args": ["test"],
                              "effects": ["read-only"], "network": "none", "timeout_s": 300}},
    "prepare":  {"interpreter": "bash", "entry": "new_episode.sh", "args": ["{slug}"],
                 "effects": ["writes-workspace"], "timeout_s": 120},
    "render":   {"interpreter": "python3", "entry": "scripts/toolkit_adapter.py", "args": ["render", "{request}"],
                 "effects": ["writes-workspace", "spawns-browser"], "timeout_s": 7200},
    "inspect":  {"interpreter": "bash", "entry": "tools/precheck.sh", "args": [],
                 "effects": ["writes-workspace", "spawns-browser"], "timeout_s": 1800},
    "report":   {"interpreter": "python3", "entry": "scripts/toolkit_adapter.py", "args": ["report", "{out_dir}"],
                 "effects": ["writes-workspace"], "timeout_s": 120}
  },
  "outputs": {"picture_only": true, "cues": "cues.json"},
  "qa_profiles": ["think-stick"]
}
```

In `validate`, `"static": "core"` is fixed: the static stage is always performed by Core's own validator and never by a toolkit script (F.4a). The `executed` block only *declares* what the executed stage would run; declaring it grants nothing, because whether it may run is decided by the owner's trust decision and the environment (F.7, F.7a), never by the manifest. A manifest has no field that can set its trust level or permit its own execution, and the validator rejects any such field.

Two deliberate omissions: the manifest does **not** declare its own maturity (Core computes it from the proof ledger, F.5), and it does **not** say whether a dependency is installed (that is a fact about a host, which only `doctor` reports, F.3a). The example above is illustrative; the entrypoint `scripts/toolkit_adapter.py` does not exist today.

### F.3a Dependency and approval model (proposed)

Revision 1 used a single `approval_required` flag and marked Node and FFmpeg as needing no approval. That mixed up two different questions: *is it present on this host?* and *may anything be installed, downloaded, paid for or signed in to?* They are now separate.

**What the manifest declares** (static, the same on every host):

| Field | Values | Meaning |
|---|---|---|
| `kind` | `runtime`, `system`, `python`, `npm`, `browser`, `app`, `paid-api`, `service` | What sort of thing it is |
| `need` | `required`, `optional` | `required`: the listed operations cannot run without it. `optional`: a feature degrades (for example `timing.py` falls back to silence detection without Whisper) |
| `used_by` | operation names | Which operations need it, so `doctor` can say which operations are blocked |
| `install` | `owner` (the owner installs it themselves), `owner-approval` (Claude may install it only after the owner's explicit yes for that install) | **Nothing is ever auto-installed.** There is no "may install freely" value |
| `browser_download` | `true` / `false` | Installing it also downloads a browser (Playwright). Counts as an install |
| `network`, `cost`, `credential` | flags and names | Using it reaches the network, can spend money, or needs a key or sign-in. The manifest names the environment variable; it never holds the value |
| `use` | `free`, `owner-approval-per-run` | `owner-approval-per-run` for anything paid, networked to a third party, or signed in: the owner approves each run, as `tts.py --yes` and the existing paid gates already require |

**What `doctor` reports** (dynamic, per host, read-only), one row per dependency:

| State | Meaning |
|---|---|
| `present` | Found, version satisfies the range |
| `present-wrong-version` | Found, but outside the declared range (for example Playwright 1.49.1 from the kit's `RENDER.bat` vs `^1.64.1`) |
| `missing-required` | Not found; the operations in `used_by` are blocked |
| `missing-optional` | Not found; a named feature degrades |
| `not-checked` | Checking would need the network, a sign-in or running paid code, so `doctor` does not check (for example whether an API key is valid) |

`doctor` reports the **name** of a credential variable and whether it is set; it never prints, logs or tests the value.

**Hard rules.** No operation, including `doctor`, `validate`, `prepare`, `render` and `inspect`, may install or upgrade a package, download a browser or model, call a paid API, sign in, or use a credential unless the owner has approved that specific action. Scripts that do any of these as a side effect (kit `tools/RENDER.bat` runs `npm i playwright@1.49.1`; `kit/tools/setup.sh` downloads three.js and `toon.ts`; `setup_studio.sh` pip-installs packages) are never called by an operation; an adapter that needs their effect calls only the post-install step, or stops and reports `missing-required`. CI is a separate case: the existing workflows install Playwright and Chromium on GitHub's throwaway runners, which touches none of the owner's machines or accounts; that stays allowed and is listed per job, not per toolkit.

### F.4 Operations

| Operation | Contract | Must never |
|---|---|---|
| `doctor` | Read-only environment check: which declared dependencies are present and at what version, whether a GPU and browser are found, which credential variables are set (names only). Reports the F.3a states. Exit 0 = ready, 2 = optional missing, 1 = required missing. Writes only its own report to the runner's log directory. Core performs these checks itself from the manifest's dependency list (for example `node --version`); a toolkit's own doctor script, if declared, is toolkit code and runs only where F.7 permits execution. | Install, upgrade, download, reach the network, call a paid API, sign in, read or print a credential value, start a render |
| `validate` | Default: the **static** stage (F.4a), performed by Core and safe for any toolkit, including untrusted ones. With an explicit `--execute`: the **executed** stage, which runs the toolkit's declared tests and checks, only when F.7 and F.7a allow. The result always names the stage that ran. | In the static stage: execute anything the toolkit provides. In either stage: install, download, use the network or a credential without approval, or present a static pass as proof that execution is safe |
| `prepare` | Scaffold the toolkit's per-shot or per-episode working files from a render request. Idempotent. | Overwrite existing work |
| `render` | Produce `picture.mp4` for the request's range, plus `render_report.json`. Deterministic for identical inputs where the engine allows. | Burn captions, mix final audio, publish |
| `inspect` | Stills, contact sheets, and the toolkit's own QA (for example `qa_motion.py` with its profile). | Claim artistic approval |
| `report` | Write `render_report.json`, hashing every output. The report is a claim; Core verifies it (E.5). | Invent fields not measured; mark its own output as passed |
| `import` (providers) | Validate an externally made picture and its provenance. | Accept a file without rights provenance |

Core implements these once as a small runner (`toolkit_run.py <id> <operation> [args]`, proposed, not built) that reads `toolkit.json`, runs the operation and records the result. Because a manifest names programs to run, the runner is a security boundary; F.7 sets out its trust model and safeguards, and F.7a its network rules. Every operation except static `validate` and Core's own `doctor` probes executes toolkit code, so `prepare`, `render`, `inspect`, `report`, `import` adapters and executed `validate` are all subject to the same trust decision. Most toolkits need only a short adapter script; existing entrypoints (`new_episode.sh`, `precheck.sh`, `check_kit.py`) are reused as-is where F.7 allows.

### F.4a Validation stages (proposed, not built)

`validate` has two stages. They are never merged into one result.

| | A. Static validation | B. Executed validation |
|---|---|---|
| How it is asked for | `validate` (the default) | `validate --execute` (an explicit, separate mode of the same operation) |
| Who runs it | Core's own validator (`toolkit_validate.py`, proposed in G1), reading the toolkit's files as data | The toolkit's own code, started by the runner |
| What it covers | Manifest and schema; file and directory structure; path and symlink inspection; dependency declarations; command declarations, inspected without running them (interpreter on the allowlist, entry inside the root, no shell strings); licence, rights and provenance records (I.3); file hashes against the integrity manifest **pinned in the owner's allowlist** (computed by Core, not by the toolkit's own checker); static source inspection (for example Python `ast` parsing and listing imports that reach the network or spawn processes) | Unit tests; integration tests; runtime checks; toolkit-provided scripts (for example `check_kit.py --syntax`, which runs `node --check`); renderer execution |
| Executes toolkit code | **Never** | Yes |
| Allowed for | Every toolkit and every trust level | Only after an explicit owner trust decision (F.7) **and** in an approved execution environment (F.7a). For an `untrusted` toolkit that means an isolated environment with enforced network isolation, never the normal host |
| What a pass means | The toolkit is well formed and declares itself consistently. **It says nothing about whether running it is safe**, and is never reported as such | The declared tests passed in the named environment. It is not a security review either |

Rules:

1. Plain `validate` is always the static stage. Nothing can change that default: not a manifest field, an environment variable or a toolkit script.
2. A manifest cannot grant itself permission to execute, and a toolkit cannot raise its own trust level. Trust lives only in the owner's allowlist (F.7), keyed to the manifest's hash, which the toolkit cannot write to.
3. Every result records `stage: "static"` or `stage: "executed"`, plus, for the executed stage, the trust decision it ran under, the environment and its network state (F.7a). A report that does not name its stage is treated as static.
4. Revision 2's G1 validator is the static stage. Existing unit tests in CI (for example the think-stick and painted tests in `python-qc.yml`) are executed validation of first-party code in CI; that is what happens today and it stays allowed for first-party code.
5. This audit's own checks ("How this audit was done", J) ran unit tests and the kit's `check_kit.py --syntax` in a disposable cloud container whose network isolation was not confirmed. Under F.4a those were executed validation in an `isolation-unavailable` environment, which this standard would not allow for an untrusted toolkit. They are evidence of test results only, not of safety, and the maturity ratings in F.6 do not treat them as anything more.

### F.5 Maturity levels and required evidence

A level is reached only when **all** evidence for that level and every level below it is recorded in the proof ledger (proposed `.claude/memory/toolkit_proofs.json`) with file hashes. Documentation, manifests and passing syntax tests never raise a toolkit above L2.

| Level | Name | Evidence required to enter |
|---|---|---|
| L0 | Proposed | An idea or a folder; nothing checked |
| L1 | Research validated | Sources and licences recorded; style or capability described with references; owner agreed it is worth packaging |
| L2 | Packaged | `toolkit.json` valid; static `validate` passes; executed `validate` passes in an approved environment (CI for first-party code); licences and third-party notices present; dependencies declared with approval flags. A static pass alone never reaches L2 |
| L3 | Runtime verified | `doctor` passes on a named host; an original example runs to completion and produces frames; runtime (OS, versions, browser/GPU) recorded |
| L4 | Render validated | An **original** example renders at target size and fps through `render`; `render_report.json` hashes match; frames inspected (contact sheet committed to `proofs/`); toolkit QA run with results recorded; ideally reproduced by a CI job or on a second host |
| L5 | Studio integrated | Core rendered a shot through the registry and the picture contract, then assembled, captioned, mixed and passed `qc_video.py` and `lint_scenes.py` — with the ledger entry pointing to the exact clip and QC hashes |
| L6 | Production proven | At least one delivered video using the toolkit passed every profile gate, was reviewed against references, approved by the owner, and is recorded in `production_ledger.json`; any defects found were recorded as lessons |

Reference resources use a separate, simpler scale: R1 documented with sources and licence, R2 indexed and searchable with tests, R3 cited by at least one L5+ production.

**Evidence classes.** Every piece of evidence in this document has exactly one class, and the class decides what it can prove:

| Class | Meaning | Can support |
|---|---|---|
| E1 Committed | A file in the repository at a named commit on `main` (code, test, proof still, ledger entry) | Any level, if it shows what that level requires |
| E2 Run here | A check run in this audit on a named commit, with the command and result recorded in J | L2 (tests, integrity); not a render, because no render was run here |
| E3 CI artifact | Output of a GitHub Actions job on a named commit, run id and expiry recorded | L3–L4 substance; provisional until a hash and contact sheet are committed (E1), because artifacts expire |
| E4 Session or owner report | A note in `.claude/memory/`, a review doc, or a runtime registry written by a session or the owner, with no committed output | Nothing on its own; recorded as **claimed** |
| E5 Unmerged branch | Any of the above on a branch not merged to `main` | That branch only; **never** `main` capability |
| E6 Third-party output | Images or videos made by a vendored package's author | Nothing about this studio |

A unit test that passes (E2) is not a render. A render (E3) is not a Core production: L5 needs a clip that went through the registry, the picture contract, assembly and QC, recorded in the ledger.

**Formal level vs provisional level.** The Standard is a proposal: no `toolkit.json`, runner, render report or proof ledger exists yet. Read strictly, F.5 therefore puts **every toolkit at L1 at most today**, because L2 already requires a valid manifest. So that the ratings still say something useful, F.6 gives two numbers:

- **Formal level**: what F.5 grants today, as written.
- **Provisional level**: the highest level whose *substance* is shown by E1–E3 evidence on `main` (for example "an original example renders at target size and fps, verified by ffprobe"), ignoring only the artefact formats that do not exist yet (manifest, render report, ledger). Provisional levels become formal only when the missing artefacts are produced in phases G1–G5.

Claims (E4), unmerged work (E5) and third-party output (E6) are listed separately and never raise either number.

### F.6 Current assessment under this scale (corrected in revision 2)

Revision 1 rated think-stick-engine L5, motion L4, painted L4 and entertainment-studio L4. Those ratings mixed claims, CI artifacts and unmerged work, and gave think-stick-engine L5 although it is not integrated with Core through the registry or the picture contract, which L5 requires. The table below applies F.5 and the evidence classes strictly. `main` means `fb0505a`. CI run `45937654650` ("Creative loop and motion proof") and run `45937654595` ("Python QC Checks") both ran on `fb0505a` and succeeded on 2026-11-27; their artifacts expire on 2027-02-25.

| Toolkit | Formal (F.5 today) | Provisional on `main` | Strongest evidence, class, branch @ commit | Claimed but not counted | Missing for the next level |
|---|---|---|---|---|---|
| think-stick-engine | L1 | **L2 (partial)** | 2 unit tests pass in CI run `45937654595` and here (E2/E3, `main` @ `fb0505a`); licences in `assets/CREDITS.md` (E1) | A long Night 1 Part 2 render with QC 3.90 % (E4: session note in `.claude/memory/positive_recipes.md`, "awaiting owner viewing feedback"; no file, hash or runtime). Even if verified, it was built by `tools/build.sh`, outside the registry and picture contract, so it could support L4 substance, not L5 | Dependencies declared (L2); `doctor` on a named host and an original fixture rendered by this engine with a recorded runtime (L3); that fixture at target size with hashes and a committed contact sheet (L4) |
| motion (shared renderer) | L1 | **L4 (provisional)** | `internal-stick-performance-rebuild`: `motion/scripts/build-stick-performance.mjs` → `render.mjs`, 1920×1080, 30 fps, 435 frames, 14.5 s, asserted with ffprobe in the job, frames reviewed with `review_frames.py`; `original-motion-proof` (Remotion). E3, `main` @ `fb0505a`, run `45937654650` | — | Committed hashes and contact sheet (E1) before the artifacts expire; a `render_report.json` that passes E5 |
| painted-character-motion | L1 | **L3 (provisional)** | `painted-character-technical-proof`: `philosopher-map.html`, `--draft`, 640×360, 315 frames, 21 s, decoded and asserted with ffprobe; stills. E3, `main` @ `fb0505a`, run `45937654650`. Also `philosopher-75s-silent-visual-draft`: 960×540, 1,125 frames, 75 s, no audio, asserted. E3, `main` @ `5752260` (an ancestor of `fb0505a`), run `45182184322`, expires 2027-02-21 | Pilot quality (no owner approval recorded) | A render at the production size (both CI renders use `--draft`), with hashes and a committed contact sheet (L4); an assembled, QC-passed production through the import route, recorded in the ledger (L5) |
| ricksclips-style (PR #25) | L0 on `main` (not merged); L1 on its branch | **None on `main`.** On its branch: L2 substance (partial) | `check_kit.py --syntax` PASS, 140 files; 6 tests pass. E2 here and E3 in CI, branch `feature/ricksclips-style-kit` @ `e35e81d` (E5) | Author's demo stills `blender/demo_*.jpg`, `kit/example/soldier/stills.jpg`, `characters/sheets/roster.jpg` (E6) | Merge decision; manifest; licence questions in I.3 resolved for anything that stays (L2); an original fixture run on a named host (L3, needs approved installs); target-size render with `qa_motion.py` result (L4) |
| entertainment-studio | L0 on `main` (not merged) | **None on `main`** | 102 of 105 tests pass here, 1 needs Playwright, 2 skipped. E2, branch `claude/m4-reference-episode` @ `200e276` (E5) | Windows fixture build and A07 reference episode (E4 + E5: `references/runtime-registry.md`) | Merge decision first; then the same path as the others |
| collage-director | L1 | **L1 (L2 partial)** | `test_collage_provider.py` and `test_paid_gates.py` (in podcast-scout) pass in CI and here (E2/E3, `main` @ `fb0505a`); upstream licence noted in `SKILL.md` (E1) | — | No tests in its own folder; dependencies and the paid MuAPI service not declared in a manifest; narrator rule conflict (D12). L3 would need an approved paid run |
| anatomy-figures (adapter) | L1 | **L1 (L2 partial)** | `test_anatomy_backend.py`, mocked (E2/E3, `main`) | — | The external app is never run; L3 needs an owner-installed app and a recorded run |
| raea-renderer (adapter) | L1 | **L1 (L2 partial)** | `test_raea_backend.py`, mocked (E2/E3, `main`) | — | As above |
| animation-styles | R2 | R2 | `animation_library.py` + `test_animation_library.py` (E1/E2) | — | R3 needs a recorded L5+ production that cites it |
| huashu-art-motion, stickman-video-director, motion-design | R1 | R1 | Docs with licence notices (E1) | — | R2 needs an index and tests |

No toolkit is at L5 or L6, formally or provisionally. The proof ledger is empty (`.claude/memory/production_ledger.json` has `"videos": []`), so nothing in the repository meets L5's evidence requirement today.

### F.7 Runner security and trust model (proposed, not built)

A valid `toolkit.json` is only well-formed JSON. It is not evidence that its commands are safe, so the runner treats every manifest as untrusted until a person has reviewed it, and treats every run as able to fail, hang, leak or overreach.

**Trust levels.** Set by the owner in a Core-held allowlist (`toolkits.lock.json`, proposed), never by the manifest itself. Each entry pins a manifest hash; any change to the manifest or a pinned file drops the toolkit to `untrusted`. Raising a trust level is an owner decision recorded in the allowlist, and nothing a toolkit writes or declares can make it:

| Trust level | Examples | What the runner allows |
|---|---|---|
| `first-party` | think-stick-engine, painted, motion | All declared operations after the manifest hash is pinned in the allowlist |
| `reviewed-vendored` | ricksclips-style, claude-youtube | As first-party, and only while the package's file hashes still match the integrity manifest pinned in the allowlist. Core computes those hashes itself in static `validate`; the kit's own `check_kit.py` is toolkit code and counts as executed validation, not as the trust check. A changed file demotes it to `untrusted` until reviewed again |
| `external-provider` | collage-director (MuAPI), anatomy, raea | Core's `doctor` probes, static `validate` and `import` by default. Any operation with `network`, `cost` or `credential` needs the owner's approval for that run and the "network permitted" rules in F.7a |
| `untrusted` | Anything new, changed since review, or not in the allowlist | Static `validate` only. No toolkit code runs on the normal host, at all. The owner may decide, after reading the static result, to allow one executed run; that run happens only in an isolated environment that F.7a accepts, with network disabled, no credentials and no installs. The decision covers that run and manifest hash only and does not change the trust level |

**Safeguards the runner must enforce:**

| Concern | Rule |
|---|---|
| Arbitrary commands | No shell. Operations are argv lists run with `shell=False`. `interpreter` must come from a fixed allowlist (`python3`, `node`, `bash`, `ffmpeg`, `ffprobe`); `entry` must be a file inside the toolkit root. Free-form command strings, `-c`/`-e` inline code and pipes are rejected |
| Argument injection | Only named placeholders (`{request}`, `{out_dir}`, `{slug}`) are substituted, each validated (`slug` matches `[a-z0-9-]{1,64}`; paths are the runner's own). Values are never parsed by a shell |
| Paths and workspace | The toolkit root, the episode workspace and the run's `out_dir` are resolved with `realpath`. Entrypoints must stay inside the toolkit root; writes are expected only under `out_dir`; after the run, any file created or changed outside it is reported as a violation |
| Symlinks | Symlinked entrypoints, toolkit files and outputs are rejected (`lstat`), so a link cannot point a run at another folder |
| Environment and secrets | Children start from an empty environment plus an explicit list (`PATH`, `HOME` set to a scratch dir, `LANG`, plus named variables the manifest declares and the owner approved for this run). Secrets are never passed by default, never logged, and redacted from captured output. An `untrusted` toolkit never receives a credential, API key, token or secret, approved or not, including CI tokens such as `GITHUB_TOKEN` |
| Timeouts | Each operation has a `timeout_s` with a Core-set ceiling. On timeout the runner kills the whole process group (headless browsers spawn children), records the timeout and keeps partial output for inspection only |
| Network and paid APIs | Set out in F.7a. In short: a toolkit's declaration that it does not use the network is not evidence; for untrusted code, network isolation must be technically enforced or the run is blocked; logging and review are records, not a boundary |
| Installs | The runner never installs, upgrades or downloads. Scripts known to install (F.3a) are not callable as operations |
| Owner approval | Required before any run that is destructive (deletes or overwrites outside `out_dir`), paid, networked to a third party, or signed in. The approval names the toolkit, operation, manifest hash and cost, and covers that one run |
| Provenance logging | For every run, the runner writes `run_record.json`: toolkit id and trust level, the owner decision it ran under, the validation stage where relevant (F.4a), the environment and its network state (F.7a), manifest SHA-256, the exact argv, the environment variable *names* passed, working directory, host and tool versions, start and end time, exit code, timeout or kill, stdout and stderr (truncated and redacted) with their hashes, and the list of files created. Core verifies render reports against this record (E5, V9) |

The runner on the host is a guard rail, not a sandbox: it narrows what a **trusted** toolkit is asked to do, but a trusted toolkit can still do harm inside its own permissions, and no runner rule stops determined code. That is why untrusted code never runs on the host and is only ever executed under F.7a.

### F.7a Network isolation and untrusted execution (proposed, not built)

**Network states.** Every executed run records exactly one of these, decided by Core from the environment, never from the manifest:

| State | Meaning | Who may run in it |
|---|---|---|
| `disabled` | The environment **technically prevents** network access, and Core has checked that before the run (for example a container started with no network interface, where a connection test inside it fails) | Any toolkit, including untrusted toolkits under a one-run owner decision |
| `permitted` | Network access is allowed for this run because the owner approved it, with a declared purpose and scope (which service, for what, which credential) | Trusted toolkits only (`first-party`, `reviewed-vendored`, `external-provider`). Never `untrusted` |
| `isolation-unavailable` | The environment cannot enforce network isolation, or Core cannot confirm that it does | Trusted toolkits whose operation declares no network, under their existing trust decision, with the state recorded honestly. **Untrusted code: blocked** |

The words "network disabled" are used only for the first state. A run in `isolation-unavailable` is never described as network-disabled, even if the toolkit declares `"network": "none"`.

**Untrusted toolkits:**

- They never execute in the normal host environment: not on the owner's PC, not in the host AI's own working environment.
- Before any execution is considered, static `validate` (F.4a) runs and the owner reads its result.
- They get no network by default, and never get `permitted`.
- They get no credentials, API keys, tokens or secrets.
- They never install dependencies or download browsers, models or packages. Whatever they need must already be in the isolated environment, put there separately with the owner's approval for each install.

**Executing untrusted toolkit code** requires an isolated environment (for example a disposable container or virtual machine) that meets all of these:

- Network isolation is technically enforced and checked before the run (state `disabled`).
- Only the toolkit's files (read-only) and a scratch `out_dir` are available; no home folder, no repository checkout with history or tokens, no mounted secrets.
- It is discarded after the run; outputs come back only through `out_dir` and are then checked by Core under E.5.

If no such environment is available, or Core cannot confirm its network isolation, **execution is blocked**. The runner reports "blocked: isolation unavailable" and offers the static result only. It does not fall back to running on the host.

What does not count as isolation:

- Logging the toolkit's declared network needs, or reviewing them afterwards: records, not a boundary.
- The toolkit's own declaration that it does not use the network: a claim, not evidence.
- A plain CI job: GitHub-hosted runners have network access and a job token unless a step is itself run in an isolated container.
- The host runner's environment scrubbing (F.7): it removes secrets, not network access.

**Trusted toolkits that need the network** (for example the paid voice or image services):

- The owner gives an explicit approval for the run.
- The manifest declares the purpose and scope (service, what is sent, which credential).
- The credential is passed only by name for that run, never logged, and redacted from output (F.7 environment row).
- Paid APIs, generation credits, installs and downloads each still need the owner's explicit approval, as the existing paid gates already require.

**Hosts known today.** Whether the owner's Windows PC can provide an isolated, network-disabled environment (for example through Docker or WSL) is **UNVERIFIED**; until it is shown, that PC is treated as `isolation-unavailable`, so it can run trusted toolkits but no untrusted code. This audit's own cloud container was not tested for it either (**UNVERIFIED**).

---

## G. Migration strategy (phased, non-breaking)

Every phase is **additive**: no deletion, no rename, no move of an existing file, no change to a working engine's code. Each phase ends with the existing test suites still passing and CI green.

| Phase | What changes | What does not change | Exit check |
|---|---|---|---|
| **G0. Owner decisions** | Decide the fate of PR #21/#24 (entertainment-studio line) and PR #25; confirm profiles; answer the questions in section I.2 | Nothing in code | Written decisions in this document's follow-up |
| **G1. Standard on paper + validator** | Add `docs/architecture/TOOLKIT_STANDARD.md`, `toolkit.schema.json` (including the F.3a dependency fields and the I.3 rights record), and a stdlib `toolkit_validate.py` with tests. The validator only reads files; it executes nothing from a toolkit | All existing files | Validator tests pass, including rejection of shell strings, paths outside the toolkit root, symlinks, self-declared maturity and auto-install fields; CI green |
| **G2. Manifests for existing toolkits** | Add one `toolkit.json` beside each existing skill, mapping current entrypoints (no moves). For `ricksclips-style`, the manifest sits **outside** the kit's hashed file set and must be added to `check_kit.py`'s `ADAPTER_FILES`, or it would fail the kit's own "unknown file" check | Engine code, paths in `CLAUDE.md`, agents, CI | `toolkit_validate.py` passes for all; kit integrity check still PASS |
| **G3. Registry and runner** | Core builds the registry from manifests and adds the F.7 runner with its allowlist (`toolkits.lock.json`); `animation_backends.py` reads both the registry and the old `animation-backends.json` (backward compatible) | Existing JSON catalogue stays | Old and new backend tests pass; runner tests show a disallowed interpreter, an escaping path, a symlink, an undeclared secret and a timeout are each refused or killed and logged; that plain `validate` executes nothing from a toolkit; that a manifest claiming trust or permission to execute is rejected; and that an untrusted toolkit's executed run is refused on the host and refused whenever network isolation cannot be confirmed |
| **G4. Picture contract adapters** | Thin adapters: stick (range render via existing `render.mjs` path, skipping its own assemble), painted (already picture-only), ricksclips (shim page exposing `seek(t)` around `renderFrame`, or frames → MP4 without captions/glow-optional) | Kit files byte-for-byte; stick `build.sh` stays as the owner's working path. No adapter calls `RENDER.bat`, `setup.sh` or any other script that installs or downloads | Each adapter renders a 5–10 s **original** fixture to `picture.mp4` + `render_report.json` on a recorded host, and the report passes every E.5 check |
| **G5. Proof ledger and maturity** | Add `toolkit_proofs.json`, a recorder script, and CI jobs that render the fixture of each toolkit at provisional L3 or above and store its contact sheet | Existing ledgers | Each provisional level in F.6 is either made formal with committed hashes and a contact sheet, or lowered; CI artifacts are no longer the only proof |
| **G6. Workspace model** | Adopt entertainment-studio's `workspace.json` (if merged) as the episode model with a `profile`; Think! episodes can opt in first | `studio_loop.py` workflow remains valid | One Think! Short and one entertainment fixture built through the workspace |
| **G7. Asset registry** | Versioned character/asset files (`<SERIES>-<KIND>-<NAME>.v<N>.json`) shared across toolkits, each with design sheet and licence | Drawing code inside engines | A recurring character used in two episodes with identical versions |
| **G8. Small fixes found by this audit** | Make the stick build fail visibly on QC FAIL (or report it prominently); align `collage-director`'s narrator text with the owner rule; decide one Playwright version | Behaviour beyond those lines | Tests for each fix |

G8 items change existing files and therefore need specific owner approval each; they are listed so they are not forgotten.

---

## H. Prioritised implementation roadmap

| # | Step | Why first | Depends on | Acceptance criteria |
|---|---|---|---|---|
| 1 | **Owner decisions (G0)** | Everything else depends on whether the entertainment-studio line merges and how PR #25 lands | — | Decisions recorded |
| 2 | **Toolkit Standard + schema + validator (G1)** | Gives every later step one shared definition; costs nothing at runtime | 1 | Schema, validator and tests merged; CI green; no existing file changed |
| 3 | **Manifests for the 5 renderable/provider toolkits and the 2 services (G2)** | Turns D1 (no registry) into data; exposes real dependency lists | 2 | Each manifest validates; kit integrity still PASS; existing 381+ tests still pass |
| 4 | **Picture contract + stick and painted adapters (G4 part 1)** | The owner's default engine and the toolkit with CI render evidence reach a common contract first, so the standard is tested on code that already runs | 3 | 5–10 s original fixture from each, `ffprobe` matches request, no captions burned, contact sheet reviewed |
| 5 | **Proof ledger + CI fixture renders (G5)** | Makes maturity checkable and stops proofs expiring with CI artifacts (current ones expire 2027-02-21 and 2027-02-25) | 4 | Ledger entries with hashes that Core re-verified (E.5); CI job per provisional-L4 toolkit |
| 6 | **Registry-driven routing in `creative_router.py` (G3)** | Lets shot plans name the toolkit; closes D2 | 3 | Plans with an unknown or under-L4 toolkit fail validation with a clear message |
| 7 | **ricksclips adapter + first original fixture on the owner's PC (G4 part 2)** | Moves PR #25 from branch-only L2 substance to L3/L4 with real evidence; needs owner-approved installs (Playwright, opencv for `qa_motion.py`) | 4, owner approval | One original 10 s scene rendered on the owner's PC; `qa_motion.py` result recorded with profile `ricksclips`; contact sheet in `proofs/` |
| 8 | **Workspace model with profiles (G6)** | Needed for series, recurring characters and branded work | 1 (merge decision), 5 | One Think! Short and one entertainment-IP fixture built from `workspace.json` |
| 9 | **Asset/character registry (G7)** | Recurring IP across episodes and toolkits | 8 | Same character version reused across two episodes; render keys change only when the asset version changes |
| 10 | **Per-style motion target profiles** | Lets `qa_motion`-style gates measure each look against its own targets | 5 | Profiles for think-stick and ricksclips; Think! profile calibrated on a delivered episode |

---

## I. Risks and unresolved questions

### I.1 Risks

| Area | Risk | Mitigation |
|---|---|---|
| Technical | Adapters drift from engines they wrap | Adapter tests run the real entrypoint on a tiny fixture in CI |
| Technical | Two Playwright versions (`1.49.1` in kit `RENDER.bat`, `^1.64.1` in `motion`) | Pick one in G8; never edit the vendored kit, override in our adapter |
| Technical | Windows-only render path for the kit | Treat cloud as stills-only (as the kit does); record host in every report |
| Architectural | Over-engineering: a "Core" that duplicates `podcast-scout-skill` | Core is the existing scripts plus a registry and a runner; no new framework |
| Architectural | Building the standard on `main` while the newest design lives on PR #21 | Decide G0 first |
| Licensing | ~22 MB of third-party frames plus transcripts committed by PR #25, rights basis unresolved | Treat as I.3 says: record as unresolved, keep out of any public or production use; owner decides whether it stays in git or moves to a local, git-ignored folder |
| Licensing | Building recurring IP on a look "matched to Ricks Clips" | Use the kit to learn craft; design an original house character style before investing in recurring IP (I.3, rule 6) |
| Licensing | Vendored skills without hashes can change silently | Add `MANIFEST.json` to vendored skills in G2 (additive) |
| Maintenance | Duplicate files inside the kit | Leave vendored copies untouched; adapters reference one copy only |
| Production | QC failure not blocking the stick build | G8 fix with owner approval |
| Security | A manifest that names programs to run becomes a way to run anything | F.7 trust levels held by the owner, allowlist pinned to manifest hashes, no shell, no installs, approvals and run records; untrusted toolkits get static validation only, and any execution happens only in an isolated, network-disabled environment (F.4a, F.7a) |
| Security | No isolated environment exists yet, and the owner's Windows PC may not be able to provide one | Until one is built and its network isolation is checked, untrusted code is blocked rather than run on the host (F.7a); new toolkits stay at static validation until reviewed |
| Security | A static pass is mistaken for a safety check | Results always name their stage; F.4a states that a static pass says nothing about runtime safety |
| Evidence | A toolkit fabricates or misstates its own render report | E.5: Core recomputes hashes and probes the file itself; the report never passes itself |
| Evidence | CI proof artifacts expire (2027-02-21 and 2027-02-25 for the current ones) | Commit hashes and contact sheets to the proof ledger (G5) before they expire |
| Production | Proofs only in expiring CI artifacts and notes | Proof ledger (G5) |
| Cost | Paid paths (ElevenLabs in kit `tts.py`, MuAPI in collage and `gen_media.py`) | `kind: paid-api` with `use: owner-approval-per-run` in manifests (F.3a); the runner refuses unapproved runs (F.7); existing cost gates stay |

### I.2 Questions for the owner

1. Should PR #21 and PR #24 (entertainment-studio, learning engine, A07 reference episode) be merged before the Toolkit Standard work starts? The proposed Core reuses their workspace model.
2. Should PR #25 merge as is (with the third-party study media), or with the study media moved to a local, git-ignored folder? Either way, I.3 asks that its rights status be recorded as unresolved.
3. Which profiles do you want first: Think! education only, or Think! plus Entertainment IP now?
4. May the stick build be changed so a QC FAIL stops the build (G8)? It currently continues with `|| true`.
5. Which machine is the reference render host for proofs: your Windows PC, the cloud container, CI, or a mix? Untrusted toolkits are already limited to an isolated, network-disabled environment (F.7a); should `reviewed-vendored` toolkits such as the Ricks Clips kit also render only there, rather than on your PC?
6. For the Ricks Clips kit, which installs do you approve when we get there: Playwright, a browser, `opencv-python` for `qa_motion.py`, faster-whisper, Blender?
7. Should recurring entertainment IP use an original house character style rather than the Ricks-matched bean-head look?

### I.3 Copyright and licensing guidance (proposed)

This is engineering guidance for the studio, not legal advice. It draws no legal conclusion about any specific item; where the repository holds no evidence of permission, the status is recorded as **unresolved**.

1. **Keeping material private is not permission.** A private repository limits who sees a file; it does not grant a right to copy or keep it. Private storage lowers exposure, nothing more.
2. **Attribution is not permission.** Naming the creator, or a notice such as "not affiliated with or endorsed by", records where material came from. It does not license it. The MIT licence of the kit covers the kit author's own work, not third-party video frames or transcripts inside it.
3. **Separate the uses.** Studying and measuring other work to learn craft (timing, pacing, shot length) is a different activity from reproducing it, redistributing it, or using it commercially. Measurements and the studio's own written observations (for example the numeric targets in the kit's `docs/07`) are the useful output of study; the copied frames are the input and carry the risk.
4. **Record every third-party item's status.** Proposed per-toolkit `assets/RIGHTS.md` (or a field in the manifest): path, source, owner, permission basis (`own work`, `licence: <name>`, `written permission: <ref>`, `unresolved`), and allowed use (`study only`, `production`). For PR #25 today: the study sheets, transcripts and `faces_vs_ricks.jpg` are `unresolved / study only`; the kit code and text are `licence: MIT`; three.js `MIT`; fonts `SIL OFL`.
5. **Unresolved material stays out of anything distributed.** No file marked `unresolved` goes into a public repository, a release, a delivery package, a video, a thumbnail, a description or a training or reference set used for production. The validator (G1) can enforce this from the rights record; Core's `package_lint` can refuse a delivery that references one.
6. **Original IP must be original.** AniStudio characters, designs, shots, scripts and series identities must not reproduce another creator's distinctive characters, designs, specific shots, scripts or recognisable visual identity. Learning a general technique (inked outlines, a depth-of-field pass, a pacing target) is not the issue; a look recognisable as a named channel's is. The kit's own rule ("Copy the *style*; write your own stories") and the adapter's ban on copying Ricks Clips characters, props, shots and scripts stay in force; for recurring IP, I.2 question 7 asks whether to design a distinct house style first.
7. **Decisions with dates.** Owner decisions about third-party material (such as the 2026-12-13 choice to keep the study media for craft study) are recorded with their date and scope, and revisited before the repository is shared, made public, or used for client or commercial work.

---

## J. Evidence register

Class codes are defined in F.5 (E1 committed, E2 run here, E3 CI artifact, E4 session or owner report, E5 unmerged branch, E6 third-party output). "Read" means the source was read but not executed. Nothing in this table was rendered here.

| # | Claim | Evidence (file, function, test, workflow or run) | Class | Branch @ commit | Status |
|---|---|---|---|---|---|
| J1 | Audited `main` is `fb0505a`, last changed 2026-11-27 | `git log -1` on the clone | E2 | `main` @ `fb0505a` | Verified here |
| J2 | PR #25: 156 files, +72,615/−3, 2 commits, base `main` | GitHub REST `pulls/25` | E2 | PR #25 | Verified here |
| J3 | PR #25 kit: 140 manifest files intact; JS and Python parse | `python3 .claude/skills/ricksclips-style/scripts/check_kit.py --syntax` → `PASS: 140 kit files checked` | E2 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Verified here |
| J4 | PR #25 tests pass | `python3 -m unittest discover -s .claude/skills/ricksclips-style/tests` → 6 OK | E2 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Verified here (unit tests only, not a render) |
| J5 | PR #25 CI runs nothing from the kit | `.github/workflows/python-qc.yml` diff: unittest + `check_kit.py --syntax` only | E1 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Read |
| J6 | CI artifacts on the PR #25 branch come from existing toolkits | Actions artifacts `original-motion-proof`, `painted-character-technical-proof`, `internal-stick-performance-rebuild` (runs `49149149736`, `49149153424`) | E3 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Verified via API; not downloaded |
| J7 | `engine/web/` lacks `story.js` and `toon.js` that `main_template.js` imports | `main_template.js` import lines; directory listing | E1 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Verified here |
| J8 | Kit world section is hard-coded per video | `main_template.js` lines 90–247; `tools/new_project.py` docstring | E1 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Read |
| J9 | Kit PC render is Windows-only and installs Playwright 1.49.1 on first run | `tools/render_pc.mjs` (Edge/Brave, D3D11); `tools/RENDER.bat` line 11 `npm i playwright@1.49.1` | E1 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Read |
| J10 | Kit `RENDER.bat` burns captions and mixes audio into its MP4 | `tools/RENDER.bat` line 18: `-i mix.wav`, filter `ass=captions.ass` | E1 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Read |
| J11 | `studio_loop.produce()` imports a picture then runs `assemble.py` (burns captions) and `qc_video.py` | `studio_loop.py::produce`; `assemble.py` `--burn` default `True` (line 97) | E1 | `main` @ `fb0505a` | Read |
| J12 | `qa_motion.py` needs OpenCV | `tools/study/motion.py` line 7 `import … cv2` | E1 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Read; not run (no OpenCV) |
| J13 | Kit has 5 duplicate file groups | MD5 of `engine/web/*`, `kit/engine/*`, `tools/*`, `kit/tools/*`, `blender/web/motion.js` | E2 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Verified here |
| J14 | Third-party study media is ~22 MB in 50 JPEGs, plus transcripts | `du` and `find` over `reference/ricks-study`, `reference/celyxi`; `data/scripts.txt`, `data/trans.json`, `reference/triple_hook_transcript.txt` | E2 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Verified here; rights basis **unresolved** |
| J15 | The kit renders a video in this studio | — | — | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | **UNVERIFIED**: no Playwright, browser, GPU or Blender here; no render recorded anywhere |
| J16 | Kit demo images exist | `blender/demo_street.jpg`, `blender/demo_study.jpg`, `kit/example/soldier/stills.jpg`, `characters/sheets/roster.jpg` | E6 | `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Files exist; made by the kit author, not by this studio |
| J17 | 314 podcast-scout tests pass | `python3 -m unittest discover -s .claude/skills/podcast-scout-skill/tests` → 314 run, OK, 1 skipped | E2 | `main` @ `fb0505a` | Verified here |
| J18 | Other `main` suites pass (Python 23 + 2 + 6 + 5; Node 13 + 19) | Commands in "Test results observed" | E2 | `main` @ `fb0505a` | Verified here |
| J19 | Python QC workflow green on `main` | Run `45937654595` ("Python QC Checks"), success, 2026-11-27 | E3 | `main` @ `fb0505a` | Verified via API |
| J20 | `motion` renders a full-size stick performance clip | `creative-loop.yml` "Render internal whole-body stick performance rebuild": `build-stick-performance.mjs` → `render.mjs`; ffprobe asserts 1920×1080, `30/1`, 435 frames, 14.5 s; artifact `internal-stick-performance-rebuild`, run `45937654650`, expires 2027-02-25 | E3 | `main` @ `fb0505a` | Artifact exists (API); not downloaded or watched |
| J21 | Remotion proof renders | `creative-loop.yml` `npm run render:proof`; artifact `original-motion-proof`, run `45937654650` | E3 | `main` @ `fb0505a` | Artifact exists (API); not watched |
| J22 | painted renders at draft size | `creative-loop.yml` `render.mjs … philosopher-map.html --draft`; ffprobe asserts 640×360, 315 frames, 21 s; artifact `painted-character-technical-proof`, run `45937654650` | E3 | `main` @ `fb0505a` | Artifact exists (API); not watched |
| J23 | painted 75 s silent pilot renders at draft size | `philosopher-preview.yml`: `--draft`; asserts 960×540, 1,125 frames, 75 s, no audio; artifact `philosopher-75s-silent-visual-draft`, run `45182184322`, expires 2027-02-21 | E3 | `main` @ `5752260` (ancestor of `fb0505a`) | Artifact exists (API); not watched |
| J24 | think-stick-engine is not rendered by CI | No think-stick render step in any workflow; the stick CI proof is `motion`'s `build-stick-performance.mjs` | E1 | `main` @ `fb0505a` | Read |
| J25 | think-stick-engine produced a long owner-reviewed episode with QC 3.90 % | `.claude/memory/positive_recipes.md` entry recorded 2026-11-23: "Rendered 2026-11-22, QC 3.90% fast motion; awaiting owner viewing feedback"; the same file says "No tested recipes recorded yet" | E4 | `main` @ `fb0505a` | **Claimed; UNVERIFIED**: no video, QC JSON, hash or runtime in the repo |
| J26 | think-stick build ignores QC failure | `think-stick-engine/tools/build.sh` line 45 ends `\|\| true` | E1 | `main` @ `fb0505a` | Read |
| J27 | Production and skill-evaluation ledgers are empty | `.claude/memory/production_ledger.json` (`"videos": []`), `skill_evaluations.json` (`"reviews": []`) | E1 | `main` @ `fb0505a` | Verified here |
| J28 | `creative_router.py` validates but does not route | `creative_router.py::FORMATS`, `validate_plan`; no engine invocation | E1 | `main` @ `fb0505a` | Read |
| J29 | Backend registry lacks think-stick, motion, collage, entertainment | `assets/animation-backends.json` (10 entries) | E1 | `main` @ `fb0505a` | Verified here |
| J30 | collage-director uses paid MuAPI and has no tests in its folder | `collage-director/scripts/provider.py`, `muapi_client.py`; no `tests/`; its tests are `test_collage_provider.py`, `test_paid_gates.py` in podcast-scout, run in `python-qc.yml` | E1/E3 | `main` @ `fb0505a` | Verified here |
| J31 | collage narrator rule conflicts with the owner narrator rule | `collage-director/SKILL.md` (Kokoro `am_michael`) vs root `CLAUDE.md` (owner narrator on Voicebox) | E1 | `main` @ `fb0505a` | Read |
| J32 | Playwright versions differ | kit `RENDER.bat` `1.49.1`; `motion/package.json` `^1.64.1` | E1 | `main` @ `fb0505a` and `feature/ricksclips-style-kit` @ `e35e81d` (unmerged) | Read |
| J33 | Vendored skills other than PR #25 lack hash manifests | No `*MANIFEST*.json` under other skills | E2 | `main` @ `fb0505a` | Verified here |
| J34 | entertainment-studio has workspace manifest, render keys, profiles | `entertainment-studio/SKILL.md`, `scripts/ep_build.py::render_key` | E1 + E5 | `claude/m4-reference-episode` @ `200e276` (unmerged) | Read; not on `main` |
| J35 | entertainment-studio tests | 105 run: 102 OK, 2 skipped, 1 error needing Playwright | E2 + E5 | `claude/m4-reference-episode` @ `200e276` (unmerged) | Verified here; not on `main` |
| J36 | entertainment-studio rendered on native Windows; A07 reference episode exported | `references/runtime-registry.md` | E4 + E5 | `claude/m4-reference-episode` @ `200e276` (unmerged) | **Claimed; UNVERIFIED**; not on `main` |
| J37 | PR #26 itself passes CI | Check runs on `321e3fa`: `check-python`, `loop`, `remotion`, `painted` all success | E3 | `docs/anistudio-architecture-audit` @ `321e3fa` | Verified via API (revision 1 commit) |
| J38 | Rendered quality of any toolkit | — | — | — | **UNVERIFIED**: no video was watched in this audit |

---

## Next step

This document is for review. **No implementation will start until the owner approves the plan**, including which phases to run and the answers to section I.2.
