// Inside a Snakebite: storyboard stills (step 5). Loaded after drills/drills.js; reuses the attempt-4 drill drawings.
// Each still = one beat of script r1 at its time, with its caption, and the render-time detail fix the owner chose
// ("fix at render"): every beat gets 2-3 clearly different hues (olive snake scales, yellow fat, blue-grey nerve sheath,
// purple bruise, blue antibodies) so it can pass pixel_detail's 24-colour gate.
const CAPS = {
  1: 'WHAT HAPPENS INSIDE YOU?',
  2: 'VENOM GOES INTO THE TISSUE, NOT STRAIGHT INTO BLOOD.',
  3: 'MUCH OF IT TRAVELS IN LYMPH.',
  4: 'MOVING PUMPS LYMPH. STAY STILL.',
  5: "VIPERS: TISSUE DAMAGE AND BLOOD THAT CAN'T CLOT.",
  6: "VIPERS: TISSUE DAMAGE AND BLOOD THAT CAN'T CLOT.",
  7: 'COBRAS AND KRAITS: THE NERVES STOP TALKING TO THE MUSCLES.',
  8: 'COBRAS AND KRAITS: THE NERVES STOP TALKING TO THE MUSCLES.',
  9: "ANTIVENOM NEUTRALISES VENOM. IT CAN'T UNDO DAMAGE ALREADY DONE.",
  10: 'EFFECTS CAN BUILD OVER HOURS. GO STRAIGHT TO HOSPITAL.',
};
function wrapCap(P, str, maxw, s) { const words = String(str).toUpperCase().split(/\s+/), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (P.textWidth(t, s) > maxw && cur) { lines.push(cur); cur = w } else cur = t } if (cur) lines.push(cur); return lines }
// caption: pixel font at 2x, white on a dark band, bottom edge at 80% of the height (inside the platform-safe band 12-80%)
function caption(P, str) { const s = 2, lines = wrapCap(P, str, P.w - 24, s), lh = 9 * s, bottom = Math.round(P.h * .8) - 4, top = bottom - lines.length * lh - 8;
  P.layer(() => P.rect(0, top, P.w, bottom - top + 4, '#0b0b0e'), P.coverLayer(.82)); P.rect(0, top, P.w, 1, '#3a3a48');
  lines.forEach((ln, i) => P.text(ln, P.w / 2, top + 6 + i * lh, SF.white, { outline: SF.ink, align: 'center', scale: s })) }
function fatBand(P, y0) { pxFat(P, x => y0, x => P.h, 9, 0, P.w, 9) }
function sheath(P, x0, x1, y) { const B = pxRamp('#6f8aa3', 5, { shift: 14 }); P.rect(x0, y - 22, x1 - x0, 4, B[1]); P.rect(x0, y - 21, x1 - x0, 1, B[3]); P.rect(x0, y + 19, x1 - x0, 4, B[1]); P.rect(x0, y + 22, x1 - x0, 1, B[0]) }

// ---- still 1: the hook. A pixel snake strikes a work boot on a dark grid (original drawing) ----------------------------
function snakeBody(P, pts, r) { const sc = pxRamp('#6b7a3a', 6, { shift: 18 }), belly = pxRamp('#c9b98a', 4);
  pts.forEach(([x, y], i) => { const rr = r * (0.55 + 0.45 * Math.min(1, i / 6)); pxBall(P, x, y, rr, sc, { squash: .9 }); if (i % 2) P.rect(x - 2, y - 2, 3, 3, sc[1]); P.px(x - 1, y + Math.round(rr * .6), belly[2]) }) }
function drawHook(P, t) {
  pxSky(P, 26, 300, ['#141a33', '#1f2a4a', '#2f3f5e', '#4a5a6e', '#7a7a6a']); pxStars(P, t, 30, 150);
  for (let x = 0; x < P.w; x++) { const hgt = 24 + 10 * Math.sin(x * .03) + 6 * Math.sin(x * .11); P.rect(x, 300 - hgt, 1, hgt, '#2e3a2a'); P.rect(x, 300 - hgt, 1, 1, '#4a5a3a') }   // far hills
  for (let i = 0; i < 70; i++) { const gx = pxHash(i * 5) * P.w | 0, gh = 4 + pxHash(i * 9) * 9 | 0; P.line(gx, 300, gx + (i % 3) - 1, 300 - gh, i % 2 ? '#5f7a3a' : '#7f9a4a', 1) }   // grass tufts
  const ground = pxRamp('#7a5a3a', 6, { shift: 14 }); P.rect(0, 300, P.w, P.h - 300, ground[2]); P.layer(() => pxBlotches(P, 0, 300, P.w, 180, ground[3], 141, 50)); P.layer(() => pxBlotches(P, 0, 300, P.w, 180, ground[1], 143, 30));
  for (let i = 0; i < 40; i++) P.rect(pxHash(i * 3) * P.w, 302 + pxHash(i * 7) * 170, 2, 1, ground[4]);
  // the boot: leather in a 6-tone ramp, sole, laces
  const L = pxRamp('#7b4a2a', 6, { shift: 16 });
  P.outline(L[0], () => { P.poly([[150, 170], [196, 170], [200, 262], [258, 276], [262, 304], [140, 304], [142, 230]], L[3]);
    P.poly([[150, 170], [166, 170], [160, 300], [140, 304], [142, 230]], L[4]); P.rect(136, 298, 130, 10, '#2b2420'); P.rect(136, 298, 130, 2, '#4a3f38') });
  for (let i = 0; i < 6; i++) { P.line(158, 182 + i * 13, 190, 188 + i * 13, '#e8dcc0', 2); P.line(158, 188 + i * 13, 190, 182 + i * 13, '#c9bb9b', 1) }
  P.rect(150, 168, 48, 5, L[5]);
  // the snake: coiled body on the ground, the head lunging at the boot, mouth open, fangs out
  const k = ez(clamp01((t - .4) / .35)), coil = []; for (let i = 0; i < 26; i++) { const a = i * .42; coil.push([62 + Math.cos(a) * (30 - i * .7), 300 - 8 + Math.sin(a) * (12 - i * .2) - i * .6]) }
  const neck = []; const hx = 70 + 70 * k, hy = 250 - 10 * k; for (let i = 0; i <= 10; i++) { const u = i / 10; neck.push([coil[25][0] + (hx - coil[25][0]) * u, coil[25][1] + (hy - coil[25][1]) * u - Math.sin(u * Math.PI) * 26]) }
  snakeBody(P, coil.concat(neck), 9);
  const H = pxRamp('#6b7a3a', 6, { shift: 18 });
  P.outline(H[0], () => { P.poly([[hx - 8, hy - 10], [hx + 16, hy - 8], [hx + 26, hy - 2], [hx + 10, hy + 2], [hx - 8, hy + 2]], H[3]); P.poly([[hx - 8, hy + 4], [hx + 10, hy + 6], [hx + 22, hy + 14], [hx - 6, hy + 10]], H[2]) });
  P.rect(hx + 6, hy - 6, 3, 3, '#f2d24a'); P.px(hx + 7, hy - 5, '#1a1410');
  for (const fx of [hx + 18, hx + 12]) P.poly([[fx, hy + 1], [fx + 3, hy + 1], [fx + 2, hy + 9]], '#f4ecd6');
  if (k > .9) { pxTarget(P, 150, 262, 1.0, t); P.spark(146, 260, .75, t, SF.white) }
  if (k > .1 && k < .95) for (let g = 1; g <= 3; g++) P.layer(() => pxBall(P, hx - g * 14, hy + g * 2, 7, H), P.coverLayer(.45 - g * .12));
  pxTopBand(P, 26); pxChip(P, 'slow') }

// ---- still 10: the takeaway. Pull back to the boot; a clock runs through hours; a hospital sign appears ---------------
function drawTakeaway(P, t) {
  drawHook(P, 1.4); P.layer(() => P.rect(0, 26, P.w, P.h, '#0b0b0e'), P.coverLayer(.35));
  const C = pxRamp('#e9e3d0', 6, { shift: 12 }), cx = 70, cy = 110, r = 30;
  pxBall(P, cx, cy, r + 4, pxRamp('#8a6a3a', 5)); pxBall(P, cx, cy, r, C, { shine: false });
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283; P.rect(cx + Math.cos(a) * (r - 4) - 1, cy + Math.sin(a) * (r - 4) - 1, 2, 2, '#4a3f38') }
  const hr = t * .9, mn = t * 10.8; P.line(cx, cy, cx + Math.sin(hr) * 14, cy - Math.cos(hr) * 14, '#2b2420', 3); P.line(cx, cy, cx + Math.sin(mn) * 22, cy - Math.cos(mn) * 22, '#2b2420', 2); P.rect(cx - 2, cy - 2, 4, 4, '#a8372a');
  const B = pxRamp('#d8dde6', 6, { shift: 12 }); pxBox(P, 168, 64, 74, 70, B);
  for (let i = 0; i < 6; i++) P.rect(176 + (i % 3) * 20, 90 + Math.floor(i / 3) * 20, 12, 12, i % 2 ? '#7fb7e0' : '#a9d3f0');
  pxBox(P, 184, 40, 40, 22, pxRamp('#2f6fb3', 5)); P.text('H', 201, 46, '#ffffff', { scale: 2 });
  pxTopBand(P, 26); pxChip(P, 'ff', 'HOUR ' + Math.max(1, Math.floor(t)), {}) }

// ---- end card: sources, in the pixel font on the grid ------------------------------------------------------------------
function drawCard(P) { pxGrid(P, 16); P.rect(0, 0, P.w, 26, SF.bg);
  const L = ['FACTS FROM:', 'WHO SNAKEBITE FACT SHEET', '(17 SEP 2026)', 'WHO SNAKEBITE Q&A (2019)', 'PLOS NTD 2014, 2016', 'SCI REP 2019', 'TOXINS 2019', 'TH OPEN 2023'];
  L.forEach((ln, i) => P.text(ln, P.w / 2, 130 + i * 22, i ? SF.white : SF.yellow, { outline: SF.ink, align: 'center', scale: i ? 1 : 2 }));
  P.text('NOT MEDICAL ADVICE. IF BITTEN,', P.w / 2, 330, SF.dim, { align: 'center' }); P.text('GET TO A HOSPITAL.', P.w / 2, 342, SF.dim, { align: 'center' }) }

const BOARD = {   // still -> [drawing, time inside the drill, caption]
  1: P => drawHook(P, 1.15),
  2: P => { drillCutaway4(P, 2.4, '4'); fatBand(P, 430) },
  3: P => drillLymph4(P, 1.0, '4B'),
  4: P => { drillLymph4(P, 2.8, '4B'); fatBand(P, 420) },
  5: P => drillViper4(P, 2.6, '4'),
  6: P => { drillViper4(P, 5.2, '4'); fatBand(P, 440) },
  7: P => { drillNerve4(P, 2.8, '4'); sheath(P, -4, 128, 220) },
  8: P => { window.METER_Y = 238; drillNerve4(P, 5.6, '4') },
  9: P => { drillAntibody4(P, 3.6, '4'); fatBand(P, 455) },
  10: P => drawTakeaway(P, 2.6),
  11: P => drawCard(P),
};
S.board = (u, ts, d, args) => { const P = SK, n = args.p; BOARD[n](P); if (CAPS[n]) caption(P, CAPS[n]); pxBlitZoom(P, P.w / 2, P.h / 2, 1) };
