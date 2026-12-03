// A07 contact frames for sound placement (episode-only). Loads the scene like probe.mjs, samples pose(t) every 1/120 s and
// prints the world times where something visible makes contact: each foot touchdown, plus the scene's solved jar events.
// Usage: node contacts.mjs <ws>/scenes        World time = take time for S01-S09 (the shots are contiguous windows).
import fs from 'fs'; import path from 'path'; import vm from 'vm';
const dir = process.argv[2], eng = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../engine');
const noop = new Proxy(function () {}, { get: (t, k) => k === 'measureText' ? () => ({ width: 0 }) : (k === 'createLinearGradient' || k === 'createRadialGradient') ? () => ({ addColorStop() {} }) : noop, set: () => true, apply: () => noop });
const ctx = { window: {}, x: noop, W: 1080, H: 1920, G: 820, S: {}, SHAKE: 0, NOW: 0, cam() {}, Math, console, document: undefined };
ctx.window = ctx; vm.createContext(ctx);
for (const f of [path.join(eng, 'techniques.js'), path.join(eng, 'rig.js'), path.join(dir, '_common.js'), path.join(dir, 'a07.js')]) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
const A = vm.runInContext('A07', ctx), pose = vm.runInContext('pose', ctx), G = 820, dt = 1 / 120;
const low = (J, s) => Math.max(J['an' + s][1], J['to' + s][1]);   // the foot's lowest point (y grows downward)
// A visible footfall is the moment a swinging foot plants: it was moving fast (swing), then it is low and nearly still.
// Height alone is noisy here: the floor-normalised capture leaves a standing foot a few px above the floor.
const steps = [];
for (const s of ['L', 'R']) {
  let swing = false;
  for (let t = dt; t < A.T_FLAT - .05; t += dt) {           // standing and running only; lying down is the body's thud
    const a = pose(t - dt)['to' + s], b = pose(t)['to' + s], v = Math.hypot(b[0] - a[0], b[1] - a[1]) / dt, h = G - low(pose(t), s);
    if (v > 260) swing = true;
    if (swing && v < 70 && h < 16) { steps.push({ t: +t.toFixed(3), foot: s, h: Math.round(h), x: Math.round(b[0]) }); swing = false }
  }
}
steps.sort((a, b) => a.t - b.t);
// takeoffs: the last frame both feet are near the floor before both are clearly airborne (the hop and the leap)
const takeoffs = [];
for (const [from, to] of [[A.T.hop, A.T_HOP], [A.T.jump, A.T_SMACK]]) {
  let last = null;
  for (let t = from; t < to; t += dt) { const J = pose(t), h = Math.min(G - low(J, 'L'), G - low(J, 'R'));
    if (h <= 6) last = t; else if (h > 30 && last !== null) { takeoffs.push(+last.toFixed(3)); break } }
}
console.log(JSON.stringify({ steps, takeoffs, ticket_seat: .35, T: A.T, T_HOP: A.T_HOP, T_SMACK: A.T_SMACK, T_FLAT: A.T_FLAT, T_CATCH: A.T_CATCH, T_TIP: A.T_TIP, T_BONK: A.T_BONK }, null, 0));
