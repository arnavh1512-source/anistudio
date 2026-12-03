// dossier.js: the vintage scientific-dossier style (owner: "learn this style", reference-ig-11, studied 2026-11-30).
// Measured: ~18 shots in 139 s (median 5.6 s), little picture motion (local 1.8%) and 46 slow camera pushes: the camera
// rests on one paper page while graphics animate onto it in sync with the narration. Looks: aged tan paper with vertical
// fold lines, ruler ticks along the top and a vignette; subjects as vintage scientific illustrations with halftone shading
// and a soft contact shadow; bold condensed headlines in dark brown with key words in red; red hand-drawn marks (strike-
// through, X, tick, circle, arrow); typed paper tags, a terminal with a progress bar, a slammed rubber stamp, checklists.
// Smooth canvas drawing (not pixel art). All art original. Read references/dossier-style.md.
//
//   dsPaper(t)                               the page: tan paper, grain, fold lines, ruler ticks, vignette
//   dsHeadline(lines, x, y, size, t0, t, o)  lines = [[word or {w, red}], ...]: words appear on cue (o.cues = seconds per
//                                            word, or one time per word), condensed bold, red words in red
//   dsStrike(x, y, w, t0, t, o)              red hand-drawn strike-through that draws left to right in o.dur (default .35 s)
//   dsTag(x, y, w, lines, t0, t, o)          torn paper tag that drops in, then types its lines (typewriter)
//   dsTerminal(x, y, w, label, t0, t, o)     "> LABEL_" typed with a cursor, then a progress bar fills over o.dur; turns
//                                            red at 100%
//   dsStamp(text, x, y, t0, t, o)            red rubber stamp slammed in at an angle (overshoot, then settle), distressed
//   dsChecklist(x, y, w, items, t, o)        card with options; item = {text, at, mark: 'x'|'tick'|'circle', markAt}
//   dsCircle(x, y, rx, ry, t0, t, o)         red hand-drawn loop around something, drawn in o.dur
//   dsArrow(x0, y0, x1, y1, t0, t, o)        red hand-drawn arrow
//   dsHalftone(pathFn, base, o)              fill a shape and shade it with halftone dots, darker away from the light;
//                                            o.outline = ink line width (engraving look)
//   dsShadow(x, y, rx, ry, a)                soft contact shadow on the paper
const DS = { paper: '#d9c49c', paper2: '#cdb68b', ink: '#2b1d14', inkSoft: '#5a4636', red: '#c8352a', redDark: '#9c241c', card: '#e3d2ad', mono: '"Special Elite", "DejaVu Sans Mono", monospace', head: 'Anton, Inst, sans-serif' };
// fonts ship in engine/fonts (Anton: SIL OFL 1.1; Special Elite: Apache-2.0); the shot page waits for them via PIX_WAIT
(function dsFonts() { if (typeof FontFace === 'undefined' || !window.document) return; for (const [fam, file] of [['Anton', 'Anton-Regular.ttf'], ['Special Elite', 'SpecialElite-Regular.ttf'], ['JBMono', 'JetBrainsMono-Regular.ttf'], ['JBMonoM', 'JetBrainsMono-Medium.ttf']]) {
  const f = new FontFace(fam, `url(fonts/${file})`); (window.PIX_WAIT = window.PIX_WAIT || []).push(f.load().then(ff => document.fonts.add(ff)).catch(() => {})) } })();
function dsRand(n) { const s = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return s - Math.floor(s) }
let DS_GRAIN = null;
function dsPaper(t) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#dcc8a1'); g.addColorStop(1, '#cfb88d'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (!DS_GRAIN) { DS_GRAIN = document.createElement('canvas'); DS_GRAIN.width = 540; DS_GRAIN.height = 960; const q = DS_GRAIN.getContext('2d'), im = q.createImageData(540, 960);
    for (let i = 0; i < im.data.length; i += 4) { const v = dsRand(i) * 255; im.data[i] = 90 + v * .4; im.data[i + 1] = 70 + v * .3; im.data[i + 2] = 40 + v * .2; im.data[i + 3] = dsRand(i + 1) < .5 ? 18 : 0 }
    q.putImageData(im, 0, 0); for (let i = 0; i < 40; i++) { q.fillStyle = `rgba(110,80,40,${.012 + dsRand(i) * .02})`; q.beginPath(); q.ellipse(dsRand(i * 3) * 540, dsRand(i * 5) * 960, 20 + dsRand(i * 7) * 80, 10 + dsRand(i * 9) * 40, dsRand(i) * 3, 0, 7); q.fill() } }
  x.drawImage(DS_GRAIN, 0, 0, W, H);
  for (const fx of [.18, .5, .82]) { x.fillStyle = 'rgba(80,55,25,.2)'; x.fillRect(W * fx, 0, 3, H); x.fillStyle = 'rgba(255,240,210,.25)'; x.fillRect(W * fx + 3, 0, 3, H) }   // fold lines
  x.strokeStyle = 'rgba(60,40,20,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(40, 150); x.lineTo(W - 40, 150); x.stroke();
  for (let i = 0; i <= 40; i++) { const tx = 40 + i * (W - 80) / 40; x.beginPath(); x.moveTo(tx, 150); x.lineTo(tx, i % 5 ? 158 : 168); x.stroke() }
  x.fillStyle = 'rgba(60,40,20,.45)'; x.font = `600 18px ${DS.mono}`; x.fillText('REF', 40, 138); x.fillText('FIG. 1', W - 110, 138);
  for (let i = 0; i < 9; i++) { x.fillStyle = 'rgba(60,40,20,.25)'; x.beginPath(); x.arc(24, 260 + i * 180, 3, 0, 7); x.fill() }
  const v = x.createRadialGradient(W / 2, H * .45, H * .25, W / 2, H * .5, H * .85); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,25,10,.38)'); x.fillStyle = v; x.fillRect(0, 0, W, H);
  x.restore() }
function dsText(str, px, py, size, col, o = {}) { x.save(); x.translate(px, py); x.scale(o.squeeze ?? 1, 1); x.font = `400 ${size}px ${DS.head}`; x.fillStyle = col; x.textBaseline = 'alphabetic';
  x.fillText(str, 0, 0); const w = x.measureText(str).width * (o.squeeze ?? 1); x.restore(); return w }
function dsHeadline(lines, px, py, size, t0, t, o = {}) { let k = 0; const per = o.per ?? .18; const out = [];
  lines.forEach((ln, li) => { let cx = px; const y = py + li * size * .98;
    ln.forEach(wd => { const w = typeof wd === 'string' ? { w: wd } : wd, at = Array.isArray(o.cues) ? (o.cues[k] ?? t0 + k * per) : t0 + k * per; k++;
      if (t < at) return; const pop = Math.min(1, (t - at) / .08); x.save(); x.globalAlpha = pop; const ww = dsText(w.w, cx, y, size, w.red ? DS.red : DS.ink); x.restore();
      out.push({ word: w.w, x: cx, y, w: ww, size }); cx += ww + size * .22 }) });
  return out }
function dsMarker(pts, k, o = {}) { if (k <= 0) return; const n = Math.max(2, Math.ceil(pts.length * Math.min(1, k))); x.save(); x.strokeStyle = o.col || DS.red; x.lineCap = 'round'; x.lineJoin = 'round';
  x.lineWidth = o.lw || 9; x.globalAlpha = .92; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) x.lineTo(pts[i][0], pts[i][1]); x.stroke(); x.restore() }
function dsStrike(px, py, w, t0, t, o = {}) { const k = (t - t0) / (o.dur ?? .35), pts = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; pts.push([px - 8 + u * (w + 16), py + Math.sin(u * 7 + px) * 3 + (u - .5) * (o.tilt ?? 6)]) }
  dsMarker(pts, k, { lw: o.lw || 11 }); if (o.double) { const p2 = pts.map(([a, b], i) => [a, b + 12 + Math.sin(i) * 2]); dsMarker(p2, k - .3, { lw: (o.lw || 11) * .8 }) } }
function dsCard(px, py, w, h, o = {}) { x.save(); x.fillStyle = 'rgba(40,25,10,.25)'; x.fillRect(px + 8, py + 10, w, h); x.fillStyle = o.fill || DS.card;
  x.beginPath(); x.moveTo(px, py); for (let i = 0; i <= 20; i++) x.lineTo(px + i * w / 20, py + (dsRand(i + px) - .5) * (o.torn ? 6 : 0)); x.lineTo(px + w, py + h);
  for (let i = 20; i >= 0; i--) x.lineTo(px + i * w / 20, py + h + (dsRand(i * 3 + py) - .5) * (o.torn ? 6 : 0)); x.closePath(); x.fill();
  x.strokeStyle = 'rgba(90,60,30,.25)'; x.lineWidth = 2; x.stroke(); x.restore() }
function dsTag(px, py, w, lines, t0, t, o = {}) { const u = t - t0; if (u < 0) return; const drop = Math.min(1, u / .18), e = 1 - Math.pow(1 - drop, 3), sz = o.size || 40, h = 30 + lines.length * sz * 1.25;
  x.save(); x.translate(0, (1 - e) * -40); x.globalAlpha = drop; dsCard(px, py, w, h, { torn: true, fill: '#e8d9b5' });
  x.fillStyle = DS.ink; x.font = `700 24px ${DS.mono}`; const cps = o.cps ?? 26; let left = Math.floor((u - .2) * cps);
  lines.forEach((ln, i) => { const n = Math.max(0, Math.min(ln.length, left)); left -= ln.length; x.font = `400 ${i ? sz * .72 : sz}px ${DS.mono}`; x.fillText(ln.slice(0, n), px + 64, py + sz * 1.1 + i * sz * 1.2) });
  x.strokeStyle = DS.ink; x.lineWidth = 3; x.beginPath(); x.arc(px + 32, py + sz * .8, 12, 0, 7); x.stroke(); if (o.pointer) { x.beginPath(); x.moveTo(px + 32, py + sz * .8 - 12); x.lineTo(o.pointer[0], o.pointer[1]); x.stroke() }
  x.restore() }
function dsTerminal(px, py, w, label, t0, t, o = {}) { const u = t - t0; if (u < 0) return; const typeDur = label.length / (o.cps ?? 14), dur = o.dur ?? 1.2;
  dsCard(px, py, w, 140, { fill: '#e6d6b2', torn: true }); const n = Math.min(label.length, Math.floor(u * (o.cps ?? 14))), done = u > typeDur + dur;
  x.save(); x.font = `400 42px ${DS.mono}`; x.fillStyle = DS.ink; x.fillText('> ' + label.slice(0, n) + (Math.floor(u * 3) % 2 && !done ? '_' : ''), px + 24, py + 56);
  const k = Math.max(0, Math.min(1, (u - typeDur) / dur)), bw = w - 170, segs = 18; x.strokeStyle = DS.ink; x.lineWidth = 3; x.strokeRect(px + 24, py + 80, bw, 36);
  for (let i = 0; i < segs; i++) if (i / segs < k) { x.fillStyle = k >= 1 ? DS.red : DS.ink; x.fillRect(px + 28 + i * (bw - 8) / segs, py + 84, (bw - 8) / segs - 4, 28) }
  x.font = `400 34px ${DS.mono}`; x.fillStyle = k >= 1 ? DS.red : DS.ink; x.fillText(Math.round(k * 100) + '%', px + 40 + bw, py + 110); x.restore(); return k }
function dsStamp(text, px, py, t0, t, o = {}) { const u = t - t0; if (u < 0) return; const k = Math.min(1, u / .14), s = k < 1 ? 1.6 - .6 * k : 1 + .04 * Math.exp(-(u - .14) * 18) * Math.cos((u - .14) * 50);
  x.save(); x.translate(px, py); x.rotate(o.rot ?? -.12); x.scale(s, s); x.globalAlpha = Math.min(1, k * 1.4) * .9;
  const size = o.size || 110; x.font = `700 ${size}px Inst, sans-serif`; x.scale(.8, 1); const tw = x.measureText(text).width;
  x.strokeStyle = DS.red; x.lineWidth = 9; x.strokeRect(-tw / 2 - 24, -size * .85, tw + 48, size * 1.1); x.fillStyle = DS.red; x.fillText(text, -tw / 2, 0);
  x.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 160; i++) { x.globalAlpha = .5; x.fillRect(-tw / 2 - 24 + dsRand(i) * (tw + 48), -size * .85 + dsRand(i * 3) * size * 1.1, 2 + dsRand(i * 5) * 5, 2 + dsRand(i * 7) * 4) }
  x.restore() }
function dsBox(px, py, s) { x.save(); x.strokeStyle = DS.ink; x.lineWidth = 3; x.strokeRect(px, py, s, s); x.restore() }
function dsChecklist(px, py, w, items, t, o = {}) { const shown = items.filter(it => t >= it.at); if (!shown.length && t < (o.cardAt ?? items[0].at)) return;
  const h = 90 + items.length * 92; dsCard(px, py, w, h, { fill: DS.card }); x.save(); x.font = `400 28px ${DS.mono}`; x.fillStyle = DS.inkSoft; x.fillText(o.title || 'OPTIONS', px + 32, py + 46); x.restore();
  items.forEach((it, i) => { if (t < it.at) return; const y = py + 118 + i * 92, a = Math.min(1, (t - it.at) / .12); x.save(); x.globalAlpha = a; dsBox(px + 32, y - 46, 48);
    const tw = dsText(it.text, px + 104, y, 66, DS.ink); x.restore(); const mk = it.markAt !== undefined ? (t - it.markAt) / .3 : 0;
    if (it.mark === 'x' && mk > 0) { dsMarker([[px + 34, y - 44], [px + 78, y]], mk * 2, { lw: 8 }); dsMarker([[px + 78, y - 44], [px + 34, y]], mk * 2 - 1, { lw: 8 }); dsStrike(px + 104, y - 24, tw, it.markAt + .2, t, { lw: 8, tilt: 2 }) }
    if (it.mark === 'tick' && mk > 0) dsMarker([[px + 34, y - 22], [px + 52, y], [px + 90, y - 60]], mk, { lw: 9 });
    if (it.mark === 'circle' && mk > 0) dsCircle(px + 104 + tw / 2, y - 24, tw / 2 + 32, 46, it.markAt, t, { dur: .45, lw: 8 }) }) }
function dsCircle(cx, cy, rx, ry, t0, t, o = {}) { const k = (t - t0) / (o.dur ?? .45), pts = []; for (let i = 0; i <= 48; i++) { const a = -2.6 + i / 48 * 7.2; pts.push([cx + Math.cos(a) * rx * (1 + .05 * Math.sin(i)), cy + Math.sin(a) * ry * (1 + .06 * Math.cos(i * 1.3))]) }
  dsMarker(pts, k, { lw: o.lw || 7 }) }
function dsArrow(x0, y0, x1, y1, t0, t, o = {}) { const k = (t - t0) / (o.dur ?? .35), pts = []; for (let i = 0; i <= 20; i++) { const u = i / 20; pts.push([x0 + (x1 - x0) * u + Math.sin(u * 3.1) * (o.bend ?? 20), y0 + (y1 - y0) * u]) }
  dsMarker(pts, k, { lw: 7 }); if (k > 1) { const a = Math.atan2(y1 - pts[18][1], x1 - pts[18][0]); dsMarker([[x1 - Math.cos(a - .5) * 30, y1 - Math.sin(a - .5) * 30], [x1, y1], [x1 - Math.cos(a + .5) * 30, y1 - Math.sin(a + .5) * 30]], (k - 1) * 3, { lw: 7 }) } }
function dsShadow(px, py, rx, ry, a = .35) { x.save(); const g = x.createRadialGradient(px, py, 0, px, py, rx); g.addColorStop(0, `rgba(40,25,10,${a})`); g.addColorStop(1, 'rgba(40,25,10,0)'); x.fillStyle = g; x.scale(1, ry / rx); x.beginPath(); x.arc(px, py * rx / ry, rx, 0, 7); x.fill(); x.restore() }
// halftone shading: fill pathFn's shape with base, then dots that grow away from the light (top-left), clipped to the shape
function dsHalftone(pathFn, base, o = {}) { x.save(); x.beginPath(); pathFn(); x.fillStyle = base; x.fill(); x.clip(); const b = o.box || [0, 0, W, H], step = o.step || 7, dark = o.dark || 'rgba(30,18,10,.55)';
  const lx = o.light ? o.light[0] : b[0], ly = o.light ? o.light[1] : b[1], reach = o.reach || Math.hypot(b[2], b[3]);
  x.fillStyle = dark; for (let yy = b[1]; yy < b[1] + b[3]; yy += step) for (let xx = b[0] + ((yy / step) % 2) * step / 2; xx < b[0] + b[2]; xx += step) { const d = Math.min(1, Math.hypot(xx - lx, yy - ly) / reach), r = step * .55 * Math.pow(d, o.gamma ?? 1.4);
      if (r > .4) { x.beginPath(); x.arc(xx, yy, r, 0, 7); x.fill() } }
  if (o.highlight) { x.fillStyle = 'rgba(255,250,235,.35)'; x.beginPath(); x.ellipse(lx + (b[2]) * .25, ly + b[3] * .25, b[2] * .18, b[3] * .08, -.4, 0, 7); x.fill() }
  x.restore(); if (o.outline) { x.save(); x.beginPath(); pathFn(); x.strokeStyle = DS.ink; x.lineWidth = o.outline; x.stroke(); x.restore() } }

// ===== v2: matched to the reference frame by frame (2026-11-30). Measurements: references/dossier-style.md "Exact match".
// The page never moves (the header rule stays at y 175/1280 in every shot); motion comes from the elements on it.
//
//   dsPage(kind, o)              kind 'paper' | 'lab' | 'xray' | 'burrow'; o.label ('TEXT', 'XRAY', 'CUT'), o.fig,
//                                o.species (x-ray film-strip micro text), o.ground (burrow ground line y)
//   dsHead(lines, t, o)          measured headline: lines = [{text, size, red, at}], each line fades in over .2 s
//   dsStrip(text, x, y, t0, t, o) torn cream paper strip with a dark headline (burrow and macro pages)
//   dsEnter(t, t0, o)            subject entry: {dx, dy, ghost, sx, sy, rot} sliding in over .5 s with motion ghosts;
//                                o.arc, o.overshoot, o.squash, o.antic, o.lean (classical principles, see dsMove)
//   dsMove / dsSquash / dsLag / dsWave   arcs + anticipation + overshoot + squash; volume-keeping squash; follow-through; ripple
//   dsGhost(drawAt, e)           draw a subject with its motion ghosts (e from dsEnter)
//   dsPrint(box, drawFn, o)      draw a subject, then print it with a halftone dot screen (the reference's printed look)
//   dsRoachTop / dsRoachSide / dsWaspSide / dsXrayRoach     the subjects (original drawings, natural-history detail)
//   dsTarget, dsCross, dsMeasure, dsLabel                     red marks and mono labels with leader lines
//   dsStopwatch, dsMicroscope, dsVial, dsMagnifier, dsTweezers, dsRadiation, dsFlip, dsEgg, dsLarva   props
//   dsSpot(cx, cy, rx, ry, k)    spotlight: the page darkens around a lit ellipse
//   dsChamber(pathFn)            dark burrow chamber or shaft cut into the soil
const DSX = { paperTop: '#b29d74', paper: '#c8af83', paperLow: '#a38d69', lab: '#b2a48a', labLow: '#9d907a', black: '#1d1d18',
  ink: '#291809', inkLab: '#242417', cream: '#e2d7c4', red: '#b7371e', redBlack: '#d45335', label: '#7f6a46', labelBlack: '#5c5850',
  vline: '#61584f', film: '#3f3f3a', soilTop: '#b7996c', soil: '#af9267', soilLow: '#8a704a', chamber: '#4e3b24', strip: '#d6c49b',
  stripInk: '#2e1b19', xray: '#8e8982', xrayHi: '#bfbbb1', mono: 'JBMono, "JetBrains Mono", "DejaVu Sans Mono", monospace', monoM: 'JBMonoM, JBMono, "JetBrains Mono", monospace' };
const DSL = { left: 98, right: 984, labelY: 246, ruleY: 262, headY: 246, fold: .625, fold2: .31, holeX: 48, holeY0: 298, holeGap: 220, grid: 86, vline: .632 };
let DS_NOISE = null;
function dsNoise() { if (DS_NOISE) return DS_NOISE; DS_NOISE = document.createElement('canvas'); DS_NOISE.width = 540; DS_NOISE.height = 960;
  const q = DS_NOISE.getContext('2d'), im = q.createImageData(540, 960);
  for (let i = 0; i < im.data.length; i += 4) { const r = dsRand(i * .37 + 3); im.data[i] = im.data[i + 1] = im.data[i + 2] = r < .5 ? 0 : 255; im.data[i + 3] = r < .5 ? 26 * r : 18 * (r - .5) }
  q.putImageData(im, 0, 0); for (let i = 0; i < 90; i++) { q.fillStyle = `rgba(70,45,20,${.012 + dsRand(i + 4) * .022})`; q.beginPath(); q.ellipse(dsRand(i * 3.1) * 540, dsRand(i * 5.3) * 960, 10 + dsRand(i * 7.7) * 60, 6 + dsRand(i * 9.1) * 30, dsRand(i) * 3, 0, 7); q.fill() }
  return DS_NOISE }
function dsFold(fx, a) { const X = W * fx; const g = x.createLinearGradient(X - 26, 0, X + 26, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.45, `rgba(60,40,15,${.16 * a})`);
  g.addColorStop(.5, `rgba(50,32,12,${.3 * a})`); g.addColorStop(.56, `rgba(255,240,205,${.16 * a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(X - 26, 0, 52, H) }
function dsHoles(dark) { for (let y = DSL.holeY0; y < H - 60; y += DSL.holeGap) { if (dark) { x.fillStyle = '#34322c'; x.beginPath(); x.arc(DSL.holeX, y, 11, Math.PI, 0); x.fill() }
  else { x.fillStyle = 'rgba(95,75,45,.32)'; x.beginPath(); x.arc(DSL.holeX, y, 12, 0, 7); x.fill(); x.fillStyle = 'rgba(255,245,220,.22)'; x.beginPath(); x.arc(DSL.holeX + 2, y + 3, 9, 0, 7); x.fill() } } }
function dsHeader(o, dark) { x.save(); x.font = `400 26px ${DSX.mono}`; x.fillStyle = dark ? DSX.labelBlack : DSX.label; x.textBaseline = 'alphabetic';
  if (x.letterSpacing !== undefined) x.letterSpacing = '4px'; if (o.label !== false) x.fillText(o.label || 'TEXT', DSL.left, DSL.labelY); const f = 'FIG. ' + (o.fig ?? 1);
  x.fillText(f, DSL.right - x.measureText(f).width, DSL.labelY); x.fillStyle = dark ? 'rgba(120,116,104,.35)' : 'rgba(110,86,50,.72)'; x.fillRect(DSL.left, DSL.ruleY, DSL.right - DSL.left, 2); x.restore() }
function dsPage(kind = 'paper', o = {}) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); const dark = kind === 'xray';
  if (dark) { x.fillStyle = DSX.black; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(150,145,130,.07)'; for (let y = 64; y < H; y += DSL.grid) x.fillRect(96, y, 900, 2);   // faint film grid
    x.fillStyle = DSX.vline; x.globalAlpha = .7; x.fillRect(W * DSL.vline, 0, 2, H); x.globalAlpha = 1;
    x.fillStyle = DSX.film; for (let y = 24; y < H; y += 64) x.fillRect(1010, y, 27, 33);   // film-strip sprockets
    x.save(); x.translate(985, H * .43); x.rotate(-Math.PI / 2); x.font = `400 24px ${DSX.mono}`; if (x.letterSpacing !== undefined) x.letterSpacing = '3px'; x.fillStyle = 'rgba(150,146,136,.55)';
    const sp = o.species || 'SPECIMEN · DORSAL'; x.fillText(sp, -x.measureText(sp).width / 2, 0); x.restore();
    dsHoles(true) }
  else { const lab = kind === 'lab', g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, lab ? '#a89a80' : DSX.paperTop); g.addColorStop(.42, lab ? DSX.lab : DSX.paper); g.addColorStop(1, lab ? DSX.labLow : DSX.paperLow); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.fillStyle = 'rgba(120,96,60,.07)'; for (let y = DSL.ruleY + DSL.grid; y < H; y += DSL.grid) x.fillRect(0, y, W, 2);   // faint ruled lines
    if (kind === 'burrow') dsSoil(o.ground ?? 810);
    dsFold(DSL.fold, 1); dsFold(DSL.fold2, .45); dsHoles(false) }
  x.globalAlpha = dark ? .5 : 1; x.drawImage(dsNoise(), 0, 0, W, H); x.globalAlpha = 1;
  const v = x.createRadialGradient(W / 2, H * .46, H * .3, W / 2, H * .5, H * .78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, dark ? 'rgba(0,0,0,.45)' : 'rgba(45,28,10,.32)');
  x.fillStyle = v; x.fillRect(0, 0, W, H); if (!o.noHeader) dsHeader(o, dark); x.restore() }
// burrow: paper above the ground line, two soil bands, cracks, speckles, grass ticks
function dsSoil(gy) { x.fillStyle = DSX.soil; x.fillRect(0, gy, W, H - gy); const g = x.createLinearGradient(0, gy + 300, 0, gy + 420); g.addColorStop(0, DSX.soil); g.addColorStop(1, DSX.soilLow);
  x.fillStyle = g; x.fillRect(0, gy + 300, W, H - gy - 300); x.fillStyle = 'rgba(70,50,25,.16)'; x.fillRect(0, gy + 120, W, 3);
  for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(70,50,25,${.18 + dsRand(i) * .25})`; x.beginPath(); x.arc(dsRand(i * 2.3) * W, gy + 20 + dsRand(i * 4.1) * (H - gy), 2 + dsRand(i * 6.7) * 5, 0, 7); x.fill() }
  x.strokeStyle = 'rgba(55,38,18,.55)'; x.lineWidth = 2; for (let c = 0; c < 6; c++) { let px = 120 + c * 180 + dsRand(c) * 60, py = gy; x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 9; k++) { px += (dsRand(c * 9 + k) - .5) * 70; py += 50 + dsRand(c * 7 + k) * 60; x.lineTo(px, py) } x.stroke() }
  x.fillStyle = '#4a3720'; x.fillRect(0, gy - 3, W, 5); x.strokeStyle = '#4a3720'; x.lineWidth = 2;
  for (let i = 0; i < 26; i++) { const gx = dsRand(i * 3.3) * W; x.beginPath(); x.moveTo(gx - 6, gy - 16); x.lineTo(gx, gy); x.lineTo(gx + 7, gy - 14); x.stroke() } }
function dsChamber(pathFn, o = {}) { x.save(); x.beginPath(); pathFn(); x.fillStyle = o.fill || DSX.chamber; x.fill(); x.strokeStyle = 'rgba(40,28,12,.6)'; x.lineWidth = 3; x.stroke(); x.restore() }
// headline: measured left 98, first cap top 230, line caps 100-130 px (Anton size = cap / .73), 30 px between lines
function dsHead(lines, t, o = {}) { const dark = o.dark, out = []; let y = o.y ?? DSL.headY;
  for (const ln of lines) { const size = ln.size || 150, cap = size * .73, at = ln.at ?? 0; y += cap; const k = Math.max(0, Math.min(1, (t - at) / .2));
    if (t >= at && !(ln.until !== undefined && t >= ln.until)) { x.save(); x.globalAlpha = k; if (k < 1 && x.filter !== undefined) x.filter = `blur(${(1 - k) * 6}px)`;
      x.font = `400 ${size}px ${DS.head}`; x.fillStyle = ln.red ? (dark ? DSX.redBlack : DSX.red) : ln.col || (dark ? DSX.cream : DSX.ink); x.fillText(ln.text, o.x ?? DSL.left, y + (1 - k) * 10);
      out.push({ text: ln.text, x: o.x ?? DSL.left, y, w: x.measureText(ln.text).width, size }); x.restore() }
    y += ln.gap ?? 30 }
  return out }
function dsStrip(text, px, py, t0, t, o = {}) { if (t < t0) return; const size = o.size || 84, k = Math.min(1, (t - t0) / .15); x.save(); x.globalAlpha = k;
  x.font = `400 ${size}px ${DS.head}`; const tw = x.measureText(text).width, w = tw + 56, h = size * 1.05, rot = o.rot ?? -.012; x.translate(px, py); x.rotate(rot);
  x.fillStyle = 'rgba(30,18,8,.35)'; x.fillRect(6, 8, w, h); x.fillStyle = o.fill || DSX.strip; x.beginPath(); x.moveTo(0, 0);
  for (let i = 0; i <= 24; i++) x.lineTo(i * w / 24, (dsRand(i + px) - .5) * 7); for (let i = 0; i <= 10; i++) x.lineTo(w + (dsRand(i * 5 + py) - .5) * 9, i * h / 10);
  for (let i = 24; i >= 0; i--) x.lineTo(i * w / 24, h + (dsRand(i * 3 + py) - .5) * 7); for (let i = 10; i >= 0; i--) x.lineTo((dsRand(i * 7 + px) - .5) * 9, i * h / 10); x.fill();
  x.globalAlpha = k * .5; x.drawImage(dsNoise(), 0, 0, 300, 500, 0, 0, w, h); x.globalAlpha = k; x.fillStyle = DSX.stripInk; x.fillText(text, 28, h * .83);
  if (o.red) { x.fillStyle = DSX.red; x.fillText(o.red, 28 + tw + size * .2, h * .83) } x.restore(); return { w, h } }
// subject entry: slide in from off-frame (o.from: [dx, dy]) over o.dur (.5 s), ease out; ghosts while moving fast
function dsEnter(t, t0, o = {}) { const [fx, fy] = o.from || [900, 0], m = dsMove(t, t0, [fx, fy], [0, 0], { dur: .5, ...o, antic: o.antic ?? 0 });
  return { dx: m.x, dy: m.y, on: t >= t0 - (o.antic ? (o.anticDur ?? .14) : 0), ghost: m.ghost, vx: fx, vy: fy, u: m.u, sx: m.sx, sy: m.sy, rot: m.rot } }
// classical-principles move (references/classical-principles.md): anticipation (pull back o.antic px over o.anticDur before
// t0), an arc (o.arc px bulge across the path; a negative value bulges the other way), slow in/out, overshoot past the target then settle (o.overshoot, 0..1),
// and a volume-keeping squash on arrival (o.squash, 0..1). Returns {x, y, sx, sy, rot, ghost, u}.
function dsMove(t, t0, from, to, o = {}) { const d = o.dur ?? .5, ad = o.anticDur ?? .14, [x0, y0] = from, [x1, y1] = to, L = Math.hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / L, uy = (y1 - y0) / L;
  let x = x0, y = y0, k = 0, sx = 1, sy = 1, rot = 0;
  if (o.antic && t < t0 && t > t0 - ad) { const a = Math.sin((t - (t0 - ad)) / ad * Math.PI * .5); x -= ux * o.antic * a; y -= uy * o.antic * a; [sx, sy] = dsSquash(.08 * a) }
  else if (o.antic && t >= t0 && t < t0 + .06) { x -= ux * o.antic * (1 - (t - t0) / .06); y -= uy * o.antic * (1 - (t - t0) / .06) }
  const u = Math.max(0, Math.min(1, (t - t0) / d));
  if (t >= t0) { const ov = o.overshoot ?? 0, c = 1.70158 * ov * 1.6; k = ov ? 1 + (c + 1) * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2) : (u < .5 && o.easeIn ? 4 * u * u * u : 1 - Math.pow(1 - u, 3));
    const arc = (o.arc || 0) * Math.sin(Math.min(1, k) * Math.PI); x = x0 + (x1 - x0) * k - uy * arc; y = y0 + (y1 - y0) * k + ux * arc;
    if (o.lean) rot = o.lean * Math.sin(u * Math.PI) * Math.sign(x1 - x0 || 1);
    if (o.stretch && u < 1) [sx, sy] = dsSquash(-o.stretch * Math.sin(u * Math.PI)); }
  const land = t - (t0 + d); if (o.squash && land >= 0 && land < .3) [sx, sy] = dsSquash(o.squash * Math.exp(-land * 14) * Math.cos(land * 34));
  const v = t >= t0 && u < 1 ? 3 * Math.pow(1 - u, 2) / d : 0; return { x, y, sx, sy, rot, ghost: Math.min(1, v * .35), u } }
// squash (k > 0) or stretch (k < 0) along y, keeping the area: sy = 1 - k, sx = 1 / sy
function dsSquash(k) { const sy = 1 - Math.max(-.6, Math.min(.6, k)); return [1 / sy, sy] }
// follow-through: a part lags its driver like a damped spring. driver(t) -> number (an angle or offset); deterministic
function dsLag(driver, t, o = {}) { const f = o.freq ?? 3, z = o.damp ?? .35, span = o.span ?? .9, n = o.samples ?? 36, w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - z * z);
  let acc = 0, norm = 0; for (let i = 0; i < n; i++) { const tau = i / n * span, h = Math.exp(-z * w * tau) * Math.sin(wd * tau + 1.2); acc += driver(t - tau) * h; norm += h } return norm ? acc / norm : driver(t) }
// ripple: angles for a chain of n parts (antenna, tail, garland); the wave travels from base to tip and grows toward the tip
function dsWave(n, t, o = {}) { const amp = o.amp ?? .12, f = o.freq ?? 1.4, ph = o.phase ?? .7; return Array.from({ length: n }, (_, i) => amp * Math.pow((i + 1) / n, o.grow ?? 1.2) * Math.sin(2 * Math.PI * f * t - i * ph)) }
function dsGhost(drawAt, e) { if (!e.on) return; if (e.ghost > .05) for (let i = 3; i >= 1; i--) { x.save(); x.globalAlpha = .18 * e.ghost; const s = i * .05 * e.ghost; drawAt(e.dx + e.vx * s, e.dy + e.vy * s, e); x.restore() }
  drawAt(e.dx, e.dy, e) }
// print pass: draw the subject, then turn what it changed into a halftone screen (dots on a lighter base) mixed with the drawing
function dsPrint(box, drawFn, o = {}) { const [bx, by, bw, bh] = box.map(Math.round), cell = o.cell || 7, mix = o.mix ?? .55;
  const tr = x.getTransform(); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); const X0 = Math.max(0, bx), Y0 = Math.max(0, by), X1 = Math.min(W, bx + bw), Y1 = Math.min(H, by + bh); x.restore();
  if (X1 <= X0 || Y1 <= Y0) { drawFn(); return } const before = x.getImageData(X0, Y0, X1 - X0, Y1 - Y0); x.setTransform(tr); drawFn(); const after = x.getImageData(X0, Y0, X1 - X0, Y1 - Y0);
  const w = X1 - X0, h = Y1 - Y0, a = after.data, b = before.data, ang = .785, ca = Math.cos(ang), sa = Math.sin(ang), lift = o.lift ?? .38;
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const i = (yy * w + xx) * 4; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) < 6) continue;
    const r = a[i], g = a[i + 1], bl = a[i + 2], L = (r * .3 + g * .59 + bl * .11) / 255, gx = (xx + X0) * ca + (yy + Y0) * sa, gy = -(xx + X0) * sa + (yy + Y0) * ca;
    const fx = gx / cell - Math.floor(gx / cell) - .5, fy = gy / cell - Math.floor(gy / cell) - .5, dot = Math.hypot(fx, fy) < Math.sqrt(Math.max(0, 1 - L)) * .62;
    const hr = dot ? r * .55 : r + (255 - r) * lift * .6, hg = dot ? g * .55 : g + (235 - g) * lift * .6, hb = dot ? bl * .5 : bl + (200 - bl) * lift * .6;
    a[i] = r * (1 - mix) + hr * mix; a[i + 1] = g * (1 - mix) + hg * mix; a[i + 2] = bl * (1 - mix) + hb * mix }
  x.putImageData(after, X0, Y0) }
// ---- subjects. Unit s: 1 = 1 px at the reference-matched size. Original drawings in natural-history style.
function dsSpinyLeg(pts, wd, col, spine, s) { x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; for (let i = 0; i < pts.length - 1; i++) { const [a, b] = [pts[i], pts[i + 1]], lw = wd * (1 - i * .22) * s;
    x.strokeStyle = col; x.lineWidth = lw; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.stroke(); if (i >= 1) { const n = 5 + i * 2, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      x.strokeStyle = spine; x.lineWidth = 1.6 * s; for (let k = 1; k < n; k++) { const u = k / n, px = a[0] + dx * u, py = a[1] + dy * u, side = k % 2 ? 1 : -1;
        x.beginPath(); x.moveTo(px, py); x.lineTo(px + (-dy / L * side * .9 + dx / L * .6) * 9 * s, py + (dx / L * side * .9 + dy / L * .6) * 9 * s); x.stroke() } } } x.restore() }
function dsAntenna(x0, y0, x1, y1, bend, col, s, segs) { x.save(); x.strokeStyle = col; x.lineCap = 'round'; const n = 40; let px = x0, py = y0;
  for (let i = 1; i <= n; i++) { const u = i / n, nx = x0 + (x1 - x0) * u + Math.sin(u * Math.PI) * bend * (1 - u * .3), ny = y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * bend * .25;
    x.lineWidth = Math.max(1, (3.2 - u * 2.4) * s); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); if (segs && i % 2 === 0) { x.fillStyle = col; x.beginPath(); x.arc(nx, ny, x.lineWidth * .9, 0, 7); x.fill() } px = nx; py = ny } x.restore() }
// x-ray cockroach, dorsal view (black pages): translucent grey body, white nerve cord with ganglia, measuring cross-lines
function dsXrayRoach(cx, cy, s, o = {}) { const P = (a, b) => [cx + a * s, cy + b * s], legW = s;
  x.save(); const legs = [[-40, -150, -150, -210, -220, -290], [-50, -40, -170, 30, -240, 140], [-50, 60, -150, 190, -200, 330], [40, -150, 150, -210, 220, -290], [50, -40, 170, 30, 240, 140], [50, 60, 150, 190, 200, 330]];
  if (o.noFront) legs.splice(3, 1), legs.splice(0, 1);
  for (const [a, b, c, d, e, f] of legs) dsSpinyLeg([P(a, b), P(c, d), P(e, f)], 7, 'rgba(170,166,158,.75)', 'rgba(170,166,158,.6)', legW);
  dsAntenna(...P(-8, -240), ...P(-120, -640), -40 * s, 'rgba(190,186,178,.8)', s, false); dsAntenna(...P(8, -240), ...P(120, -640), 40 * s, 'rgba(190,186,178,.8)', s, false);
  dsSpinyLeg([P(-14, 250), P(-30, 300)], 6, 'rgba(170,166,158,.6)', 'rgba(170,166,158,.4)', s); dsSpinyLeg([P(14, 250), P(30, 300)], 6, 'rgba(170,166,158,.6)', 'rgba(170,166,158,.4)', s);
  const body = () => { x.beginPath(); x.moveTo(...P(0, -120)); x.bezierCurveTo(...P(95, -110), ...P(92, 200), ...P(0, 300)); x.bezierCurveTo(...P(-92, 200), ...P(-95, -110), ...P(0, -120)) }, pron = () => { x.beginPath(); x.moveTo(...P(-86, -112)); x.bezierCurveTo(...P(-90, -190), ...P(90, -190), ...P(86, -112)); x.quadraticCurveTo(...P(0, -96), ...P(-86, -112)) };
  for (const [fn, a] of [[body, 1], [pron, 1]]) { x.save(); fn(); const g = x.createRadialGradient(cx, cy, 10 * s, cx, cy, 240 * s); g.addColorStop(0, 'rgba(178,174,166,.95)'); g.addColorStop(.7, 'rgba(150,146,139,.92)'); g.addColorStop(1, 'rgba(110,106,100,.9)');
    x.fillStyle = g; x.fill(); x.clip(); x.strokeStyle = 'rgba(210,206,198,.12)'; x.lineWidth = 1.2 * s; for (let k = -10; k <= 10; k++) { x.beginPath(); x.moveTo(...P(k * 9, -200)); x.quadraticCurveTo(...P(k * 11, 60), ...P(k * 6, 290)); x.stroke() } x.restore() }
  x.fillStyle = 'rgba(140,136,128,.9)'; x.beginPath(); x.ellipse(...P(0, -218), 30 * s, 22 * s, 0, 0, 7); x.fill();
  x.strokeStyle = DSX.xrayHi; x.lineWidth = 2.2 * s; x.beginPath(); x.moveTo(...P(0, -238)); x.lineTo(...P(0, 270)); x.stroke();   // nerve cord
  x.strokeStyle = 'rgba(215,211,202,.55)'; x.lineWidth = 1.5 * s; for (const yy of [-195, -150, -96, -60]) { x.beginPath(); x.moveTo(...P(-120, yy)); x.lineTo(...P(120, yy)); x.stroke() }
  x.fillStyle = '#d8d3c6'; for (const [yy, rx, ry] of [[-222, 22, 12], [-178, 24, 16], [-150, 12, 8], [-96, 14, 9], [-60, 12, 8]]) { x.beginPath(); x.ellipse(...P(0, yy), rx * s, ry * s, 0, 0, 7); x.fill() }
  x.restore(); return { head: P(0, -222), brain: P(0, -178), chest: P(0, -150), g2: P(0, -96), g3: P(0, -60), belly: P(0, 120), tail: P(0, 270), frontL: P(-150, -210), frontR: P(150, -210) } }
// cockroach, side view (paper pages). Unit: body length ~700 (head -330 .. wing tip +350). Measured silhouette: long slim spindle
// of wings, pale-rimmed shield over a downturned head, thick tan thighs, long spiny shins, very long antennae, cerci at the tail.
function dsLegSeg(a, b, w0, w1, c0, c1) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; x.beginPath();
  x.moveTo(a[0] + nx * w0, a[1] + ny * w0); x.lineTo(b[0] + nx * w1, b[1] + ny * w1); x.lineTo(b[0] - nx * w1, b[1] - ny * w1); x.lineTo(a[0] - nx * w0, a[1] - ny * w0); x.closePath();
  const g = x.createLinearGradient(a[0] + nx * w0, a[1] + ny * w0, a[0] - nx * w0, a[1] - ny * w0); g.addColorStop(0, c1); g.addColorStop(.4, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fill();
  x.beginPath(); x.arc(b[0], b[1], w1, 0, 7); x.fillStyle = c1; x.fill() }
function dsSpines(a, b, n, len, col, lw, side = 1) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; x.save(); x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round';
  for (let k = 1; k <= n; k++) { const u = k / (n + 1), px = a[0] + dx * u, py = a[1] + dy * u, sd = k % 2 ? side : -side * .6; x.beginPath(); x.moveTo(px, py);
    x.lineTo(px + (-dy / L * sd * .55 + dx / L * .8) * len, py + (dx / L * sd * .55 + dy / L * .8) * len); x.stroke() } x.restore() }
function dsInsectLeg(P, pts, s, o = {}) { const q = pts.map(p => P(...p)), w = o.w || [9, 7, 4, 2.4], cols = o.cols || [['#d9b07a', '#8a5a30'], ['#b8834e', '#5e3a1c'], ['#8a5a32', '#4a2a12'], ['#6a4222', '#3a200c']];
  for (let i = 0; i < q.length - 1; i++) dsLegSeg(q[i], q[i + 1], w[i] * s, w[i + 1] * s, cols[Math.min(i, cols.length - 1)][0], cols[Math.min(i, cols.length - 1)][1]);
  if (q.length > 2 && o.spines !== false) dsSpines(q[q.length - 3] || q[1], q[q.length - 2], o.n || 7, 15 * s, o.spine || '#3a200c', 1.8 * s);
  const tq = q[q.length - 1], tp = q[q.length - 2]; dsSpines(tp, tq, 4, 6 * s, '#3a200c', 1.3 * s) }
function dsRoachSide(cx, cy, s, o = {}) { const P = (a, b) => [cx + a * s, cy + b * s]; x.save(); if (o.flip) { x.translate(cx, 0); x.scale(-1, 1); x.translate(-cx, 0) }
  if (o.shadow !== false) dsShadow(cx + 20 * s, cy + 150 * s, 380 * s, 22 * s, .36);
  const far = { cols: [['#9a7048', '#5e3c20'], ['#8a6038', '#4a2c14'], ['#6a4426', '#3a200c'], ['#5a3a1e', '#2e1808']] };
  dsInsectLeg(P, [[-150, 40], [-200, 80], [-260, 130], [-300, 150]], s, far); dsInsectLeg(P, [[-20, 42], [10, 95], [-30, 150], [-50, 158]], s, far); dsInsectLeg(P, [[90, 40], [190, 80], [300, 140], [350, 150]], s, far);
  dsAntenna(...P(-290, 18), ...P(-640, -120), -50 * s, '#4a2a12', s * .9, true); dsAntenna(...P(-292, 26), ...P(-600, 40), 30 * s, '#4a2a12', s * .9, true);
  x.save(); x.beginPath(); x.moveTo(...P(-140, 30)); x.bezierCurveTo(...P(0, 58), ...P(250, 55), ...P(320, 18)); x.lineTo(...P(330, 4)); x.bezierCurveTo(...P(200, 30), ...P(0, 34), ...P(-140, 18)); x.closePath();
  x.fillStyle = '#3e2210'; x.fill(); x.clip(); x.strokeStyle = 'rgba(200,150,100,.35)'; x.lineWidth = 2 * s; for (let k = 0; k < 9; k++) { x.beginPath(); x.moveTo(...P(-60 + k * 42, 20)); x.lineTo(...P(-50 + k * 42, 56)); x.stroke() } x.restore();
  for (const sd of [-1, 1]) { x.strokeStyle = '#4a2a12'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(...P(325, 6 + sd * 4)); x.lineTo(...P(375, 14 + sd * 10)); x.stroke() }
  x.save(); x.beginPath(); x.moveTo(...P(-150, -50)); x.bezierCurveTo(...P(-60, -82), ...P(200, -70), ...P(355, -6)); x.bezierCurveTo(...P(250, 26), ...P(20, 34), ...P(-150, 28)); x.closePath();
  const g = x.createLinearGradient(...P(0, -80), ...P(0, 30)); g.addColorStop(0, '#3a1e0c'); g.addColorStop(.18, '#6b3c1c'); g.addColorStop(.45, '#9a6438'); g.addColorStop(.62, '#7a4a28'); g.addColorStop(1, '#4a2a14'); x.fillStyle = g; x.fill(); x.clip();
  for (let k = 0; k < 34; k++) { const yy = -74 + k * 3.2; x.strokeStyle = k % 3 ? 'rgba(40,18,6,.28)' : 'rgba(230,180,120,.22)'; x.lineWidth = (k % 3 ? 1.1 : 1.6) * s; x.beginPath(); x.moveTo(...P(-150, yy + 20)); x.bezierCurveTo(...P(-40, yy - 6), ...P(200, yy + 6 + k * .6), ...P(360, -6 + k * .25)); x.stroke() }
  x.fillStyle = 'rgba(255,225,180,.25)'; x.beginPath(); x.ellipse(...P(60, -46), 200 * s, 9 * s, -.04, 0, 7); x.fill(); x.fillStyle = 'rgba(255,225,180,.12)'; x.beginPath(); x.ellipse(...P(120, -8), 170 * s, 7 * s, .02, 0, 7); x.fill();
  x.restore(); x.strokeStyle = 'rgba(30,12,4,.55)'; x.lineWidth = 1.6 * s; x.beginPath(); x.moveTo(...P(-150, -50)); x.bezierCurveTo(...P(-60, -82), ...P(200, -70), ...P(355, -6)); x.stroke();
  const near = {}; dsInsectLeg(P, [[-170, 40], [-215, 92], [-265, 150], [-320, 192], [-345, 200]], s, near); dsInsectLeg(P, [[-60, 46], [-35, 108], [-70, 190], [-100, 222], [-110, 226]], s, near);
  dsInsectLeg(P, [[40, 44], [110, 100], [270, 190], [400, 232], [430, 236]], s, { ...near, n: 10 });
  x.save(); x.translate(...P(-195, -8)); x.rotate(-.42); x.beginPath(); x.ellipse(0, 0, 70 * s, 50 * s, 0, 0, 7); const gp = x.createRadialGradient(-6 * s, -4 * s, 4 * s, 0, 0, 72 * s);
  gp.addColorStop(0, '#5a2a10'); gp.addColorStop(.45, '#7a3e1a'); gp.addColorStop(.62, '#c9965a'); gp.addColorStop(.85, '#e2c08a'); gp.addColorStop(1, '#a87a46'); x.fillStyle = gp; x.fill();
  x.fillStyle = 'rgba(60,24,8,.55)'; x.beginPath(); x.ellipse(-8 * s, -6 * s, 30 * s, 22 * s, .3, 0, 7); x.fill(); x.strokeStyle = 'rgba(40,16,4,.6)'; x.lineWidth = 1.8 * s; x.beginPath(); x.ellipse(0, 0, 70 * s, 50 * s, 0, 0, 7); x.stroke(); x.restore();
  x.save(); x.translate(...P(-268, 30)); x.rotate(.55); x.beginPath(); x.ellipse(0, 0, 38 * s, 28 * s, 0, 0, 7); const gh = x.createRadialGradient(-10 * s, -8 * s, 2 * s, 0, 0, 40 * s); gh.addColorStop(0, '#8a5430'); gh.addColorStop(1, '#3a1c0a');
  x.fillStyle = gh; x.fill(); x.fillStyle = '#140904'; x.beginPath(); x.ellipse(-8 * s, -6 * s, 16 * s, 19 * s, .2, 0, 7); x.fill(); x.fillStyle = 'rgba(240,235,220,.85)'; x.beginPath(); x.ellipse(-12 * s, -11 * s, 5 * s, 7 * s, .2, 0, 7); x.fill();
  x.strokeStyle = '#5a3418'; x.lineWidth = 3 * s; for (const a of [.3, .7]) { x.beginPath(); x.moveTo(10 * s, 20 * s); x.quadraticCurveTo(20 * s, 45 * s, (5 + a * 20) * s, 60 * s); x.stroke() } x.restore();
  x.restore(); const f = o.flip ? -1 : 1; return { head: [cx - 268 * s * f, cy + 30 * s], body: [cx + 80 * s * f, cy - 20 * s], leg: [cx - 70 * s * f, cy + 190 * s], tail: [cx + 350 * s * f, cy] } }
// cockroach, dorsal (grids): long oval wings, pale-rimmed shield, spiny legs
function dsRoachTop(cx, cy, s, rot = 0, o = {}) { x.save(); x.translate(cx, cy); x.rotate(rot); const P = (a, b) => [a * s, b * s];
  if (o.shadow !== false) dsShadow(6 * s, 10 * s, 48 * s, 110 * s, .22);
  for (const sd of [-1, 1]) for (const pts of [[[18, -40], [48, -62], [72, -96]], [[20, -5], [62, 18], [88, 56]], [[18, 30], [52, 80], [70, 140]]]) dsInsectLeg(P, pts.map(([a, b]) => [a * sd, b]), s, { w: [5, 3.5, 2], n: 4 });
  for (const sd of [-1, 1]) dsAntenna(...P(sd * 5, -70), ...P(sd * 60, -200), sd * 24 * s, '#3a1e0c', s * .7, false);
  for (const sd of [-1, 1]) { x.strokeStyle = '#3a1e0c'; x.lineWidth = 3 * s; x.beginPath(); x.moveTo(...P(sd * 6, 100)); x.lineTo(...P(sd * 14, 122)); x.stroke() }
  x.beginPath(); x.ellipse(...P(0, 30), 27 * s, 78 * s, 0, 0, 7); const g = x.createLinearGradient(...P(-27, 0), ...P(27, 0)); g.addColorStop(0, '#2e1606'); g.addColorStop(.35, '#6e3c1c'); g.addColorStop(.55, '#9a6236'); g.addColorStop(1, '#2e1606'); x.fillStyle = g; x.fill();
  x.save(); x.clip(); x.strokeStyle = 'rgba(30,12,4,.35)'; x.lineWidth = 1 * s; for (let k = -6; k <= 6; k++) { x.beginPath(); x.moveTo(...P(k * 3.5, -40)); x.quadraticCurveTo(...P(k * 5, 30), ...P(k * 2, 108)); x.stroke() } x.restore();
  x.strokeStyle = 'rgba(25,10,3,.6)'; x.lineWidth = 1.4 * s; x.beginPath(); x.moveTo(...P(0, -30)); x.lineTo(...P(0, 106)); x.stroke();
  x.beginPath(); x.ellipse(...P(0, -42), 26 * s, 20 * s, 0, 0, 7); x.fillStyle = '#d9b47c'; x.fill(); x.beginPath(); x.ellipse(...P(0, -40), 14 * s, 12 * s, 0, 0, 7); x.fillStyle = '#4a2410'; x.fill();
  x.beginPath(); x.ellipse(...P(0, -64), 11 * s, 8 * s, 0, 0, 7); x.fillStyle = '#3a1c0a'; x.fill(); x.restore() }
// jewel wasp, side view. Unit: head -170 .. abdomen tip +330. Lumpy metallic thorax, thin waist, spindle abdomen, red thighs
function dsWaspSide(cx, cy, s, t = 0, o = {}) { const P = (a, b) => [cx + a * s, cy + b * s]; x.save(); if (o.flip) { x.translate(cx, 0); x.scale(-1, 1); x.translate(-cx, 0) }
  if (o.shadow !== false) dsShadow(cx + 40 * s, cy + 165 * s, 280 * s, 16 * s, .32);
  const metal = (a, b, c, d, k = 0) => { const g = x.createLinearGradient(...P(a, b), ...P(c, d)); g.addColorStop(0, '#0c2c2e'); g.addColorStop(.22, '#1f7a6a'); g.addColorStop(.38, '#56d0a6'); g.addColorStop(.5, '#2a9a86');
    g.addColorStop(.7, '#1a5a74'); g.addColorStop(1, '#0a1e2a'); return g }, red = [['#e2683c', '#9a2e14'], ['#2e3a34', '#121a16'], ['#2e3a34', '#121a16']];
  const leg = (pts, cols, w) => dsInsectLeg(P, pts, s, { cols, w, n: 3, spine: '#121a16' });
  leg([[-20, 30], [70, 10], [150, 120], [200, 150]], red, [6, 5, 2.5, 1.6]); leg([[-60, 40], [10, 70], [70, 150], [100, 160]], red, [5, 4, 2.2, 1.5]);
  const fl = o.fly ? Math.sin(t * 70) : 0, raise = o.fly ? .9 + fl * .5 : (o.raise ?? .12);
  for (const k of [1, 0]) { x.save(); x.translate(...P(-60, -40)); x.rotate(-raise - k * .14); x.globalAlpha = .72; const wg = x.createLinearGradient(0, 0, 340 * s, 0); wg.addColorStop(0, 'rgba(120,112,100,.55)'); wg.addColorStop(1, 'rgba(190,182,168,.3)');
    x.fillStyle = wg; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(80 * s, -40 * s, 300 * s, -42 * s, 340 * s, -8 * s); x.bezierCurveTo(300 * s, 18 * s, 100 * s, 22 * s, 0, 6 * s); x.fill();
    x.strokeStyle = 'rgba(50,44,38,.55)'; x.lineWidth = 1.1 * s; for (let v = 0; v < 9; v++) { x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(90 * s, (v - 5) * 5 * s, 200 * s, (v - 5) * 5.5 * s, 335 * s, (v - 5) * 2.5 * s); x.stroke() }
    for (let c = 1; c < 7; c++) { x.beginPath(); x.moveTo(c * 40 * s, -26 * s); x.lineTo(c * 40 * s + 10 * s, 14 * s); x.stroke() } x.restore() }
  x.beginPath(); x.moveTo(...P(70, -42)); x.bezierCurveTo(...P(140, -95), ...P(290, -78), ...P(335, -50)); x.bezierCurveTo(...P(300, -28), ...P(160, -12), ...P(80, -26)); x.closePath(); x.fillStyle = metal(0, -95, 0, -12); x.fill();
  x.strokeStyle = 'rgba(4,20,24,.5)'; x.lineWidth = 1.8 * s; for (let k = 1; k < 5; k++) { x.beginPath(); x.moveTo(...P(90 + k * 46, -82 + k * 2)); x.quadraticCurveTo(...P(100 + k * 46, -50), ...P(92 + k * 46, -22 + k)); x.stroke() }
  x.fillStyle = 'rgba(200,255,230,.35)'; x.beginPath(); x.ellipse(...P(200, -74), 90 * s, 6 * s, -.08, 0, 7); x.fill();
  x.strokeStyle = metal(0, -40, 0, 0); x.lineCap = 'round'; x.lineWidth = 16 * s; x.beginPath(); x.moveTo(...P(-5, -6)); x.quadraticCurveTo(...P(35, -10), ...P(78, -36)); x.stroke();
  for (const [a, b, rx, ry, r] of [[-40, -6, 50, 38, -.15], [-90, 0, 36, 32, 0], [10, -2, 26, 22, .2]]) { x.beginPath(); x.ellipse(...P(a, b), rx * s, ry * s, r, 0, 7); x.fillStyle = metal(a - 10, b - ry, a, b + ry); x.fill() }
  x.fillStyle = 'rgba(4,20,24,.45)'; for (let k = 0; k < 40; k++) { x.beginPath(); x.arc(...P(-120 + dsRand(k * 3.3) * 150, -30 + dsRand(k * 5.1) * 56), (1.5 + dsRand(k) * 2) * s, 0, 7); x.fill() }
  leg([[-100, 30], [-110, 80], [-80, 140], [-50, 150]], [['#2e3a34', '#121a16'], ['#2e3a34', '#121a16'], ['#2e3a34', '#121a16']], [5, 3.5, 2, 1.4]);
  leg([[-30, 34], [80, 30], [170, 140], [230, 165]], red, [7, 5.5, 2.8, 1.8]);
  x.beginPath(); x.arc(...P(-160, 18), 34 * s, 0, 7); x.fillStyle = metal(-170, -16, -150, 52); x.fill(); x.fillStyle = '#0e1a18'; x.beginPath(); x.ellipse(...P(-170, 14), 18 * s, 24 * s, .1, 0, 7); x.fill();
  x.fillStyle = 'rgba(190,230,215,.55)'; x.beginPath(); x.arc(...P(-176, 4), 4 * s, 0, 7); x.fill();
  dsAntenna(...P(-185, 0), ...P(-340, 120), -40 * s, '#141412', s * .9, false); dsAntenna(...P(-183, 4), ...P(-320, 150), -10 * s, '#141412', s * .9, false);
  x.restore(); const f = o.flip ? -1 : 1; return { head: [cx - 160 * s * f, cy + 18 * s], sting: [cx + 335 * s * f, cy - 50 * s], body: [cx + 150 * s * f, cy - 50 * s], thorax: [cx - 40 * s * f, cy] } }
// ---- marks and labels
function dsTarget(px, py, r, t0, t, o = {}) { if (t < t0) return; const k = Math.min(1, (t - t0) / .25), col = o.col || DSX.redBlack; x.save();
  if (o.glow) { const g = x.createRadialGradient(px, py, 0, px, py, r * 1.6); g.addColorStop(0, 'rgba(255,120,90,.9)'); g.addColorStop(.35, 'rgba(230,80,55,.55)'); g.addColorStop(1, 'rgba(230,80,55,0)'); x.fillStyle = g; x.globalAlpha = k * (.75 + .25 * Math.sin(t * 6)); x.beginPath(); x.arc(px, py, r * 1.6, 0, 7); x.fill() }
  else { x.strokeStyle = col; x.lineWidth = o.lw || 6; x.globalAlpha = .95; x.beginPath(); x.arc(px, py, r, -1.6, -1.6 + k * 6.4); x.stroke(); if (o.inner) { x.beginPath(); x.ellipse(px, py, r * .5, r * .32, 0, -1.6, -1.6 + k * 6.4); x.stroke() } } x.restore() }
function dsCross(px, py, r, t0, t, o = {}) { const k = (t - t0) / .22; if (k <= 0) return; dsMarker([[px - r, py - r], [px + r, py + r]], k * 2, { col: o.col || DSX.redBlack, lw: o.lw || 7 }); dsMarker([[px + r, py - r], [px - r, py + r]], k * 2 - 1, { col: o.col || DSX.redBlack, lw: o.lw || 7 }) }
function dsLabel(text, px, py, t0, t, o = {}) { if (t < t0) return; const n = Math.min(text.length, Math.floor((t - t0) * (o.cps ?? 25))); x.save(); x.font = `400 ${o.size || 26}px ${DSX.monoM}`;
  if (x.letterSpacing !== undefined) x.letterSpacing = '3px'; x.fillStyle = o.col || DSX.ink; if (o.lead) { x.strokeStyle = o.col || DSX.ink; x.lineWidth = 2; x.beginPath(); x.moveTo(px - 10, py - 9); x.lineTo(...o.lead); x.stroke();
    x.beginPath(); x.arc(o.lead[0], o.lead[1], 6, 0, 7); x.fillStyle = o.dot || '#e09a2a'; x.fill(); x.fillStyle = o.col || DSX.ink } x.fillText(text.slice(0, n), o.right ? px - x.measureText(text).width : px, py); x.restore() }
function dsMeasure(x0, y0, x1, y1, text, t0, t, o = {}) { if (t < t0) return; const k = Math.min(1, (t - t0) / .25); x.save(); x.strokeStyle = o.col || DSX.cream; x.lineWidth = 2; x.globalAlpha = k;
  x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k); x.stroke(); for (const [a, b] of [[x0, y0], [x1, y1]]) { x.beginPath(); x.moveTo(a, b - 10); x.lineTo(a, b + 10); x.stroke() } x.restore();
  dsLabel(text, (x0 + x1) / 2 - 30, Math.max(y0, y1) + 40, t0 + .2, t, { col: o.col || DSX.cream, size: o.size || 26 }) }
function dsSpot(cx, cy, rx, ry, k = 1) { if (k <= 0) return; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); const g = x.createRadialGradient(cx, cy, Math.min(rx, ry) * .6, cx, cy, Math.max(rx, ry) * 1.15);
  g.addColorStop(0, 'rgba(255,230,180,0)'); g.addColorStop(1, `rgba(20,12,4,${.72 * k})`); x.fillStyle = g; x.fillRect(0, 0, W, H); x.restore() }
// ---- props (original drawings)
function dsMetal(x0, y0, x1, y1, light = '#f1ece2', dark = '#6b6458') { const g = x.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, dark); g.addColorStop(.35, light); g.addColorStop(.55, '#bdb6a8'); g.addColorStop(1, dark); return g }
function dsStopwatch(cx, cy, r, sec, o = {}) { x.save(); dsShadow(cx + r * .15, cy + r * .2, r * 1.1, r * 1.1, .4);
  x.fillStyle = dsMetal(cx - r, cy - r, cx + r, cy + r); x.fillRect(cx - r * .12, cy - r * 1.32, r * .24, r * .3); x.lineWidth = r * .07; x.strokeStyle = dsMetal(cx - r * .3, 0, cx + r * .3, 0); x.beginPath(); x.arc(cx, cy - r * 1.42, r * .2, 0, 7); x.stroke();
  x.fillStyle = dsMetal(cx - r, cy - r, cx + r, cy + r); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.fillStyle = '#ece4d2'; x.beginPath(); x.arc(cx, cy, r * .86, 0, 7); x.fill();
  x.strokeStyle = 'rgba(60,50,40,.35)'; x.lineWidth = 2; x.beginPath(); x.arc(cx, cy, r * .86, 0, 7); x.stroke();
  const a0 = -Math.PI / 2, aS = a0 + (sec % 60) / 60 * Math.PI * 2; if (o.sweep) { x.fillStyle = 'rgba(200,55,35,.85)'; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r * .72, a0, aS); x.fill() }
  x.strokeStyle = '#2a241c'; for (let i = 0; i < 60; i++) { const a = a0 + i / 60 * Math.PI * 2, L = i % 5 ? .06 : .12; x.lineWidth = i % 5 ? 1.5 : 3; x.beginPath(); x.moveTo(cx + Math.cos(a) * r * .84, cy + Math.sin(a) * r * .84); x.lineTo(cx + Math.cos(a) * r * (.84 - L), cy + Math.sin(a) * r * (.84 - L)); x.stroke() }
  x.fillStyle = '#2a241c'; x.font = `400 ${r * .14}px ${DSX.mono}`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (let i = 0; i < 12; i++) { const a = a0 + i / 12 * Math.PI * 2; x.fillText(String(i ? i * 5 : 60), cx + Math.cos(a) * r * .62, cy + Math.sin(a) * r * .62) }
  x.strokeStyle = '#1a1612'; x.lineWidth = r * .03; x.beginPath(); x.moveTo(cx - Math.cos(aS) * r * .12, cy - Math.sin(aS) * r * .12); x.lineTo(cx + Math.cos(aS) * r * .8, cy + Math.sin(aS) * r * .8); x.stroke(); x.fillStyle = '#1a1612'; x.beginPath(); x.arc(cx, cy, r * .045, 0, 7); x.fill();
  x.restore() }
function dsMicroscope(cx, cy, s) { const P = (a, b) => [cx + a * s, cy + b * s]; x.save(); dsShadow(...P(10, 178), 150 * s, 18 * s, .45);
  const black = (a, b, c, d) => { const g = x.createLinearGradient(...P(a, b), ...P(c, d)); g.addColorStop(0, '#3a3732'); g.addColorStop(.4, '#141310'); g.addColorStop(.75, '#24221e'); g.addColorStop(1, '#0c0b09'); return g };
  const brass = (a, b, c, d) => { const g = x.createLinearGradient(...P(a, b), ...P(c, d)); g.addColorStop(0, '#6e4e16'); g.addColorStop(.3, '#f3dc94'); g.addColorStop(.5, '#c9a24a'); g.addColorStop(.8, '#8a6420'); g.addColorStop(1, '#5a3e10'); return g };
  x.beginPath(); x.moveTo(...P(-115, 178)); x.lineTo(...P(115, 178)); x.quadraticCurveTo(...P(120, 150), ...P(80, 140)); x.lineTo(...P(30, 140)); x.lineTo(...P(10, 120)); x.lineTo(...P(-10, 140)); x.lineTo(...P(-80, 140)); x.quadraticCurveTo(...P(-120, 150), ...P(-115, 178)); x.fillStyle = black(0, 120, 0, 178); x.fill();
  x.fillStyle = black(-10, 0, 30, 0); x.fillRect(...P(-8, 60), 34 * s, 70 * s);
  x.beginPath(); x.moveTo(...P(30, 120)); x.bezierCurveTo(...P(110, 90), ...P(110, -60), ...P(30, -110)); x.lineTo(...P(10, -84)); x.bezierCurveTo(...P(70, -40), ...P(70, 70), ...P(5, 96)); x.closePath(); x.fillStyle = black(30, 0, 100, 0); x.fill();
  x.fillStyle = black(0, 34, 0, 52); x.beginPath(); x.moveTo(...P(-105, 36)); x.lineTo(...P(70, 36)); x.lineTo(...P(78, 50)); x.lineTo(...P(-97, 50)); x.closePath(); x.fill();
  x.fillStyle = '#c9c1ae'; x.fillRect(...P(-80, 30), 26 * s, 6 * s); x.fillRect(...P(20, 30), 26 * s, 6 * s);
  x.beginPath(); x.ellipse(...P(-20, 90), 26 * s, 9 * s, 0, 0, 7); x.fillStyle = brass(-46, 0, 6, 0); x.fill(); x.beginPath(); x.ellipse(...P(-20, 90), 18 * s, 5 * s, 0, 0, 7); x.fillStyle = '#d8e0e2'; x.fill();
  x.save(); x.translate(...P(-12, -10)); x.rotate(-.42); x.fillStyle = brass(-20, 0, 20, 0); x.fillRect(-19 * s, -200 * s, 38 * s, 200 * s); x.fillStyle = brass(-25, 0, 25, 0); x.fillRect(-25 * s, -226 * s, 50 * s, 30 * s); x.fillRect(-15 * s, -250 * s, 30 * s, 26 * s);
  x.fillStyle = 'rgba(60,40,10,.5)'; for (const yy of [-150, -100, -40]) x.fillRect(-19 * s, yy * s, 38 * s, 3 * s); x.fillStyle = brass(-22, 0, 22, 0); x.fillRect(-22 * s, -4 * s, 44 * s, 18 * s); x.restore();
  for (const [a, l, w] of [[-.25, 46, 16], [.15, 52, 18], [.5, 40, 14]]) { x.save(); x.translate(...P(-6, 6)); x.rotate(a); x.fillStyle = brass(-w / 2, 0, w / 2, 0); x.fillRect(-w / 2 * s, 0, w * s, l * s); x.restore() }
  for (const [a, b, r] of [[62, -12, 24], [62, -12, 14]]) { x.beginPath(); x.arc(...P(a, b), r * s, 0, 7); x.fillStyle = r > 20 ? brass(a - r, b - r, a + r, b + r) : '#5a3e10'; x.fill() }
  x.restore() }
function dsVial(cx, cy, w, h, fill, o = {}) { x.save(); dsShadow(cx + 10, cy + h / 2 + 8, w * .8, 16, .35); const g = x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  g.addColorStop(0, 'rgba(230,225,215,.55)'); g.addColorStop(.25, 'rgba(255,255,250,.25)'); g.addColorStop(.75, 'rgba(200,195,185,.2)'); g.addColorStop(1, 'rgba(160,155,145,.5)');
  const lv = cy + h / 2 - h * .9 * fill; x.fillStyle = o.liquid || '#a8701e'; x.fillRect(cx - w / 2 + 6, lv, w - 12, cy + h / 2 - lv - 6); x.fillStyle = 'rgba(255,220,150,.35)'; x.fillRect(cx - w / 2 + 6, lv, w - 12, 6);
  x.fillStyle = g; x.beginPath(); x.roundRect ? x.roundRect(cx - w / 2, cy - h / 2, w, h, 14) : x.rect(cx - w / 2, cy - h / 2, w, h); x.fill(); x.strokeStyle = 'rgba(80,70,60,.55)'; x.lineWidth = 3; x.stroke();
  x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(cx - w / 2 + 10, cy - h / 2 + 20, 6, h - 40); x.fillStyle = 'rgba(120,115,105,.6)'; x.fillRect(cx - w / 2 - 6, cy - h / 2 - 8, w + 12, 14); x.restore() }
function dsMagnifier(cx, cy, r, inside, o = {}) { x.save(); const ang = o.ang ?? .8; x.save(); x.translate(cx, cy); x.rotate(ang); x.fillStyle = dsMetal(r * .9, -14, r * .9, 14, '#e9d59c', '#6e5420'); x.fillRect(r, -16, r * .35, 32);
  const hg = x.createLinearGradient(0, -26, 0, 26); hg.addColorStop(0, '#5a4636'); hg.addColorStop(.4, '#2a1f17'); hg.addColorStop(1, '#120c08'); x.fillStyle = hg; x.beginPath(); x.roundRect ? x.roundRect(r * 1.33, -26, r * 1.2, 52, 20) : x.rect(r * 1.33, -26, r * 1.2, 52); x.fill(); x.restore();
  x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); if (inside) inside(); const lg = x.createRadialGradient(cx - r * .4, cy - r * .4, 0, cx, cy, r); lg.addColorStop(0, 'rgba(255,255,240,.18)'); lg.addColorStop(.7, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = lg; x.fillRect(cx - r, cy - r, r * 2, r * 2); x.restore();
  x.lineWidth = r * .1; x.strokeStyle = dsMetal(cx - r, cy - r, cx + r, cy + r, '#efdca2', '#6e5420'); x.beginPath(); x.arc(cx, cy, r * 1.04, 0, 7); x.stroke(); x.restore() }
function dsTweezers(tipX, tipY, len, open = 0, o = {}) { x.save(); x.translate(tipX, tipY); x.rotate(o.ang ?? 0); for (const sd of [-1, 1]) { x.fillStyle = dsMetal(0, -10, 0, 10, '#f4f1ea', '#8a857c'); x.beginPath(); x.moveTo(0, sd * (2 + open));
  x.lineTo(len, sd * (10 + open * .3)); x.lineTo(len, sd * (2 + open * .3)); x.lineTo(0, sd * open * .5); x.fill() } x.restore() }
function dsRadiation(cx, cy, r, o = {}) { x.save(); x.strokeStyle = DSX.ink; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 40; i++) { const a = i / 40 * 7, rr = r * (1 + (dsRand(i) - .5) * .05); x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) } x.stroke();
  x.fillStyle = DSX.red; for (let k = 0; k < 3; k++) { const a = -Math.PI / 2 + k * 2.094; x.beginPath(); x.moveTo(cx + Math.cos(a - .5) * r * .2, cy + Math.sin(a - .5) * r * .2); x.arc(cx, cy, r * .78, a - .5, a + .5); x.lineTo(cx + Math.cos(a + .5) * r * .2, cy + Math.sin(a + .5) * r * .2); x.fill() }
  x.beginPath(); x.arc(cx, cy, r * .13, 0, 7); x.fill(); x.restore() }
function dsFlip(px, py, n, t, o = {}) { const w = o.w || 170, h = o.h || 150; x.save(); dsCard(px, py, w, h, { fill: DSX.strip, torn: true }); x.font = `400 22px ${DSX.monoM}`; x.fillStyle = DSX.inkSoft || '#5a4636'; x.textAlign = 'center'; x.fillText(o.title || 'DAY', px + w / 2, py + 30);
  const prev = o.prev ?? n, k = o.flipAt !== undefined ? Math.max(0, Math.min(1, (t - o.flipAt) / .25)) : 1, d = String(k < 1 ? prev : n).padStart(2, '0'), d2 = String(n).padStart(2, '0');
  for (let i = 0; i < 2; i++) { const cx = px + w / 2 + (i - .5) * 62, cy = py + 95; x.fillStyle = '#ece6d6'; x.fillRect(cx - 27, cy - 38, 54, 76); x.strokeStyle = 'rgba(40,30,20,.6)'; x.lineWidth = 2; x.strokeRect(cx - 27, cy - 38, 54, 76);
    x.fillStyle = DS.ink; x.font = `400 64px ${DSX.monoM}`; x.textBaseline = 'middle'; const ch = d[i] !== d2[i] && k > .5 ? d2[i] : d[i], sy = d[i] !== d2[i] && k < 1 ? Math.abs(Math.cos(k * Math.PI)) : 1;
    x.save(); x.translate(cx, cy); x.scale(1, Math.max(.05, sy)); x.fillText(ch, 0, 4); x.restore(); x.fillStyle = 'rgba(40,30,20,.35)'; x.fillRect(cx - 27, cy - 1, 54, 2) } x.restore() }
function dsEgg(cx, cy, l, rot = 0) { x.save(); x.translate(cx, cy); x.rotate(rot); const g = x.createLinearGradient(0, -l * .2, 0, l * .2); g.addColorStop(0, '#fbf8ef'); g.addColorStop(1, '#c9c2b1'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, l / 2, l * .17, 0, 0, 7); x.fill(); x.restore() }
function dsLarva(cx, cy, l, curl, t = 0) { x.save(); x.lineCap = 'round'; const n = 9; let px = cx, py = cy; for (let i = 0; i < n; i++) { const a = -1 + curl * i / n * 2.4 + Math.sin(t * 4 + i) * .05, nx = px + Math.cos(a) * l / n, ny = py + Math.sin(a) * l / n;
  x.strokeStyle = i % 2 ? '#efe8d8' : '#fbf7ee'; x.lineWidth = l * .2 * (1 - Math.abs(i - n / 2) / n * .6); x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); px = nx; py = ny } x.restore() }

// ===== real-image route (owner, 2026-11-30: "I want that level of realism, not our own animated"). Subjects are real
// public-domain / CC0 images cut out with scripts/cutout.py into the workspace's scenes/img/; the engine does all motion.
// Second reference (reference-ig-12, same studio): full-colour photoreal cutouts on saturated painted walls, a paper
// overlay on every frame (crease at .625 W, dark punch dots down the left), glowing two-line headlines, cut-out puppet
// motion (rigid parts turning on pivots), parallax pushes and whip pans between scenes.
//
//   dsLoad([names])                    call at the top of a scene file: images load before the first frame
//   dsCut(name, x, y, h, o)            draw a cutout: o.ax/o.ay anchor (0..1), o.rot, o.flip, o.sx/o.sy, o.alpha, o.shadow,
//                                      o.print (halftone print pass, ig-11 look), o.sway (paper-puppet idle sway)
//   dsPart(name, poly, pivot, x, y, h, rot, o)   one rigid piece of a cutout (polygon in image px) turned on its pivot;
//                                      draw the body with o.holes (the same polygons) via dsCut to free the piece
//   dsWall(col, o)                     saturated painted wall, mottled, with a spotlight (o.spot [x, y, r])
//   dsPaperOver(o)                     the paper overlay for colour scenes: crease, punch dots, fibres, vignette
//   dsHeadGlow(lines, t, o)            ig-12 headline: cream first line, golden or red second line, soft glow
//   dsWhip(t, tc, drawA, drawB, o)     whip pan from scene A to B centred on tc (o.dur .35 s, o.dir 1 = to the left)
//   dsSweep(t, t0, o)                  diagonal light sweep across the frame (the reference's transition flash)
const DS_IMG = {};
function dsLoad(names) { for (const n of names) dsImg(n) }
function dsImg(name) { if (DS_IMG[name]) return DS_IMG[name]; const im = new Image(); im.src = (window.DS_IMGDATA && DS_IMGDATA[name]) || `../scenes/img/${name}`; DS_IMG[name] = im;
  (window.PIX_WAIT = window.PIX_WAIT || []).push(im.decode().catch(() => console.log('ERR image ' + name))); return im }
const DS_HOLES = {};
function dsHoled(name, holes) { const key = name + JSON.stringify(holes); if (DS_HOLES[key]) return DS_HOLES[key]; const im = dsImg(name); if (!im.complete || !im.naturalWidth) return im;
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const q = c.getContext('2d'); q.drawImage(im, 0, 0); q.globalCompositeOperation = 'destination-out';
  for (const poly of holes) { q.beginPath(); poly.forEach(([a, b], i) => i ? q.lineTo(a, b) : q.moveTo(a, b)); q.closePath(); q.fill() } return (DS_HOLES[key] = c) }
function dsCut(name, px, py, h, o = {}) { const src = o.holes ? dsHoled(name, o.holes) : dsImg(name), iw = src.naturalWidth || src.width, ih = src.naturalHeight || src.height; if (!iw) return;
  const s = h / ih, w = iw * s, ax = o.ax ?? .5, ay = o.ay ?? .5, sway = o.sway ? Math.sin((o.t ?? NOW) * (o.swayHz ?? 1.3) * 6.283) * o.sway : 0;
  const draw = () => { x.save(); x.translate(px, py); x.rotate((o.rot || 0) + sway); if (o.flip) x.scale(-1, 1); if (o.sx || o.sy) x.scale(o.sx ?? 1, o.sy ?? 1); x.globalAlpha *= o.alpha ?? 1;
    if (o.shadow) { x.shadowColor = o.shadowCol || 'rgba(25,14,4,.45)'; x.shadowBlur = o.shadow; x.shadowOffsetY = o.shadow * .45; x.shadowOffsetX = o.shadow * .2 }
    x.drawImage(src, -ax * w, -ay * h, w, h); x.restore() };
  if (o.print) { const r = Math.hypot(w, h); dsPrint([px - r, py - r, r * 2, r * 2], draw, typeof o.print === 'object' ? o.print : { cell: 6, mix: .5 }) } else draw();
  return { w, h, s, x: px - ax * w, y: py - ay * h, at: (u, v) => { const c = Math.cos(o.rot || 0), sn = Math.sin(o.rot || 0), dx = (u - ax * iw) * s * (o.flip ? -1 : 1), dy = (v - ay * ih) * s; return [px + dx * c - dy * sn, py + dx * sn + dy * c] } } }
function dsPart(name, poly, pivot, px, py, h, rot, o = {}) { const im = dsImg(name), ih = im.naturalHeight; if (!ih) return; const s = h / ih;
  x.save(); x.translate(px, py); x.rotate((o.baseRot || 0)); if (o.flip) x.scale(-1, 1); x.scale(s, s); x.translate(pivot[0] - (o.ax ?? .5) * im.naturalWidth, pivot[1] - (o.ay ?? .5) * ih); x.rotate(rot);
  x.translate(-pivot[0], -pivot[1]); x.beginPath(); poly.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.clip(); if (o.shadow) { x.shadowColor = 'rgba(25,14,4,.4)'; x.shadowBlur = o.shadow / s; x.shadowOffsetY = o.shadow * .4 / s }
  x.drawImage(im, 0, 0); x.restore() }
// painted wall: mottled saturated colour, spotlight and dark falloff (measured walls: yellow, teal, maroon, night blue)
const DS_WALLS = { yellow: ['#e6b23a', '#8a5a12'], teal: ['#2f8a86', '#0c2c30'], maroon: ['#8a2a1c', '#2a0a08'], orange: ['#d9762e', '#5a200c'], night: ['#2a3a78', '#0a0f2a'], green: ['#3a6a3a', '#0e200e'] };
function dsWall(col = 'yellow', o = {}) { x.save(); const [c0, c1] = DS_WALLS[col] || [col, '#000']; const [sx, sy, sr] = o.spot || [W * .5, H * .45, H * .55];
  const g = x.createRadialGradient(sx, sy, sr * .05, sx, sy, sr * 1.25); g.addColorStop(0, c0); g.addColorStop(.3, c0); g.addColorStop(1, c1); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'multiply'; x.globalAlpha = .35; x.drawImage(dsNoise(), 0, 0, W, H); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
  for (let i = 0; i < 40; i++) { x.fillStyle = `rgba(${dsRand(i) < .5 ? '255,240,200' : '40,20,5'},${.01 + dsRand(i * 2) * .015})`; x.beginPath(); x.ellipse(dsRand(i * 3.3) * W, dsRand(i * 5.7) * H, 60 + dsRand(i * 7) * 220, 40 + dsRand(i * 9) * 140, dsRand(i) * 3, 0, 7); x.fill() }
  x.restore() }
// paper overlay over full-colour scenes: crease at .625 W (dark then light, measured -7 / +12 levels), faint crease .31,
// dark punch dots at x 38 every 225 px, paper fibres, vignette
function dsPaperOver(o = {}) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0);
  for (const [fx, a] of [[DSL.fold, 1], [DSL.fold2, .18]]) { const X = W * fx; x.globalCompositeOperation = 'multiply'; x.fillStyle = `rgba(90,80,70,${.28 * a})`; x.fillRect(X - 7, 0, 7, H);
    x.globalCompositeOperation = 'screen'; x.fillStyle = `rgba(255,245,225,${.13 * a})`; x.fillRect(X + 2, 0, 12, H) }
  x.globalCompositeOperation = 'source-over'; x.fillStyle = 'rgba(18,10,14,.85)'; for (let y = 292; y < H - 60; y += 225) { x.beginPath(); x.arc(38, y, 10, 0, 7); x.fill() }
  x.globalCompositeOperation = 'overlay'; x.globalAlpha = o.grain ?? .55; x.drawImage(dsNoise(), 0, 0, W, H); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
  const v = x.createRadialGradient(W / 2, H * .46, H * .28, W / 2, H * .5, H * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${o.vignette ?? .7})`); x.fillStyle = v; x.fillRect(0, 0, W, H); x.restore() }
// ig-12 headline (measured at 720x1280: left 65, first line cream #fff8ee, second line golden #fab325, both with a soft glow)
function dsHeadGlow(lines, t, o = {}) { let y = o.y ?? 280; const out = [];
  for (const ln of lines) { const size = ln.size || 130, cap = size * .86, at = ln.at ?? 0; y += cap; const k = Math.max(0, Math.min(1, (t - at) / .18));
    if (t >= at && !(ln.until !== undefined && t >= ln.until)) { x.save(); x.globalAlpha = k; x.font = `400 ${size}px ${DS.head}`; const px = o.x ?? DSL.left, py = y + (1 - k) * 14;
      let fill = ln.col || '#fff8ee', glow = 'rgba(255,240,220,.55)';
      if (ln.gold) { const g = x.createLinearGradient(0, py - cap, 0, py); g.addColorStop(0, '#ffd257'); g.addColorStop(1, '#f4a21e'); fill = g; glow = 'rgba(255,180,60,.6)' }
      if (ln.red) { const g = x.createLinearGradient(0, py - cap, 0, py); g.addColorStop(0, '#ff4a4a'); g.addColorStop(1, '#c81e2a'); fill = g; glow = 'rgba(255,60,60,.5)' }
      x.shadowColor = 'rgba(0,0,0,.5)'; x.shadowBlur = size * .3; x.fillStyle = fill; x.fillText(ln.text, px, py); x.shadowColor = glow; x.shadowBlur = size * .2; x.fillText(ln.text, px, py);
      out.push({ text: ln.text, x: px, y, w: x.measureText(ln.text).width, size }); x.restore() }
    y += ln.gap ?? size * .05 }
  return out }
// whip pan: A slides out, B slides in, smeared along the move (each scene is a function that draws the whole frame)
function dsWhip(t, tc, drawA, drawB, o = {}) { const d = o.dur ?? .35, u = (t - (tc - d / 2)) / d; if (u <= 0) return drawA(); if (u >= 1) return drawB();
  const e = u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, dir = o.dir ?? 1, off = e * W * dir, v = Math.sin(u * Math.PI);
  for (const [fn, base] of [[drawA, -off], [drawB, W * dir - off]]) for (let k = 0; k < 5; k++) { x.save(); x.globalAlpha = k ? .22 * v : 1; x.translate(base + (k - 2) * 60 * v * dir, 0); fn(); x.restore() } }
function dsSweep(t, t0, o = {}) { const d = o.dur ?? .45, u = (t - t0) / d; if (u <= 0 || u >= 1) return; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'screen';
  const cx = -W * .6 + u * W * 2.2; x.translate(cx, H / 2); x.rotate(-.5); const g = x.createLinearGradient(-260, 0, 260, 0); g.addColorStop(0, 'rgba(255,200,90,0)'); g.addColorStop(.5, `rgba(255,214,120,${.85 * Math.sin(u * Math.PI)})`); g.addColorStop(1, 'rgba(255,200,90,0)');
  x.fillStyle = g; x.fillRect(-260, -H * 1.5, 520, H * 3); x.restore() }

// ---- puppet pins for real-image cutouts (studied from EffectCraft's puppet tool): a photo has one pose; pins bend it.
//   dsPuppet(name, x, y, h, pins, o)   draw cutout `name` (anchor o.ax/o.ay, height h) warped by pins.
//   pin = {p: [ix, iy] in image px, d: [dx, dy] image px (0,0 holds the area still), r: falloff radius in image px}
//   o.grid: mesh cells along the longer side (default 24). Each cell is two triangles drawn with an affine map.
function dsPuppetField(pins, q) { let wx = 0, wy = 0, ws = 0;
  for (const pn of pins) { const dx = q[0] - pn.p[0], dy = q[1] - pn.p[1], w = Math.exp(-(dx * dx + dy * dy) / (pn.r * pn.r)); wx += w * pn.d[0]; wy += w * pn.d[1]; ws += w }
  const k = 1 / Math.max(1, ws); return [q[0] + wx * k, q[1] + wy * k] }
function dsTri(img, s, d) {   // draw triangle s (image px) onto triangle d (canvas px): solve the affine map, clip, draw
  const [[x0, y0], [x1, y1], [x2, y2]] = s, [[u0, v0], [u1, v1], [u2, v2]] = d, den = x0 * (y1 - y2) + x1 * (y2 - y0) + x2 * (y0 - y1); if (Math.abs(den) < 1e-6) return;
  const a = (u0 * (y1 - y2) + u1 * (y2 - y0) + u2 * (y0 - y1)) / den, b = (v0 * (y1 - y2) + v1 * (y2 - y0) + v2 * (y0 - y1)) / den,
    c = (u0 * (x2 - x1) + u1 * (x0 - x2) + u2 * (x1 - x0)) / den, e = (v0 * (x2 - x1) + v1 * (x0 - x2) + v2 * (x1 - x0)) / den,
    f = (u0 * (x1 * y2 - x2 * y1) + u1 * (x2 * y0 - x0 * y2) + u2 * (x0 * y1 - x1 * y0)) / den, g = (v0 * (x1 * y2 - x2 * y1) + v1 * (x2 * y0 - x0 * y2) + v2 * (x0 * y1 - x1 * y0)) / den;
  const cx = (u0 + u1 + u2) / 3, cy = (v0 + v1 + v2) / 3, grow = p => [p[0] + (p[0] - cx) * .02, p[1] + (p[1] - cy) * .02];   // 2% overlap hides seams
  x.save(); x.beginPath(); x.moveTo(...grow(d[0])); x.lineTo(...grow(d[1])); x.lineTo(...grow(d[2])); x.closePath(); x.clip(); x.transform(a, b, c, e, f, g); x.drawImage(img, 0, 0); x.restore() }
function dsPuppet(name, px, py, h, pins, o = {}) { const img = dsImg(name), iw = img.naturalWidth, ih = img.naturalHeight; if (!iw) return;
  const s = h / ih, n = o.grid || 24, cols = iw >= ih ? n : Math.max(2, Math.round(n * iw / ih)), rows = iw >= ih ? Math.max(2, Math.round(n * ih / iw)) : n;
  const ax = o.ax ?? .5, ay = o.ay ?? .5, map = q => { const w = dsPuppetField(pins, q); return [px + (w[0] - ax * iw) * s, py + (w[1] - ay * ih) * s] };
  const P = []; for (let j = 0; j <= rows; j++) { P.push([]); for (let i = 0; i <= cols; i++) { const q = [i * iw / cols, j * ih / rows]; P[j].push([q, map(q)]) } }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const A = P[j][i], B = P[j][i + 1], C = P[j + 1][i], D = P[j + 1][i + 1];
    dsTri(img, [A[0], B[0], C[0]], [A[1], B[1], C[1]]); dsTri(img, [B[0], D[0], C[0]], [B[1], D[1], C[1]]) } }
