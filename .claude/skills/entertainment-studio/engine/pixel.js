// pixel.js: the pixel-art engine (owner request, 2026-11-29: "the pixel style in my repo deeply and detailed integrated").
// Loaded on every shot page; a shot's render key depends on this file only when its scenes call one of its functions.
// Read references/pixel-style.md for the rules and recipes. Everything here draws on a small canvas in whole pixels and is
// scaled up with smoothing off at the end, so the frame is real pixel art, never smooth art with a filter on top.
//
// Stage and camera
//   const P = pixelStage(scale)        low-res stage, scale = screen pixels per art pixel (6 -> 320x180 for 16:9, 180x320 9:16)
//   P.begin(col)                       clear (fill with col) at the start of a frame
//   P.view(cx, cy, z)                  world camera, same maths as the engine's cam(): world point -> art pixel, snapped so the
//                                      whole picture moves in whole art pixels (no shimmering)
//   P.at([x, y])                       world point -> [px, py] art pixel (integers)
//   P.blit()                           scale the stage to the frame with smoothing off (call last, then overlays)
// Palettes (original, 16 colours each, dark to light where it matters): PIXPAL.paper, PIXPAL.dusk, PIXPAL.forest, PIXPAL.lab, PIXPAL.ink
//   P.quantize(pal, dither)            snap every pixel to the palette; dither 0-1 adds 4x4 Bayer noise before snapping
// Drawing (art-pixel coordinates, integers)
//   P.px(x,y,c)  P.rect(x,y,w,h,c)  P.line(x0,y0,x1,y1,c,w)  P.circle(cx,cy,r,c)  P.ring(cx,cy,r,c)  P.poly(pts,c)
//   P.dither(x,y,w,h,c1,c2,k)          ordered blend of two colours, k = share of c2 (0-1); the pixel-art "gradient" step
//   P.bands(x,y,w,h,cols,vertical)     stepped gradient through several colours, joined with dither
//   P.outline(c, fn)                   draw fn() on its own layer and give everything on it a 1-px outline of colour c
//   P.layer(fn, post)                  draw fn() on a transparent layer, let post(layerCtx) edit it, then composite it
// Text: a 5x7 bitmap font drawn here (A-Z, 0-9, punctuation): P.text(str, x, y, c, {outline, scale, align})  P.textWidth(str)
// Characters
//   P.stick(J, col, o)                 a stick figure from world joints (mocapSeq / mocapAt output) in the reference stick
//                                      look, in whole pixels: thick limbs, a big round head with a 1-px light, far limbs a shade
//                                      darker, 1-px dark outline. o = {h, lw, r, dark, outline:false, outlineCol}
// Effects (all in whole pixels)
//   P.ghosts(poseAt, col, t, o)        speed-triggered ghosts as dithered copies (pixel art has no blur): same trigger and timing
//                                      as speedSmear, coverage 75/50/25%
//   P.spark(x, y, t0, t, c)            4-ray sparkle that grows then shrinks over 6 frames
//   P.dust(x, y, t0, t, c, n)          1-2 px dust squares kicked out along the floor, gone in 12 frames
//   P.flash(c, t0, t, frames)          whole-stage flash for a hit, 1-2 frames
//   P.shake(t0, t, px, frames)         whole-pixel screen shake offset for the blit
// Timing
//   onTwos(t), onThrees(t)             snap time to 2- or 3-frame steps (sprites in pixel games move on twos)

const PIXPAL = {
  // our paper stick world, in 16 steps: ink, shadows, the two fighter colours with shade and light, paper tones
  paper: ['#141418', '#2a2a33', '#4a4a57', '#7b7b88', '#b9b3a6', '#d6d0c2', '#ece8dd', '#faf7ef',
          '#1f3357', '#2f4f80', '#6f8fc0', '#a8372a', '#d0582c', '#f08a4b', '#f2c14e', '#ffe9a8'],
  dusk:  ['#120d1f', '#2b1b3d', '#4b2a5c', '#7a3b6e', '#b34e6b', '#e3735e', '#f5a35f', '#ffd27a',
          '#1c2a4a', '#2f4f7a', '#4f86a8', '#8fc2c9', '#e8e2d0', '#ffffff', '#3a2a24', '#6b4a36'],
  forest:['#0e1612', '#1d2e22', '#2e4a31', '#456b3f', '#6b9147', '#a3b85a', '#d9d27a', '#f4f0c8',
          '#3b2a1e', '#5e4330', '#8a6640', '#c29a5e', '#2b3f52', '#4f7a8a', '#9cc7c0', '#ffffff'],
  lab:   ['#0b1220', '#16253b', '#22405e', '#2f6688', '#3f93ad', '#6cc4c8', '#b2ecdf', '#f2fff9',
          '#1d1d26', '#3a3a4a', '#6b6b80', '#a9a9bd', '#e44b5a', '#ff8a5c', '#ffd166', '#8be36b'],
  ink:   ['#000000', '#1a1a1a', '#333333', '#4d4d4d', '#666666', '#808080', '#999999', '#b3b3b3',
          '#cccccc', '#e6e6e6', '#ffffff', '#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#2980b9'],
};
const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
function onTwos(t) { return Math.floor(t * 15 + 1e-6) / 15 }
function onThrees(t) { return Math.floor(t * 10 + 1e-6) / 10 }
function pixRGB(c) { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255] }

// 5x7 bitmap font, our own glyphs: each glyph is 7 rows of 5 bits (MSB = left column)
const PFONT = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16], G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17], O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17], S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  0: [14, 17, 19, 21, 25, 17, 14], 1: [4, 12, 4, 4, 4, 4, 14], 2: [14, 17, 1, 2, 4, 8, 31], 3: [30, 1, 1, 14, 1, 1, 30],
  4: [2, 6, 10, 18, 31, 2, 2], 5: [31, 16, 30, 1, 1, 17, 14], 6: [6, 8, 16, 30, 17, 17, 14], 7: [31, 1, 2, 4, 8, 8, 8],
  8: [14, 17, 17, 14, 17, 17, 14], 9: [14, 17, 17, 15, 1, 2, 12],
  ' ': [0, 0, 0, 0, 0, 0, 0], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 2, 4, 0, 4], '.': [0, 0, 0, 0, 0, 12, 12],
  ',': [0, 0, 0, 0, 12, 4, 8], ':': [0, 12, 12, 0, 12, 12, 0], '-': [0, 0, 0, 31, 0, 0, 0], "'": [4, 4, 8, 0, 0, 0, 0],
  '+': [0, 4, 4, 31, 4, 4, 0], '/': [1, 1, 2, 4, 8, 16, 16], '%': [24, 25, 2, 4, 8, 19, 3], '#': [10, 10, 31, 10, 31, 10, 10],
  '(': [2, 4, 8, 8, 8, 4, 2], ')': [8, 4, 2, 2, 2, 4, 8], '=': [0, 0, 31, 0, 31, 0, 0], '"': [10, 10, 0, 0, 0, 0, 0],
};

function pixelStage(scale = 6) {
  window.PIXEL_ART = true;  // the shot page then skips the paper grain
  const w = Math.round(W / scale), h = Math.round(H / scale), R = Math.round;
  const mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingEnabled = false; return [c, g] };
  const [c, g] = mk();
  // every primitive draws on P.ctx; P.layer() points it at a fresh transparent layer and back
  const P = { c, g, ctx: g, w, h, scale, shakeX: 0, shakeY: 0 };
  P.begin = (col) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; if (col) { g.fillStyle = col; g.fillRect(0, 0, w, h) } else g.clearRect(0, 0, w, h); P.shakeX = P.shakeY = 0 };
  // same mapping as cam(): screen = W/2 + (X - cx) * z * 1.18, then / scale; the camera offset snaps to whole art pixels
  P.view = (cx, cy, z) => { P.cx = cx; P.cy = cy; P.z = z; P.k = z * 1.18 / scale; P.offX = R(w / 2 - cx * P.k); P.offY = R(h / 2 - cy * P.k) };
  P.view(W / 2, H / 2, 1 / 1.18);
  P.at = (p) => [R(p[0] * P.k) + P.offX, R(p[1] * P.k) + P.offY];
  P.px = (x, y, col) => { P.ctx.fillStyle = col; P.ctx.fillRect(R(x), R(y), 1, 1) };
  P.rect = (x, y, ww, hh, col) => { P.ctx.fillStyle = col; P.ctx.fillRect(R(x), R(y), Math.max(1, R(ww)), Math.max(1, R(hh))) };
  // Bresenham line with a square brush of width wd
  P.line = (x0, y0, x1, y1, col, wd = 1) => { const q = P.ctx; q.fillStyle = col; x0 = R(x0); y0 = R(y0); x1 = R(x1); y1 = R(y1); const o = (wd - 1) >> 1;
    let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1, err = dx + dy;
    for (let guard = 0; guard < 8192; guard++) { q.fillRect(x0 - o, y0 - o, wd, wd); if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx } if (e2 <= dx) { err += dx; y0 += sy } } };
  // filled circle by rows, symmetric about the centre pixel
  P.circle = (cx, cy, r, col) => { const q = P.ctx; q.fillStyle = col; cx = R(cx); cy = R(cy); const rr = r * r + r * .8, n = Math.ceil(r);
    for (let y = -n; y <= n; y++) { if (rr - y * y < 0) continue; const half = Math.floor(Math.sqrt(rr - y * y)); q.fillRect(cx - half, cy + y, half * 2 + 1, 1) } };
  P.ring = (cx, cy, r, col) => { const q = P.ctx; q.fillStyle = col; cx = R(cx); cy = R(cy); let x = R(r), y = 0, d = 1 - x;
    while (x >= y) { for (const [a, b] of [[x, y], [y, x], [-y, x], [-x, y], [-x, -y], [-y, -x], [y, -x], [x, -y]]) q.fillRect(cx + a, cy + b, 1, 1);
      y++; if (d < 0) d += 2 * y + 1; else { x--; d += 2 * (y - x) + 1 } } };
  // scanline polygon fill, integer rows
  P.poly = (pts, col) => { const q = P.ctx; q.fillStyle = col; const ys = pts.map(p => p[1]), y0 = Math.ceil(Math.min(...ys)), y1 = Math.floor(Math.max(...ys));
    for (let y = y0; y <= y1; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
        if ((ay <= y && by > y) || (by <= y && ay > y)) xs.push(ax + (y - ay) * (bx - ax) / (by - ay)) }
      xs.sort((u, v) => u - v); for (let i = 0; i + 1 < xs.length; i += 2) q.fillRect(R(xs[i]), y, Math.max(1, R(xs[i + 1]) - R(xs[i])), 1) } };
  P.dither = (x, y, ww, hh, c1, c2, k) => { const q = P.ctx; x = R(x); y = R(y); ww = R(ww); hh = R(hh);
    for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) { const X = x + i, Y = y + j; q.fillStyle = k * 16 > BAYER4[(Y & 3) * 4 + (X & 3)] ? c2 : c1; q.fillRect(X, Y, 1, 1) } };
  P.bands = (x, y, ww, hh, cols, vertical = true) => { const n = cols.length - 1, L = vertical ? hh : ww;
    for (let s2 = 0; s2 < L; s2++) { const u = s2 / Math.max(1, L - 1) * n, i = Math.min(n - 1, Math.floor(u)), k = u - i;
      if (vertical) P.dither(x, y + s2, ww, 1, cols[i], cols[i + 1], k); else P.dither(x + s2, y, 1, hh, cols[i], cols[i + 1], k) } };
  // draw fn() on its own transparent layer; post(layerCtx) may edit it (outline, dither mask); then composite onto the stage
  P.layer = (fn, post) => { const [lc, lg] = mk(); const keep = P.ctx; P.ctx = lg; try { fn() } finally { P.ctx = keep } if (post) post(lg); keep.drawImage(lc, 0, 0) };
  P.outlineLayer = (col) => (lg) => { const im = lg.getImageData(0, 0, w, h), d = im.data, src = new Uint8ClampedArray(d), [r, gg, b] = pixRGB(col);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (src[i + 3] > 127) continue; let edge = false;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + ox, Y = y + oy; if (X >= 0 && Y >= 0 && X < w && Y < h && src[(Y * w + X) * 4 + 3] > 127) { edge = true; break } }
      if (edge) { d[i] = r; d[i + 1] = gg; d[i + 2] = b; d[i + 3] = 255 } }
    lg.putImageData(im, 0, 0) };
  P.outline = (col, fn) => P.layer(fn, P.outlineLayer(col));
  P.coverLayer = (k) => (lg) => { const im = lg.getImageData(0, 0, w, h), d = im.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = (y * w + x) * 4; if (d[q + 3] && !(k * 16 > BAYER4[(y & 3) * 4 + (x & 3)])) d[q + 3] = 0 }
    lg.putImageData(im, 0, 0) };
  P.quantize = (pal, dither = 0) => { const im = g.getImageData(0, 0, w, h), d = im.data, cols = pal.map(pixRGB);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i + 3] < 8) continue; const n = dither ? (BAYER4[(y & 3) * 4 + (x & 3)] / 16 - .47) * 64 * dither : 0;
      let best = 0, bd = 1e9; for (let k = 0; k < cols.length; k++) { const cc = cols[k], e = (d[i] + n - cc[0]) ** 2 * .3 + (d[i + 1] + n - cc[1]) ** 2 * .59 + (d[i + 2] + n - cc[2]) ** 2 * .11; if (e < bd) { bd = e; best = k } }
      d[i] = cols[best][0]; d[i + 1] = cols[best][1]; d[i + 2] = cols[best][2]; d[i + 3] = 255 }
    g.putImageData(im, 0, 0) };
  P.textWidth = (str, s = 1) => [...String(str)].length * 6 * s - s;
  P.text = (str, x, y, col, o = {}) => { const s = o.scale || 1; str = String(str).toUpperCase();
    const X = R(x - (o.align === 'center' ? P.textWidth(str, s) / 2 : o.align === 'right' ? P.textWidth(str, s) : 0)), Y = R(y);
    const draw = (dx, dy, cc) => { let cx = X + dx; for (const ch of str) { const gl = PFONT[ch] || PFONT['?'];
        for (let r = 0; r < 7; r++) for (let b = 0; b < 5; b++) if (gl[r] >> (4 - b) & 1) P.rect(cx + b * s, Y + dy + r * s, s, s, cc); cx += 6 * s } };
    if (o.outline) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) draw(dx * s, dy * s, o.outline);
    draw(0, 0, col) };
  // the reference stick look in whole pixels; J = world joints (mocapSeq / mocapAt), mapped through P.view
  P.stickBody = (J, col, o = {}) => { const L = (a, b2) => Math.hypot(a[0] - b2[0], a[1] - b2[1]);
    const Hw = o.h || ((L(J.hip, J.knR) + L(J.knR, J.anR) + L(J.hip, J.neck)) * 1.18), k = P.k;
    const lw = o.lw || Math.max(2, R(Hw * .052 * k)), r = o.r || Math.max(2, Hw * .105 * k);
    const sh = [J.chest[0] + (J.neck[0] - J.chest[0]) * .9, J.chest[1] + (J.neck[1] - J.chest[1]) * .9];
    const ux = J.head[0] - J.neck[0], uy = J.head[1] - J.neck[1], ul = Math.hypot(ux, uy) || 1, rw = r / k;
    const hc = [sh[0] + ux / ul * rw * 1.08, sh[1] + uy / ul * rw * 1.08];
    const dR = J.hipR[2] + J.shR[2], dL = J.hipL[2] + J.shL[2], far = dR < dL ? 'R' : 'L', near = far === 'R' ? 'L' : 'R';
    const seg = (a, b2, cc) => { const p = P.at(a), q = P.at(b2); P.line(p[0], p[1], q[0], q[1], cc, lw) };
    const limbs = (sd, cc) => { seg(J.hip, J['kn' + sd], cc); seg(J['kn' + sd], J['an' + sd], cc); seg(sh, J['el' + sd], cc); seg(J['el' + sd], J['ha' + sd], cc) };
    limbs(far, o.dark || pixShade(col, -.28)); seg(J.hip, sh, col); limbs(near, col); const hp = P.at(hc); P.circle(hp[0], hp[1], r, col);
    if (o.light !== false) P.rect(hp[0] - R(r * .45), hp[1] - R(r * .55), Math.max(1, R(r * .35)), Math.max(1, R(r * .35)), pixShade(col, .3)) };
  P.stick = (J, col, o = {}) => P.layer(() => P.stickBody(J, col, o), o.outline === false ? null : P.outlineLayer(o.outlineCol || '#141418'));
  // dithered ghosts: the pixel version of speedSmear (pixel art has no blur, so pixel coverage drops instead of alpha)
  P.ghosts = (poseAt, col, t, o = {}) => { const dt = 1 / 30, thr = o.thr || 110;
    const sp = tt => { const a = poseAt(tt), b2 = poseAt(tt - dt); let v = 0; for (const n in a) v = Math.max(v, Math.hypot(a[n][0] - b2[n][0], a[n][1] - b2[n][1])); return v };
    let lag = -1; for (let Lg = 0; Lg < 3; Lg++) if (sp(t - Lg * dt) >= thr) { lag = Lg; break } if (lag < 0) return false;
    const cover = (o.cover || [.75, .5, .25]).map(cv => cv * [1, .5, .2][lag]);
    for (let i = cover.length; i >= 1; i--) P.layer(() => P.stickBody(poseAt(t - i * dt), col, { ...o, light: false }), P.coverLayer(cover[i - 1]));
    return true };
  P.spark = (x, y, t0, t, col) => { const f = Math.floor((t - t0) * 30 + 1e-6); if (f < 0 || f > 5) return; const n = [1, 2, 3, 3, 2, 1][f]; x = R(x); y = R(y);
    P.rect(x, y, 1, 1, col); for (let i = 1; i <= n; i++) { P.rect(x + i, y, 1, 1, col); P.rect(x - i, y, 1, 1, col); P.rect(x, y + i, 1, 1, col); P.rect(x, y - i, 1, 1, col) } };
  P.dust = (x, y, t0, t, col, n = 6) => { const u = t - t0; if (u < 0 || u > .4) return; const f = Math.floor(u * 30 + 1e-6);
    for (let i = 0; i < n; i++) { const dir = i % 2 ? 1 : -1, sp = 6 + (i * 37 % 9), lift = 1 + (i * 53 % 5);
      if (f < 12 - (i % 3) * 2) P.rect(x + dir * sp * u * 3, y - lift * Math.sin(Math.min(1, u * 4) * Math.PI), f < 4 ? 2 : 1, f < 4 ? 2 : 1, col) } };
  P.flash = (col, t0, t, frames = 2) => { const f = Math.floor((t - t0) * 30 + 1e-6); if (f < 0 || f >= frames) return; g.save(); g.globalCompositeOperation = 'difference'; g.fillStyle = col; g.fillRect(0, 0, w, h); g.restore() };
  P.shake = (t0, t, amt = 2, frames = 6) => { const f = Math.floor((t - t0) * 30 + 1e-6); if (f < 0 || f >= frames) { P.shakeX = P.shakeY = 0; return } const s2 = amt * (1 - f / frames); P.shakeX = R((f % 2 ? 1 : -1) * s2); P.shakeY = R((f % 3 - 1) * s2 * .5) };
  P.blit = () => { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.drawImage(c, P.shakeX * scale, P.shakeY * scale, w * scale, h * scale); x.restore() };
  return P;
}
function pixShade(hex, k) { const [r, g, b] = pixRGB(hex), f = v => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k))); return '#' + [r, g, b].map(v => f(v).toString(16).padStart(2, '0')).join('') }

// =====================================================================================================================
// THE REFERENCE PIXEL LOOK: inside-the-body explainers (reference-ig-01, ig-04, ig-06, ig-07; studied 2026-11-29)
// Measured: art pixels about 3 px on a 720-wide 9:16 video (~240x427 art grid; use pixelStage(4) at 1080x1920 = 270x480),
// ~60 colours, pinks for tissue, deep blood red, teal, cream, olive, near-black. Tissue layers are flat bands with lighter
// edge lines and blotchy dithered texture and NO outline; cells and props are sprites WITH a 1-px dark outline. A playback chip
// (SLOW / fast-forward clock / rewind) sits top left on a dark band; labels are a white noun + a yellow verb on a leader line,
// typed on; floating motes in every frame; dive zooms make the pixels themselves bigger (blitZoom). All artwork original.
// Read references/pixel-style.md. Units below are art pixels.
// =====================================================================================================================
PIXPAL.flesh = {
  bg: '#0b0b0e', bg2: '#16161b', grid: '#23242c',
  skin: ['#f3c9b2', '#e4aa91', '#cb8a73', '#a86651', '#7d4636'],            // outside skin, light to dark
  epi: ['#f4c4c6', '#e5a6ad', '#cc8590', '#a9636f'], nuc: '#3e6e62',          // epidermis cells and their nuclei
  der: ['#dc9aa2', '#cf8590', '#bd6f7d', '#a35a69', '#84434f'], fib: '#f3bcc4', // dermis base, texture, fibres
  blood: '#560a19', vEdge: '#b3203a', vLight: '#e8505f',                       // vessel core, wall, wall highlight
  rbc: ['#7a0a1e', '#c8102e', '#ea3f54'],                                       // red cell rim, body, light
  plt: ['#a58f68', '#dccaa0', '#f6ecd2'],                                       // platelet shade, body, light
  fat: ['#7d6a2c', '#a8903f', '#cdb65e', '#e6d690'],                            // fat cells
  lym: ['#5f7044', '#87995f', '#a8ba7d'], nerve: '#efe2cc',                    // lymph vessel, nerve
  teal: ['#0f4f55', '#1f8a90', '#38c0c4'], yel: '#f6d24a',                     // saliva / granules, histamine-like dots
  mac: ['#8d856f', '#cfc6b0', '#efeadb'], mnuc: '#4f7f6f',                     // macrophage
  ink: '#121216', white: '#f4f1ea', yellow: '#f7cf47', dim: '#8a8a95',
};
const PXR = {};  // cached ramps per base colour
function pxR(base, n = 5, o) { const k = base + n + JSON.stringify(o || {}); return PXR[k] || (PXR[k] = pxRamp(base, n, o)) }
function pxHash(n) { const s = Math.sin(n * 91.3458 + 47.853) * 43758.5453; return s - Math.floor(s) }

// --- backgrounds -----------------------------------------------------------------------------------------------------
function pxGrid(P, cell = 16, col) { const F = PIXPAL.flesh; P.rect(0, 0, P.w, P.h, F.bg); for (let x = 0; x < P.w; x += cell) P.rect(x, 0, 1, P.h, col || F.grid); for (let y = 0; y < P.h; y += cell) P.rect(0, y, P.w, 1, col || F.grid) }
function pxTopBand(P, h = 26) { P.rect(0, 0, P.w, h, PIXPAL.flesh.bg) }   // the dark band the playback chip sits on

// outside skin as a lit slab: a polygon filled with a hue-shifted ramp in bands across its width, organic blotches, pores,
// fine creases and a rim light, so even the "plain" outside shots stay crafted. pts = polygon, axis = [dx, dy] across the slab.
function pxSkinSlab(P, pts, axis, base = '#e4aa91', seed = 4) { const ramp = pxR(base, 6, { shift: 14 }), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
  const x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs)), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys)), al = Math.hypot(...axis), ax = axis[0] / al, ay = axis[1] / al;
  const proj = pts.map(p => p[0] * ax + p[1] * ay), p0 = Math.min(...proj), p1 = Math.max(...proj);
  // mask of the slab, so texture never spills outside it
  const mc = document.createElement('canvas'); mc.width = P.w; mc.height = P.h; const mg = mc.getContext('2d', { willReadFrequently: true }); const keep = P.ctx; P.ctx = mg; P.poly(pts, '#fff'); P.ctx = keep;
  const mask = mg.getImageData(0, 0, P.w, P.h).data;
  // three broad tones across the slab (rim light, base, shadow side) with 2-px dithered seams; many thin bands read as stripes
  const stops = [[.09, 5], [.66, 4], [.86, 3], [1.01, 2]], seam = 2 / Math.max(1, (p1 - p0));
  P.layer(() => { const q = P.ctx, im = q.getImageData(0, 0, P.w, P.h), d = im.data;
    for (let y = Math.max(0, y0); y < Math.min(P.h, y1); y++) for (let x = Math.max(0, x0); x < Math.min(P.w, x1); x++) { const i = (y * P.w + x) * 4; if (!mask[i + 3]) continue;
      const u = (x * ax + y * ay - p0) / (p1 - p0); let j = stops.findIndex(st => u < st[0]); if (j < 0) j = stops.length - 1;
      let k = stops[j][1]; if (j > 0 && u - stops[j - 1][0] < seam && BAYER4[(y & 3) * 4 + (x & 3)] < 8) k = stops[j - 1][1];
      const c = pixRGB(ramp[k]); d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255 }
    q.putImageData(im, 0, 0);
    for (let i = 0; i < 26; i++) pxBlob(P, x0 + pxHash(seed + i) * (x1 - x0), y0 + pxHash(seed + i * 3) * (y1 - y0), 4 + pxHash(i) * 8, 2 + pxHash(i * 2) * 2, ramp[3], seed + i, { rough: .4 });
    for (let i = 0; i < 90; i++) { const x = x0 + pxHash(seed * 3 + i) * (x1 - x0), y = y0 + pxHash(seed * 5 + i) * (y1 - y0); P.px(x, y, ramp[2]) }             // pores
    for (let i = 0; i < 24; i++) { const x = x0 + pxHash(seed * 7 + i) * (x1 - x0), y = y0 + pxHash(seed * 9 + i) * (y1 - y0); P.line(x, y, x - ay * 3, y + ax * 3, ramp[2], 1) } }, // fine creases
  (lg) => { const im = lg.getImageData(0, 0, P.w, P.h), d = im.data, c = pixRGB(ramp[0]);
    for (let y = 0; y < P.h; y++) for (let x = 0; x < P.w; x++) { const i = (y * P.w + x) * 4; if (!mask[i + 3]) { d[i + 3] = 0; continue } let edge = false;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + ox, Y = y + oy; if (X < 0 || Y < 0 || X >= P.w || Y >= P.h || !mask[(Y * P.w + X) * 4 + 3]) { edge = true; break } }
      if (edge) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255 } }
    lg.putImageData(im, 0, 0) }) }

// --- tissue layers (flat bands, edge lines, blotchy texture, no outline) -----------------------------------------------
// surface line y(x): gentle waves so layers never look ruled; pass bump(x) to raise a dome (swelling)
function pxSurf(y0, amp = 1.5, bump) { return x => Math.round(y0 + amp * Math.sin(x * .07) + amp * .6 * Math.sin(x * .19 + 1.3) - (bump ? bump(x) : 0)) }
// blotches: soft-edged patches of a second tone, the texture that keeps big flat areas alive (ig-07 dermis)
function pxBlotches(P, x0, y0, w, h, col, seed = 1, n = 40) { for (let i = 0; i < n; i++) { const rx = 4 + pxHash(seed + i) * 10, ry = 2 + pxHash(seed + i * 3) * 4;
    pxBlob(P, x0 + pxHash(seed + i * 7) * w | 0, y0 + pxHash(seed + i * 11) * h | 0, rx, ry, col, seed * 31 + i, { rough: .35 }) } }
// epidermis: rows of square cells with nuclei, a light top edge (ig-06/ig-07); top(x) from pxSurf
function pxEpidermis(P, top, depth = 26, x0 = 0, x1 = P.w, cw = 7, ch = 6) { const F = PIXPAL.flesh, nr = pxR('#3e6e62', 3);
  for (let x = x0; x < x1; x++) { const t = top(x); P.rect(x, t, 1, depth, F.epi[2]); P.rect(x, t, 1, 1, F.epi[0]) }
  const rows = Math.floor((depth - 2) / (ch + 1));
  for (let row = 0; row < rows; row++) for (let x = x0 + (row % 2) * (cw >> 1) - cw; x < x1; x += cw + 1) { const t = top(x) + 1 + row * (ch + 1), deep = row / Math.max(1, rows - 1);
    const hh = row === rows - 1 ? ch + 2 : ch;  // the basal row is taller, as in the references
    P.rect(x, t, cw, hh, deep > .6 ? F.epi[1] : F.epi[0]); P.rect(x, t, cw, 1, '#fbd6d4'); P.rect(x, t, 1, hh, '#f8cfcf');   // lit top-left edges
    P.rect(x, t + hh - 1, cw, 1, F.epi[3]); P.rect(x + cw - 1, t + 1, 1, hh - 1, F.epi[2]);                                   // shadowed bottom-right
    if (pxHash(x * 13 + row) > .15) { const nx = x + (cw >> 1), ny = t + (hh >> 1); pxBlob(P, nx, ny, Math.max(1, cw * .22), Math.max(1, hh * (row === rows - 1 ? .32 : .22)), nr[1], x + row * 7, { rough: .4 }); P.px(nx - 1, ny - 1, nr[2]) } } }
// dermis: base tone, blotches, wavy light fibres
function pxDermis(P, top, bottom, seed = 3, x0 = 0, x1 = P.w) { const F = PIXPAL.flesh;
  for (let x = x0; x < x1; x++) { const t = top(x), b = bottom(x); P.rect(x, t, 1, b - t, F.der[0]) }
  const yt = Math.min(...[x0, (x0 + x1) / 2, x1 - 1].map(top)), yb = Math.max(...[x0, (x0 + x1) / 2, x1 - 1].map(bottom)), area = (x1 - x0) * (yb - yt);
  pxBlotches(P, x0, yt, x1 - x0, yb - yt, F.der[1], seed, Math.round(area / 420));
  pxBlotches(P, x0, yt, x1 - x0, yb - yt, F.der[2], seed + 50, Math.round(area / 1500));
  // short wavy collagen strands, light, in drifting groups (long ruled lines read as stripes)
  for (let i = 0; i < area / 160; i++) { const sx = x0 + pxHash(seed * 5 + i) * (x1 - x0), sy = yt + pxHash(seed * 9 + i) * (yb - yt), L = 10 + pxHash(i * 3) * 22, ph = pxHash(i * 7) * 6;
    for (let k = 0; k < L; k++) { const xx = Math.round(sx + k), yy = Math.round(sy + 1.6 * Math.sin(k * .22 + ph)); if (xx < x1 && yy > top(xx) + 1 && yy < bottom(xx) - 1) P.px(xx, yy, k > 1 && k < L - 2 ? F.fib : F.der[1]) } } }
// capillary loops rising from a vessel toward the skin surface (reference-ig-07): thin U-shaped tubes in the vessel wall colour
function pxCapillaries(P, from, to, every = 34, seed = 2, x0 = 0, x1 = P.w) { const F = PIXPAL.flesh;
  for (let x = x0 + 10 + (pxHash(seed) * every | 0); x < x1; x += every) { const y0 = from(x), y1 = to(x) + 4, w = 6;
    for (const xx of [x, x + w]) { for (let y = y1 + 1; y < y0; y++) { P.rect(xx - 1, y, 3, 1, F.vEdge); P.px(xx - 1, y, F.vLight) } }
    P.rect(x - 1, y1 - 1, w + 3, 3, F.vEdge); P.rect(x, y1 - 1, w + 1, 1, F.vLight) } }
// small dark cell nuclei scattered through connective tissue (fibroblasts; reference-ig-07 dermis): 2-3 px dashes
function pxSpecks(P, top, bottom, density = 1 / 260, seed = 7, x0 = 0, x1 = P.w, col) { const c = col || '#3e6e62';
  const yt = Math.min(top(x0), top(x1 - 1)), yb = Math.max(bottom(x0), bottom(x1 - 1)), n = Math.round((x1 - x0) * (yb - yt) * density);
  for (let i = 0; i < n; i++) { const x = x0 + pxHash(seed + i * 3) * (x1 - x0) | 0, y = yt + pxHash(seed + i * 5) * (yb - yt) | 0; if (y <= top(x) + 2 || y >= bottom(x) - 2) continue;
    const L = 2 + (pxHash(i * 7) * 2 | 0); P.rect(x, y, L, 1, c); if (pxHash(i * 11) > .6) P.px(x + 1, y - 1, c) } }
// a blood vessel along y = mid(x): dark core, bright wall, light inner edge; red cells flow along it at speed px/s
function pxVessel(P, mid, r, t = 0, o = {}) { const F = PIXPAL.flesh, x0 = o.x0 ?? 0, x1 = o.x1 ?? P.w;
  for (let x = x0; x < x1; x++) { const m = mid(x); P.rect(x, m - r - 1, 1, 2 * r + 3, F.vEdge); P.rect(x, m - r + 1, 1, 2 * r - 1, F.blood); P.rect(x, m - r, 1, 1, F.vLight); P.rect(x, m + r, 1, 1, F.der[4]) }
  const n = o.cells ?? Math.round((x1 - x0) / 9), sp = o.speed ?? 24;
  for (let i = 0; i < n; i++) { const L = x1 - x0 + 20, px2 = x0 - 10 + ((pxHash(i * 5 + (o.seed || 0)) * L + t * sp * (.8 + .4 * pxHash(i))) % L), dy = (pxHash(i * 9) - .5) * (r * 1.1);
    pxRBC(P, px2, mid(px2) + dy, r > 11 ? 4 : r > 5 ? 3 : 2, i * 1.7 + t * 3) } }
function pxFat(P, top, bottom, seed = 5, x0 = 0, x1 = P.w, cr0 = 8) { const F = PIXPAL.flesh, step = cr0 * 2 + 1, ramp = pxR('#c9b25a', 5, { shift: 8 }); for (let x = x0; x < x1; x++) P.rect(x, top(x), 1, bottom(x) - top(x), ramp[0]);
  for (let row = 0; row < 80; row++) { let any = false; for (let x = x0 + (row % 2) * (step >> 1); x < x1 + step; x += step) { const cy = top(x) + cr0 + row * (step - 2); if (cy > bottom(x) + cr0) continue; any = true;
      pxBall(P, x, cy, cr0 - 1 + (pxHash(x + row * 31 + seed) * 1.5), ramp, { squash: .92 }) }
    if (!any) break } }
function pxLymph(P, mid, r = 3, x0 = 0, x1 = P.w) { const F = PIXPAL.flesh; for (let x = x0; x < x1; x++) { const m = mid(x); P.rect(x, m - r, 1, 2 * r + 1, F.lym[1]); P.rect(x, m - r, 1, 1, F.lym[2]); P.rect(x, m + r, 1, 1, F.lym[0]); if (x % 14 === 0) P.rect(x, m - r, 1, 2 * r + 1, F.lym[0]) } }
function pxNerve(P, pts, seed = 9) { const F = PIXPAL.flesh; for (let i = 0; i + 1 < pts.length; i++) P.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], F.nerve, 1);
  for (let i = 1; i < pts.length - 1; i += 2) { const [x, y] = pts[i], d = pxHash(seed + i) > .5 ? 1 : -1; P.line(x, y, x + d * 9, y - 7, F.nerve, 1) } }
// a whole skin cross-section, top to bottom, in one call; returns the layer lines so actors can be placed on them
function pxSkinSection(P, t = 0, o = {}) { const F = PIXPAL.flesh, top = o.top ?? 70, bump = o.bump, k = o.size ?? 1;
  const s0 = pxSurf(top, 1.5 * k, bump), ed = Math.round(26 * k), s1 = x => s0(x) + ed, vMid = pxSurf(top + (o.vesselAt ?? 70), 2 * k, bump && (x => bump(x) * .5));
  const s2 = pxSurf(top + (o.fatAt ?? 200), 2 * k), s3 = x => P.h;
  for (let x = 0; x < P.w; x++) P.rect(x, 0, 1, s0(x), o.above || F.bg);   // outside the body: dark, as in the references
  pxDermis(P, s1, s2, 3); pxSpecks(P, s1, s2, 1 / 240, 7); if (o.capillaries !== false) pxCapillaries(P, x => vMid(x) - (o.vesselR ?? Math.round(7 * k)), s1, Math.round(34 * k)); pxEpidermis(P, s0, ed, 0, P.w, Math.round(7 * k), Math.round(6 * k));
  if (o.lymph !== false) pxLymph(P, pxSurf(top + (o.lymphAt ?? 150), 1.5 * k), Math.round(3 * k));
  if (o.nerve !== false) pxNerve(P, [[P.w * .8, top + ed], [P.w * .78, top + 70 * k], [P.w * .82, top + 110 * k], [P.w * .79, top + 150 * k], [P.w * .81, top + 200 * k]]);
  pxVessel(P, vMid, o.vesselR ?? Math.round(7 * k), t, { speed: o.flow ?? 24 });
  pxFat(P, s2, s3, 5, 0, P.w, Math.round(8 * k));
  return { surface: s0, epiBottom: s1, vessel: vMid, fatTop: s2 } }

// --- cell and prop sprites (1-px dark outline) ------------------------------------------------------------------------
function pxRBC(P, x, y, r = 3, ph = 0) { pxBall(P, x, y, r, pxR('#c8102e', 5), { squash: .82 + .06 * Math.sin(ph), dimple: r >= 3 ? .55 : 0 }) }
function pxPlatelet(P, x, y, t = 0, active = 0) { const F = PIXPAL.flesh, ramp = pxR('#dccaa0', 4); pxBall(P, x, y, 2.2, ramp, { squash: .8 });
  if (active > 0) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + t * 2, L = 2 + Math.round(active * 3); P.line(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L, ramp[1], 1) } }
// macrophage: a pale blob that changes shape (pseudopods) and can reach toward a target
function pxMacrophage(P, x, y, t = 0, o = {}) { const F = PIXPAL.flesh, r = o.r || 9, n = 18, pts = [];
  const reach = o.toward ? Math.atan2(o.toward[1] - y, o.toward[0] - x) : null;
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; let rr = r * (1 + .12 * Math.sin(a * 3 + t * 2.1) + .08 * Math.sin(a * 5 - t * 3.3));
    if (reach !== null) { const d = Math.cos(a - reach); if (d > .7) rr += (o.reach ?? 5) * (d - .7) / .3 } pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]) }
  const grow = pts.map(([px2, py2]) => [px2 + Math.sign(px2 - x), py2 + Math.sign(py2 - y)]);
  const mr = pxR('#cfc6b0', 5); P.poly(grow, mr[0]); P.poly(pts, mr[2]); P.poly(pts.map(([a, b]) => [x + (a - x) * .78 - 1.5, y + (b - y) * .78 - 1.5]), mr[3]);
  P.poly(pts.map(([a, b]) => [x + (a - x) * .4 - 3, y + (b - y) * .4 - 3]), mr[4]); pxBall(P, x + 1, y + 1, r * .3, pxR('#4f7f6f', 4)) }
// mast-cell-like sprite: cream body packed with granules that can be released (release 0-1 pushes them outward)
function pxGranuleCell(P, x, y, t = 0, release = 0, n = 14, k = 1) { const F = PIXPAL.flesh; pxBall(P, x, y, 6.6 * k, pxR('#dccaa0', 5), { shine: false }); pxBall(P, x, y, 2 * k, pxR('#4f7f6f', 3));
  const yr = pxR('#f6d24a', 4); for (let i = 0; i < n; i++) { const a = pxHash(i) * 6.283, d = (3 + pxHash(i * 3) * 3) * k + release * (6 + pxHash(i * 7) * 18) * k, gx = x + Math.cos(a) * d, gy = y + Math.sin(a) * d - release * pxHash(i * 5) * 4 * k;
    pxBall(P, gx, gy, Math.max(1, 1.1 * k), yr, { shine: k > 1.4 }) } }
function pxDrop(P, x, y, col = 'teal') { const base = { teal: '#1f8a90', yel: '#f6d24a', rbc: '#c8102e' }[col] || col; pxBall(P, x, y, 2.4, pxR(base, 4)) }
function pxDebris(P, x, y, seed = 1, k = 1) { const F = PIXPAL.flesh, pts = []; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, r = (2 + pxHash(seed * 13 + i) * 2) * k; pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]) }
  P.poly(pts.map(([a, b]) => [a + Math.sign(a - x), b + Math.sign(b - y)]), F.ink); P.poly(pts, '#8e8a94'); P.rect(x - k, y - k, Math.max(1, k | 0), Math.max(1, k | 0), '#c4c0ca') }

// --- crowds, flows, motes -----------------------------------------------------------------------------------------------
// many individual cells pouring from a source point through a funnel toward a sink, each on its own path (ig-06 "volume")
function pxPour(P, src, sink, t, t0, o = {}) { const n = o.n ?? 120, dur = o.dur ?? 1.4, spread = o.spread ?? 14;
  for (let i = 0; i < n; i++) { const born = t0 + pxHash(i * 3) * (o.over ?? 2); const u = (t - born) / dur; if (u < 0) continue; const k = Math.min(1, u), e = 1 - Math.pow(1 - k, 2);
    const sx = (pxHash(i * 7) - .5) * 4, ex = (pxHash(i * 11) - .5) * spread * 2, ey = (pxHash(i * 13) - .5) * spread * .8;
    const x = src[0] + sx + (sink[0] + ex - src[0] - sx) * e, y = src[1] + (sink[1] + ey - src[1]) * e + Math.sin(i + t * 3) * .8;
    (o.sprite || pxRBC)(P, x, y, o.r ?? 2, i + t * 2) } }
function pxMotes(P, t, n = 26, col) { const F = PIXPAL.flesh; for (let i = 0; i < n; i++) { const x = (pxHash(i) * P.w + t * (3 + pxHash(i * 2) * 5)) % P.w, y = (pxHash(i * 5) * P.h + Math.sin(t * .8 + i) * 4 + P.h) % P.h;
    if ((Math.floor(t * 4 + i) % 9) !== 0) P.rect(x, y, 1, 1, col || (i % 3 ? F.fib : F.white)) } }

// --- interface: playback chip, clock, labels ----------------------------------------------------------------------------
// mode 'slow' (play icon + SLOW), 'ff' (fast-forward + clock text), 'rw' (rewind), 'play'
function pxChip(P, mode, txt = '', o = {}) { const F = PIXPAL.flesh, x = o.x ?? 6, y = o.y ?? 8, c = F.white;
  if (mode === 'ff' || mode === 'rw') for (const k of [0, 5]) { const ox = x + k; if (mode === 'ff') P.poly([[ox, y], [ox + 5, y + 3.5], [ox, y + 7]], c); else P.poly([[ox + 5, y], [ox, y + 3.5], [ox + 5, y + 7]], c) }
  else if (mode === 'pause') { P.rect(x, y, 2, 7, c); P.rect(x + 4, y, 2, 7, c) } else P.poly([[x, y], [x + 5, y + 3.5], [x, y + 7]], c);
  const label = mode === 'slow' ? 'SLOW' : txt; if (!label) return; const parts = String(label).split(' ');
  if (mode === 'ff' && parts.length > 1) { P.text(parts[0], x + 14, y, F.white); P.text(parts.slice(1).join(' '), x + 14 + P.textWidth(parts[0] + ' '), y, F.yellow) } else P.text(label, x + (mode === 'ff' || mode === 'rw' ? 14 : 9), y, F.white) }
// label: white noun + yellow verb, typed on letter by letter after a leader line draws out to the target
function pxLabel(P, noun, verb, target, at, t0, t, o = {}) { const F = PIXPAL.flesh, u = t - t0; if (u < 0 || (o.until && t > o.until)) return;
  const k = Math.min(1, u / .12), lx = at[0] + (target[0] - at[0]) * 0, ly = at[1] + 8;
  P.line(lx, ly, Math.round(lx + (target[0] - lx) * k), Math.round(ly + (target[1] - ly) * k), F.white, 1); if (k >= 1) P.rect(target[0] - 1, target[1] - 1, 3, 3, F.white);
  const cps = o.cps ?? 30, nN = Math.max(0, Math.min(noun.length, Math.floor((u - .1) * cps))), nV = Math.max(0, Math.min((verb || '').length, Math.floor((u - .1) * cps) - noun.length));
  P.text(noun.slice(0, nN), at[0], at[1] - 8, F.white, { outline: F.ink }); if (verb) P.text(verb.slice(0, nV), at[0], at[1], F.yellow, { outline: F.ink }) }
// target ring and corner brackets locking onto a point (ig-01, ig-04)
function pxTarget(P, x, y, t0, t, col) { const F = PIXPAL.flesh, u = t - t0; if (u < 0) return; const c = col || F.white, r = Math.max(6, Math.round(22 - u * 60)), b = 4;
  P.ring(x, y, Math.max(4, r - 6), c); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { P.rect(x + sx * r - (sx > 0 ? b - 1 : 0), y + sy * r, b, 1, c); P.rect(x + sx * r, y + sy * r - (sy > 0 ? b - 1 : 0), 1, b, c) } }

// --- camera: pixels grow with the zoom (the reference dives scale the pixel art itself) ---------------------------------
// draw the stage scaled by z about art point (cx, cy), nearest neighbour. The screen size of an art pixel is rounded to a whole
// number and the image is placed on whole screen pixels, so every art pixel stays one uniform square during the dive ("pixelated
// nicely": a fractional scale makes some pixels 4 px wide and others 5). z = 1 is a normal blit.
function pxBlitZoom(P, cx, cy, z = 1) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.imageSmoothingEnabled = false; x.fillStyle = PIXPAL.flesh.bg; x.fillRect(0, 0, W, H);
  const s = Math.max(1, Math.round(P.scale * z)), ox = Math.round(W / 2 - cx * s), oy = Math.round(H / 2 - cy * s);
  x.drawImage(P.c, ox + P.shakeX * s, oy + P.shakeY * s, P.w * s, P.h * s); x.restore() }

// =====================================================================================================================
// PIXEL CRAFT: shading that works for any topic (owner, 2026-11-29: "whatever we make should be pixelated nicely")
// Measured against reference-ig-07 at full size: sprites are lit from the top-left with 3-5 hue-shifted tones, a highlight
// cluster and an outline in the darkest tone of their own colour (not black); textures are irregular blobs, not stripes.
// =====================================================================================================================
function pxHSL(hex) { let [r, g, b] = pixRGB(hex).map(v => v / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; let h = 0, s = 0;
  if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6 } return [h * 360, s, l] }
function pxFromHSL(h, s, l) { h = ((h % 360) + 360) % 360 / 360; const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))) };
  return '#' + [f(0), f(8), f(4)].map(v => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('') }
// a hue-shifted ramp around a base colour, dark to light: shadows drift toward purple-blue and gain saturation, highlights drift
// toward warm yellow and lose a little saturation (the classic pixel-art ramp; flat lightness-only ramps look muddy)
function pxRamp(base, n = 5, o = {}) { const [h, s, l] = pxHSL(base), out = [], spread = o.spread ?? .42, shift = o.shift ?? 22;
  for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : i / (n - 1) * 2 - 1;  // -1 darkest .. +1 lightest
    const towards = u < 0 ? 250 : 55, dh = (((towards - h + 540) % 360) - 180) * Math.min(1, Math.abs(u)) * shift / 90;
    out.push(pxFromHSL(h + dh, Math.max(0, Math.min(1, s * (u < 0 ? 1 + .25 * -u : 1 - .3 * u))), Math.max(.03, Math.min(.97, l + u * spread * (u < 0 ? l : 1 - l))))) }
  return out }
// a lit ball or disc: per-pixel light from the top-left, quantised to the ramp (no dither on small sprites), outline in the
// darkest tone, a highlight cluster. squash < 1 flattens it into a disc; dimple adds the biconcave dip of a red blood cell.
function pxBall(P, cx, cy, r, ramp, o = {}) { const n = ramp.length, sq = o.squash ?? 1, lx = -.55, ly = -.65, lz = .52, R = Math.round; cx = R(cx); cy = R(cy);
  const rr = r + .35, ry = rr * sq; for (let y = -Math.ceil(ry) - 1; y <= Math.ceil(ry) + 1; y++) for (let x = -Math.ceil(rr) - 1; x <= Math.ceil(rr) + 1; x++) {
    const nx = x / rr, ny = y / ry, d2 = nx * nx + ny * ny; if (d2 > 1) { if (o.outline !== false) { const nx2 = x / (rr + 1), ny2 = y / (ry + 1); if (nx2 * nx2 + ny2 * ny2 <= 1) P.px(cx + x, cy + y, o.outlineCol || ramp[0]) } continue }
    const nz = Math.sqrt(1 - d2); let lit = nx * lx + ny * ly + nz * lz; if (o.dimple) lit -= o.dimple * Math.exp(-d2 * 6) * .8;
    const k = Math.max(1, Math.min(n - 1, Math.round((lit * .5 + .5) * (n - 1) + .2))); P.px(cx + x, cy + y, ramp[k]) }
  if (o.shine !== false && r >= 2) { P.px(cx - R(r * .45), cy - R(ry * .5), ramp[n - 1]); if (r >= 4) P.px(cx - R(r * .45) + 1, cy - R(ry * .5), ramp[n - 1]) } }
// irregular organic patch (texture blotches, tissue islands, clouds, puddles): radius modulated by smooth noise, filled by rows
function pxBlob(P, cx, cy, rx, ry, col, seed = 1, o = {}) { const R = Math.round, rough = o.rough ?? .28, k = [pxHash(seed), pxHash(seed * 2), pxHash(seed * 3)].map(v => v * 6.28);
  const rad = a => 1 + rough * (.55 * Math.sin(a * 2 + k[0]) + .3 * Math.sin(a * 3 + k[1]) + .15 * Math.sin(a * 5 + k[2]));
  for (let y = -R(ry * (1 + rough)); y <= R(ry * (1 + rough)); y++) for (let x = -R(rx * (1 + rough)); x <= R(rx * (1 + rough)); x++) {
    const a = Math.atan2(y / ry, x / rx), d = Math.hypot(x / rx, y / ry); if (d <= rad(a)) P.px(cx + x, cy + y, col) } }
// a lit block (crates, buildings, phones, books): front face base, top face light, side face dark, outline in the darkest tone
function pxBox(P, x, y, w, h, ramp, o = {}) { const n = ramp.length, top = o.top ?? Math.max(1, Math.round(h * .18)), side = o.side ?? Math.max(1, Math.round(w * .14));
  P.rect(x, y + top, w, h - top, ramp[Math.floor(n / 2)]); P.poly([[x, y + top], [x + side, y], [x + w + side, y], [x + w, y + top]], ramp[n - 1]);
  P.poly([[x + w, y + top], [x + w + side, y], [x + w + side, y + h - top], [x + w, y + h]], ramp[1]);
  P.rect(x, y + top, w, 1, ramp[n - 2]); P.rect(x, y + h - 1, w, 1, ramp[1]);
  if (o.outline !== false) { const c = ramp[0]; P.line(x - 1, y + top, x - 1, y + h, c); P.line(x - 1, y + h, x + w, y + h, c); P.line(x + w, y + h, x + w + side + 1, y + h - top, c);
    P.line(x + w + side + 1, y + h - top, x + w + side + 1, y - 1, c); P.line(x + w + side + 1, y - 1, x + side, y - 1, c); P.line(x + side, y - 1, x - 1, y + top, c) } }
// sprites from character maps: the way to draw any topic's objects in detail. rows = strings of the same length, one char per
// pixel; key maps chars to colours ('.' or ' ' = transparent). o = {flip, scale, outline} (outline adds a 1-px rim in key['#'] or ink).
function pxSprite(P, rows, key, x, y, o = {}) { const s = o.scale || 1, wd = rows[0].length, R = Math.round; x = R(x); y = R(y);
  const draw = () => rows.forEach((row, j) => [...row].forEach((ch, i) => { const c = key[ch]; if (!c) return; P.rect(x + (o.flip ? wd - 1 - i : i) * s, y + j * s, s, s, c) }));
  if (o.outline) P.layer(draw, P.outlineLayer(o.outline === true ? (key['#'] || PIXPAL.flesh.ink) : o.outline)); else draw() }

// --- general scene kit (any topic): sky, stars, glow, wood, buildings, planets ------------------------------------------
// stepped sky: a few broad bands joined with short dithered seams (never a smooth gradient)
function pxSky(P, y0, y1, cols, seam = 8, x0 = 0, x1 = P.w) { const n = cols.length, H = y1 - y0;
  for (let y = y0; y < y1; y++) { const u = (y - y0) / H * n, i = Math.min(n - 1, Math.floor(u)), f = u - i; for (let x = x0; x < x1; x++) {
      let c = cols[i]; if (i < n - 1 && f * H / n > H / n - seam && BAYER4[(y & 3) * 4 + (x & 3)] < (f * H / n - (H / n - seam)) / seam * 16) c = cols[i + 1]; P.ctx.fillStyle = c; P.ctx.fillRect(x, y, 1, 1) } } }
// nebula: layered organic clouds in 2-3 close tones (space never needs to be a flat black)
function pxNebula(P, cx, cy, rx, ry, cols, seed = 1) { cols.forEach((c, k) => { for (let i = 0; i < 7; i++) { const a = pxHash(seed * 9 + i + k * 13) * 6.28, d = pxHash(seed * 5 + i) * (1 - k * .25);
    pxBlob(P, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, rx * (.45 - k * .1), ry * (.45 - k * .1), c, seed * 31 + i + k * 7, { rough: .45 }) } }) }
// twinkling stars: 1-px points, a few with a 4-ray glint that comes and goes
function pxStars(P, t, n = 60, y1 = P.h, col = '#f4f1ea', seed = 1) { for (let i = 0; i < n; i++) { const x = pxHash(seed + i * 3) * P.w | 0, y = pxHash(seed + i * 7) * y1 | 0, b = Math.sin(t * (1 + pxHash(i) * 3) + i);
    if (b > -.6) P.px(x, y, col); if (i % 9 === 0 && b > .55) { P.px(x - 1, y, col); P.px(x + 1, y, col); P.px(x, y - 1, col); P.px(x, y + 1, col) } } }
// light glow: 3 stepped rings that lighten whatever is underneath toward col (15/30/45%), so the glow stays in clean
// clusters (a checkerboard dither halo reads as noise). strength scales the steps. Works on the current layer's pixels.
function pxGlow(P, cx, cy, r, col, strength = .6) { cx = Math.round(cx); cy = Math.round(cy); const q = P.ctx, x0 = Math.max(0, cx - r), y0 = Math.max(0, cy - r), w = Math.min(P.w, cx + r + 1) - x0, h = Math.min(P.h, cy + r + 1) - y0; if (w <= 0 || h <= 0) return;
  const im = q.getImageData(x0, y0, w, h), d = im.data, c = pixRGB(col);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const dd = Math.hypot(x0 + x - cx, y0 + y - cy) / r; if (dd > 1) continue; const k = (dd < .34 ? .45 : dd < .67 ? .3 : .15) * strength / .6, i = (y * w + x) * 4;
    if (d[i + 3] === 0) { d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = Math.round(255 * k); continue }
    for (let ch = 0; ch < 3; ch++) d[i + ch] = Math.round(d[i + ch] + (c[ch] - d[i + ch]) * k) }
  q.putImageData(im, x0, y0) }
// wooden planks: boards with grain lines, knots and dark seams (floors, tables, crates)
function pxPlanks(P, x0, y0, w, h, base = '#a8743f', board = 9, seed = 2, vertical = false) { const r = pxR(base, 5, { shift: 12 });
  P.rect(x0, y0, w, h, r[2]); const L = vertical ? w : h;
  for (let b = 0; b * board < L; b++) { const o = b * board, tone = r[2 + (pxHash(seed + b) > .6 ? 1 : 0)];
    if (vertical) P.rect(x0 + o, y0, board - 1, h, tone); else P.rect(x0, y0 + o, w, board - 1, tone);
    if (vertical) P.rect(x0 + o + board - 1, y0, 1, h, r[0]); else P.rect(x0, y0 + o + board - 1, w, 1, r[0]);
    for (let g = 0; g < 3; g++) { const gp = 2 + (pxHash(seed + b * 5 + g) * (board - 4) | 0), ph = pxHash(b * 9 + g) * 6;
      for (let k = 0; k < (vertical ? h : w); k += 1) { if (pxHash(b * 31 + g * 7 + (k >> 3)) < .25) continue; const wob = Math.round(Math.sin(k * .05 + ph) * .7);
        if (vertical) P.px(x0 + o + gp + wob, y0 + k, r[1]); else P.px(x0 + k, y0 + o + gp + wob, r[1]) } }
    if (pxHash(seed + b * 13) > .55) { const kx = (vertical ? y0 + pxHash(b) * h : x0 + pxHash(b) * w) | 0; if (vertical) pxBall(P, x0 + o + board / 2, kx, 1.4, [r[0], r[1], r[1], r[2]], { shine: false }); else pxBall(P, kx, y0 + o + board / 2, 1.4, [r[0], r[1], r[1], r[2]], { shine: false }) } } }
// a building at night: lit block with a window grid, some windows lit (warm) and flickering on and off over time
function pxBuilding(P, x, y, w, h, base = '#3a4466', t = 0, seed = 1, o = {}) { const r = pxR(base, 5, { shift: 16 }); pxBox(P, x, y, w, h, r, { side: o.side ?? Math.max(2, w * .12 | 0), top: o.top ?? 3 });
  const ww = o.win || 2, gx = ww + 2, gy = ww + 3, warm = pxR('#ffcf6b', 4);
  for (let j = 6; j + ww < h - 4; j += gy) for (let i = 3; i + ww < w - 2; i += gx) { const id = seed * 97 + i * 13 + j * 7, on = pxHash(id) > .45 && !(pxHash(id + Math.floor(t / 2.3 + pxHash(id))) > .93);
      P.rect(x + i, y + j, ww, ww, on ? warm[2] : r[0]); if (on) P.px(x + i, y + j, warm[3]) }
  if (o.antenna) { P.line(x + w / 2, y, x + w / 2, y - 8, r[1]); if (Math.sin(t * 4 + seed) > 0) P.px(x + w / 2, y - 9, '#ff5a5a') } }
// a banded planet with a night side: lit ball, latitude bands, then a dithered terminator on the far side
function pxPlanet(P, cx, cy, r, base = '#c98a5a', t = 0, o = {}) { const ramp = pxR(base, 6, { shift: 18 }), rc = o.ring ? pxR(o.ring, 4) : null;
  // the ring's far half goes behind the planet, its near half in front
  const ring = front => { if (!rc) return; for (let a = 0; a < Math.PI * 2; a += .003) { const isFront = Math.sin(a) > 0; if (isFront !== front) continue;
      const x = cx + Math.cos(a) * r * 1.7, y = cy + Math.sin(a) * r * .38; P.px(x, y, rc[front ? 2 : 1]); P.px(x, y + 1, rc[front ? 1 : 0]) } };
  ring(false); pxBall(P, cx, cy, r, ramp, { shine: false });
  const bands = o.bands ?? 6; for (let i = 0; i < bands; i++) { const by = Math.round(cy - r + (i + .5) * (2 * r / bands)), half = Math.sqrt(Math.max(0, r * r - (by - cy) ** 2));
    if (i % 2) for (let xx = Math.ceil(-half) + 2; xx < half - 2; xx++) if (pxHash(i * 31 + ((xx + t * 6) >> 2)) > .25) P.px(cx + xx, by, ramp[2]) }
  const night = pxR('#141428', 3); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const d = x * x + y * y; if (d > r * r) continue; const u = (x * .8 + y * .6) / r; // light from the top-left
      if (u > .35 && (u > .62 || (u - .35) / .27 * 16 > BAYER4[((cy + y) & 3) * 4 + ((cx + x) & 3)])) P.px(cx + x, cy + y, u > .8 ? night[0] : night[1]) }
  ring(true) }

// --- Aseprite sprites (imported with scripts/ase_import.py; our own reader of the published .aseprite spec) -------------
// pxAse(P, spr, x, y, t, o): draw the frame of sprite spr (PXASE.NAME) that plays at time t (seconds), with its top-left at
// art pixel (x, y). o = {tag, flip, scale, outline, t0}: tag picks an animation tag (forward, reverse, ping-pong as set in
// Aseprite, looping); frame durations come from the file. The sheet decodes asynchronously: the shot page waits on
// window.PIX_WAIT before drawing, so the first frame is never empty.
function pxAseImg(spr) { if (spr._img) return spr._img; const im = new Image(); im.src = spr.sheet; spr._img = im;
  (window.PIX_WAIT = window.PIX_WAIT || []).push(im.decode().catch(() => {})); return im }
function pxAseFrame(spr, t, tag) { const tg = tag ? spr.tags.find(g => g.name === tag) : null, from = tg ? tg.from : 0, to = tg ? tg.to : spr.frames.length - 1;
  let seq = []; for (let i = from; i <= to; i++) seq.push(i);
  const dir = tg ? tg.dir : 'forward'; if (dir === 'reverse') seq.reverse();
  if (dir === 'pingpong' && seq.length > 2) seq = seq.concat(seq.slice(1, -1).reverse()); if (dir === 'pingpong_reverse' && seq.length > 2) { seq.reverse(); seq = seq.concat(seq.slice(1, -1).reverse()) }
  const total = seq.reduce((a, i) => a + spr.frames[i].ms, 0) / 1000; let u = ((t % total) + total) % total;
  for (const i of seq) { const d = spr.frames[i].ms / 1000; if (u < d) return i; u -= d } return seq[seq.length - 1] }
function pxAse(P, spr, x, y, t = 0, o = {}) { const im = pxAseImg(spr); if (!im.complete) return; const f = pxAseFrame(spr, t - (o.t0 || 0), o.tag), s = o.scale || 1;
  const draw = () => { const q = P.ctx; q.save(); q.imageSmoothingEnabled = false; if (o.flip) { q.translate(Math.round(x) + spr.w * s, Math.round(y)); q.scale(-1, 1); q.drawImage(im, f * spr.w, 0, spr.w, spr.h, 0, 0, spr.w * s, spr.h * s) }
    else q.drawImage(im, f * spr.w, 0, spr.w, spr.h, Math.round(x), Math.round(y), spr.w * s, spr.h * s); q.restore() };
  if (o.outline) P.layer(draw, P.outlineLayer(o.outline === true ? PIXPAL.flesh.ink : o.outline)); else draw() }
