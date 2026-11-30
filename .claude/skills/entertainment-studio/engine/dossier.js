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
(function dsFonts() { if (typeof FontFace === 'undefined' || !window.document) return; for (const [fam, file] of [['Anton', 'Anton-Regular.ttf'], ['Special Elite', 'SpecialElite-Regular.ttf']]) {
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
