# FounderNotes creative studio

## Baseline on 2026-11-30

| GitHub ref | Commit | Role |
|---|---|---|
| `main` | `fb0505a10c543a32271b357ad70cacbf194d2c56` | Default production branch |
| `claude/entertainment-studio` | `fb33fd4c6c68e967215044a25c03a5208e838675` | [PR #21](https://github.com/arnavh1512-source/foundernotes/pull/21), 88 commits ahead of `main` |
| `codex/entertainment-studio-verify` | `baa243048025375b725c2ab58b17a725b4c464f9` | [Draft PR #22](https://github.com/arnavh1512-source/foundernotes/pull/22), eight commits over PR #21 at baseline |

These were the two open pull requests. The latest local baseline ran on Python 3.11.9, Node 24.14.0, FFmpeg 9.0.2 and installed Chrome on Windows. All 63 Entertainment Studio tests, 11 learning tests, 19 motion tests and the browser precheck/build/review/export passed. The smoked take ran 5.2 seconds with 8/8 cue events within 50 ms. A one-shot cue edit reused the other clip byte for byte. Linux CI passed [Python QC](https://github.com/arnavh1512-source/foundernotes/actions/runs/46456808419) and [Creative loop and motion proof](https://github.com/arnavh1512-source/foundernotes/actions/runs/46456808487) at that revision.

An additional 82 local tests passed across Think! production rules, studio loop, creative planning, adapter contracts and the style library. Runtime probes reported Anatomy, Lemo and Raea unavailable on this machine. The existing whole-body stick proof rendered locally in 40.4 seconds with two workers. FFprobe confirmed 14.5 seconds, 1920×1080, 30 fps and 435 frames. Its SHA-256 was `906ed7db250c73af48ac727601a9ab729f003cbe18ce8ec81b6595bd56d14206`. This silent exercise is a renderer baseline, with no creative approval by that measurement.

## Production routes

| Route | Authoritative inputs and gates | Rendered outputs and evidence |
|---|---|---|
| Think! educational production | `CLAUDE.md`, viewer-first plan, source evidence, fixed channel identity and approved voice, measured narration, pilot review | `studio_loop.py` coordinates native HTML motion and approved imports. `assemble.py`, `qc_video.py`, `review_frames.py` and delivery tools verify and package a cut. |
| Entertainment IP | `workspace.json` links script revision, stable asset version IDs, scenes, `args`, cues and timing variants. Editorial identity is per series. | `ep_build.py` renders keyed shots and publishes completed takes. `ep_review.py` derives measurements from the exact file. `ep_check.py` validates the linked inputs, selection and export. |
| Craft practice | `learn.py` uses the curriculum, reference, exact time window and criterion list. The coach, builder and critic have distinct roles. | A measured attempt links reference and take hashes to the critic's verdict. Verified mistakes or recipes go through `record_lesson.py`. The scoreboard records outcomes. Level 4 requires owner review of production use. |

The common interchange is a time-addressable scene or a rendered picture clip. The existing HTML contract exposes `window.MOTION` and `seek(t)`. Both main routes already use shared assembly and QC. Preserve their separate approval logic. Optional adapters can produce input media without owning selection, exports or the publishing decision.

## Capability and dependency matrix

| Capability | Dependencies | Evidence at baseline | Scope |
|---|---|---|---|
| Canvas/SVG and stick acting, pixel and dossier styles, authored supports and effect cues | Node, Chromium, Playwright, FFmpeg | Local unit and browser render evidence | Reuse by shot. Native helpers and source scenes are editable. |
| Narration-timed painted SVG pictures | Node and the motion renderer; supplied timings | Existing Linux CI renders the original visual proof | Voice adapters use separate approved runtimes. Fixture success establishes neither live voice nor approval. |
| Remotion | Separate npm project, Chromium and appropriate license | Existing Linux CI renders the original motion proof | Opt-in. Commercial eligibility depends on actual use. |
| Anatomy figures and Lemo picture export | Separate approved checkouts and Node; Chromium/FFmpeg where required | Adapter tests with offline fixtures | Anatomy bridge captures PNG; Lemo bridge accepts an independently installed, validated library. |
| Raea and specialty render imports | Separate renderer installation and license | Adapter/import tests | Capability catalog entries indicate the route. Run its runtime check before relying on it. |
| Procedural browser 3D | Three.js 0.183.2 for the proof, Chromium WebGL 2, existing renderer | Original six-second mechanism ran locally with repeatable seek screenshots | Editable geometry and key poses. Use `browser-three` with the existing checked picture import. Character rigging and photorealism remain untested. |
| Advanced 3D, generative video and asset conversion | Depends on engine, hardware, model rights and asset provenance | Source studies and one isolated scan-converter fixture | Require a working local character render or generated asset with rights before recording a production capability. |

## Source studies

- [Design and drawing](creative-studies/design-and-drawing.md) covers tldraw, RoughJS, DESIGN.md, Hallmark and Impeccable. The Think! plan can now reference a shared visual identity and bind before/action/settled observations to encoded media. Creative read and technical QC are separate checks.
- [3D and generative tools](creative-studies/3d-and-generative.md) covers 3D Model Anything, Blender MCP, Three.js, Vork and ComfyUI. Only the local Three.js mechanism is a FounderNotes-rendered 3D result in this pass.
- [Rendering and editing](creative-studies/rendering-and-editing.md) covers Anatomy, Lemo Opuscar, Remotion, HyperFrames and Video Use. The native assembly and shot-cache routes remain the integration points.
- [Previous 16 motion source studies](creative-studies/prior-motion-source-study.md) and their [branch verification](creative-studies/prior-motion-verification.md) document prior timing, effects, and audio decisions.

## Observed gaps and implementation order

1. **Evidence integrity.** `learn.py` accepted an older reference measurement cache based only on the file's presence. A take at the same path could change before criticism or before mastery advanced. Tie each verdict to the measured bytes and comparison window. Temporary drill data is ignored by Git. Durable recipes belong in verified memory with the observed evidence and limits.
2. **Audible beats.** Existing take review matches distinct onsets but provides limited guidance for an out-of-tolerance event, intentional layering or a buried cue. Use the current mix and render provenance and keep measurements separate from listening judgments.
3. **Persistent visual identity and criticism.** Stable asset IDs already exist. Extend them with production identity rules and timestamped continuity observations across shots. Use the same take review rather than a second review queue.
4. **Routing and multi-engine delivery.** `creative_router.py` validates planning decisions and `animation_backends.py` validates imports. Runtime availability, rights, cost and render evidence need to inform selection. Continue through these contracts before adding an engine.
5. **Benchmark and approval.** Render controlled comparisons before drawing conclusions about acting or production quality. Record duration, render time, references, exact outputs, observed defects and what the owner reviewed. A baseline or CI render establishes execution. Creative approval is recorded separately.

## First controlled result

The learning drill measured a 3.5–4.5 s window of the original stick proof against its one-second extracted take. Both had 21.6% relative local motion, no cuts and no camera moves. For the provenance test, FFmpeg remuxed the take with different metadata so its bytes changed while the picture remained the same. Given the previous measurement, the baseline script accepted a fixture critique against the replacement. The updated command rejected it before changing the drill. This measures evidence integrity. The fixture made no mastery or creative approval change.

The audio smoke test used the real take, a pinned pre-mux WAV and the final encoded audio. All eight discrete cue events matched within 50 ms, and the maximum matched onset shift was at most 10 ms. A regression fixture verified that a competing cue of equal estimated power is flagged and a cue trimmed before the target is excluded. These measurements identify listening targets. They do not establish subjective audibility.

### Original 3D mechanism proof

The local tool assembled the MIT Three.js release into a self-contained, ignored test page from the [editable source](../.claude/skills/motion/examples/three-mechanism.html). The npm archive was `three-0.183.2.tgz`, SHA-256 `435d785005cec60a2e9dcca23b69c6a4c048278098f2669d3d879881dff9ce4d`. The package uses a release pin separate from the source study's development commit. With the unpacked package locally available, run:

```sh
node .claude/skills/motion/scripts/build-three-mechanism.mjs <unpacked-three-package> studio-output/upgrade-three/index.html
node .claude/skills/motion/scripts/render.mjs studio-output/upgrade-three/index.html --out studio-output/upgrade-three/final.mp4 --workers 2
```

The six-second, 960×540, 30 fps silent baseline took 11.5 seconds to render, with 180 frames and SHA-256 `577bef4cc19eb8c350dfb1348b208d704b1e7838784bcbaf9c577292ab0b05c8`. The revised cut took 9.8 seconds and has SHA-256 `ac1de8247caaf892dac0e4a84c6af78acf2f9b781d1fd8d6cf9a056534721a91`. Four sampled states were distinct. Seeking back to three earlier states produced exact screenshot hashes in each cut on this browser.

Independent matched-frame review found a visible separation at 1.90 and 3.55 s after the lever lift was increased. The new title matches the action and the mint tip makes the lowering at 4.70 s easier to see. The tooth that catches the lever is still hard to identify because the brighter rotation marker is elsewhere. These are frame-based findings. Full-speed independent review and owner approval are pending.

### Beat Relay audio timing benchmark

The original 30-second picture uses 19 authored contacts and a synthesized 120 BPM pulse. It rendered 900 frames at 960×540 in 25.4 seconds with two workers. The same encoded picture stream is present in both final AAC/H.264 MP4s, confirmed by identical stream SHA-256 `3000e6f0a052428ca8e9929affe702ec2e38e99c8475a362423ae07884ddb1c4`. The original score and source are editable. The change under test places audible transients at the animation contacts.

| Cut | Decoded onset offset from contact | Meets ±50 ms |
|---|---|---|
| Clip start aligned, with source lead-in | +60 ms × 7, +100 ms × 6, +140 ms × 6 | 0/19 |
| Transient aligned | 0 ms at 10 ms analysis resolution × 19 | 19/19 |

```sh
node .claude/skills/motion/scripts/render.mjs .claude/skills/motion/examples/beat-relay.html --out studio-output/beat-relay/picture.mp4 --workers 2
python .claude/skills/entertainment-studio/tests/benchmark_beat_relay.py studio-output/beat-relay/picture.mp4 studio-output/beat-relay/final
```

This verifies the onset technique on one original synthetic score. The listening judgment and owner approval are open. The independent review of the stick baseline located a partly hidden grip at 3.90–4.10 s, ambiguous planted feet at 6.40 s, and an ending that shows arrival more clearly than crossing at 12.30–14.40 s. Those are the first performance targets for the 30-second stick benchmark.

### Requested production benchmarks

| Benchmark | Current evidence | Remaining work |
|---|---|---|
| 30-second expressive stick animation | 14.5-second silent original proof rendered and sampled | Build a complete 30-second performance with readable intent and an acted reaction. Compare the same shot before and after. |
| 30-second cinematic product advertisement | Product-reveal drill criteria and a reusable identity format | Produce an original product, demonstration, audio mix and graded cut. |
| 60-second 3D character short | Six-second procedural mechanism and deterministic seek check | Establish an original rig and skin, believable movement, lip sync and continuity across scenes. Blender command was absent from PATH in this audit. |
| 60-second science/education animation | Existing Think! preflight and technical route, native pixel and mechanism outputs | Complete a fact-checked viewer-first plan and render a full narrated benchmark with policy-compliant voice and review. |
| 60-second original comedy episode | Entertainment take assembly, review, cue diagnostics and selection verified on fixture media | Write and act a complete gag with setup, escalation, reaction and payoff. |
| 30-second music-synchronized production | Beat Relay before/after cuts rendered with original sound; 19/19 aligned in the corrected cut | Full-speed independent listening review and owner review. |
| Three consistent recurring-character episodes | Stable Entertainment asset IDs and experimental Think! continuity records | Produce a shared character/environment bible, three original cuts and review matching traits at the same beats. |

## Regression results

On the Windows candidate, 317 of 319 podcast/scout tests passed with two skips, 66 Entertainment Studio tests passed, 13 learning tests passed, and 19 motion tests passed. The suite used installed Git Bash to test the existing Bash setup script and local loopback access for mocked VoiceStudio. Compilation and the end-to-end Entertainment Studio browser build, review and export also passed. The real benchmark tests use local binaries and a pinned Three.js package. No remote model or paid render was used.
