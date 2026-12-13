# AniStudio architecture audit and Toolkit Standard

Date: 2026-12-13. Status: **proposal for owner review. Nothing in this document has been implemented.**

This is a research and design document only. It changes no production file, moves nothing, merges nothing, installs nothing and spends no credits. Every implementation step in sections G and H waits for the owner's explicit approval.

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

| Component | Type | Code | What it actually does (from source) | Executable? | Own engine? | Tests | Demonstrated output | Wired into the main pipeline? | Maturity (section F.5) |
|---|---|---|---|---|---|---|---|---|---|
| `podcast-scout-skill` | **De-facto Core** (orchestration + shared services) | ~12.9k lines, 66 .py | Research gateway, viewer-first gate, narration (6 engines), dialogue adapters, assembly, captions, QC, scene lint, frame review, SFX fetch, paid media gate, backend registry, creative loop state machine, lesson recording, packaging lint | Yes | No picture engine of its own; renders TSX through Remotion in `studio_loop.produce()` | 36 files, 314 tests pass | QC and assembly are exercised in CI; real episodes per memory notes | It *is* the pipeline | Core service, see A.3 |
| `think-stick-engine` | **Renderable toolkit** (default engine by owner rule) | ~1.3k lines | Canvas stick rig (`engine/stick.html`), scene library `scenes*.js`, faces, backgrounds, SFX bank, beat/expression tools, chunked render via `motion/scripts/render.mjs`, then `assemble.py` and `qc_video.py` | Yes | Yes | 2 (SFX placement, stressed-beat finder) | Night 1 Part 2, ~14 min render with QC 3.90 % fast motion, recorded in `.claude/memory/positive_recipes.md`. The video itself is not in the repo. No CI render. | Yes, by direct script paths in `tools/build.sh`; **not** in the backend registry | L5 (integration), L6 evidence incomplete |
| `motion` | **Shared render service** + general motion skill | ~0.8k lines | `scripts/render.mjs`: headless Chromium page → MP4 under the "render contract" (`window.MOTION`, `window.seek(t)`, optional `motionAudio`), stills, contact sheets, workers, motion blur; Remotion proof composition | Yes | The renderer every HTML toolkit uses | 4 files, 19 tests pass | CI artifacts `original-motion-proof`, `internal-stick-performance-rebuild` | Yes (used by stick, painted, entertainment-studio) | Shared service, L4 |
| `painted-character-motion` | **Renderable toolkit** (opt-in) | ~1.05k lines | SVG/2.5D painted character scenes from measured timings (`build_from_timings.py`, `engine.js`), philosopher production folder | Yes | Yes | 6 Python + 13 Node pass | CI artifact `painted-character-technical-proof`; `philosopher-preview.yml` renders a 75 s silent pilot on change | Registered as `render-import` in `animation-backends.json` | L4–L5 |
| `collage-director` | **External-provider toolkit** (paid cloud generation) | ~2.0k lines | Paper-collage keyframes (Flux) and image-to-video (Veo/Kling) through MuAPI, plus ASR beats, assembly, overlays | Yes, but needs MuAPI credit | No (generation is remote) | None in its folder; `test_collage_provider.py` and `test_paid_gates.py` in podcast-scout | None found in repo or CI | Not registered as a backend | L2 |
| `animation-styles` | **Reference library** with a small tool | ~0.7k lines | 17 native style docs, 592 catalogue entries, ratings, selection guide, `animation_library.py` (search and Lemo export) | Library search only | No | `test_animation_library.py` | n/a (reference) | Read by visual director | Reference R2 |
| `huashu-art-motion` | Reference | 0 | 35 art-style recipes, explainer grammars, Canvas helper *source in Markdown* | No | No | None | n/a | Read when chosen | Reference R1 |
| `stickman-video-director` | Reference (vendored MIT) | 0 | Acting, contact, caption and sound rules | No | No | None | n/a | Cited by stick work | Reference R1 |
| `motion-design` | Reference (vendored Apache-2.0) | 0 | Beat maps, choreography, timing ranges | No | No | None | n/a | Read when chosen | Reference R1 |
| `anatomy-figures` | **External-provider adapter** | 0 in folder; `podcast-scout/scripts/anatomy_backend.py` (141 lines) | Preview of isometric mechanism figures through a separately installed Anatomy | Adapter only | No | `test_anatomy_backend.py` (mocked) | None | Optional | L1–L2 |
| `raea-renderer` | **External-provider adapter** | 0 in folder; `raea_backend.py` (189 lines) | Status and render calls to an owner-installed FSL engine | Adapter only | No | `test_raea_backend.py` (mocked) | None | Optional | L1–L2 |
| `rea-video` | **External analysis tool** | `setup.sh` (19 lines) | Installs pinned JuneYaooo/rea-video for shot breakdown of references and our cuts | After install | No | None | None in repo | Review step | L1 |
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
- a runtime registry (`references/runtime-registry.md`) recording what was verified on which machine (native Windows: FFmpeg, Node 24 + Playwright 1.64.1 + Chrome, Python 3.11; a 5.2 s two-shot fixture built, reviewed and exported; a single-shot edit took 16.42 s and reused one cached clip).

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
5. **Third-party study material committed.** About 9 MB of frame sheets and transcripts from Ricks Clips and Celyxi videos (`reference/ricks-study/`, `reference/celyxi/`, `characters/sheets/faces_vs_ricks.jpg`, `reference/triple_hook_transcript.txt`). The owner chose this on 2026-12-13 and the adapter restricts it to craft study. It stays a licensing exposure if the repository is ever made public or shared.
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
| Technical QC | ◐ `finish.sh` freeze/black detect (predecessor) | ● `qc_video.py` (but `|| true`, see D) | ● CI decode check | ● CI | ○ | ● `ep_check.py` + `qc_video.py` | ● |
| Integrity manifest | ● | ○ | ○ | ○ | ○ | ◐ hashes per workspace | ◐ `studio_loop` hashes artifacts |
| Tests | ◐ integrity only | ◐ 2 helper tests | ● 19 | ● 19 | ◐ provider tests elsewhere | ● 105 | ● 314 |
| CI render proof | ○ | ○ (the CI stick proof is `motion`'s) | ● | ● | ○ | ○ in CI; ● on owner's Windows | — |
| Real episode output | ○ | ● per memory record | ◐ pilot drafts | ● proofs | ○ | ● A07 reference episode (r10) | — |
| Registered as backend | ● | ○ | ● | ● (`remotion`) | ○ | ○ | — |
| Licence / provenance | ● MIT + notices + manifest | ● CC0 credits | ● original | ● NOTICE | ◐ upstream MIT noted | ● attribution file | ● NOTICE |

### C.2 What PR #25 does better

1. Packages a style as a **complete, measurable unit**: targets, gate, tools, examples and rules in one place.
2. **Integrity of vendored code** (no other vendored skill has a hash manifest: `claude-youtube`, `stickman-video-director`, `huashu-art-motion`, `motion-design`, `humanizer`, `marketing-growth` all rely on a NOTICE or nothing).
3. **Explicit rule precedence and conflict table.** Other vendored skills say "the adapter overrides upstream" but none lists the conflicts.
4. **Real 3D world with inked look**, which no existing toolkit has.
5. **Shared frame plan feeding two renderers** (browser and Blender).

### C.3 Where existing systems are ahead of PR #25

1. **Proven output.** think-stick-engine has a real long-form render recorded; painted and motion produce CI artifacts; entertainment-studio exported a reference episode. PR #25 has produced nothing in this studio yet.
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

- **think-stick-engine**: the owner's default and the only engine with recorded long-form output. Wrap it; do not restructure it.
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
| D5 | **QC failure does not stop the stick build.** The last line of `build.sh` ends `qc_video.py ... || true`. | `think-stick-engine/tools/build.sh` | A failing video can be reported as built; review relies on humans reading `qc.json` |
| D6 | **No shared character / IP registry.** Characters live inside engine code (`drawBeard` in `stick.html`, casts in `rick.js`, painted poses). Only the unmerged entertainment-studio has versioned asset files. | files above | Recurring characters across episodes and styles are not possible |
| D7 | **No maturity or proof records.** `production_ledger.json` and `skill_evaluations.json` are empty; proof videos exist only as CI artifacts (which expire) and memory notes. | `.claude/memory/*.json`; Actions artifacts | "Production ready" cannot be checked |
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

**Render result** (toolkit → Core), proposed `render_report.json`:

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

Rules: the picture carries **no burned captions and no final audio**; any toolkit-specific look (for example the kit's face glow) is part of the picture; sound ideas go to `cues.json`; Core validates `width/height/fps/frames` against the request with `ffprobe` before assembly.

**Import** (external providers): unchanged from `animation_backends.validate_import()` (picture inside the episode, `rights_verified`, `creator`, `source`, `license`, `export_method`), plus the same `render_report.json` with `runtime.host` describing where it was made.

---

## F. Universal Toolkit Standard (proposed)

### F.1 Toolkit kinds

| Kind | Meaning | Required operations |
|---|---|---|
| `renderable` | Makes original pictures locally from a shot spec | `doctor`, `validate`, `prepare`, `render`, `inspect`, `report` |
| `external-provider` | Pictures made by a separately installed app or paid cloud service | `doctor`, `validate`, `import`, `report`; `render` only if the provider has a local CLI |
| `service` | Shared capability used by Core or toolkits (renderer, voice, assembly, measurement) | `doctor`, `validate`, plus its own commands |
| `reference` | Rules, catalogues, research; no runtime | `validate` only (integrity and links) |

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
  "dependencies": [
    {"name": "node", "version": ">=22", "approval_required": false},
    {"name": "playwright", "version": "^1.64.1", "approval_required": true},
    {"name": "ffmpeg", "approval_required": false}
  ],
  "operations": {
    "doctor":   {"argv": ["python3", "scripts/toolkit_adapter.py", "doctor"]},
    "validate": {"argv": ["python3", "-m", "unittest", "discover", "-s", "tests"]},
    "prepare":  {"argv": ["bash", "new_episode.sh", "{slug}"]},
    "render":   {"argv": ["python3", "scripts/toolkit_adapter.py", "render", "{request}"]},
    "inspect":  {"argv": ["bash", "tools/precheck.sh"]},
    "report":   {"argv": ["python3", "scripts/toolkit_adapter.py", "report", "{out_dir}"]}
  },
  "outputs": {"picture_only": true, "cues": "cues.json"},
  "qa_profiles": ["think-stick"],
  "maturity": {"level": 5, "evidence": ["ledger:…"]}
}
```

`approval_required: true` means `doctor` may report it missing but nothing may install it without the owner's yes, matching the root `CLAUDE.md`.

### F.4 Operations

| Operation | Contract | Must never |
|---|---|---|
| `doctor` | Read-only environment check: which declared dependencies are present, versions, GPU/browser found. Exit 0 = ready, 2 = missing optional, 1 = missing required. Writes nothing outside a temp dir. | Install, download, call a paid API, sign in |
| `validate` | Static checks: manifest schema, file integrity (if `MANIFEST.json`), syntax, unit tests, wiring. | Execute engine code that renders or calls the network |
| `prepare` | Scaffold the toolkit's per-shot or per-episode working files from a render request. Idempotent. | Overwrite existing work |
| `render` | Produce `picture.mp4` for the request's range, plus `render_report.json`. Deterministic for identical inputs where the engine allows. | Burn captions, mix final audio, publish |
| `inspect` | Stills, contact sheets, and the toolkit's own QA (for example `qa_motion.py` with its profile). | Claim artistic approval |
| `report` | Write or verify `render_report.json`, hashing every output. | Invent fields not measured |
| `import` (providers) | Validate an externally made picture and its provenance. | Accept a file without rights provenance |

Core implements these once as a small runner (`toolkit_run.py <id> <operation> [args]`) that reads `toolkit.json`, runs the argv, enforces timeouts and records results. Most toolkits need only a short adapter script; existing entrypoints (`new_episode.sh`, `precheck.sh`, `check_kit.py`) are reused as-is.

### F.5 Maturity levels and required evidence

A level is reached only when **all** evidence for that level and every level below it is recorded in the proof ledger (proposed `.claude/memory/toolkit_proofs.json`) with file hashes. Documentation, manifests and passing syntax tests never raise a toolkit above L2.

| Level | Name | Evidence required to enter |
|---|---|---|
| L0 | Proposed | An idea or a folder; nothing checked |
| L1 | Research validated | Sources and licences recorded; style or capability described with references; owner agreed it is worth packaging |
| L2 | Packaged | `toolkit.json` valid; `validate` passes in CI; licences and third-party notices present; dependencies declared with approval flags |
| L3 | Runtime verified | `doctor` passes on a named host; an original example runs to completion and produces frames; runtime (OS, versions, browser/GPU) recorded |
| L4 | Render validated | An **original** example renders at target size and fps through `render`; `render_report.json` hashes match; frames inspected (contact sheet committed to `proofs/`); toolkit QA run with results recorded; ideally reproduced by a CI job or on a second host |
| L5 | Studio integrated | Core rendered a shot through the registry and the picture contract, then assembled, captioned, mixed and passed `qc_video.py` and `lint_scenes.py` — with the ledger entry pointing to the exact clip and QC hashes |
| L6 | Production proven | At least one delivered video using the toolkit passed every profile gate, was reviewed against references, approved by the owner, and is recorded in `production_ledger.json`; any defects found were recorded as lessons |

Reference resources use a separate, simpler scale: R1 documented with sources and licence, R2 indexed and searchable with tests, R3 cited by at least one L5+ production.

### F.6 Current assessment under this scale

| Toolkit | Proposed level | Why not higher |
|---|---|---|
| think-stick-engine | **L5** (evidence partly informal) | Real 14-min render with QC recorded only in `positive_recipes.md`; no ledger entry; no `toolkit.json`; QC failure not enforced in `build.sh` |
| motion (service) | **L4** | CI renders proofs; no ledger |
| painted-character-motion | **L4**, L5 route exists | CI renders; registered import route; no ledger-recorded assembled production |
| entertainment-studio (unmerged) | **L4** on Windows | Reference episode exported per runtime registry; not on `main` |
| ricksclips-style (PR #25) | **L2** | Packaged and integrity-checked; never run on any recorded host in this studio; no original render |
| collage-director | **L2** | Code and provider tests; paid runtime never evidenced; no tests in its folder |
| anatomy-figures, raea-renderer | **L1–L2** | Mocked adapter tests only |
| animation-styles | **R2** | Indexed and tested library |
| huashu, stickman, motion-design | **R1** | Docs with licences |

---

## G. Migration strategy (phased, non-breaking)

Every phase is **additive**: no deletion, no rename, no move of an existing file, no change to a working engine's code. Each phase ends with the existing test suites still passing and CI green.

| Phase | What changes | What does not change | Exit check |
|---|---|---|---|
| **G0. Owner decisions** | Decide the fate of PR #21/#24 (entertainment-studio line) and PR #25; confirm profiles; answer the questions in section I.2 | Nothing in code | Written decisions in this document's follow-up |
| **G1. Standard on paper + validator** | Add `docs/architecture/TOOLKIT_STANDARD.md`, `toolkit.schema.json`, and a stdlib `toolkit_validate.py` with tests | All existing files | Validator tests pass; CI green |
| **G2. Manifests for existing toolkits** | Add one `toolkit.json` beside each existing skill, mapping current entrypoints (no moves). For `ricksclips-style`, the manifest sits **outside** the kit's hashed file set and must be added to `check_kit.py`'s `ADAPTER_FILES`, or it would fail the kit's own "unknown file" check | Engine code, paths in `CLAUDE.md`, agents, CI | `toolkit_validate.py` passes for all; kit integrity check still PASS |
| **G3. Registry** | Core builds the registry from manifests; `animation_backends.py` reads both the registry and the old `animation-backends.json` (backward compatible) | Existing JSON catalogue stays | Old and new backend tests pass |
| **G4. Picture contract adapters** | Thin adapters: stick (range render via existing `render.mjs` path, skipping its own assemble), painted (already picture-only), ricksclips (shim page exposing `seek(t)` around `renderFrame`, or frames → MP4 without captions/glow-optional) | Kit files byte-for-byte; stick `build.sh` stays as the owner's working path | Each adapter renders a 5–10 s **original** fixture to `picture.mp4` + `render_report.json` on a recorded host |
| **G5. Proof ledger and maturity** | Add `toolkit_proofs.json`, a recorder script, and CI jobs that render each L4 toolkit's fixture and store its contact sheet | Existing ledgers | Levels in F.6 recorded with hashes |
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
| 4 | **Picture contract + stick and painted adapters (G4 part 1)** | The two toolkits with proven output reach a common contract first, so the standard is tested on working code | 3 | 5–10 s original fixture from each, `ffprobe` matches request, no captions burned, contact sheet reviewed |
| 5 | **Proof ledger + CI fixture renders (G5)** | Makes maturity checkable and stops proofs expiring with CI artifacts | 4 | Ledger entries with hashes; CI job per L4 toolkit |
| 6 | **Registry-driven routing in `creative_router.py` (G3)** | Lets shot plans name the toolkit; closes D2 | 3 | Plans with an unknown or under-L4 toolkit fail validation with a clear message |
| 7 | **ricksclips adapter + first original fixture on the owner's PC (G4 part 2)** | Moves PR #25 from L2 to L3/L4 with real evidence; needs owner-approved installs (Playwright, opencv for `qa_motion.py`) | 4, owner approval | One original 10 s scene rendered on the owner's PC; `qa_motion.py` result recorded with profile `ricksclips`; contact sheet in `proofs/` |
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
| Licensing | ~9 MB of third-party frames and transcripts committed by PR #25 | Keep the repo private; keep the adapter rule; consider moving study media to a git-ignored local folder if the repo is ever shared |
| Licensing | Building recurring IP on a look "matched to Ricks Clips" | Use the kit to learn craft; design an original house character style before investing in recurring IP |
| Licensing | Vendored skills without hashes can change silently | Add `MANIFEST.json` to vendored skills in G2 (additive) |
| Maintenance | Duplicate files inside the kit | Leave vendored copies untouched; adapters reference one copy only |
| Production | QC failure not blocking the stick build | G8 fix with owner approval |
| Production | Proofs only in expiring CI artifacts and notes | Proof ledger (G5) |
| Cost | Paid paths (ElevenLabs in kit `tts.py`, MuAPI in collage and `gen_media.py`) | `approval_required` in manifests; existing cost gates stay |

### I.2 Questions for the owner

1. Should PR #21 and PR #24 (entertainment-studio, learning engine, A07 reference episode) be merged before the Toolkit Standard work starts? The proposed Core reuses their workspace model.
2. Should PR #25 merge as is (with the third-party study media), or with the study media moved to a local, git-ignored folder?
3. Which profiles do you want first: Think! education only, or Think! plus Entertainment IP now?
4. May the stick build be changed so a QC FAIL stops the build (G8)? It currently continues with `|| true`.
5. Which machine is the reference render host for proofs: your Windows PC, the cloud container, or both?
6. For the Ricks Clips kit, which installs do you approve when we get there: Playwright, a browser, `opencv-python` for `qa_motion.py`, faster-whisper, Blender?
7. Should recurring entertainment IP use an original house character style rather than the Ricks-matched bean-head look?

---

## J. Evidence register

| # | Claim | Evidence | Verified here? |
|---|---|---|---|
| J1 | `main` is at `fb0505a`, last changed 2026-11-27 | `git log -1` on the clone | Yes |
| J2 | PR #25: 156 files, +72,615/−3, 2 commits, base `main` | GitHub API `pulls/25` | Yes |
| J3 | PR #25 kit has 140 manifest files, all intact; JS/Python parse | `python3 .claude/skills/ricksclips-style/scripts/check_kit.py --syntax` → `PASS: 140 kit files checked` | Yes |
| J4 | PR #25 tests pass | `python3 -m unittest discover -s .claude/skills/ricksclips-style/tests` → 6 OK | Yes |
| J5 | PR #25 CI runs nothing from the kit | `.github/workflows/python-qc.yml` diff: unittest + `check_kit.py --syntax` only | Yes (read) |
| J6 | CI artifacts on PR #25 branch come from existing toolkits | Actions artifacts list: `original-motion-proof`, `painted-character-technical-proof`, `internal-stick-performance-rebuild` | Yes (API) |
| J7 | `engine/web/` lacks `story.js` and `toon.js` that `main_template.js` imports | `main_template.js` lines 2 and 4; directory listing | Yes |
| J8 | Kit world section is hard-coded per video | `main_template.js` lines 90–247 (river shader, deck, helmet prop); `tools/new_project.py` docstring | Yes |
| J9 | Kit PC render is Windows-only and installs Playwright 1.49.1 on first run | `tools/render_pc.mjs` (msedge/Brave, d3d11); `tools/RENDER.bat` (`npm i playwright@1.49.1`) | Yes (read) |
| J10 | Kit `RENDER.bat` burns captions and mixes audio into its MP4 | `tools/RENDER.bat` FFmpeg filter `ass=captions.ass` and `-i mix.wav` | Yes (read) |
| J11 | `studio_loop.produce()` imports a picture then runs `assemble.py` (burns captions) and `qc_video.py` | `studio_loop.py::produce`; `assemble.py` `--burn` default true | Yes (read) |
| J12 | `qa_motion.py` needs OpenCV | `tools/study/motion.py` line 7 `import … cv2` | Yes (read); not run |
| J13 | Kit has 5 duplicate file groups | MD5 comparison of `engine/web/*`, `kit/engine/*`, `tools/*`, `kit/tools/*`, `blender/web/motion.js` | Yes |
| J14 | Kit renders a video in this studio | — | **Not verified**: no Playwright, browser, GPU or Blender here; no render recorded anywhere in the repo |
| J15 | Kit demo images exist | `blender/demo_street.jpg`, `blender/demo_study.jpg`, `kit/example/soldier/stills.jpg`, `characters/sheets/roster.jpg` | Files exist; **made by the kit author, not by this studio** |
| J16 | 314 podcast-scout tests pass | `python3 -m unittest discover -s .claude/skills/podcast-scout-skill/tests` → `Ran 314 … OK (skipped=1)` | Yes |
| J17 | Other main suites pass (23 + 2 + 6 + 5 Python; 13 + 19 Node) | commands in "Test results observed" | Yes |
| J18 | `creative_router.py` validates but does not route | `creative_router.py::FORMATS`, `validate_plan`; no engine invocation in the file | Yes (read) |
| J19 | Backend registry lacks think-stick, motion, collage, entertainment | `assets/animation-backends.json` (10 entries on `main`) | Yes |
| J20 | think-stick build ignores QC failure | `think-stick-engine/tools/build.sh` last line `… qc_video.py … || true` | Yes (read) |
| J21 | think-stick produced a ~14-minute owner-reviewed episode with QC 3.90 % | `.claude/memory/positive_recipes.md` (night-1-part-2 entries); `SKILL.md` "about 75 minutes on 6 chunks" | Recorded claim; **video not in repo, not verified here** |
| J22 | Production and skill-evaluation ledgers are empty | `.claude/memory/production_ledger.json` (`"videos": []`), `skill_evaluations.json` (`"reviews": []`) | Yes |
| J23 | motion, painted and stick-performance proofs render in CI | `.github/workflows/creative-loop.yml`; artifacts listed (latest 2026-12-13) | Artifacts exist (API); **not downloaded or watched** |
| J24 | painted pilot renders on change | `.github/workflows/philosopher-preview.yml` (push on `painted-character-motion/**`) | Yes (read) |
| J25 | collage-director uses paid MuAPI and has no tests in its folder | `collage-director/scripts/provider.py`, `muapi_client.py`; no `tests/` dir | Yes |
| J26 | collage narrator rule conflicts with the owner narrator rule | `collage-director/SKILL.md` ("Kokoro `am_michael`") vs `CLAUDE.md` ("always the owner-supplied narrator on voicebox") | Yes (read) |
| J27 | Playwright versions differ | kit `RENDER.bat` `1.49.1`; `motion/package.json` `^1.64.1` | Yes (read) |
| J28 | entertainment-studio has workspace manifest, render keys, profiles | PR #24 branch: `entertainment-studio/SKILL.md`, `scripts/ep_build.py::render_key` | Yes (read) |
| J29 | entertainment-studio tests | 105 run: 102 OK, 2 skipped, 1 error needing Playwright | Yes |
| J30 | entertainment-studio rendered on native Windows | `references/runtime-registry.md` (PR #24 branch) | Recorded claim; **not reproduced here** |
| J31 | Vendored skills other than PR #25 lack hash manifests | No `*MANIFEST*.json` under other skills | Yes |
| J32 | Rendered output quality of any toolkit | — | **Not verified**: no video was watched in this audit |

---

## Next step

This document is for review. **No implementation will start until the owner approves the plan**, including which phases to run and the answers to section I.2.
