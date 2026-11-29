# Pixel style: the reference look (inside-the-body pixel explainers)

Owner request, 2026-11-29: integrate the pixel style of the owner-supplied references deeply into the repo. The references are
reference-ig-01 (bump on the head), ig-04 (funny bone), ig-06 (nosebleed) and ig-07 (a competitor's mosquito bite). They are
9:16 pixel-art explainers set inside the body. They guide craft only: every sprite, layer and scene we make is our own artwork,
and we never copy a reference's characters, script or layout.

Engine: `engine/pixel.js`, which is loaded on every shot page. Demo: `studio-output/pixel-demo/ws/scenes/pb01.js`, which runs
outside, then a dive, then a cross-section with a macrophage and a mast cell.

## What the references do (measured at full size, 2026-11-29)

| Property | Measurement | Engine default |
|---|---|---|
| Art pixel | about 3 px on a 720x1280 video, so an art grid of about 240x427 | `pixelStage(4)` on 1080x1920 = 270x480 |
| Colours | about 60 per frame (90% coverage): tissue pinks, deep blood red, teal, cream, olive, near-black | `PIXPAL.flesh` |
| Tissue layers | flat bands, lighter edge lines, blotchy dithered texture, **no outline** | `pxEpidermis`, `pxDermis`, `pxVessel`, `pxFat`, `pxLymph`, `pxNerve`, `pxSkinSection` |
| Cells and props | sprites **with a 1-px dark outline**, 2-3 tones and a light spot | `pxRBC`, `pxPlatelet`, `pxMacrophage`, `pxGranuleCell`, `pxDrop`, `pxDebris` |
| Outside the body | near-black above the skin surface; a dark grid behind outside shots | `pxSkinSection` (dark above the surface), `pxGrid` |
| Time | a playback chip top left on a dark band: play/SLOW, fast-forward with a log-spaced clock (white unit, yellow number), rewind | `pxChip`, `pxTopBand`, `logClock` |
| Labels | white noun plus yellow verb, at most 4 words, typed on after a leader line draws out to the actor | `pxLabel` |
| Locking onto a spot | a ring with corner brackets closing in | `pxTarget` |
| Volume | hundreds of individual cells pouring through a gap, each on its own path | `pxPour` |
| Life in every frame | floating motes | `pxMotes` |
| Camera | dives that make the pixels themselves bigger: accelerating in, decelerating out (ig-06: half the dive done at 79% of its time, pull-out at 28%) | `pxBlitZoom` with `diveZoom` / `pullOut` from techniques.js |

## "Pixelated nicely": clean pixel art first (owner rule, 2026-11-29)

The owner's bar is that anything made in this style is **pixelated nicely**, whatever the topic, not only detailed.
`scripts/pixel_detail.py` checks it on the rendered video:
```
python3 .claude/skills/entertainment-studio/scripts/pixel_detail.py take.mp4 --art 4 --ref studio-output/reference-ig-06/ref.mp4 --ref-art 3
```
- **Purity of at least 0.95:** at least 95% of art-pixel cells are one uniform colour. Grain, blur, smoothing, smooth text
  overlays or a fractional zoom fail it. The demo scores 0.997.
- **Detail:** at least 24 colours, edge density within 70% of the reference's, and a flat share no more than 15 points above
  the reference's.

The checker cannot see craft, so check these by eye on a full-size crop next to a reference crop:
1. **One grid.** Every element, text and interface included, is drawn on the same art stage at the same scale. Never mix
   art-pixel sizes, and never put smooth overlays (`ovSubs`, smooth labels) on a pixel shot.
2. **Whole-number zooms only.** `pxBlitZoom` rounds the screen size of an art pixel, so every pixel stays a uniform square.
3. **No grain, blur or anti-aliasing.** The shot page skips the paper grain when `pixelStage` is used (`window.PIXEL_ART`).
4. **Light comes from the top-left everywhere.** Use `pxBall` / `pxBox`; never fill a sprite flat.
5. **Hue-shifted ramps.** Use `pxRamp` (shadows toward purple-blue, highlights toward warm), 3-5 tones per material. Ramps that
   change only lightness look muddy.
6. **Coloured outlines.** Outline each sprite in the darkest tone of its own ramp (`pxBall` does this), not pure black. Black is
   for interface text outlines.
7. **Organic texture, not stripes.** Use blobs (`pxBlob`, `pxBlotches`), short wavy strands, specks (`pxSpecks`). Long ruled lines
   and many thin parallel bands read as stripes.
8. **Few broad tones on big surfaces,** with 2-px dithered seams (`pxSkinSlab`). Dither only at transitions, never as noise
   over a whole area.
9. **Clusters, not noise.** No orphan single pixels except deliberate highlights, pores and motes. Shapes are at least 2 px.
10. **Clean lines.** Use `P.line` (Bresenham, no doubled corners). Prefer 1:1, 1:2 and 2:1 slopes for long edges.

## Craft tools for any topic

- `pxRamp(base, n)` (or cached `pxR`) gives a hue-shifted ramp.
- `pxBall(P, x, y, r, ramp, {squash, dimple, outline, shine})` draws a lit sphere or disc. Use it for cells, fruit, planets, eyes, coins and drops.
- `pxBox(P, x, y, w, h, ramp)` draws a lit block. Use it for buildings, phones, books and crates.
- `pxBlob(P, x, y, rx, ry, col, seed, {rough})` draws an organic patch. Use it for texture, clouds, puddles, islands and stains.
- `pxSkinSlab(P, polygon, axis, base)` draws a shaded, textured surface: skin, a wall or a table top.
- Scene kit for any topic: `pxSky(P, y0, y1, cols, seam, x0, x1)` (stepped sky), `pxStars`, `pxNebula`, `pxGlow` (stepped light rings), `pxPlanks` (wood), `pxBuilding` (lit block with flickering windows), `pxPlanet` (banded planet with a night side and a ring that passes behind and in front). Sampler: `studio-output/pixel-sampler/ws/scenes/sampler.js` (a room at night and a planet in space).
- `pxSprite(P, rows, key, x, y, {scale, flip, outline})` draws any detailed object from a character map. This is how a new
  topic gets crafted sprites: design them at art resolution, a few colours from one ramp each, and give them a coloured outline.

## Aseprite: draw sprites by hand, play them in the engine (owner request, 2026-11-29)

Aseprite (github.com/aseprite/aseprite) is the pixel-art editor. Its source is public under its own EULA: you may compile
it for personal use, but it may not be redistributed. So nothing from Aseprite lives in this public repo, and no built copy
either; a build here would also need Skia and more disk than a session has. What we use is its **file format**, read by
our own importer written from the published specification:

1. Draw the sprite or animation in Aseprite on your computer. Use layers, frame durations and tags (e.g. `idle`, `walk`,
   `hit`; forward, reverse or ping-pong). Keep it at art resolution, with a coloured 1-px outline and a limited palette.
2. Save the `.aseprite` file in the episode workspace, e.g. `WS/assets/hero.aseprite`.
3. Import it: `python3 .claude/skills/entertainment-studio/scripts/ase_import.py WS/assets/hero.aseprite WS/scenes/sprites/hero.js --name HERO`.
   This composites every frame (visible layers, layer and cel opacity, hidden groups, linked cels, z-index) into a PNG strip
   inside `hero.js`, with frame durations and tags. Palettes work the same way: `ase_import.py night.gpl WS/scenes/sprites/pal_night.js --name NIGHT`
   gives `PIXPAL.NIGHT`.
4. Draw it in a scene with `pxAse(P, PXASE.HERO, x, y, t, {tag: 'walk', flip, scale, outline})`. The frame is chosen from the
   file's timing and tag. `ep_build.py` loads every `scenes/sprites/*.js`, includes them in the render key (editing the sprite
   re-renders the shots) and waits for the sheet to decode before drawing.

Supported: RGBA, grayscale and indexed sprites, and normal blending. Other blend modes are composited as normal, with a
warning. Tilemap layers are not supported yet: flatten them in Aseprite. Tests: `tests/test_ase_import.py`, which builds a
real `.aseprite` file from the specification.

## Script to pixel storyboard (Pixelle-Video structure, our engine)

Pixelle-Video (github.com/ATH-MaaS/Pixelle-Video, Apache-2.0) automates short videos with hosted AI: an LLM writes the
script, AI models make images and video, synthetic voices narrate. We do not use those parts: the studio writes scripts,
the narrator is the owner's voice, and paid services need owner approval. We adopted its storyboard structure, in our own
code: split the script into frames (sentence, line or paragraph), time each frame to its narration, and render each frame
from a template. Here the template is our pixel engine.

```
python3 .claude/skills/entertainment-studio/scripts/pixel_storyboard.py script.txt WS --split sentence --kit night [--timings narration/timings.json]
python3 .claude/skills/entertainment-studio/scripts/ep_build.py WS
```
With `--timings` the narration segments become the shots, with their measured start and end. Without it, durations are
estimated at 179 words per minute. Kits: `body` (skin cross-section), `night` (city at night with a moon, a far skyline,
lit windows and a lamp-lit street), `plain`. Each starter shot has the line typed on in the pixel font and a playback chip
with the shot number; `storyboard.md` lists each line with a VISUAL slot.

**Starters are placeholders.** They do not pass the detail check (the night starter measures 15 colours and 56% flat) and
must be replaced with each beat's real visual before review.

## Measured results so far (pixel_detail.py, 2026-11-29)

| Scene | Colours | Flat | Edges | Purity | Verdict |
|---|---|---|---|---|---|
| reference-ig-06 / ig-07 (compressed video) | 71-128 | 0.29-0.42 | 0.32-0.47 | 0.69-0.79 | the targets |
| skin cross-section demo | 26 | 0.28 | 0.32 | 0.997 | passes |
| room at night | 42 | 0.35 | 0.27 | 1.00 | passes |
| planet in space | 13 | 0.69 | 0.11 | 1.00 | too flat: empty space by nature, add nebulae and debris or frame tighter |
| night-city storyboard starter | 15 | 0.56 | 0.17 | 1.00 | a placeholder, replace before review |

## Rules

1. **Draw at art resolution, then scale.** Never draw smooth art and filter it. Positions are whole art pixels. The camera offset
   snaps to whole art pixels (`P.view`), and zooms scale the art with nearest-neighbour (`pxBlitZoom`).
2. **Two kinds of drawing.** Tissue is flat bands with edge lines and blotches, and has no outline. Actors (cells, drops, debris,
   tools) are sprites with a 1-px dark outline, so they read on any tissue.
3. **Size the section to the frame.** The references are close: the vessel is about 25-30 art px thick, epidermis cells about 7x6,
   fat cells about 16 px across, a macrophage about 30 px. Use `pxSkinSection(P, t, {size: 1.6, vesselR: 14})` or bigger. A
   whole-skin diagram with tiny parts is the most common miss (the first demo render made it).
4. **Dark above the surface, dark band behind the chip.** The interface lives on near-black; the tissue never runs under it.
5. **Something moves everywhere.** Red cells flow in the vessel (flow speed is a story tool: slow in SLOW, fast after the clock
   starts), macrophages change shape, motes drift, granules spill. A still tissue frame looks like a diagram, not a film.
6. **Time does the cutting.** Hold one set and move the clock (`logClock` ticks: seconds, minutes, hours, days) instead of cutting.
7. **Labels name the next step of the story**, not a glossary entry: noun white, verb yellow, at most 4 words, near the actor, gone
   when that step is over (`until`). Any fact in a label still needs a source in the episode's FACTS file.
8. **Palette.** Start from `PIXPAL.flesh`. Optionally call `P.quantize(paletteArray)` at the end of the frame to force every pixel
   onto a fixed palette (`dither` 0-1 adds ordered noise first). Keep teal, yellow and cream for actors, so they pop off the pinks.
9. **Text.** Use the 5x7 bitmap font (`P.text`), our own glyphs, upper case, at art resolution, with a 1-px dark outline when it
   sits on tissue.
10. **Timing.** Sprites may step on twos (`onTwos(t)`) for the game feel. Flows and the camera stay on ones.

## API (art-pixel units)

Stage: `const P = pixelStage(4)`, `P.begin(col)`, `P.view(cx, cy, z)` (world camera, same maths as `cam()`), `P.at(worldPoint)`,
`P.blit()` or `pxBlitZoom(P, cx, cy, z)` at the end.

Primitives: `P.px`, `P.rect`, `P.line` (Bresenham, square brush), `P.circle`, `P.ring`, `P.poly`, `P.dither(x,y,w,h,c1,c2,k)`,
`P.bands`, `P.layer(fn, post)`, `P.outline(col, fn)`, `P.quantize(pal, dither)`, `P.text(str, x, y, col, {outline, scale, align})`,
`P.textWidth`.

Reference look: `pxGrid`, `pxTopBand`, `pxSurf(y0, amp, bump)` (layer line, with an optional dome for swelling), `pxBlotches`,
`pxEpidermis`, `pxDermis`, `pxVessel(P, mid, r, t, {speed, cells})`, `pxFat`, `pxLymph`, `pxNerve`,
`pxSkinSection(P, t, {top, size, vesselAt, vesselR, lymphAt, fatAt, flow, bump, lymph, nerve})` returns the layer lines
`{surface, epiBottom, vessel, fatTop}` so actors can sit on them.

Sprites: `pxRBC`, `pxPlatelet(P, x, y, t, active)`, `pxMacrophage(P, x, y, t, {r, toward, reach})`,
`pxGranuleCell(P, x, y, t, release, n, size)`, `pxDrop(P, x, y, 'teal')`, `pxDebris(P, x, y, seed, size)`.

Crowds and life: `pxPour(P, src, sink, t, t0, {n, dur, over, spread, sprite, r})`, `pxMotes(P, t, n)`.

Interface: `pxChip(P, 'slow' | 'ff' | 'rw' | 'play' | 'pause', 'MIN 5')`, `pxLabel(P, noun, verb, target, at, t0, t, {until, cps})`,
`pxTarget(P, x, y, t0, t)`.

Generic pixel effects (any pixel scene): `P.spark`, `P.dust`, `P.flash`, `P.shake`, `P.ghosts` (dithered speed ghosts),
`P.stick` (stick figures in pixels; not the reference look, kept for game-style shots).

## Recipe: an inside-the-body Short in this look

1. Outside first: the visible sign on the skin (`pxGrid` behind, skin as flat-shaded polygons, a few texture strokes), `pxTarget`
   locks onto it, then the dive: `pxBlitZoom(P, x, y, diveZoom(t, t0, t1, 9, 2.8))`.
2. Inside: `pxSkinSection` sized to the frame, `pxTopBand` and `pxChip('slow')` while the cause replays slowly.
3. Start the clock: `pxChip('ff', logClock(ticks, t))`. Each tick brings one actor and one label.
4. Volume with `pxPour`; actors with `pxMacrophage` / `pxGranuleCell` / `pxPlatelet`; motes always on.
5. Back out with a decelerating pull-out to the outside framing, so the last frame matches the first and the Short loops.
6. Run `ep_review.py` (sync, stills) and check full-size frames against a reference frame before showing anyone.
