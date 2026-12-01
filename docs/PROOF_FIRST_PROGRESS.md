# FounderNotes proof-first progress

| Milestone | State | Resume point |
|---|---|---|
| M0 Baseline and merge hygiene | Local verification complete | Check the integration branch CI and report to the owner. |
| M1 Consolidate | Awaiting owner go | Map all skills and propose the routing changes and removal list. |

## M0 baseline, 2026-12-01

Integration branch `codex/proof-first-integration` started at `main` (`fb0505a`). PR #21 (`fb33fd4`, 88 commits) and then PR #22 (`e1cf847`, 16 more commits) fast-forwarded in that order. Both source PRs were open at audit time. The worktree required zero conflict resolutions. The unfinished local 3D character work is outside this branch. The upgrade's hero format is original 2D stick-character Entertainment IP.

The checked-in source studies contain 16 prior and 15 later repository reviews. There are 20 top-level skills. The overlap map belongs to M1. `CLAUDE.md` measured 27,410 bytes and `.claude/memory/positive_recipes.md` measured 49,375 bytes in the Windows checkout. The checked-in production and evaluation ledgers each have zero entries. No owner-approved reference episode was evidenced in the audited records.

## M0 verification

| Check | Result |
|---|---|
| `python tools/run_full_suite.py` | 478 passed, 0 failed, 0 skipped. Includes 438 unittest cases, four cutout script checks and 36 Node tests. |
| Entertainment Studio browser smoke | 5.2-second fixture exported. 22 precheck frames, 8/8 matched cue events, and one of two picture clips reused after a shot edit. Both builds passed QC. The timed repeat took 176.3 seconds end to end and ran concurrently with the full suite. |
| Existing extra CI checks | Real-video decode, streaming QC structure and Python compilation passed locally. |

Local environment used Windows, Python 3.11.9, Node 24.14.0, FFmpeg and installed Chrome. Test dependencies enabled the optional SDK and JSON Schema cases. M0's Python QC workflow now runs the shared full suite and keeps the render smoke as a separate step. Existing proof render workflows stay in place. The local logs are `foundernotes-m0-full-suite.log` and `foundernotes-m0-render-smoke.log` in the task outputs. For hosted evidence, check the [integration branch runs](https://github.com/arnavh1512-source/foundernotes/actions?query=branch%3Acodex%2Fproof-first-integration).

The smoke verifies render, review, audio-onset matching and export. Motion standards against the hero reference, review quality and owner approval are still open. Start M1 only after the owner gives the go-ahead.
