// Inside a Snakebite: drills for the new visuals (step 4 of the owner's pixel pilot brief, 2026-12-04).
// One shot per drill; args.drill picks it, args.v the attempt/variant. Stage 270x480 art px at 4x (1080x1920).
// References studied (craft only, nothing copied): reference-ig-07 (a tip entering a layered skin cutaway, particles released
// from the tip), reference-ig-06 (clotting: thin cream strands with beads building a mesh over a platelet plug),
// reference-ig-04 (a nerve as a segmented tube with sparks travelling inside it). All sprites here are our own.
// Colour rule: venom is always VEN (green), antibodies always ANT (blue); lymph is pale cream so venom reads on it.
const SK = pixelStage(4), SF = PIXPAL.flesh;
const VEN = ['#1f5e2a', '#2f8f3a', '#5fd35a', '#a8f08e'];          // venom: outline, shade, body, light
const ANT = ['#1d4f8a', '#2f74c4', '#4aa3ff', '#b5dcff'];          // antibody: outline, shade, body, light
const LYM = ['#8a7d5c', '#d9cfae', '#f3ecd4', '#fffaf0'];          // lymph tube: wall, fluid, glow, core
const IVORY = pxRamp('#ece0bf', 5, { shift: 12 });                  // fangs
const ez = u => u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u);
const clamp01 = u => Math.max(0, Math.min(1, u));
function venomDot(P, x, y, r = 2.2, dim = 0) { pxBall(P, x, y, r, dim > 0 ? VEN.map(c => pixShade(c, -.35 * dim)) : VEN) }

// ---- D1 the pixel cutaway: skin layers, fangs entering, venom pooling in the tissue (not the vessel) ------------------------
// Studied from ig-07 at 4.0 s and 5.4 s: the instrument enters at ~20 degrees from vertical, thick with a dark core and a light
// rim, SLOW chip while it goes in; particles leave at the tip and spread a short way. Not taken: the proboscis shape, the
// teal saliva colour (teal is not our venom), its framing.
function fang(P, bx, by, tx, ty, w, t, flow) { // base (bx, by) wide, tip (tx, ty); a curved ivory tooth with a venom canal
  const nx = -(ty - by), ny = tx - bx, L = Math.hypot(nx, ny) || 1, ux = nx / L * w / 2, uy = ny / L * w / 2, bend = 4;
  const mid = [(bx + tx) / 2 + ux * .6 + bend, (by + ty) / 2 + uy * .6];
  P.outline(IVORY[0], () => {
    P.poly([[bx - ux, by - uy], [bx + ux, by + uy], [mid[0] + ux * .6, mid[1] + uy * .6], [tx, ty], [mid[0] - ux * .9, mid[1] - uy * .9]], IVORY[2]);
    P.poly([[bx - ux, by - uy], [bx - ux * .2, by - uy * .2], [mid[0] - ux * .2, mid[1] - uy * .2], [tx, ty], [mid[0] - ux * .9, mid[1] - uy * .9]], IVORY[3]);  // lit left face
  });
  P.line(bx - ux * .55, by - uy * .55, tx - (tx - bx) * .12, ty - (ty - by) * .12, IVORY[4], 1);              // rim light
  for (let k = 0; k < 9; k++) { const u = ((k / 9 + (flow ? t * 1.4 : 0)) % 1); if (u > .88) continue;       // venom moving down the canal
    const x = bx + (tx - bx) * u + ux * .1, y = by + (ty - by) * u + uy * .1; P.rect(x, y, 2, 2, flow ? VEN[2] : VEN[1]) } }
function drillCutaway(P, t, v) {
  P.begin(SF.bg);
  const sec = pxSkinSection(P, t, { top: 118, size: 1.7, vesselAt: 128, vesselR: 12, lymphAt: 210, fatAt: 300, flow: 18, nerve: false });
  const vTop = x => sec.vessel(x) - 14;                             // the venom must stay above this (into tissue, not blood)
  const T_IN = .35, T_STOP = 1.25, T_OUT = 3.25, T_GONE = 3.75;
  const tipY0 = 60, tipY1 = sec.epiBottom(120) + 26;                 // tips stop in the dermis, well above the vessel
  const k = t < T_OUT ? ez((t - T_IN) / (T_STOP - T_IN)) : 1 - ez((t - T_OUT) / (T_GONE - T_OUT));
  const tips = [[104, 0], [150, 0]];
  for (const [tx0] of tips) { const ty = tipY0 + (tipY1 - tipY0) * k, tx = tx0 + (ty - tipY0) * .32;   // ~18 degrees from vertical
    if (t < T_GONE) fang(P, tx - (ty + 40) * .32 + tx0 * 0, -40, tx, ty, 12, t, t > T_STOP && t < T_OUT);
    if (t > T_IN + .55 && t < T_IN + .75) P.spark(tx, sec.surface(tx), T_IN + .55, t, SF.white) }
  // venom: drops leave each tip after it stops and spread into a pool in the tissue
  const pools = tips.map(([tx0]) => [tx0 + (tipY1 - tipY0) * .32, tipY1 + 4]);
  for (let i = 0; i < 46; i++) { const p = pools[i % 2], born = T_STOP + .1 + pxHash(i * 3) * 1.7, u = clamp01((t - born) / .9); if (u <= 0) continue;
    const a = pxHash(i * 7) * 6.283, d = 4 + pxHash(i * 11) * 20, x = p[0] + Math.cos(a) * d * ez(u), y0 = p[1] + Math.sin(a) * d * .55 * ez(u) + 2 * Math.sin(t * 2 + i) * u;
    const y = Math.min(y0, vTop(x)); venomDot(P, x, y, 1.6 + pxHash(i * 13) * 1.2) }
  window.AUDIT_PTS = pools;                                          // for the contact check: venom above the vessel
  pxMotes(P, t, 22);
  pxTopBand(P, 26); pxChip(P, t < T_OUT ? 'slow' : 'play');
  if (t > 2.0) pxLabel(P, 'VENOM', 'INTO TISSUE', [pools[1][0] + 6, pools[1][1] - 4], [150, 70], 2.0, t);
}

// ---- D2 lymph flow, and the still vs moving limb comparison -------------------------------------------------------------
// v 'A': the comparison as a side panel at the same time as the flow (the owner's draft); v 'B': flow first, then the
// comparison full frame (one idea at a time, the r1 evaluation's proposal). Studied from ig-07 HOUR frames: thin vessels run
// up through the dermis and cells travel inside them in single file.
function lymphTube(P, pts, r, glow) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]];
    P.line(a[0], a[1], b[0], b[1], LYM[0], 2 * r + 3) }
  for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; P.line(a[0], a[1], b[0], b[1], glow ? LYM[2] : LYM[1], 2 * r + 1) }
  for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]]; P.line(a[0] - 1, a[1], b[0] - 1, b[1], LYM[3], 1) } }
function along(pts, u) { const seg = []; let L = 0; for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]); seg.push(l); L += l }
  let d = clamp01(u) * L; for (let i = 0; i < seg.length; i++) { if (d <= seg[i]) { const f = d / seg[i]; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f] } d -= seg[i] }
  return pts[pts.length - 1] }
function lymphView(P, t, x0, y0, w, h) {   // dermis with three lymph vessels joining and running up toward the heart (screen up)
  const top = x => y0, bot = x => y0 + h; pxDermis(P, top, bot, 11, x0, x0 + w); pxSpecks(P, top, bot, 1 / 260, 13, x0, x0 + w);
  const cx = x0 + w * .5, paths = [[[x0 + w * .18, y0 + h], [x0 + w * .28, y0 + h * .7], [cx - 6, y0 + h * .45], [cx, y0 + h * .2], [cx, y0]],
    [[x0 + w * .55, y0 + h], [x0 + w * .52, y0 + h * .72], [cx + 2, y0 + h * .45], [cx, y0 + h * .2], [cx, y0]],
    [[x0 + w * .9, y0 + h], [x0 + w * .78, y0 + h * .7], [cx + 8, y0 + h * .45], [cx, y0 + h * .2], [cx, y0]]];
  paths.forEach((p, j) => lymphTube(P, p, 3, true));
  // the venom pool at the bottom feeds green dots into each vessel; they travel up in single file
  pxBlob(P, x0 + w * .5, y0 + h - 6, 30, 8, VEN[1], 5, { rough: .3 }); pxBlob(P, x0 + w * .5, y0 + h - 7, 22, 5, VEN[2], 6, { rough: .3 });
  paths.forEach((p, j) => { for (let i = 0; i < 6; i++) { const u = ((t * .16 + i / 6 + j * .07) % 1); const [x, y] = along(p, u); venomDot(P, x, y, 1.8) } });
  // arrow and text: toward the heart
  const ax = cx, ay = y0 + 8; P.poly([[ax - 6, ay + 8], [ax, ay], [ax + 6, ay + 8]], SF.white); P.text('TO HEART', ax + 10, ay + 1, SF.white, { outline: SF.ink }) }
function leg(P, x, y, s, bend, side) {   // a simple pixel leg from hip (x, y) down: thigh and shin as lit polygons; bend 0-1 = knee forward
  const ramp = pxR('#e4aa91', 5, { shift: 14 }), th = 60 * s, sh = 62 * s, a1 = -.1 + .55 * bend, a2 = a1 - .9 * bend;
  const knee = [x + Math.sin(a1) * th, y + Math.cos(a1) * th], ank = [knee[0] + Math.sin(a2) * sh, knee[1] + Math.cos(a2) * sh];
  P.outline(ramp[0], () => { P.line(x, y, knee[0], knee[1], ramp[2], Math.round(16 * s)); P.line(knee[0], knee[1], ank[0], ank[1], ramp[2], Math.round(12 * s));
    P.rect(ank[0] - 4 * s, ank[1] - 3 * s, 16 * s, 7 * s, ramp[1]); P.line(x - 5 * s, y, knee[0] - 5 * s, knee[1], ramp[3], Math.round(3 * s)) });
  return [ank, knee, [x, y]] }
function comparison(P, t, x0, y0, w, h, s) {  // two legs side by side; the moving one walks in place and its venom dot climbs faster
  P.rect(x0, y0, w, h, SF.bg2); const lx = [x0 + w * .28, x0 + w * .72], hip = y0 + h * .22;
  const walk = Math.max(0, Math.sin(t * 2 * Math.PI / 1.0));
  [0, 1].forEach(j => { const pts = leg(P, lx[j], hip, s, j ? walk : 0, j); const path = [[pts[0][0] + 2 * s, pts[0][1] - 4 * s], [pts[1][0] + 2 * s, pts[1][1]], [pts[2][0] + 2 * s, pts[2][1] + 4 * s]];
    lymphTube(P, path, Math.max(1, Math.round(1.4 * s)), true);
    const u = j ? (t * .28 + .18 * Math.max(0, Math.sin(t * 2 * Math.PI / 1.0 - .6))) % 1 : (t * .07) % 1;   // moving: faster, in pushes with each step
    const [vx, vy] = along(path, u); venomDot(P, vx, vy, Math.max(1.6, 2 * s));
    P.text(j ? 'MOVING' : 'STILL', lx[j], y0 + h - 14 * Math.max(1, s * .8), j ? SF.yellow : SF.white, { outline: SF.ink, align: 'center', scale: s >= 1.4 ? 2 : 1 }) }) }
function drillLymph(P, t, v) {
  P.begin(SF.bg); pxTopBand(P, 26);
  if (v === 'A') { lymphView(P, t, 0, 26, P.w, P.h - 26); P.rect(150, 300, 116, 150, SF.ink); comparison(P, t, 152, 302, 112, 146, .55) }
  else if (t < 2.0) lymphView(P, t, 0, 26, P.w, P.h - 26);
  else comparison(P, t - 2.0, 0, 26, P.w, P.h - 26, 1.6);
  pxMotes(P, t, 14); pxChip(P, 'play', v);
}

// ---- D3 vipers: cells burst, the area swells and bruises, then a chain of clotting links snaps ------------------------
// Studied from ig-06 at 15 s and 17 s: clotting is drawn as thin cream strands with bead nodes that build a mesh, each strand
// 1-2 px, beads 2-3 px, over a spiky platelet plug. Here the mesh is shown forming and then snapping link by link where venom
// touches it, and red cells spill through the gap. Not taken: its nose and face, its framing.
function cellPink(P, x, y, r, seed) { pxBall(P, x, y, r, pxR('#e7a3ad', 5, { shift: 16 }), { squash: .86 }); pxBall(P, x + 1, y, Math.max(1, r * .32), pxR('#3e6e62', 3)) }
function drillViper(P, t, v) {
  P.begin(SF.bg);
  // top: tissue near the bite. venom spreads in a ring; cells inside it burst (fragments fly, spark); the surface domes; a bruise
  const R0 = 6 + 46 * ez(t / 3.2), sw = 14 * ez((t - .6) / 2.6), cx = 135, cy = 120;
  const s0 = pxSurf(50, 1.5, x => sw * Math.exp(-(((x - cx) / 70) ** 2))), s1 = x => s0(x) + 30, s2 = x => 200;
  for (let x = 0; x < P.w; x++) P.rect(x, 26, 1, s0(x) - 26, SF.bg);
  pxDermis(P, s1, s2, 21); pxEpidermis(P, s0, 30, 0, P.w, 8, 7);
  const bruise = ez((t - 1.0) / 2.4); if (bruise > 0) P.layer(() => pxBlob(P, cx, cy - 10, 70 * bruise + 10, 40 * bruise + 6, '#6d3a63', 31, { rough: .3 }), P.coverLayer(.55 * bruise));
  for (let i = 0; i < 26; i++) { const x = 20 + (i % 9) * 29 + (Math.floor(i / 9) % 2) * 14, y = s1(x) + 14 + Math.floor(i / 9) * 22; if (y > 196) continue;
    const d = Math.hypot(x - cx, (y - cy) * 1.6), hit = d < R0, tb = hit ? (d - 6) / 46 * 3.2 : 99;
    if (!hit || t < tb + .25) cellPink(P, x, y, 6 + (hit ? 1.5 * ez((t - tb) / .25) : 0), i);
    else { const u = clamp01((t - tb - .25) / .5); for (let q = 0; q < 6; q++) { const a = q / 6 * 6.283 + i, r = 3 + 9 * ez(u); pxDebris(P, x + Math.cos(a) * r, y + Math.sin(a) * r, i * 7 + q, .7) }
      P.spark(x, y, tb + .25, t, SF.white) } }
  for (let i = 0; i < 40; i++) { const a = pxHash(i * 3) * 6.283, d = pxHash(i * 5) * R0; venomDot(P, cx + Math.cos(a) * d, cy + Math.sin(a) * d * .6, 1.6) }
  // bottom: a vessel with a tear; clotting links form a mesh across it, then snap one by one as venom reaches them
  const vm = x => 330, r = 30; pxDermis(P, x => 205, x => P.h, 23);
  for (let x = 0; x < P.w; x++) { P.rect(x, vm(x) - r - 2, 1, 2 * r + 5, SF.vEdge); P.rect(x, vm(x) - r + 1, 1, 2 * r - 1, SF.blood) }
  P.rect(118, vm(0) - r - 2, 34, 4, SF.der[0]);                      // the tear in the top wall
  const links = []; for (let i = 0; i < 9; i++) links.push([[112 + i * 6, vm(0) - r - 4 + (i % 2) * 6], [118 + i * 6, vm(0) - r + 2 - (i % 2) * 6]]);
  const T_FORM = 3.0, T_SNAP = 3.9;
  links.forEach(([a, b], i) => { const born = T_FORM + i * .07, snap = T_SNAP + i * .22; if (t < born) return;
    if (t < snap) { P.line(a[0], a[1], b[0], b[1], '#f3e2b0', 1); P.rect(a[0] - 1, a[1] - 1, 3, 3, '#f8eecb'); P.rect(b[0] - 1, b[1] - 1, 2, 2, '#c9b07a') }
    else { const u = clamp01((t - snap) / .5), drop = 10 * u * u, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      P.line(a[0], a[1] + drop, m[0] - 2, m[1] + drop + 2, '#c9b07a', 1); P.line(m[0] + 2, m[1] + drop * 1.3 + 2, b[0], b[1] + drop * 1.3, '#c9b07a', 1); P.spark(m[0], m[1], snap, t, SF.yellow);
      venomDot(P, m[0], m[1] - 3 + drop, 1.6) } });
  const n = Math.round(30 * ez((t - T_SNAP) / 2)); for (let i = 0; i < 60; i++) { const L = P.w + 20, x = -10 + ((pxHash(i * 5) * L + t * 30) % L), y = vm(x) + (pxHash(i * 9) - .5) * r * 1.3; pxRBC(P, x, y, 4, i + t * 3) }
  for (let i = 0; i < n; i++) { const u = clamp01((t - T_SNAP - i * .06) / 1.2); pxRBC(P, 128 + (pxHash(i) - .5) * 30 * u, vm(0) - r - 6 - u * (20 + pxHash(i * 3) * 30), 3, i) }
  pxTopBand(P, 26); pxChip(P, 'play', 'VIPER');
  if (t > T_SNAP + .3) pxLabel(P, 'CLOTTING', 'SNAPS', [120, vm(0) - r - 2], [150, 236], T_SNAP + .3, t);
}

// ---- D4 the nerve-muscle gap, then the drooping eyelids, face and breathing --------------------------------------------
// Studied from ig-04 at 9.5 s and 12.5 s: the nerve is a thick tube of cream segments with dark nodes, sparks travel inside it,
// small markers sit at the gaps. Here the signal crosses a gap to a muscle (the muscle twitches) until venom plugs the gap,
// then signals fizzle and the muscle goes slack. Not taken: its elbow and room, its labels, its bone.
function nerveFiber(P, x0, x1, y, t) { const seg = 22; P.rect(x0, y - 7, x1 - x0, 15, '#3b2b25');
  for (let x = x0; x < x1 - 4; x += seg) { const w = Math.min(seg - 3, x1 - x - 2); pxBox(P, x, y - 6, w, 12, pxRamp('#e9d3a1', 5, { shift: 10 }), { side: 0, top: 3, outline: false }) }
  P.rect(x0, y - 1, x1 - x0, 2, '#5b4636') }
function muscle(P, x0, y0, w, h, contract, slack) {   // stripes compress on a twitch and sag when slack
  const ramp = pxR('#b8323f', 5, { shift: 16 }); P.outline(ramp[0], () => P.rect(x0, y0 + slack * 6, w - contract * 6, h - slack * 3, ramp[2]));
  for (let i = 0; i < 9; i++) { const x = x0 + 4 + i * ((w - contract * 6 - 8) / 8); P.line(x, y0 + 3 + slack * 6, x + slack * 3, y0 + h - 3 - slack * 3, ramp[3], 1) }
  P.rect(x0 + 2, y0 + 2 + slack * 6, w - contract * 6 - 4, 2, ramp[4]) }
function face(P, cx, cy, lid, slack, breathe) {   // an original round pixel face (not a real person): lids drop (0-1), mouth/jaw slack
  const ramp = pxR('#e4aa91', 5, { shift: 14 });
  const chestY = cy + 46 - breathe * 3; P.outline(ramp[0], () => { P.poly([[cx - 34, cy + 96], [cx - 28, chestY], [cx + 28, chestY], [cx + 34, cy + 96]], '#3e6e8a'); });
  pxBall(P, cx, cy, 26, ramp, { squash: 1.08 });
  for (const sx of [-10, 10]) { const ex = cx + sx, ey = cy - 4 + slack * 2; P.rect(ex - 4, ey - 2, 9, 5, '#f4f1ea'); P.rect(ex - 1, ey - 1, 3, 3, '#2b2420');
    const lh = Math.round(1 + lid * 4); P.rect(ex - 5, ey - 3, 11, lh, ramp[2]); P.rect(ex - 5, ey - 3 + lh, 11, 1, ramp[0]);
    P.line(ex - 5, ey - 7 + slack * 3, ex + 5, ey - 7 + (sx < 0 ? slack * 2 : slack * 2), '#4a3428', 1) }
  const my = cy + 13 + slack * 3; P.line(cx - 7, my - (1 - slack) * 1, cx, my + slack * 2, '#7d3b33', 1); P.line(cx, my + slack * 2, cx + 7, my - (1 - slack) * 1, '#7d3b33', 1) }
function drillNerve(P, t, v) {
  P.begin(SF.bg); pxTopBand(P, 26);
  const T_FACE = 3.6;
  if (t < T_FACE) {
    pxDermis(P, x => 26, x => P.h, 41); const y = 220, xEnd = 176, gap = 8;
    nerveFiber(P, -4, xEnd, y, t); pxBall(P, xEnd + 2, y, 9, pxRamp('#e9d3a1', 5, { shift: 10 }));     // the nerve ending
    const blocked = ez((t - 1.3) / .6);
    for (let i = 0; i < 10; i++) { const a = pxHash(i) * 6.283, born = 1.3 + i * .05, u = clamp01((t - born) / .5);  // venom settles into the gap
      if (u > 0) venomDot(P, xEnd + 12 + gap / 2 + (1 - u) * (20 + pxHash(i * 3) * 30) * Math.cos(a), y - 14 + i * 3 - (1 - u) * 26 * Math.sin(a), 1.6) }
    let twitch = 0;
    for (let k = 0; k < 6; k++) { const t0 = k * .6, u = (t - t0) / .45; if (u < 0 || u > 1.25) continue;
      if (u <= 1) { const x = -4 + (xEnd + 4) * u; P.rect(x - 3, y - 2, 6, 4, SF.yellow); P.rect(x - 1, y - 1, 2, 2, '#fffbe0') }
      else { const w = (u - 1) / .25, ok = t0 + .45 < 1.3; for (let q = 0; q < 4; q++) P.rect(xEnd + 12 + w * (gap + 4) * (ok ? 1 : .4), y - 6 + q * 4, 2, 2, ok ? SF.yellow : '#8a8a95');
        if (ok) twitch = Math.max(twitch, 1 - Math.abs(w - .5) * 2); else P.spark(xEnd + 14, y - 2, t0 + .45, t, '#b9b9c4') } }
    muscle(P, xEnd + 12 + gap + 4, y - 40, P.w - (xEnd + 16 + gap), 80, twitch, blocked * ez((t - 2.0) / 1.2));
    pxChip(P, 'play', 'NERVE');
    if (t > 2.2) pxLabel(P, 'SIGNAL', 'BLOCKED', [xEnd + 16, y - 10], [120, 120], 2.2, t);
  } else {
    const u = t - T_FACE; P.bands(0, 26, P.w, P.h - 26, [SF.bg2, SF.bg], true);
    const lid = ez(u / .9), slack = ez((u - .9) / .7), breathe = (1 - ez((u - 1.6) / .8)) * (.5 + .5 * Math.sin(u * 2 * Math.PI / 1.1));
    face(P, P.w / 2, 190, lid, slack, breathe);
    const stage = u < .9 ? 'EYELIDS' : u < 1.6 ? 'FACE' : 'BREATHING'; P.text(stage, P.w / 2, 330, SF.white, { outline: SF.ink, align: 'center', scale: 2 });
    pxChip(P, 'play', 'NERVE');
  }
  pxMotes(P, t, 12);
}

// ---- D5 antibodies latch onto venom --------------------------------------------------------------------------------------
// Blue Y antibodies drift in, turn their arms toward the nearest venom protein and lock on; caught venom dims. The burst cells
// on the left stay burst (the damage antivenom can't undo).
function venomProtein(P, x, y, t, i, caught) { const c = caught ? VEN.map(q => pixShade(q, -.4)) : VEN;
  for (let s = 0; s < 3; s++) { const a = t * .8 + i + s * 2.094; P.line(x, y, x + Math.cos(a) * 7, y + Math.sin(a) * 7, c[1], 2) }
  pxBall(P, x, y, 4.2, c) }
function antibody(P, x, y, ang, s = 1) { const ux = Math.cos(ang), uy = Math.sin(ang), L = 9 * s, A = 7 * s;   // stem points away from ang, arms toward it
  const fork = [x - ux * 2, y - uy * 2], stem = [fork[0] - ux * L, fork[1] - uy * L];
  const arm = (d) => [fork[0] + Math.cos(ang + d) * A, fork[1] + Math.sin(ang + d) * A];
  P.outline(ANT[0], () => { P.line(stem[0], stem[1], fork[0], fork[1], ANT[2], 3); for (const d of [-.6, .6]) { const e = arm(d); P.line(fork[0], fork[1], e[0], e[1], ANT[2], 3) } });
  P.line(stem[0], stem[1], fork[0], fork[1], ANT[3], 1); return [arm(-.6), arm(.6)] }
function drillAntibody(P, t, v) {
  P.begin(SF.bg); pxDermis(P, x => 26, x => P.h, 51); pxSpecks(P, x => 26, x => P.h, 1 / 260, 53);
  for (let i = 0; i < 5; i++) for (let q = 0; q < 5; q++) { const a = q / 5 * 6.283 + i; pxDebris(P, 28 + i * 9 + Math.cos(a) * 8, 300 + (i % 2) * 40 + Math.sin(a) * 8, i * 7 + q, .8) }   // damage stays
  P.text('DAMAGE STAYS', 18, 360, SF.dim, { outline: SF.ink });
  const ven = [[120, 150], [190, 210], [140, 280], [210, 330]];
  ven.forEach(([vx, vy], i) => { const T_LATCH = .8 + i * .55, ang0 = pxHash(i * 7) * 6.283;
    const x = vx + 3 * Math.sin(t + i), y = vy + 3 * Math.cos(t * .8 + i), caught = t > T_LATCH;
    venomProtein(P, x, y, caught ? T_LATCH : t, i, caught);
    for (const side of [0, 1]) { const ang = ang0 + side * 2.6, start = [x + Math.cos(ang) * 140, y + Math.sin(ang) * 140], dock = [x + Math.cos(ang) * 13, y + Math.sin(ang) * 13];
      const u = ez((t - (T_LATCH - .6 + side * .15)) / .6); if (u <= 0) continue;
      const ax = start[0] + (dock[0] - start[0]) * u, ay = start[1] + (dock[1] - start[1]) * u; antibody(P, ax, ay, ang + Math.PI);
      if (u >= 1) P.spark(dock[0] - Math.cos(ang) * 4, dock[1] - Math.sin(ang) * 4, T_LATCH + side * .15, t, SF.white) } });
  pxTopBand(P, 26); pxChip(P, 'play', 'ANTIVENOM');
  if (t > 1.6) pxLabel(P, 'ANTIBODY', 'LATCHES ON', [126, 146], [150, 70], 1.6, t);
  pxMotes(P, t, 12);
}

// =====================================================================================================================
// ATTEMPT 2 (2026-12-04). Defects found on attempt 1's frames against the references, and the fix for each:
//  cutaway: fangs read as needles (3-5 art px; ig-07's tip is ~12 px with a dark core and light rim) -> short, fat curved
//           fangs from a jaw edge at the top band; capillary loops removed so the venom pool can't be read as "in blood";
//           section enlarged (size 2.0) like the references' close framing.
//  lymph:   v A's side panel legs are ~25 px tall, unreadable -> layout B kept; dots and pool bigger; legs get a foot and a
//           hip; the background gets vessel, fat and specks (attempt 1 measured 5-9 colours; target >= 24).
//  viper:   cells read as eyeballs (round, pale ring, green dot) -> irregular cell blobs with a small dark nucleus; swelling
//           doubled; the clotting chain was ~6 px links -> a mesh of beaded strands 70 px wide over the tear (ig-06 scale);
//           the black gap between halves filled.
//  nerve:   flat red box for a muscle -> a bundle of rounded fibres with cross-stripes; signal packets 2x; face: eyes start
//           wide open, lids fall, brows and mouth sag, jaw drops; a breath meter flattens (the chest rise was 3 px).
//  antibody: sprites ~10 px on a phone -> venom proteins and Y antibodies drawn about 1.8x; background gains tones.
// =====================================================================================================================
function richTissue(P, y0, y1, seed) {   // dermis plus a small vessel, specks and a fat edge: more tones, still calm
  const top = x => y0, bot = x => y1; pxDermis(P, top, bot, seed); pxSpecks(P, top, bot, 1 / 200, seed + 2);
  pxVessel(P, pxSurf(y1 - 40, 2), 6, 0, { speed: 10, seed });
  pxFat(P, x => y1 - 22, bot, seed, 0, P.w, 7) }
function drillCutaway2(P, t, v) {
  P.begin(SF.bg);
  const sec = pxSkinSection(P, t, { top: 132, size: 2.0, vesselAt: 150, vesselR: 14, lymphAt: 250, fatAt: 330, flow: 16, nerve: false, capillaries: false });
  const vTop = x => sec.vessel(x) - 17;
  const T_IN = .35, T_STOP = 1.25, T_OUT = 3.25, T_GONE = 3.8, tipStop = sec.epiBottom(130) + 30;
  const k = t < T_OUT ? ez((t - T_IN) / (T_STOP - T_IN)) : 1 - ez((t - T_OUT) / (T_GONE - T_OUT));
  // the jaw edge: a dark scaled band at the top that drops with the strike
  const jawY = 30 + 64 * k; P.rect(0, 26, P.w, Math.max(0, jawY - 26), '#1d2a1f');
  for (let x = 0; x < P.w; x += 10) pxBall(P, x + 5, jawY - 4, 5, pxR('#4f6b3c', 4), { squash: .7 });
  const tips = [];
  for (const bx of [100, 160]) { const ty = jawY + 26 + (tipStop - jawY - 26) * k, tx = bx + 10 + (ty - jawY) * .18; tips.push([tx, ty]);
    if (t < T_GONE) fang(P, bx, jawY - 2, tx, ty, 18, t, t > T_STOP && t < T_OUT);
    P.spark(tx, sec.surface(tx), T_IN + .45, t, SF.white) }
  const pools = tips.map(([x, y]) => [x, Math.min(y + 5, vTop(x) - 4)]);
  for (let i = 0; i < 60; i++) { const p = pools[i % 2], born = T_STOP + .1 + pxHash(i * 3) * 1.7, u = clamp01((t - born) / .9); if (u <= 0) continue;
    const a = pxHash(i * 7) * 6.283, d = 4 + pxHash(i * 11) * 24, x = p[0] + Math.cos(a) * d * ez(u), y0 = p[1] + Math.sin(a) * d * .5 * ez(u) + 1.5 * Math.sin(t * 2 + i) * u;
    venomDot(P, x, Math.min(y0, vTop(x)), 2 + pxHash(i * 13) * 1.4) }
  window.AUDIT_PTS = pools; pxMotes(P, t, 22);
  pxTopBand(P, 26); pxChip(P, t < T_OUT ? 'slow' : 'play');
  if (t > 2.0) pxLabel(P, 'VENOM', 'INTO TISSUE', [pools[1][0] + 8, pools[1][1] - 4], [140, 110], 2.0, t, { until: 9 });
}
function leg2(P, x, y, s, bend) { const ramp = pxR('#e4aa91', 6, { shift: 14 }), th = 66 * s, sh = 64 * s, a1 = -.08 + .6 * bend, a2 = a1 - 1.0 * bend;
  const knee = [x + Math.sin(a1) * th, y + Math.cos(a1) * th], ank = [knee[0] + Math.sin(a2) * sh, knee[1] + Math.cos(a2) * sh];
  P.outline(ramp[0], () => { pxBall(P, x, y - 4 * s, 13 * s, ramp, { squash: .8, outline: false });
    P.line(x, y, knee[0], knee[1], ramp[3], Math.round(20 * s)); P.line(knee[0], knee[1], ank[0], ank[1], ramp[3], Math.round(14 * s));
    pxBall(P, knee[0], knee[1], 8 * s, ramp, { outline: false });
    P.poly([[ank[0] - 6 * s, ank[1] - 4 * s], [ank[0] + 20 * s, ank[1] + 2 * s], [ank[0] + 20 * s, ank[1] + 8 * s], [ank[0] - 6 * s, ank[1] + 8 * s]], ramp[2]);
    P.line(x - 7 * s, y, knee[0] - 6 * s, knee[1], ramp[4], Math.round(4 * s)); P.line(knee[0] - 5 * s, knee[1], ank[0] - 5 * s, ank[1], ramp[4], Math.round(3 * s)) });
  return [ank, knee, [x, y]] }
function drillLymph2(P, t, v) {
  P.begin(SF.bg); pxTopBand(P, 26);
  if (t < 2.0) { richTissue(P, 26, P.h, 61); const cx = P.w / 2, y0 = 26, h = P.h - 26 - 60;
    const paths = [[[40, y0 + h], [70, y0 + h * .7], [cx - 6, y0 + h * .45], [cx, y0 + h * .2], [cx, y0]], [[150, y0 + h], [146, y0 + h * .72], [cx + 2, y0 + h * .45], [cx, y0]],
      [[240, y0 + h], [210, y0 + h * .7], [cx + 8, y0 + h * .45], [cx, y0 + h * .2], [cx, y0]]];
    paths.forEach(p => lymphTube(P, p, 4, true));
    pxBlob(P, 140, y0 + h, 70, 12, VEN[1], 5, { rough: .3 }); pxBlob(P, 140, y0 + h - 1, 56, 8, VEN[2], 6, { rough: .3 }); pxBlob(P, 128, y0 + h - 4, 20, 3, VEN[3], 7, { rough: .3 });
    paths.forEach((p, j) => { for (let i = 0; i < 6; i++) { const [x, y] = along(p, (t * .16 + i / 6 + j * .07) % 1); venomDot(P, x, y, 2.6) } });
    P.poly([[cx - 8, 46], [cx, 36], [cx + 8, 46]], SF.white); P.text('TO HEART', cx + 12, 38, SF.white, { outline: SF.ink, scale: 1 }) }
  else { const u = t - 2.0; P.bands(0, 26, P.w, P.h - 26, [SF.bg2, '#1d1d24', SF.bg], true); pxGrid(P, 24, '#202029'); P.rect(0, 0, P.w, 26, SF.bg);
    const lx = [78, 192], hip = 120, walk = Math.max(0, Math.sin(u * 2 * Math.PI / 1.0));
    [0, 1].forEach(j => { const pts = leg2(P, lx[j], hip, 1.25, j ? walk : 0);
      const path = [[pts[0][0] + 3, pts[0][1] - 6], [pts[1][0] + 3, pts[1][1]], [pts[2][0] + 3, pts[2][1] + 6]]; lymphTube(P, path, 2, true);
      const pos = j ? (u * .3 + .2 * Math.max(0, Math.sin(u * 2 * Math.PI - .6))) % 1 : (u * .07) % 1, [vx, vy] = along(path, pos); venomDot(P, vx, vy, 3);
      P.text(j ? 'MOVING' : 'STILL', lx[j], 330, j ? SF.yellow : SF.white, { outline: SF.ink, align: 'center', scale: 2 }) }) }
  pxMotes(P, t, 14); pxChip(P, 'play', v);
}
function cellIrregular(P, x, y, r, seed, puff = 0) { const ramp = pxR('#e7a3ad', 5, { shift: 16 });
  P.outline(ramp[0], () => { pxBlob(P, x, y, r + puff, (r + puff) * .8, ramp[2], seed, { rough: .22 }); pxBlob(P, x - 1, y - 1, (r + puff) * .6, (r + puff) * .45, ramp[3], seed + 1, { rough: .2 }) });
  P.rect(x, y, 2, 2, '#7a3346'); P.px(x - Math.round(r * .4), y - Math.round(r * .4), ramp[4]) }
function drillViper2(P, t, v) {
  P.begin(SF.bg);
  const R0 = 6 + 50 * ez(t / 3.2), sw = 26 * ez((t - .5) / 2.4), cx = 135, cy = 128;
  const s0 = pxSurf(58, 1.5, x => sw * Math.exp(-(((x - cx) / 72) ** 2))), s1 = x => s0(x) + 30, s2 = x => 222;
  for (let x = 0; x < P.w; x++) P.rect(x, 26, 1, s0(x) - 26, SF.bg);
  pxDermis(P, s1, s2, 21); pxSpecks(P, s1, s2, 1 / 220, 23); pxEpidermis(P, s0, 30, 0, P.w, 8, 7);
  const bruise = ez((t - 1.0) / 2.4); if (bruise > 0) P.layer(() => { pxBlob(P, cx, cy - 4, 74 * bruise + 10, 42 * bruise + 6, '#6d3a63', 31, { rough: .3 }); pxBlob(P, cx + 8, cy, 44 * bruise + 4, 24 * bruise + 3, '#4e2a52', 33, { rough: .3 }) }, P.coverLayer(.6 * bruise));
  for (let i = 0; i < 28; i++) { const x = 18 + (i % 9) * 29 + (Math.floor(i / 9) % 2) * 14, y = s1(x) + 16 + Math.floor(i / 9) * 24; if (y > 214) continue;
    const d = Math.hypot(x - cx, (y - cy) * 1.6), hit = d < R0, tb = hit ? (d - 6) / 50 * 3.2 : 99;
    if (!hit || t < tb + .3) cellIrregular(P, x, y, 8, i * 5, hit ? 2 * ez((t - tb) / .3) : 0);
    else { const u = clamp01((t - tb - .3) / .5); for (let q = 0; q < 7; q++) { const a = q / 7 * 6.283 + i, r = 3 + 10 * ez(u); pxDebris(P, x + Math.cos(a) * r, y + Math.sin(a) * r, i * 7 + q, .8) } P.spark(x, y, tb + .3, t, SF.white) } }
  for (let i = 0; i < 46; i++) { const a = pxHash(i * 3) * 6.283, d = pxHash(i * 5) * R0; venomDot(P, cx + Math.cos(a) * d, cy + Math.sin(a) * d * .6, 2) }
  // bottom: the vessel, its tear, the clotting mesh forming over it and snapping strand by strand
  const vy = 350, r = 32; pxDermis(P, x => 222, x => P.h, 25);
  for (let x = 0; x < P.w; x++) { P.rect(x, vy - r - 3, 1, 2 * r + 7, SF.vEdge); P.rect(x, vy - r + 1, 1, 2 * r - 1, SF.blood); P.rect(x, vy - r, 1, 1, SF.vLight) }
  const tx0 = 100, tx1 = 170; P.rect(tx0, vy - r - 3, tx1 - tx0, 5, SF.der[1]);
  const beads = []; for (let i = 0; i < 14; i++) beads.push([tx0 + 4 + pxHash(i * 3) * (tx1 - tx0 - 8), vy - r - 14 + pxHash(i * 5) * 22]);
  const strands = []; for (let i = 0; i < beads.length; i++) for (let j = i + 1; j < beads.length; j++) if (Math.hypot(beads[i][0] - beads[j][0], beads[i][1] - beads[j][1]) < 22) strands.push([i, j]);
  const T_FORM = 2.6, T_SNAP = 3.8;
  strands.forEach(([i, j], n) => { const born = T_FORM + n * .03, snap = T_SNAP + n * .07, a = beads[i], b = beads[j]; if (t < born) return;
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (t < snap) P.line(a[0], a[1], b[0], b[1], '#f3e2b0', 1);
    else { const u = clamp01((t - snap) / .6), dr = 14 * u * u; P.line(a[0], a[1] + dr * .4, m[0] - 1, m[1] + dr, '#b89a62', 1); P.line(m[0] + 1, m[1] + dr * 1.2, b[0], b[1] + dr * .5, '#b89a62', 1); P.spark(m[0], m[1], snap, t, SF.yellow) } });
  beads.forEach(([x, y], i) => { if (t > T_FORM + i * .04) pxBall(P, x, y + (t > T_SNAP + 1.0 ? 10 * ez((t - T_SNAP - 1.0) / .8) : 0), 2, pxR('#e9d6a0', 4)) });
  for (let i = 0; i < 64; i++) { const L = P.w + 20, x = -10 + ((pxHash(i * 5) * L + t * 30) % L), y = vy + (pxHash(i * 9) - .5) * r * 1.3; pxRBC(P, x, y, 4, i + t * 3) }
  const n = Math.round(34 * ez((t - T_SNAP - .3) / 2)); for (let i = 0; i < n; i++) { const u = clamp01((t - T_SNAP - .3 - i * .05) / 1.2); pxRBC(P, 135 + (pxHash(i) - .5) * 50 * u, vy - r - 6 - u * (24 + pxHash(i * 3) * 50), 4, i) }
  if (t > T_SNAP + .2) for (let i = 0; i < 8; i++) venomDot(P, tx0 + 6 + i * 8, vy - r - 6 + Math.sin(t * 3 + i) * 2, 2);
  pxTopBand(P, 26); pxChip(P, 'play', 'VIPER');
  if (t > T_SNAP + .4) pxLabel(P, 'CLOTTING', 'SNAPS', [150, vy - r - 6], [168, 250], T_SNAP + .4, t);
}
function muscle2(P, x0, y0, w, h, contract, slack) { const ramp = pxR('#b8323f', 6, { shift: 18 }), n = 4, fh = Math.floor(h / n), ww = w - contract * 10;
  for (let i = 0; i < n; i++) { const y = y0 + i * fh + slack * (4 + i * 3), x1 = x0 + ww;
    P.outline(ramp[0], () => { P.rect(x0 + 3, y + 1, ww - 6, fh - 2, ramp[2]); pxBall(P, x1 - 4, y + fh / 2, fh / 2 - 1, ramp, { outline: false }); P.rect(x0 + 3, y + 1, ww - 6, 2, ramp[4]); P.rect(x0 + 3, y + fh - 3, ww - 6, 1, ramp[1]) });
    for (let k = x0 + 7; k < x1 - 6; k += 5 - contract * 1.5) P.rect(k + slack * 2, y + 3, 1, fh - 6, ramp[3]) } }
function face2(P, cx, cy, lid, slack, breathe) { const ramp = pxR('#e4aa91', 6, { shift: 14 });
  P.outline(ramp[0], () => { P.poly([[cx - 52, cy + 130], [cx - 40, cy + 60 - breathe * 6], [cx + 40, cy + 60 - breathe * 6], [cx + 52, cy + 130]], '#3e6e8a'); P.rect(cx - 10, cy + 30, 20, 30, ramp[3]) });
  pxBall(P, cx, cy, 38, ramp, { squash: 1.06 });
  for (const sx of [-15, 15]) { const ex = cx + sx, ey = cy - 6 + slack * 3; P.rect(ex - 7, ey - 4, 15, 9, '#f4f1ea'); P.rect(ex - 2, ey - 2, 5, 5, '#2b2420'); P.px(ex - 1, ey - 1, '#ffffff');
    const lh = Math.round(lid * 9); if (lh > 0) { P.rect(ex - 8, ey - 5, 17, lh, ramp[3]); P.rect(ex - 8, ey - 5 + lh, 17, 1, ramp[1]) }
    const by = ey - 11 + slack * 4; P.line(ex - 8, by - (sx < 0 ? 0 : 0), ex + 8, by + (sx < 0 ? slack * 2 : -slack * 0), '#4a3428', 2) }
  const my = cy + 18 + slack * 4, open = slack * 6; P.line(cx - 10, my - 2 + slack * 4, cx, my, '#7d3b33', 2); P.line(cx, my, cx + 10, my - 2 + slack * 4, '#7d3b33', 2);
  if (open > 1) P.rect(cx - 4, my + 1, 9, Math.round(open), '#4a1f1c') }
function drillNerve2(P, t, v) {
  P.begin(SF.bg); pxTopBand(P, 26); const T_FACE = 3.6;
  if (t < T_FACE) { richTissue(P, 26, P.h, 41); const y = 210, xEnd = 150, gap = 14;
    nerveFiber(P, -4, xEnd, y, t); pxBall(P, xEnd + 4, y, 12, pxRamp('#e9d3a1', 5, { shift: 10 }));
    const blocked = ez((t - 1.3) / .6);
    for (let i = 0; i < 12; i++) { const a = pxHash(i) * 6.283, u = clamp01((t - 1.3 - i * .05) / .5); if (u > 0) venomDot(P, xEnd + 16 + gap / 2 + (1 - u) * (30 + pxHash(i * 3) * 30) * Math.cos(a), y - 18 + i * 3 - (1 - u) * 30 * Math.sin(a), 2.2) }
    let twitch = 0;
    for (let k = 0; k < 6; k++) { const t0 = k * .6, u = (t - t0) / .45; if (u < 0 || u > 1.3) continue;
      if (u <= 1) { const x = -4 + (xEnd + 4) * u; P.rect(x - 5, y - 3, 10, 6, SF.yellow); P.rect(x - 2, y - 2, 4, 4, '#fffbe0'); P.rect(x - 9, y - 1, 4, 2, '#c9a92f') }
      else { const w = (u - 1) / .3, ok = t0 + .45 < 1.3; for (let q = 0; q < 5; q++) P.rect(xEnd + 16 + w * (gap + 6) * (ok ? 1 : .35), y - 9 + q * 4, 3, 3, ok ? SF.yellow : '#8a8a95');
        if (ok) twitch = Math.max(twitch, 1 - Math.abs(w - .5) * 2); else P.spark(xEnd + 20, y - 2, t0 + .45, t, '#d0d0da') } }
    muscle2(P, xEnd + 16 + gap + 6, y - 52, P.w - (xEnd + 22 + gap), 104, twitch, blocked * ez((t - 2.0) / 1.2));
    pxChip(P, 'play', 'NERVE'); if (t > 2.2) pxLabel(P, 'SIGNAL', 'BLOCKED', [xEnd + 22, y - 12], [100, 110], 2.2, t);
  } else { const u = t - T_FACE; P.bands(0, 26, P.w, P.h - 26, [SF.bg2, '#1d1d24', SF.bg], true); pxGrid(P, 24, '#202029'); P.rect(0, 0, P.w, 26, SF.bg);
    const lid = ez(u / .8), slack = ez((u - .8) / .6), flat = ez((u - 1.4) / .8), breathe = (1 - flat) * (.5 + .5 * Math.sin(u * 2 * Math.PI / 1.0));
    face2(P, P.w / 2, 150, lid, slack, breathe);
    // breath meter: a trace that scrolls left; its waves flatten
    P.rect(40, 330, 190, 40, '#101016'); P.rect(40, 330, 190, 1, '#3a3a48'); P.rect(40, 369, 190, 1, '#3a3a48');
    for (let x = 0; x < 188; x++) { const tt = u - (188 - x) / 90, f = ez((tt - 1.4) / .8), yy = 350 - (1 - f) * 12 * Math.sin(tt * 2 * Math.PI / 1.0); P.rect(41 + x, Math.round(yy), 1, 2, x > 180 ? SF.white : '#7fd3ff') }
    P.text(u < .8 ? 'EYELIDS' : u < 1.4 ? 'FACE' : 'BREATHING', P.w / 2, 290, SF.white, { outline: SF.ink, align: 'center', scale: 2 });
    pxChip(P, 'play', 'NERVE') }
  pxMotes(P, t, 12);
}
function venomProtein2(P, x, y, t, i, caught) { const c = caught ? VEN.map(q => pixShade(q, -.4)) : VEN;
  for (let s = 0; s < 3; s++) { const a = t * .8 + i + s * 2.094; P.line(x, y, x + Math.cos(a) * 12, y + Math.sin(a) * 12, c[0], 4); P.line(x, y, x + Math.cos(a) * 11, y + Math.sin(a) * 11, c[1], 2); pxBall(P, x + Math.cos(a) * 12, y + Math.sin(a) * 12, 2.2, c) }
  pxBall(P, x, y, 7.5, c) }
function drillAntibody2(P, t, v) {
  P.begin(SF.bg); richTissue(P, 26, P.h, 51);
  for (let i = 0; i < 5; i++) for (let q = 0; q < 6; q++) { const a = q / 6 * 6.283 + i; pxDebris(P, 30 + i * 12 + Math.cos(a) * 10, 300 + (i % 2) * 34 + Math.sin(a) * 10, i * 7 + q, 1) }
  P.text('DAMAGE STAYS', 16, 360, '#c9c4cf', { outline: SF.ink });
  const ven = [[120, 140], [200, 200], [130, 260], [205, 300]];
  ven.forEach(([vx, vy], i) => { const T_LATCH = .8 + i * .55, ang0 = pxHash(i * 7) * 6.283, x = vx + 3 * Math.sin(t + i), y = vy + 3 * Math.cos(t * .8 + i), caught = t > T_LATCH;
    venomProtein2(P, x, y, caught ? T_LATCH : t, i, caught);
    for (const side of [0, 1]) { const ang = ang0 + side * 2.6, start = [x + Math.cos(ang) * 170, y + Math.sin(ang) * 170], dock = [x + Math.cos(ang) * 24, y + Math.sin(ang) * 24];
      const u = ez((t - (T_LATCH - .6 + side * .15)) / .6); if (u <= 0) continue;
      antibody(P, start[0] + (dock[0] - start[0]) * u, start[1] + (dock[1] - start[1]) * u, ang + Math.PI, 1.8);
      if (u >= 1) P.spark(dock[0] - Math.cos(ang) * 8, dock[1] - Math.sin(ang) * 8, T_LATCH + side * .15, t, SF.white) } });
  pxTopBand(P, 26); pxChip(P, 'play', 'ANTIVENOM'); if (t > 1.6) pxLabel(P, 'ANTIBODY', 'LATCHES ON', [128, 132], [140, 70], 1.6, t); pxMotes(P, t, 12);
}

// ATTEMPT 3 (cutaway and viper only; the other three passed my frame check at attempt 2).
//  cutaway: fangs still ~6-8 px and the pool followed the withdrawing tips up above the skin (a bug) -> fangs drawn as a
//           thick curved tooth (22 px at the gum, ivory ramp, dark canal), entering from above the frame like ig-07's tip;
//           the pool is fixed where the tips stopped. The jaw band is removed (it read as a dark stripe, not a mouth).
//  viper:   the clotting mesh was 70x22 px at the tear, too small to see it snap -> the clotting moment gets its own close
//           frame (after the tissue beat): a torn vessel wall 150 px wide, a mesh of 2-px beaded strands over it (ig-06
//           scale), strands snapping one at a time with a gap opening, red cells pouring out through the gap.
function fang3(P, tx, ty, t, flow) {   // a thick curved fang whose tip is at (tx, ty), coming down from above the frame
  const ramp = IVORY, pts = [], L = 150, W = 22, steps = 14;
  for (let i = 0; i <= steps; i++) { const u = i / steps, w = W * (1 - u) ** .8 / 2, cx2 = tx - 34 * (1 - u) ** 1.6, cy2 = ty - L * (1 - u); pts.push([cx2, cy2, w]) }
  const left = pts.map(([x, y, w]) => [x - w, y]), right = pts.map(([x, y, w]) => [x + w, y]).reverse();
  P.outline(ramp[0], () => { P.poly(left.concat(right), ramp[2]); P.poly(pts.map(([x, y, w]) => [x - w, y]).concat(pts.map(([x, y, w]) => [x - w * .2, y]).reverse()), ramp[3]) });
  for (let i = 0; i < steps; i++) { const [x, y, w] = pts[i]; P.px(x - w + 1, y, ramp[4]) }
  for (let i = 1; i < steps - 1; i++) { const [x, y] = pts[i], [x2, y2] = pts[i + 1]; P.line(x + 2, y, x2 + 2, y2, '#5a4a2e', 1) }   // the venom canal
  if (flow) for (let k = 0; k < 6; k++) { const u = (k / 6 + t * 1.6) % 1, i = Math.min(steps - 1, Math.floor(u * steps)); const [x, y] = pts[i]; P.rect(x + 1, y, 3, 3, VEN[2]) } }
function drillCutaway3(P, t, v) {
  P.begin(SF.bg);
  const sec = pxSkinSection(P, t, { top: 132, size: 2.0, vesselAt: 150, vesselR: 14, lymphAt: 250, fatAt: 330, flow: 16, nerve: false, capillaries: false });
  const vTop = x => sec.vessel(x) - 17, T_IN = .35, T_STOP = 1.25, T_OUT = 3.25, T_GONE = 3.85;
  const k = t < T_OUT ? ez((t - T_IN) / (T_STOP - T_IN)) : 1 - ez((t - T_OUT) / (T_GONE - T_OUT));
  const stops = [[104, sec.epiBottom(104) + 30], [168, sec.epiBottom(168) + 30]];
  for (const [sx, sy] of stops) { const ty = -10 + (sy + 10) * k, tx = sx; if (t < T_GONE && ty > 0) fang3(P, tx, ty, t, t > T_STOP && t < T_OUT); P.spark(sx, sec.surface(sx), T_IN + .5, t, SF.white) }
  const pools = stops.map(([x, y]) => [x, Math.min(y + 4, vTop(x) - 4)]);
  for (let i = 0; i < 60; i++) { const p = pools[i % 2], born = T_STOP + .1 + pxHash(i * 3) * 1.7, u = clamp01((t - born) / .9); if (u <= 0) continue;
    const a = pxHash(i * 7) * 6.283, d = 4 + pxHash(i * 11) * 24, x = p[0] + Math.cos(a) * d * ez(u), y0 = p[1] + Math.sin(a) * d * .5 * ez(u) + 1.5 * Math.sin(t * 2 + i) * u;
    venomDot(P, x, Math.min(y0, vTop(x)), 2 + pxHash(i * 13) * 1.4) }
  window.AUDIT_PTS = pools; pxMotes(P, t, 22);
  pxTopBand(P, 26); pxChip(P, t < T_OUT ? 'slow' : 'play');
  if (t > 2.0) pxLabel(P, 'VENOM', 'INTO TISSUE', [pools[1][0] + 8, pools[1][1] - 4], [150, 96], 2.0, t);
}
function drillViper3(P, t, v) {   // the tissue half as attempt 2 for 0-3 s, then the close clotting frame 3-6.5 s
  if (t < 3.0) { drillViper2(P, Math.min(t, 2.99), v); return }
  const u = t - 3.0; P.begin(SF.bg); pxDermis(P, x => 26, x => P.h, 27); pxSpecks(P, x => 26, x => P.h, 1 / 220, 29);
  const vy = 330, r = 70; for (let x = 0; x < P.w; x++) { P.rect(x, vy - r - 5, 1, 2 * r + 10, SF.vEdge); P.rect(x, vy - r + 2, 1, 2 * r - 3, SF.blood); P.rect(x, vy - r - 4, 1, 2, SF.vLight) }
  const g0 = 60, g1 = 210; P.rect(g0, vy - r - 6, g1 - g0, 9, SF.der[1]); P.rect(g0, vy - r - 6, g1 - g0, 2, SF.der[3]);   // the tear in the wall
  for (let i = 0; i < 90; i++) { const L = P.w + 20, x = -10 + ((pxHash(i * 5) * L + u * 24) % L), y = vy + (pxHash(i * 9) - .5) * r * 1.6; pxRBC(P, x, y, 5, i + u * 3) }
  const beads = []; for (let i = 0; i < 26; i++) beads.push([g0 + 6 + pxHash(i * 3 + 1) * (g1 - g0 - 12), vy - r - 44 + pxHash(i * 5 + 2) * 50]);
  const strands = []; for (let i = 0; i < beads.length; i++) for (let j = i + 1; j < beads.length; j++) { const d = Math.hypot(beads[i][0] - beads[j][0], beads[i][1] - beads[j][1]); if (d < 34) strands.push([i, j, beads[i][0] + beads[j][0]]) }
  strands.sort((a, b) => a[2] - b[2]);                                 // venom works left to right, so they snap in order
  const T_SNAP = 1.0;
  strands.forEach(([i, j], n) => { const snap = T_SNAP + n * (2.0 / strands.length), a = beads[i], b = beads[j], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (u < snap) { P.line(a[0], a[1], b[0], b[1], '#9c8550', 3); P.line(a[0], a[1], b[0], b[1], '#f3e2b0', 1) }
    else { const w = clamp01((u - snap) / .5), dr = 18 * w * w; P.line(a[0], a[1] + dr * .3, m[0] - 2, m[1] + dr, '#b89a62', 2); P.line(m[0] + 2, m[1] + dr * 1.2, b[0], b[1] + dr * .4, '#b89a62', 2); P.spark(m[0], m[1], snap, u, SF.yellow) } });
  beads.forEach(([x, y], i) => pxBall(P, x, y + (u > 3.0 ? 14 * ez((u - 3.0) / .6) : 0), 3, pxR('#e9d6a0', 4)));
  const front = g0 + (g1 - g0) * clamp01((u - T_SNAP + .2) / 2.0);       // the venom front moving along the mesh
  for (let i = 0; i < 18; i++) { const x = g0 + pxHash(i * 3) * (front - g0), y = vy - r - 40 + pxHash(i * 7) * 46; if (front > g0 + 2) venomDot(P, x, y + Math.sin(u * 3 + i) * 2, 2.4) }
  const n = Math.round(50 * ez((u - T_SNAP - .4) / 2.2)); for (let i = 0; i < n; i++) { const w = clamp01((u - T_SNAP - .4 - i * .04) / 1.4); pxRBC(P, g0 + 20 + pxHash(i) * (g1 - g0 - 40), vy - r - 8 - w * (40 + pxHash(i * 3) * 120), 4, i) }
  pxTopBand(P, 26); pxChip(P, 'play', 'VIPER');
  if (u > .2 && u < T_SNAP) pxLabel(P, 'CLOTTING', 'FORMS A MESH', [130, vy - r - 30], [90, 80], .2, u);
  if (u > T_SNAP + .4) pxLabel(P, 'CLOTTING', 'SNAPS', [140, vy - r - 20], [100, 80], T_SNAP + .4, u);
}

// ATTEMPT 4: DETAIL ROUND (owner, 2026-12-04: "go for the details", one round past the 3-attempt limit).
// pixel_detail counts the colours covering 95% of art pixels (near-identical shades merged), so wide flat backgrounds in 2-3
// tones cap it. Lesson from the references (vs_refs.png): one big structure fills the frame, drawn in 5-7 distinct tones, on
// tissue with several blotch tones and fibres. Every drill below: framed closer, ramps of 6-7 tones, dense tissue, no flat
// dark backgrounds behind the story (the face and limbs get warm, textured backdrops).
const DEN = ['#ecb4ba', '#dc9aa2', '#cf8590', '#bd6f7d', '#a35a69', '#84434f'];
function denseTissue(P, top, bot, seed, x0 = 0, x1 = P.w) {
  for (let x = x0; x < x1; x++) P.rect(x, top(x), 1, bot(x) - top(x), DEN[1]);
  const yt = Math.min(top(x0), top(x1 - 1)), yb = Math.max(bot(x0), bot(x1 - 1)), area = (x1 - x0) * (yb - yt);
  P.layer(() => { pxBlotches(P, x0, yt, x1 - x0, yb - yt, DEN[2], seed, Math.round(area / 260)); pxBlotches(P, x0, yt, x1 - x0, yb - yt, DEN[3], seed + 30, Math.round(area / 700));
    pxBlotches(P, x0, yt, x1 - x0, yb - yt, DEN[0], seed + 60, Math.round(area / 900)); pxBlotches(P, x0, yt, x1 - x0, yb - yt, DEN[4], seed + 90, Math.round(area / 2600)) },
    lg => { const im = lg.getImageData(0, 0, P.w, P.h), d = im.data; for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) if (x < x0 || x >= x1 || y < top(x) || y >= bot(x)) d[(y * P.w + x) * 4 + 3] = 0; lg.putImageData(im, 0, 0) });
  for (let i = 0; i < area / 120; i++) { const sx = x0 + pxHash(seed * 5 + i) * (x1 - x0), sy = yt + pxHash(seed * 9 + i) * (yb - yt), L = 8 + pxHash(i * 3) * 18, ph = pxHash(i * 7) * 6;
    for (let k = 0; k < L; k++) { const xx = Math.round(sx + k), yy = Math.round(sy + 1.6 * Math.sin(k * .22 + ph)); if (xx < x1 && yy > top(xx) + 1 && yy < bot(xx) - 1) P.px(xx, yy, k % 9 < 6 ? SF.fib : DEN[0]) } }
  pxSpecks(P, top, bot, 1 / 150, seed + 7, x0, x1, '#3e6e62'); pxSpecks(P, top, bot, 1 / 400, seed + 9, x0, x1, DEN[5]) }
const V6 = ['#163f1f', '#1f5e2a', '#2f8f3a', '#46b548', '#5fd35a', '#a8f08e'];   // venom: the same green family, more steps
function venom6(P, x, y, r) { pxBall(P, x, y, r, V6) }
function drillCutaway4(P, t, v) {
  P.begin(SF.bg); const top = 112, k2 = 2.6;
  const s0 = pxSurf(top, 2), ed = 54, s1 = x => s0(x) + ed, vm = pxSurf(top + 210, 3), s2 = x => P.h;
  for (let x = 0; x < P.w; x++) P.rect(x, 0, 1, s0(x), SF.bg);
  denseTissue(P, s1, s2, 71); pxEpidermis(P, s0, ed, 0, P.w, 13, 11);
  pxVessel(P, vm, 22, t, { speed: 14 });
  const vTop = x => vm(x) - 26, T_IN = .35, T_STOP = 1.25, T_OUT = 3.25, T_GONE = 3.85;
  const k = t < T_OUT ? ez((t - T_IN) / (T_STOP - T_IN)) : 1 - ez((t - T_OUT) / (T_GONE - T_OUT));
  const stops = [[92, s1(92) + 34], [176, s1(176) + 34]];
  for (const [sx, sy] of stops) { const ty = -10 + (sy + 10) * k; if (t < T_GONE && ty > 0) fang4(P, sx, ty, t, t > T_STOP && t < T_OUT); P.spark(sx, s0(sx), T_IN + .5, t, SF.white) }
  const pools = stops.map(([x, y]) => [x, Math.min(y + 6, vTop(x) - 6)]);
  for (let i = 0; i < 70; i++) { const p = pools[i % 2], born = T_STOP + .1 + pxHash(i * 3) * 1.7, u = clamp01((t - born) / .9); if (u <= 0) continue;
    const a = pxHash(i * 7) * 6.283, d = 5 + pxHash(i * 11) * 30, x = p[0] + Math.cos(a) * d * ez(u), y0 = p[1] + Math.sin(a) * d * .5 * ez(u) + 1.5 * Math.sin(t * 2 + i) * u;
    venom6(P, x, Math.min(y0, vTop(x)), 2.6 + pxHash(i * 13) * 1.8) }
  window.AUDIT_PTS = pools; pxMotes(P, t, 22); pxTopBand(P, 26); pxChip(P, t < T_OUT ? 'slow' : 'play');
  if (t > 2.0) pxLabel(P, 'VENOM', 'INTO TISSUE', [pools[1][0] + 10, pools[1][1] - 6], [150, 96], 2.0, t) }
function fang4(P, tx, ty, t, flow) {   // as fang3, longer (the base never shows) and with a 6-tone ivory ramp
  const ramp = pxRamp('#ece0bf', 7, { shift: 14 }), pts = [], L = 300, W = 30, steps = 20;
  for (let i = 0; i <= steps; i++) { const u = i / steps, w = W * (1 - u) ** .8 / 2; pts.push([tx - 50 * (1 - u) ** 1.6, ty - L * (1 - u), w]) }
  P.outline(ramp[0], () => { P.poly(pts.map(([x, y, w]) => [x - w, y]).concat(pts.map(([x, y, w]) => [x + w, y]).reverse()), ramp[3]);
    P.poly(pts.map(([x, y, w]) => [x - w, y]).concat(pts.map(([x, y, w]) => [x - w * .35, y]).reverse()), ramp[4]);
    P.poly(pts.map(([x, y, w]) => [x + w * .45, y]).concat(pts.map(([x, y, w]) => [x + w, y]).reverse()), ramp[2]) });
  for (let i = 0; i < steps; i++) { const [x, y, w] = pts[i], [x2, y2, w2] = pts[i + 1]; P.line(x - w + 1, y, x2 - w2 + 1, y2, ramp[6], 1); P.line(x + w - 1, y, x2 + w2 - 1, y2, ramp[1], 1); P.line(x + 2, y, x2 + 2, y2, '#5a4a2e', 2) }
  if (flow) for (let k = 0; k < 8; k++) { const u = (k / 8 + t * 1.6) % 1, i = Math.min(steps - 1, Math.floor(u * steps)); const [x, y] = pts[i]; P.rect(x + 1, y, 3, 3, V6[4]) } }
function drillLymph4(P, t, v) {
  P.begin(SF.bg); const SPLIT = window.LYMPH_SPLIT || 2.0;   // film: the flow holds 4 s before the comparison
  if (t < SPLIT) { denseTissue(P, x => 26, x => P.h, 81); pxVessel(P, pxSurf(420, 2), 14, t, { speed: 12 }); pxFat(P, x => 448, x => P.h, 3, 0, P.w, 9);
    const cx = P.w / 2, y0 = 26, h = 360;
    const paths = [[[30, y0 + h], [64, y0 + h * .7], [cx - 8, y0 + h * .45], [cx, y0 + h * .2], [cx, y0]], [[150, y0 + h], [146, y0 + h * .72], [cx + 2, y0 + h * .45], [cx, y0]],
      [[250, y0 + h], [214, y0 + h * .7], [cx + 10, y0 + h * .45], [cx, y0 + h * .2], [cx, y0]]];
    paths.forEach(p => lymphTube4(P, p, 7));
    pxBlob(P, 140, y0 + h, 84, 16, V6[1], 5, { rough: .3 }); pxBlob(P, 140, y0 + h - 2, 70, 11, V6[3], 6, { rough: .3 }); pxBlob(P, 130, y0 + h - 5, 40, 5, V6[4], 7, { rough: .3 }); pxBlob(P, 120, y0 + h - 7, 14, 2, V6[5], 8, { rough: .3 });
    paths.forEach((p, j) => { for (let i = 0; i < 6; i++) { const [x, y] = along(p, (t * .16 + i / 6 + j * .07) % 1); venom6(P, x, y, 3.4) } });
    P.poly([[cx - 9, 50], [cx, 38], [cx + 9, 50]], SF.white); P.text('TO HEART', cx + 14, 40, SF.white, { outline: SF.ink }) }
  else { const u = t - SPLIT; denseTissue(P, x => 26, x => P.h, 83); P.layer(() => P.rect(0, 26, P.w, P.h - 26, '#2a1d22'), P.coverLayer(.5));
    const lx = [74, 196], hip = 96, walk = Math.max(0, Math.sin(u * 2 * Math.PI / 1.0));
    [0, 1].forEach(j => { const pts = leg4(P, lx[j], hip, 1.55, j ? walk : 0), path = [[pts[0][0] + 4, pts[0][1] - 8], [pts[1][0] + 4, pts[1][1]], [pts[2][0] + 4, pts[2][1] + 8]];
      lymphTube4(P, path, 3); const pos = j ? (u * .3 + .2 * Math.max(0, Math.sin(u * 2 * Math.PI - .6))) % 1 : (u * .07) % 1, [vx, vy] = along(path, pos); venom6(P, vx, vy, 4);
      P.text(j ? 'MOVING' : 'STILL', lx[j], 360, j ? SF.yellow : SF.white, { outline: SF.ink, align: 'center', scale: 2 }) }) }
  pxTopBand(P, 26); pxMotes(P, t, 14); pxChip(P, 'play', v) }
function lymphTube4(P, pts, r) { const c = ['#6f6447', '#a89a72', '#d9cfae', '#f3ecd4', '#fffaf0'];
  const seg = (w, col, dx = 0) => { for (let i = 0; i + 1 < pts.length; i++) P.line(pts[i][0] + dx, pts[i][1], pts[i + 1][0] + dx, pts[i + 1][1], col, w) };
  seg(2 * r + 3, c[0]); seg(2 * r + 1, c[1]); seg(Math.max(1, 2 * r - 3), c[2], -1); seg(Math.max(1, r - 1), c[3], -2); seg(1, c[4], -Math.max(2, r - 2)) }
function leg4(P, x, y, s, bend) { const ramp = pxRamp('#e4aa91', 7, { shift: 16 }), th = 66 * s, sh = 64 * s, a1 = -.08 + .6 * bend, a2 = a1 - 1.0 * bend;
  const knee = [x + Math.sin(a1) * th, y + Math.cos(a1) * th], ank = [knee[0] + Math.sin(a2) * sh, knee[1] + Math.cos(a2) * sh];
  P.outline(ramp[0], () => { pxBall(P, x, y - 4 * s, 14 * s, ramp, { squash: .8, outline: false });
    for (const [w, c, dx] of [[22, ramp[2], 0], [17, ramp[3], -1], [10, ramp[4], -3], [4, ramp[5], -6]]) { P.line(x + dx * s, y, knee[0] + dx * s, knee[1], c, Math.round(w * s)); P.line(knee[0] + dx * s, knee[1], ank[0] + dx * s, ank[1], c, Math.round(w * .72 * s)) }
    pxBall(P, knee[0], knee[1], 9 * s, ramp, { outline: false });
    P.poly([[ank[0] - 7 * s, ank[1] - 4 * s], [ank[0] + 22 * s, ank[1] + 2 * s], [ank[0] + 22 * s, ank[1] + 9 * s], [ank[0] - 7 * s, ank[1] + 9 * s]], ramp[3]); P.rect(ank[0] - 7 * s, ank[1] + 7 * s, 29 * s, 2 * s, ramp[1]) });
  return [ank, knee, [x, y]] }
function drillViper4(P, t, v) {
  if (t < 3.0) { const tt = t; P.begin(SF.bg);
    const R0 = 8 + 70 * ez(tt / 3.0), sw = 30 * ez((tt - .5) / 2.4), cx = 135, cy = 220;
    const s0 = pxSurf(80, 2, x => sw * Math.exp(-(((x - cx) / 90) ** 2))), s1 = x => s0(x) + 44, s2 = x => P.h;
    for (let x = 0; x < P.w; x++) P.rect(x, 26, 1, s0(x) - 26, SF.bg);
    denseTissue(P, s1, s2, 91); pxEpidermis(P, s0, 44, 0, P.w, 11, 10);
    const bruise = ez((tt - 1.0) / 1.8); if (bruise > 0) P.layer(() => { pxBlob(P, cx, cy, 100 * bruise + 10, 70 * bruise + 6, '#7a4470', 31, { rough: .3 }); pxBlob(P, cx + 8, cy + 4, 60 * bruise + 4, 40 * bruise + 3, '#5a2f5c', 33, { rough: .3 }); pxBlob(P, cx - 6, cy - 6, 30 * bruise + 2, 18 * bruise + 2, '#432447', 35, { rough: .3 }) }, P.coverLayer(.6 * bruise));
    const s1b = pxSurf(80, 2); // cells sit on the unswollen line so their burst times are fixed (the film's sound cues are computed from them)
    for (let i = 0; i < 40; i++) { const x = 16 + (i % 8) * 34 + (Math.floor(i / 8) % 2) * 17, y = s1b(x) + 44 + 22 + Math.floor(i / 8) * 34; if (y > P.h - 14) continue;
      const d = Math.hypot(x - cx, (y - cy) * 1.4), hit = d < R0, tb = hit ? (d - 8) / 70 * 3.0 : 99;
      if (!hit || tt < tb + .3) cell4(P, x, y, 12, i * 5, hit ? 3 * ez((tt - tb) / .3) : 0);
      else { const u = clamp01((tt - tb - .3) / .5); for (let q = 0; q < 8; q++) { const a = q / 8 * 6.283 + i, r = 4 + 13 * ez(u); pxDebris(P, x + Math.cos(a) * r, y + Math.sin(a) * r, i * 7 + q, 1.1) } P.spark(x, y, tb + .3, tt, SF.white) } }
    for (let i = 0; i < 60; i++) { const a = pxHash(i * 3) * 6.283, d = pxHash(i * 5) * R0; venom6(P, cx + Math.cos(a) * d, cy + Math.sin(a) * d * .7, 2.6) }
    pxTopBand(P, 26); pxChip(P, 'play', 'VIPER'); return }
  const u = t - 3.0; P.begin(SF.bg); denseTissue(P, x => 26, x => 170, 93);
  const vy = 340, r = 150; const wallR = pxRamp('#b3203a', 6, { shift: 16 });
  for (let x = 0; x < P.w; x++) { P.rect(x, vy - r - 8, 1, 2 * r + 16, wallR[1]); P.rect(x, vy - r - 6, 1, 4, wallR[3]); P.rect(x, vy - r - 7, 1, 1, wallR[5]); P.rect(x, vy - r - 2, 1, 2 * r + 4, '#4a0815') }
  P.layer(() => pxBlotches(P, 0, vy - r, P.w, 2 * r, '#5e0c1d', 97, 60));
  const g0 = 40, g1 = 230; P.rect(g0, vy - r - 9, g1 - g0, 12, DEN[2]); P.rect(g0, vy - r - 9, g1 - g0, 3, DEN[4]);
  const R6 = pxRamp('#c8102e', 6, { shift: 18 });
  for (let i = 0; i < 70; i++) { const L = P.w + 30, x = -15 + ((pxHash(i * 5) * L + u * 22) % L), y = vy - r + 14 + pxHash(i * 9) * (P.h - (vy - r) - 20); pxBall(P, x, y, 8, R6, { squash: .8 + .06 * Math.sin(i + u * 3), dimple: .55 }) }
  const beads = []; for (let i = 0; i < 30; i++) beads.push([g0 + 6 + pxHash(i * 3 + 1) * (g1 - g0 - 12), vy - r - 70 + pxHash(i * 5 + 2) * 76]);
  const strands = []; for (let i = 0; i < beads.length; i++) for (let j = i + 1; j < beads.length; j++) { const d = Math.hypot(beads[i][0] - beads[j][0], beads[i][1] - beads[j][1]); if (d < 40) strands.push([i, j, beads[i][0] + beads[j][0]]) }
  strands.sort((a, b) => a[2] - b[2]); const T_SNAP = 1.0, FR = ['#7d6436', '#b89a62', '#e9d6a0', '#fff3cf'];
  strands.forEach(([i, j], n) => { const snap = T_SNAP + n * (2.0 / strands.length), a = beads[i], b = beads[j], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (u < snap) { P.line(a[0], a[1], b[0], b[1], FR[0], 4); P.line(a[0], a[1], b[0], b[1], FR[2], 2); P.line(a[0], a[1] - 1, b[0], b[1] - 1, FR[3], 1) }
    else { const w = clamp01((u - snap) / .5), dr = 22 * w * w; P.line(a[0], a[1] + dr * .3, m[0] - 3, m[1] + dr, FR[1], 3); P.line(m[0] + 3, m[1] + dr * 1.2, b[0], b[1] + dr * .4, FR[1], 3); P.spark(m[0], m[1], snap, u, SF.yellow) } });
  beads.forEach(([x, y]) => pxBall(P, x, y + (u > 3.0 ? 16 * ez((u - 3.0) / .6) : 0), 4, pxRamp('#e9d6a0', 5)));
  const front = g0 + (g1 - g0) * clamp01((u - T_SNAP + .2) / 2.0);
  for (let i = 0; i < 24; i++) { const x = g0 + pxHash(i * 3) * (front - g0), y = vy - r - 64 + pxHash(i * 7) * 70; if (front > g0 + 2) venom6(P, x, y + Math.sin(u * 3 + i) * 2, 3.2) }
  const n = Math.round(46 * ez((u - T_SNAP - .4) / 2.2)); for (let i = 0; i < n; i++) { const w = clamp01((u - T_SNAP - .4 - i * .04) / 1.4); pxBall(P, g0 + 20 + pxHash(i) * (g1 - g0 - 40), vy - r - 10 - w * (40 + pxHash(i * 3) * 110), 7, R6, { squash: .8, dimple: .55 }) }
  pxTopBand(P, 26); pxChip(P, 'play', 'VIPER');
  if (u > .2 && u < T_SNAP) pxLabel(P, 'CLOTTING', 'FORMS A MESH', [130, vy - r - 50], [90, 70], .2, u);
  if (u > T_SNAP + .4) pxLabel(P, 'CLOTTING', 'SNAPS', [140, vy - r - 40], [100, 70], T_SNAP + .4, u) }
function cell4(P, x, y, r, seed, puff = 0) { const ramp = pxRamp('#e7a3ad', 6, { shift: 18 });
  P.outline(ramp[0], () => { pxBlob(P, x, y, r + puff, (r + puff) * .8, ramp[2], seed, { rough: .2 }); pxBlob(P, x - 1, y - 1, (r + puff) * .7, (r + puff) * .55, ramp[3], seed + 1, { rough: .2 }); pxBlob(P, x - 3, y - 3, (r + puff) * .35, (r + puff) * .25, ramp[4], seed + 2, { rough: .2 }) });
  pxBall(P, x + 2, y + 1, 3, pxRamp('#8a3a52', 4)); P.px(x - Math.round(r * .45), y - Math.round(r * .45), ramp[5]) }
function drillNerve4(P, t, v) {
  P.begin(SF.bg); const T_FACE = 3.6;
  if (t < T_FACE) { denseTissue(P, x => 26, x => P.h, 101); const y = 220, xEnd = 128, gap = 18;
    const M = pxRamp('#e9d3a1', 7, { shift: 12 });
    P.rect(-4, y - 17, xEnd + 4, 35, '#3b2b25');
    for (let x = -4; x < xEnd - 6; x += 34) { const w = Math.min(31, xEnd - x - 2);
      for (const [dy, h, c] of [[-15, 31, M[2]], [-13, 24, M[3]], [-12, 12, M[4]], [-11, 4, M[5]], [9, 5, M[1]]]) P.rect(x + 2, y + dy, w - 4, h, c); P.rect(x + 4, y - 14, w - 10, 1, M[6]);
      P.rect(x + w - 2, y - 17, 4, 35, '#2a8a8f'); P.rect(x + w - 1, y - 17, 2, 35, '#38c0c4') }
    P.rect(-4, y - 2, xEnd, 4, '#6b5240'); pxBall(P, xEnd + 4, y, 20, M);
    const blocked = ez((t - 1.3) / .6);
    for (let i = 0; i < 16; i++) { const a = pxHash(i) * 6.283, u = clamp01((t - 1.3 - i * .04) / .5); if (u > 0) venom6(P, xEnd + 26 + gap / 2 + (1 - u) * (30 + pxHash(i * 3) * 40) * Math.cos(a), y - 30 + i * 4 - (1 - u) * 34 * Math.sin(a), 3) }
    let twitch = 0;
    for (let k = 0; k < 6; k++) { const t0 = k * .6, u = (t - t0) / .45; if (u < 0 || u > 1.3) continue;
      if (u <= 1) { const x = -4 + (xEnd + 4) * u; P.rect(x - 8, y - 5, 16, 10, '#c9a92f'); P.rect(x - 6, y - 4, 12, 8, SF.yellow); P.rect(x - 3, y - 2, 6, 4, '#fffbe0'); P.rect(x - 14, y - 2, 6, 4, '#8a7420') }
      else { const w = (u - 1) / .3, ok = t0 + .45 < 1.3; for (let q = 0; q < 6; q++) P.rect(xEnd + 26 + w * (gap + 8) * (ok ? 1 : .35), y - 14 + q * 5, 4, 4, ok ? SF.yellow : '#8a8a95');
        if (ok) twitch = Math.max(twitch, 1 - Math.abs(w - .5) * 2); else P.spark(xEnd + 30, y - 2, t0 + .45, t, '#d0d0da') } }
    muscle4(P, xEnd + 26 + gap + 8, y - 120, P.w - (xEnd + 30 + gap), 240, twitch, blocked * ez((t - 2.0) / 1.2));
    pxTopBand(P, 26); pxChip(P, 'play', 'NERVE'); if (t > 2.2) pxLabel(P, 'SIGNAL', 'BLOCKED', [xEnd + 30, y - 30], [70, 80], 2.2, t);
  } else { const u = t - T_FACE; const wall = pxRamp('#6b8a8f', 6, { shift: 14 });
    P.rect(0, 26, P.w, P.h - 26, wall[2]); for (let i = 0; i < 9; i++) P.rect(i * 32, 26, 16, P.h - 26, wall[3]); P.layer(() => pxBlotches(P, 0, 26, P.w, P.h, wall[1], 111, 40));
    pxPlanks(P, 0, 250, P.w, P.h - 250, '#8a6440'); P.rect(0, 246, P.w, 5, '#c9a46a'); P.rect(0, 246, P.w, 1, '#efd6a0');   // warm wood panelling (more hues: the 24-colour gate)
    pxBox(P, 196, 60, 52, 64, pxRamp('#d9c9a0', 5)); P.rect(204, 70, 36, 44, '#7fa3b8'); P.rect(204, 70, 36, 10, '#a9c9da'); pxBall(P, 230, 92, 6, pxRamp('#e9c46a', 4));   // a framed picture
    const lid = ez(u / .8), slack = ez((u - .8) / .6), flat = ez((u - 1.4) / .8), breathe = (1 - flat) * (.5 + .5 * Math.sin(u * 2 * Math.PI / 1.0));
    face4(P, P.w / 2, 160, lid, slack, breathe);
    const MY = window.METER_Y || 350; P.rect(30, MY, 210, 50, '#101016'); P.rect(30, MY, 210, 1, '#3a3a48'); P.rect(30, MY + 49, 210, 1, '#3a3a48');
    for (let x = 0; x < 208; x++) { const tt = u - (208 - x) / 90, f = ez((tt - 1.4) / .8), yy = MY + 25 - (1 - f) * 15 * Math.sin(tt * 2 * Math.PI / 1.0); P.rect(31 + x, Math.round(yy), 1, 2, x > 200 ? SF.white : '#7fd3ff') }
    P.text(u < .8 ? 'EYELIDS' : u < 1.4 ? 'FACE' : 'BREATHING', P.w / 2, 318, SF.white, { outline: SF.ink, align: 'center', scale: 2 });
    pxTopBand(P, 26); pxChip(P, 'play', 'NERVE') }
  pxMotes(P, t, 12) }
function muscle4(P, x0, y0, w, h, contract, slack) { const ramp = pxRamp('#b8323f', 7, { shift: 18 }), n = 6, fh = Math.floor(h / n), ww = w - contract * 14;
  for (let i = 0; i < n; i++) { const y = y0 + i * fh + slack * (4 + i * 4), x1 = x0 + ww;
    P.outline(ramp[0], () => { P.rect(x0 + 3, y + 1, ww - 6, fh - 2, ramp[2]); P.rect(x0 + 3, y + 3, ww - 6, fh - 10, ramp[3]); P.rect(x0 + 3, y + 4, ww - 6, 3, ramp[4]); P.rect(x0 + 3, y + 5, ww - 6, 1, ramp[5]); P.rect(x0 + 3, y + fh - 5, ww - 6, 2, ramp[1]) });
    for (let k = x0 + 7; k < x1 - 6; k += 6 - contract * 2) P.rect(k + slack * 2, y + 4, 1, fh - 9, ramp[2]) } }
function face4(P, cx, cy, lid, slack, breathe) { const ramp = pxRamp('#e4aa91', 7, { shift: 16 }), sh = pxRamp('#3e6e8a', 6, { shift: 14 });
  P.outline(sh[0], () => { const cy2 = cy + 70 - breathe * 7; P.poly([[cx - 66, cy + 160], [cx - 50, cy2], [cx + 50, cy2], [cx + 66, cy + 160]], sh[2]); P.poly([[cx - 66, cy + 160], [cx - 50, cy2], [cx - 20, cy2], [cx - 30, cy + 160]], sh[3]); P.rect(cx - 46, cy2 + 2, 92, 3, sh[4]) });
  P.outline(ramp[0], () => P.rect(cx - 13, cy + 38, 26, 34, ramp[2])); pxBall(P, cx, cy, 48, ramp, { squash: 1.06 });
  pxBlob(P, cx - 30, cy + 12, 7, 4, ramp[3], 5, { rough: .2 }); pxBlob(P, cx + 30, cy + 12, 7, 4, ramp[3], 6, { rough: .2 });
  for (const sx of [-18, 18]) { const ex = cx + sx, ey = cy - 6 + slack * 3; P.rect(ex - 9, ey - 5, 19, 11, '#f4f1ea'); P.rect(ex - 9, ey + 4, 19, 1, '#cfc8bb'); pxBall(P, ex, ey, 4, pxRamp('#4a6a3a', 4)); P.rect(ex - 1, ey - 1, 2, 2, '#1a1410'); P.px(ex - 2, ey - 2, '#ffffff');
    const lh = Math.round(lid * 11); if (lh > 0) { P.rect(ex - 10, ey - 6, 21, lh, ramp[3]); P.rect(ex - 10, ey - 6 + lh, 21, 1, ramp[1]) }
    const by = ey - 13 + slack * 4; P.line(ex - 9, by, ex + 9, by + (sx < 0 ? slack * 3 : -slack * 0), '#4a3428', 2) }
  P.line(cx, cy - 2, cx + 3, cy + 12, ramp[2], 2); P.px(cx - 3, cy + 13, ramp[1]);
  const my = cy + 24 + slack * 4, open = slack * 7; P.line(cx - 12, my - 2 + slack * 5, cx, my, '#7d3b33', 2); P.line(cx, my, cx + 12, my - 2 + slack * 5, '#7d3b33', 2);
  if (open > 1) { P.rect(cx - 5, my + 1, 11, Math.round(open), '#4a1f1c'); P.rect(cx - 3, my + 1, 7, 1, '#e8e2d0') } }
function drillAntibody4(P, t, v) {
  P.begin(SF.bg); denseTissue(P, x => 26, x => P.h, 121); pxVessel(P, pxSurf(440, 2), 14, t, { speed: 10 });
  for (let i = 0; i < 4; i++) for (let q = 0; q < 7; q++) { const a = q / 7 * 6.283 + i; pxDebris(P, 30 + (i % 2) * 34 + Math.cos(a) * 13, 200 + Math.floor(i / 2) * 34 + Math.sin(a) * 13, i * 7 + q, 1.3) }   // storyboard: moved above the caption band
  P.text('DAMAGE STAYS', 10, 262, '#e3dde8', { outline: SF.ink });
  const ven = [[120, 130], [200, 200], [118, 268]];
  ven.forEach(([vx, vy], i) => { const T_LATCH = .8 + i * .6, ang0 = pxHash(i * 7) * 6.283, x = vx + 3 * Math.sin(t + i), y = vy + 3 * Math.cos(t * .8 + i), caught = t > T_LATCH;
    const c = caught ? V6.map(q => pixShade(q, -.38)) : V6, tt = caught ? T_LATCH : t;
    for (let sI = 0; sI < 3; sI++) { const a = tt * .8 + i + sI * 2.094; P.line(x, y, x + Math.cos(a) * 18, y + Math.sin(a) * 18, c[0], 6); P.line(x, y, x + Math.cos(a) * 17, y + Math.sin(a) * 17, c[2], 3); pxBall(P, x + Math.cos(a) * 18, y + Math.sin(a) * 18, 3.6, c) }
    pxBall(P, x, y, 11, c);
    for (const side of [0, 1]) { const ang = ang0 + side * 2.6, start = [x + Math.cos(ang) * 190, y + Math.sin(ang) * 190], dock = [x + Math.cos(ang) * 36, y + Math.sin(ang) * 36];
      const u = ez((t - (T_LATCH - .6 + side * .15)) / .6); if (u <= 0) continue;
      antibody4(P, start[0] + (dock[0] - start[0]) * u, start[1] + (dock[1] - start[1]) * u, ang + Math.PI);
      if (u >= 1) P.spark(dock[0] - Math.cos(ang) * 12, dock[1] - Math.sin(ang) * 12, T_LATCH + side * .15, t, SF.white) } });
  pxTopBand(P, 26); pxChip(P, 'play', 'ANTIVENOM'); if (t > 1.6) pxLabel(P, 'ANTIBODY', 'LATCHES ON', [128, 118], [140, 64], 1.6, t); pxMotes(P, t, 12) }
function antibody4(P, x, y, ang) { const A6 = ['#123a66', '#1d4f8a', '#2f74c4', '#4aa3ff', '#7fc0ff', '#b5dcff'], ux = Math.cos(ang), uy = Math.sin(ang), L = 18, A = 14;
  const fork = [x - ux * 3, y - uy * 3], stem = [fork[0] - ux * L, fork[1] - uy * L], arm = d => [fork[0] + Math.cos(ang + d) * A, fork[1] + Math.sin(ang + d) * A];
  P.outline(A6[0], () => { P.line(stem[0], stem[1], fork[0], fork[1], A6[2], 6); for (const d of [-.6, .6]) { const e = arm(d); P.line(fork[0], fork[1], e[0], e[1], A6[2], 5) } });
  P.line(stem[0], stem[1], fork[0], fork[1], A6[3], 3); P.line(stem[0] - 1, stem[1], fork[0] - 1, fork[1], A6[5], 1);
  for (const d of [-.6, .6]) { const e = arm(d); P.line(fork[0], fork[1], e[0], e[1], A6[3], 2); pxBall(P, e[0], e[1], 2.5, A6.slice(1)) } }

S.snk = (u, ts, d, args) => { const P = SK, v = String(args.v || '');
  if (v.startsWith('4')) { ({ cutaway: drillCutaway4, lymph: drillLymph4, viper: drillViper4, nerve: drillNerve4, antibody: drillAntibody4 })[args.drill](P, ts, v); pxBlitZoom(P, P.w / 2, P.h / 2, 1); return }
  const A2 = { cutaway: drillCutaway2, lymph: drillLymph2, viper: drillViper2, nerve: drillNerve2, antibody: drillAntibody2 };
  const A3 = { ...A2, cutaway: drillCutaway3, viper: drillViper3 };
  (v.startsWith('3') ? A3 : v.startsWith('2') ? A2 : { cutaway: drillCutaway, lymph: drillLymph, viper: drillViper, nerve: drillNerve, antibody: drillAntibody })[args.drill](P, ts, v);
  pxBlitZoom(P, P.w / 2, P.h / 2, 1) };
