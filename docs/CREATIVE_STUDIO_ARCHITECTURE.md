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
| Advanced 3D, generative video and asset conversion | Depends on engine, hardware, model rights and asset provenance | Capability study is in progress | Require a working local render and an editable asset before recording a production capability. |

## Observed gaps and implementation order

1. **Evidence integrity.** `learn.py` accepted an older reference measurement cache based only on the file's presence. A take at the same path could change before criticism or before mastery advanced. Tie each verdict to the measured bytes and comparison window. Temporary drill data is ignored by Git. Durable recipes belong in verified memory with the observed evidence and limits.
2. **Audible beats.** Existing take review matches distinct onsets but provides limited guidance for an out-of-tolerance event, intentional layering or a buried cue. Use the current mix and render provenance and keep measurements separate from listening judgments.
3. **Persistent visual identity and criticism.** Stable asset IDs already exist. Extend them with production identity rules and timestamped continuity observations across shots. Use the same take review rather than a second review queue.
4. **Routing and multi-engine delivery.** `creative_router.py` validates planning decisions and `animation_backends.py` validates imports. Runtime availability, rights, cost and render evidence need to inform selection. Continue through these contracts before adding an engine.
5. **Benchmark and approval.** Render controlled comparisons before drawing conclusions about acting or production quality. Record duration, render time, references, exact outputs, observed defects and what the owner reviewed. A baseline or CI render establishes execution. Creative approval is recorded separately.

## First controlled result

The learning drill measured a 3.5–4.5 s window of the original stick proof against its one-second extracted take. Both had 21.6% relative local motion, no cuts and no camera moves. For the provenance test, FFmpeg remuxed the take with different metadata so its bytes changed while the picture remained the same. Given the previous measurement, the baseline script accepted a fixture critique against the replacement. The updated command rejected it before changing the drill. This measures evidence integrity. The fixture made no mastery or creative approval change.
