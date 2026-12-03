// Evaluate a shot page's declared contacts: node contact_audit.mjs <shot page> <t0> <t1> <step>
// Prints one JSON line: [{t, scene_t, checks:[...]}] where checks come from the scene's window.AUDIT(sceneTime).
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [, , file, t0, t1, step] = process.argv; const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
const errors = []; p.on('pageerror', e => errors.push(e.message)); await p.goto('file://' + file); await p.waitForTimeout(300);
// capture the shot camera so 'safe' checks can be measured on screen (stick.html: screen = centre + (p - c) * z * 1.18 * CAMZ)
await p.evaluate(() => { if (typeof cam === 'function') { const o = cam; cam = function (...a) { window.__cam = a; return o.apply(this, a) } } });
const out = [];
for (let t = +t0; t <= +t1 + 1e-9; t += +step) {
  const r = await p.evaluate(async tt => { window.__cam = null; await window.seek(tt); if (typeof window.AUDIT !== 'function') return null;
    const c = window.__cam, k = c ? c[2] * 1.18 * CAMZ : 1, scr = q => c ? [(W / 2 + (q[0] - c[0] - CAMX) * k) / W, (H / 2 + (q[1] - c[1]) * k) / H] : [q[0] / W, q[1] / H];
    const checks = (window.AUDIT(NOW) || []).map(ch => ch.kind === 'safe' ? { ...ch, screen: ch.pts.map(scr) } : ch);
    return { scene_t: NOW, checks } }, t);
  if (r === null) break; out.push({ t: Math.round(t * 1000) / 1000, ...r });
}
await b.close(); console.log(JSON.stringify({ errors, samples: out }));
