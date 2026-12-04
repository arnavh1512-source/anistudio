// Inside a Snakebite: the film (step 6). Loaded after drills/drills.js and board/board.js. One scene, film time ts (s);
// each shot plays a stretch of it. Beats and captions from script r1; drawings from the attempt-4 drills; detail fixed at render
// (owner, 2026-12-04): extra hues where a beat measured under 24 colours (the hook: moon, rocks, flowers; the face: lamp light).
window.LYMPH_SPLIT = 4.0;
function hookExtras(P, t) {
  pxBall(P, 214, 70, 13, pxRamp('#efe6c0', 5)); pxGlow(P, 214, 70, 30, '#3d4370', .4);
  const R = pxRamp('#8a8a94', 5); for (const [x, y, r] of [[30, 318, 9], [238, 330, 12], [110, 340, 7]]) pxBall(P, x, y, r, R, { squash: .7 });
  for (let i = 0; i < 9; i++) { const x = 18 + i * 29 + (i % 2) * 6, y = 296 - (i % 3) * 2; P.line(x, y + 8, x, y, '#5f7a3a', 1); pxBall(P, x, y, 2, i % 2 ? pxRamp('#f2d24a', 3) : pxRamp('#e8e2f0', 3)) } }
function faceExtras(P) { pxGlow(P, 40, 70, 34, '#f2c14e', .45); P.rect(34, 40, 12, 18, '#c9a46a'); pxBall(P, 40, 64, 7, pxRamp('#ffe08a', 4)) }
const FILM = [   // [from, to, draw(P, t), caption]
  [0.0, 5.0, (P, t) => { drawHook(P, t - 1.0); hookExtras(P, t) }, 1],
  [5.0, 12.0, (P, t) => { drillCutaway4(P, t - 5.0, '4'); fatBand(P, 430) }, 2],
  [12.0, 20.0, (P, t) => { drillLymph4(P, t - 12.0, '4B'); if (t >= 16) fatBand(P, 420) }, t => t < 16 ? 3 : 4],
  [20.0, 26.0, (P, t) => drillViper4(P, (t - 20.0) * .5, '4'), 5],
  [26.0, 32.0, (P, t) => { drillViper4(P, 3.0 + (t - 26.0) * .65, '4'); fatBand(P, 440) }, 6],
  [32.0, 38.0, (P, t) => { drillNerve4(P, (t - 32.0) * .6, '4'); sheath(P, -4, 128, 220) }, 7],
  [38.0, 44.0, (P, t) => { window.METER_Y = 238; drillNerve4(P, 3.6 + (t - 38.0) * .4, '4'); faceExtras(P) }, 8],
  [44.0, 52.0, (P, t) => { drillAntibody4(P, (t - 44.0) * .5, '4'); fatBand(P, 455) }, 9],
  [52.0, 58.5, (P, t) => drawTakeaway(P, 1 + Math.floor((t - 52.0) * 2) / 2), 10],
  [58.5, 62.0, (P, t) => drawCard(P), 0],
];
S.snkfilm = (u, ts, d, args) => { const P = SK, b = FILM.find(f => ts < f[1]) || FILM[FILM.length - 1];
  b[2](P, ts); const c = typeof b[3] === 'function' ? b[3](ts) : b[3]; if (c) caption(P, CAPS[c]); pxBlitZoom(P, P.w / 2, P.h / 2, 1) };

// ---- pixel-adapted contact and identity checks (contact_audit.py reads window.AUDIT after each frame is drawn) -------------
// Stick checks map world points through cam(); pixel checks are in art pixels on the stage, and two of them read the
// drawn pixels: "only venom is green" and "the antibody blues appear only in the antivenom beat" (the palette rule).
const A6SET = new Set(['#123a66', '#1d4f8a', '#2f74c4', '#4aa3ff', '#7fc0ff', '#b5dcff']);
const GREEN_OK = new Set([...V6, ...VEN, ...V6.map(q => pixShade(q, -.38))]);
const hex = (r, g, b) => '#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('');
window.AUDIT = t => { const P = SK, out = [], b = FILM.find(f => t < f[1]) || FILM[FILM.length - 1], c = typeof b[3] === 'function' ? b[3](t) : b[3];
  if (c) { const lines = wrapCap(P, CAPS[c], P.w - 24, 2), bottom = Math.round(P.h * .8) - 4, top = bottom - lines.length * 18 - 8;
    out.push({ kind: 'floor', what: 'caption bottom inside the phone-safe band (art px)', y: bottom + 4, floor: Math.round(P.h * .8), max: 0 });
    out.push({ kind: 'floor', what: 'caption top below the top 12% (art px)', y: Math.round(P.h * .12) - top, floor: 0, max: 0 }) }
  if (t >= 5 && t < 12 && window.AUDIT_PTS) { const vm = pxSurf(112 + 210, 3);
    window.AUDIT_PTS.forEach(([x, y], i) => out.push({ kind: 'floor', what: `venom pool ${i + 1} stays above the blood vessel (art px)`, y, floor: vm(x) - 26, max: 0 })) }
  const d = P.g.getImageData(0, 0, P.w, P.h).data; let offGreen = 0, abBlue = 0;
  for (let i = 0; i < d.length; i += 4) { const r = d[i], g = d[i + 1], bl = d[i + 2], h = hex(r, g, bl);
    if (g > r + 30 && g > bl + 20 && !GREEN_OK.has(h)) offGreen++; if (A6SET.has(h)) abBlue++ }
  out.push({ kind: 'floor', what: 'only venom is green: off-palette green pixels', y: offGreen, floor: 0, max: 0 });
  if (t < 44 || t >= 52) out.push({ kind: 'floor', what: 'antibody blues only in the antivenom beat: pixels outside it', y: abBlue, floor: 0, max: 0 });
  return out };
