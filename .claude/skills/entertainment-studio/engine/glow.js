// glow.js: code-drawn night scenes with LIGHT, DEPTH and LIFE (owner: "learn the style of the previous video",
// reference-ig-10, studied 2026-11-30). Measured: one continuous take (no cuts), 11 slow camera moves, local motion 3%.
// Depth = flat illustrated layers that get lighter and hazier with distance, moved by a 2.5D dolly (near layers grow
// faster); light = warm point lights with soft additive bloom against cool blue ambient, plus water reflections; life =
// rising lanterns, wandering fireflies, a flowing waterfall, shimmering water, flicker. A framed picture can be revealed
// panel by panel, one ingredient per panel. Smooth canvas drawing. All scenes original. Read references/glow-style.md.
//
//   glCam(z)                     2.5D camera: z = how far the camera has dollied forward (0 = start). glLayer(depth, fn)
//                                draws fn() scaled about the frame centre by f/(depth - z): near layers grow faster.
//   glSky(t, o)                  night gradient, stars, slow aurora bands
//   glMoon(px, py, r)            moon disc with a soft halo
//   glClouds(y, t, o)            puffy cloud bank with moonlit tops
//   glRidge(y, amp, col, seed, o) one mountain ridge (draw several, far = lighter and hazier: glHaze)
//   glPines(y, col, seed, o)     pine silhouettes along a line
//   glHouse(px, py, w, h, t, o)  dark house, flared roof, warm windows that flicker; returns light points
//   glTower(px, py, w, h, t, o)  a lit tower or lighthouse with a sweeping beam (o.beam)
//   glFall(px, py, w, h, t)      glowing waterfall with streaming streaks and mist
//   glWater(y, t, o)             water: mirrors everything above y (call after drawing the scene), dims and shimmers it
//   glBloom(pts, r, a)           additive warm glow for every light point [[x, y, size], ...]
//   glLanterns(t, n, o)          sky lanterns rising and swaying, each with a glow
//   glFireflies(t, n, box)       green-gold specks wandering with soft glow
//   glFrame(t, panels, o)        a wooden frame over the picture with panels that swing open one by one and a check mark
//                                per panel: panels = [{at, label, rect: [x, y, w, h]}, ...] in frame coordinates
const GL = { ink: '#0a1030', night: ['#070b22', '#0f1a45', '#1d2d6b', '#2e4485'], aurora: ['rgba(60,220,190,.12)', 'rgba(90,160,255,.10)'], warm: '#ffb45a', warm2: '#ffd98f', haze: 'rgba(120,150,220,' };
function glRand(n) { const s = Math.sin(n * 91.17 + 12.3) * 43758.5453; return s - Math.floor(s) }
let GL_Z = 0, GL_F = 1;
function glCam(z, f = 1) { GL_Z = z; GL_F = f }
function glLayer(depth, fn) { const s = GL_F / Math.max(.05, depth - GL_Z) * depth; x.save(); x.translate(W / 2, H * .5); x.scale(s, s); x.translate(-W / 2, -H * .5); fn(s); x.restore() }
function glSky(t, o = {}) { const g = x.createLinearGradient(0, 0, 0, H * .62); GL.night.forEach((c, i) => g.addColorStop(i / (GL.night.length - 1), c)); x.fillStyle = g; x.fillRect(-W, -H, W * 3, H * 3);
  for (let i = 0; i < (o.stars ?? 220); i++) { const sx = glRand(i) * W, sy = glRand(i * 3) * H * .5, tw = .5 + .5 * Math.sin(t * (1 + glRand(i * 7) * 3) + i); x.fillStyle = `rgba(230,235,255,${.25 + .6 * tw * glRand(i * 5)})`; x.fillRect(sx, sy, glRand(i * 9) < .1 ? 3 : 2, glRand(i * 9) < .1 ? 3 : 2) }
  x.save(); x.globalCompositeOperation = 'lighter'; for (let b = 0; b < 2; b++) { x.fillStyle = GL.aurora[b]; for (let k = 0; k < 3; k++) { x.beginPath(); const y0 = H * (.06 + b * .05 + k * .03);
      x.moveTo(-50, y0 + 140); for (let xx = -50; xx <= W + 50; xx += 30) x.lineTo(xx, y0 + Math.sin(xx * .006 + t * .35 + k + b * 2) * 50 + Math.sin(xx * .017 - t * .2) * 18); for (let xx = W + 50; xx >= -50; xx -= 30) x.lineTo(xx, y0 + 160 + Math.sin(xx * .005 + t * .3 + k) * 40); x.fill() } } x.restore() }
function glMoon(px, py, r) { x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(px, py, r * .8, px, py, r * 4); g.addColorStop(0, 'rgba(200,215,255,.35)'); g.addColorStop(1, 'rgba(200,215,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r * 4, 0, 7); x.fill(); x.restore();
  const m = x.createRadialGradient(px - r * .3, py - r * .3, r * .1, px, py, r); m.addColorStop(0, '#fffbe8'); m.addColorStop(1, '#e8e0c0'); x.fillStyle = m; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
  x.fillStyle = 'rgba(180,170,140,.25)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(px + (glRand(i) - .5) * r, py + (glRand(i * 3) - .5) * r, r * (.08 + glRand(i * 5) * .12), 0, 7); x.fill() } }
function glClouds(y, t, o = {}) { const n = o.n ?? 9, col = o.col || '#22336e', rim = o.rim || 'rgba(235,240,255,.85)';
  for (let i = 0; i < n; i++) { const cx = ((glRand(i) * (W + 400) + t * (o.speed ?? 6)) % (W + 400)) - 200, cy = y + glRand(i * 3) * 60, r = 50 + glRand(i * 5) * 70;
    for (let k = 0; k < 5; k++) { const bx = cx + (k - 2) * r * .6, by = cy - Math.sin(k / 4 * Math.PI) * r * .45, br = r * (.55 + .2 * Math.sin(k * 2.1));
      x.fillStyle = rim; x.beginPath(); x.arc(bx, by - 4, br, Math.PI * 1.05, Math.PI * 1.95); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill() } } }
function glRidge(y, amp, col, seed, o = {}) { x.fillStyle = col; x.beginPath(); x.moveTo(-W, H * 2); for (let xx = -W; xx <= W * 2; xx += 12) { const n = Math.sin(xx * .004 + seed) * .55 + Math.sin(xx * .011 + seed * 2.3) * .3 + Math.sin(xx * .029 + seed * 5.1) * .15;
    x.lineTo(xx, y - Math.abs(n) * amp - (o.peak ? Math.max(0, 1 - Math.abs(xx - o.peak[0]) / o.peak[1]) * o.peak[2] : 0)) } x.lineTo(W * 2, H * 2); x.closePath(); x.fill();
  if (o.snow) { x.strokeStyle = 'rgba(230,238,255,.5)'; x.lineWidth = 4; x.stroke() } }
function glHaze(y, h, a) { const g = x.createLinearGradient(0, y - h, 0, y + h * .3); g.addColorStop(0, GL.haze + '0)'); g.addColorStop(1, GL.haze + a + ')'); x.fillStyle = g; x.fillRect(-W, y - h, W * 3, h * 1.3) }
function glPines(y, col, seed, o = {}) { x.fillStyle = col; const n = o.n ?? 30, sc = o.scale ?? 1;
  for (let i = 0; i < n; i++) { const px = -W * .2 + glRand(seed + i) * W * 1.4, h = (60 + glRand(seed * 3 + i) * 90) * sc, w = h * .38; x.beginPath(); x.moveTo(px, y - h);
    for (let k = 1; k <= 4; k++) { x.lineTo(px + w * k / 4, y - h + h * k / 4 + 6); x.lineTo(px + w * k / 8, y - h + h * k / 4) } x.lineTo(px, y); for (let k = 4; k >= 1; k--) { x.lineTo(px - w * k / 8, y - h + h * k / 4); x.lineTo(px - w * k / 4, y - h + h * k / 4 + 6) } x.closePath(); x.fill() } }
function glHouse(px, py, w, h, t, o = {}) { const lights = []; const wall = o.wall || '#1a2350', roof = o.roof || '#0e1433';
  x.fillStyle = wall; x.fillRect(px, py - h, w, h); x.fillStyle = 'rgba(255,255,255,.05)'; x.fillRect(px, py - h, w * .12, h);
  x.fillStyle = roof; x.beginPath(); x.moveTo(px - w * .14, py - h); x.quadraticCurveTo(px + w * .5, py - h - h * .55, px + w * 1.14, py - h); x.lineTo(px + w * .9, py - h - h * .18); x.lineTo(px + w * .1, py - h - h * .18); x.closePath(); x.fill();
  const cols = Math.max(1, Math.round(w / 34)); for (let i = 0; i < cols; i++) { const on = glRand(o.seed * 13 + i) > .25, fl = .85 + .15 * Math.sin(t * (5 + glRand(i) * 4) + i);
    if (!on) continue; const wx = px + (i + .5) * w / cols - 7, wy = py - h * .62; x.fillStyle = `rgba(255,${180 + 40 * fl | 0},90,${.9 * fl})`; x.fillRect(wx, wy, 14, 18); lights.push([wx + 7, wy + 9, 1]) }
  if (o.lantern) { const lx = px + w + 6, ly = py - h * .7; x.strokeStyle = '#0e1433'; x.lineWidth = 2; x.beginPath(); x.moveTo(lx, ly - 18); x.lineTo(lx, ly); x.stroke(); x.fillStyle = GL.warm; x.beginPath(); x.ellipse(lx, ly + 6, 6, 9, 0, 0, 7); x.fill(); lights.push([lx, ly + 6, 1.4]) }
  return lights }
function glTower(px, py, w, h, t, o = {}) { const lights = []; const g = x.createLinearGradient(px, 0, px + w, 0); g.addColorStop(0, '#2a3672'); g.addColorStop(1, '#141c48'); x.fillStyle = g;
  x.beginPath(); x.moveTo(px, py); x.lineTo(px + w * .15, py - h); x.lineTo(px + w * .85, py - h); x.lineTo(px + w, py); x.closePath(); x.fill();
  for (let k = 1; k < 4; k++) { x.fillStyle = k % 2 ? 'rgba(220,80,80,.55)' : 'rgba(240,240,255,.12)'; const yy = py - h * k / 4; x.fillRect(px + w * .07 * k / 4 * 2, yy - 18, w - w * .14 * k / 4 * 2, 20) }
  const ly = py - h - 40; x.fillStyle = '#0e1433'; x.fillRect(px + w * .1, ly - 10, w * .8, 50); x.fillStyle = GL.warm2; x.fillRect(px + w * .22, ly, w * .56, 30); lights.push([px + w / 2, ly + 15, 3]);
  x.fillStyle = '#0e1433'; x.beginPath(); x.moveTo(px, ly - 10); x.lineTo(px + w / 2, ly - 50); x.lineTo(px + w, ly - 10); x.fill();
  if (o.beam) { const a = t * .9; x.save(); x.globalCompositeOperation = 'lighter'; const len = 900; for (const sd of [0, Math.PI]) { const aa = a + sd, ex = px + w / 2 + Math.cos(aa) * len, ey = ly + 15 + Math.sin(aa) * len * .18;
      const bg = x.createLinearGradient(px + w / 2, ly + 15, ex, ey); bg.addColorStop(0, 'rgba(255,230,160,.45)'); bg.addColorStop(1, 'rgba(255,230,160,0)'); x.fillStyle = bg; x.beginPath(); x.moveTo(px + w / 2, ly + 15);
      x.lineTo(ex, ey - 60); x.lineTo(ex, ey + 60); x.closePath(); if (Math.cos(aa) > -2) x.fill() } x.restore() }
  return lights }
function glFall(px, py, w, h, t) { const g = x.createLinearGradient(px, 0, px + w, 0); g.addColorStop(0, 'rgba(180,220,255,.5)'); g.addColorStop(.5, 'rgba(245,250,255,.95)'); g.addColorStop(1, 'rgba(180,220,255,.5)'); x.fillStyle = g; x.fillRect(px, py, w, h);
  x.save(); x.beginPath(); x.rect(px, py, w, h); x.clip(); for (let i = 0; i < 40; i++) { const sx = px + glRand(i) * w, sy = py + ((glRand(i * 3) * h + t * 260 * (.7 + glRand(i * 5) * .6)) % h); x.fillStyle = 'rgba(255,255,255,.8)'; x.fillRect(sx, sy, 2, 18 + glRand(i * 7) * 30) } x.restore();
  x.save(); x.globalCompositeOperation = 'lighter'; const m = x.createRadialGradient(px + w / 2, py + h, 5, px + w / 2, py + h, w * 2.2); m.addColorStop(0, 'rgba(200,230,255,.5)'); m.addColorStop(1, 'rgba(200,230,255,0)'); x.fillStyle = m; x.beginPath(); x.arc(px + w / 2, py + h, w * 2.2, 0, 7); x.fill(); x.restore() }
function glWater(y, t, o = {}) { const c = x.canvas; x.save(); x.setTransform(1, 0, 0, 1, 0, 0); const sy = Math.round(y), hgt = Math.min(sy, H - sy);
  const strip = 6; for (let r = 0; r < hgt; r += strip) { const wob = Math.sin(r * .09 + t * 2.2) * (2 + r * .02) + Math.sin(r * .23 - t * 3) * 1.5; x.globalAlpha = (o.alpha ?? .62) * (1 - r / hgt * .55);
    x.drawImage(c, 0, sy - r - strip, W, strip, wob, sy + r, W, strip) }
  x.globalAlpha = 1; const g = x.createLinearGradient(0, sy, 0, H); g.addColorStop(0, 'rgba(10,18,60,.25)'); g.addColorStop(1, 'rgba(5,8,30,.75)'); x.fillStyle = g; x.fillRect(0, sy, W, H - sy);
  for (let i = 0; i < 90; i++) { const lx = glRand(i) * W, ly = sy + 6 + glRand(i * 3) * (H - sy), on = Math.sin(t * 3 + i) > .2; if (on) { x.fillStyle = `rgba(200,220,255,${.15 + glRand(i * 5) * .2})`; x.fillRect(lx, ly, 20 + glRand(i * 7) * 50, 2) } }
  x.restore() }
function glBloom(pts, r = 40, a = .55) { x.save(); x.globalCompositeOperation = 'lighter'; for (const [px, py, s] of pts) { const rr = r * (s || 1), g = x.createRadialGradient(px, py, 0, px, py, rr);
    g.addColorStop(0, `rgba(255,190,100,${a})`); g.addColorStop(.35, `rgba(255,150,70,${a * .35})`); g.addColorStop(1, 'rgba(255,140,60,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, rr, 0, 7); x.fill() } x.restore() }
function glLanterns(t, n = 24, o = {}) { const pts = []; for (let i = 0; i < n; i++) { const life = 14 + glRand(i) * 10, u = ((t + glRand(i * 3) * life) % life) / life, px = (o.x0 ?? 0) + glRand(i * 5) * (o.w ?? W) + Math.sin(t * .8 + i) * 18, py = (o.y0 ?? H * .62) - u * (o.rise ?? H * .55);
    const s = (o.size ?? 1) * (1 - u * .5); x.fillStyle = '#ffcf7a'; x.beginPath(); x.moveTo(px - 7 * s, py - 10 * s); x.lineTo(px + 7 * s, py - 10 * s); x.lineTo(px + 5 * s, py + 8 * s); x.lineTo(px - 5 * s, py + 8 * s); x.closePath(); x.fill();
    x.fillStyle = '#fff1c8'; x.fillRect(px - 2.5 * s, py + 2 * s, 5 * s, 5 * s); pts.push([px, py, s * 1.1]) } glBloom(pts, 34, .5); return pts }
function glFireflies(t, n = 40, box = [0, H * .55, W, H * .3]) { const pts = []; for (let i = 0; i < n; i++) { const px = box[0] + (glRand(i) * box[2] + Math.sin(t * .7 + i * 1.7) * 40), py = box[1] + (glRand(i * 3) * box[3] + Math.cos(t * .9 + i) * 30), on = .5 + .5 * Math.sin(t * 4 + i * 2.3);
    if (on < .25) continue; x.fillStyle = `rgba(220,255,140,${on})`; x.beginPath(); x.arc(px, py, 3, 0, 7); x.fill(); pts.push([px, py, .45 * on]) }
  x.save(); x.globalCompositeOperation = 'lighter'; for (const [px, py, s] of pts) { const g = x.createRadialGradient(px, py, 0, px, py, 22); g.addColorStop(0, `rgba(190,255,120,${.5 * s})`); g.addColorStop(1, 'rgba(190,255,120,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, 22, 0, 7); x.fill() } x.restore() }
// the framed picture with panels that swing open (frame rect fr = [x, y, w, h] on screen)
function glFrame(t, panels, fr, o = {}) { const [fx, fy, fw, fh] = fr; x.save();
  panels.forEach((p, i) => { const k = Math.max(0, Math.min(1, (t - p.at) / .45)), e = k * k * (3 - 2 * k), [px, py, pw, ph] = [fx + p.rect[0] * fw, fy + p.rect[1] * fh, p.rect[2] * fw, p.rect[3] * fh];
    if (e < 1) { const vis = Math.cos(e * Math.PI / 2), hinge = p.hinge === 'right' ? px + pw : px; x.save(); x.translate(hinge, py); x.scale(vis, 1); x.translate(-hinge, -py);
      const g = x.createLinearGradient(px, py, px + pw, py + ph); g.addColorStop(0, '#c99a5c'); g.addColorStop(1, '#a87a42'); x.fillStyle = g; x.fillRect(px, py, pw, ph); x.strokeStyle = 'rgba(80,50,20,.6)'; x.lineWidth = 4; x.strokeRect(px + 10, py + 10, pw - 20, ph - 20);
      x.fillStyle = `rgba(0,0,0,${.35 * e})`; x.fillRect(px, py, pw, ph); x.restore() }
    if (k >= 1 && p.label) { const a = Math.min(1, (t - p.at - .45) / .2), lx = px + pw - 40, ly = py + ph * .5; x.globalAlpha = a; x.font = '700 56px Inst, sans-serif'; x.textAlign = 'right'; x.fillStyle = '#fff6e4'; x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 12; x.fillText(p.label, lx - 70, ly + 18); x.shadowBlur = 0;
      x.fillStyle = 'rgba(255,255,255,.22)'; x.beginPath(); x.arc(lx - 20, ly, 34, 0, 7); x.fill(); x.strokeStyle = '#9fe08a'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); x.moveTo(lx - 36, ly); x.lineTo(lx - 24, ly + 13); x.lineTo(lx - 2, ly - 14); x.stroke(); x.globalAlpha = 1 } });
  x.strokeStyle = '#c99a5c'; x.lineWidth = 22; x.strokeRect(fx - 11, fy - 11, fw + 22, fh + 22); x.strokeStyle = 'rgba(60,35,10,.6)'; x.lineWidth = 3; x.strokeRect(fx - 22, fy - 22, fw + 44, fh + 44); x.restore() }
