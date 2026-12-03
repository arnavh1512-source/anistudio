// Evaluate a shot page's declared contacts: node contact_audit.mjs <shot page> <t0> <t1> <step>
// Prints one JSON line: [{t, scene_t, checks:[...]}] where checks come from the scene's window.AUDIT(sceneTime).
import { createRequire } from 'module'; const require = createRequire(import.meta.url); const { chromium } = require('playwright');
const [, , file, t0, t1, step] = process.argv; const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
const errors = []; p.on('pageerror', e => errors.push(e.message)); await p.goto('file://' + file); await p.waitForTimeout(300);
const out = [];
for (let t = +t0; t <= +t1 + 1e-9; t += +step) {
  const r = await p.evaluate(async tt => { await window.seek(tt); return typeof window.AUDIT === 'function' ? { scene_t: NOW, checks: window.AUDIT(NOW) || [] } : null }, t);
  if (r === null) break; out.push({ t: Math.round(t * 1000) / 1000, ...r });
}
await b.close(); console.log(JSON.stringify({ errors, samples: out }));
