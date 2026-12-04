# Inside a Snakebite: step 1, pixel engine audit (2026-12-04)

Scope: `engine/pixel.js` (438 lines), `scripts/ase_import.py`, `scripts/pixel_storyboard.py`, `scripts/pixel_detail.py` and their
tests. Probe workspace (ignored): `studio-output/pixel-audit/` (a 2-shot storyboard, plus an imported .aseprite sprite).
Nothing was adapted. This page only lists what the gates need.

## What exists and what has run

| Part | Before today | Today's probe |
|---|---|---|
| `pixel.js`, the reference look (skin section, vessel, lymph, nerve, cells, chip, labels, pour, motes) and the any-topic kit (ramps, balls, blobs, sky, planet) | rendered in the 2026-11-29 demo and sampler workspaces. Those workspaces are gone (the ignored folder doesn't survive containers); only the measurements in `pixel-style.md` remain | rendered again through `ep_build.py`: 1080x1920, 30 fps, 21 s for 2 shots / 5.1 s |
| Aseprite importer + `pxAse` | unit-tested (parse, composite, sheet JS, .gpl palette) only; **never drawn in a render** | first end-to-end run: a spec-built .aseprite imported, drawn at 8x in a shot; the right pixels come out red in the MP4 |
| `pixel_storyboard.py` | unit-tested; one night-kit starter measured | built and rendered (body kit) |
| Studio gates on a pixel take | **never run** (no pixel film has been through `ep_review` or QC with sound) | `ep_review` runs (loop seam, stills, safe-zone sheet); QC runs; `pixel_detail` runs |
| Tests | `test_pixel` (7), `test_pixel_storyboard` (3), `test_ase_import` (2) | all pass; full entertainment suite 108 OK |

## What fails (measured on the probe)

1. **Build QC fails on every silent take** (-47.9 LUFS, dead air 0-5.08 s). This is by design (picture first, mix after, as in A07); the
   mixed MP4 is the take that gets QC.
2. **The storyboard manifest has no `quality_gates` block**, so the review's quality gates (holds, stills, identity) don't run on a pixel
   workspace at all. The episode's builder must declare them, as `make_r10.py` does.
3. **The contact audit is skipped** (no `window.AUDIT` in pixel scenes): 0 checks.
4. **Detail check: colours 22 < 24** on the body-kit starter (purity 1.00, flat 0.28, edges 0.31 vs the reference's 71 colours / 0.42 / 0.32).
   Starters are placeholders; each real beat must pass on its own.

## What can and can't be done at 1080x1920

- **Integer scaling holds:** art stage 270x480 at 4 px (also 360x640 at 3, 216x384 at 5). `pxBlitZoom` only zooms by whole numbers;
  purity 1.00 on the MP4. H.264 4:2:0 chroma is 2x2, which divides the 4-px art pixel, so colour edges stay on the grid.
- **Captions:** the 5x7 pixel font at scale 1 is 20x28 screen px, too small for "large". At scale 2 (40x56 px) a line holds about 20
  characters, so the longest caption ("Cobras and kraits: the nerves stop talking to the muscles.", 58 characters) takes 3 lines. The
  storyboard starter puts text at the bottom (inside the platform UI band). Captions must sit between 12% and 80% of the height.
- **Palette:** no hard limit (canvas RGBA). `P.quantize(pal)` can lock a frame to a fixed palette, which is how "venom always green,
  antibodies always blue" can be enforced in the pixels. `PIXPAL.flesh` has no venom green or antibody blue yet; they need adding.
- **Smooth overlays are banned on pixel shots** (pixel-style rule 1): captions, the WHO card and the end card must be drawn in the pixel
  font on the art stage, not with the stick end card or `ovSubs`.

## Gate adaptations needed (proposed; nothing changed yet)

| Gate | Stick behaviour | Pixel adaptation |
|---|---|---|
| Contact audit | scene-declared `attach / clear / floor / safe` in world px through `cam()` | declare in **art px**: `attach` (venom drop on the fang tip, antibody on its venom protein), `clear`/`floor` (fang tip stops in the tissue layer, not a vessel). Safe check: the runner maps points through the shot camera, so pixel points need mapping by the stage scale (x4). That's a small runner change, with a test |
| Foot-drift windows | planted clog colour must not drift > 3 px | no feet: drop it. The same colour-centroid tool can check that the injected venom pool stays put while the tissue is still |
| Identity colours | character asset hash per shot | a **palette check**: in every frame, venom pixels are exactly the declared green and antibody pixels exactly the declared blue (count pixels per declared colour on the sampled frames; `P.quantize` keeps the art on palette). New, small, with a test |
| QC | vertical, -14 LUFS, dead air | same, plus declared intentional silences (step 0); `--captions` on the SRT. **Watch the blue-purple gate:** it fails at >= 30% of frames with blue-purple dominance, so the antibody beat must keep blue to a small area (measure; don't waive by default) |
| Pixel purity/detail | n/a | `pixel_detail.py` on the final MP4: purity >= 0.95 per beat, colours >= 24 |
| Review holds | declared comic holds | declared reading holds per caption (Think! reading time, words / 3 + 0.5 s) |
| Think! rules | n/a | `viewer_first_gate.py --stage pre-script` before the script (the brief asks for no voice, so the narrator steps don't apply; the 480-s rule doesn't apply to this 60-s pilot) |

## Verdict

No blocker. The engine renders, imports and scales cleanly at 1080x1920. What's missing is the gate wiring for a pixel workspace (items 2-3
and the palette check), which gets built in step 6 and listed when it's used.
