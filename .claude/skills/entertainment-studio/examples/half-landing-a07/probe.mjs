// Evaluate the A07 scene headless and print its solved world times (JSON). Usage: node probe.mjs <ws>/scenes
import fs from 'fs'; import path from 'path'; import vm from 'vm';
const dir = process.argv[2], eng = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../engine');
const noop = new Proxy(function () {}, { get: (t, k) => k === 'measureText' ? () => ({ width: 0 }) : (k === 'createLinearGradient' || k === 'createRadialGradient') ? () => ({ addColorStop() {} }) : noop, set: () => true, apply: () => noop });
const ctx = { window: {}, x: noop, W: 1080, H: 1920, G: 820, S: {}, SHAKE: 0, NOW: 0, cam() {}, Math, console, document: undefined };
ctx.window = ctx; vm.createContext(ctx);
for (const f of [path.join(eng, 'techniques.js'), path.join(eng, 'rig.js'), path.join(dir, '_common.js'), path.join(dir, 'a07.js')]) vm.runInContext(fs.readFileSync(f, 'utf8'), ctx, { filename: f });
console.log(JSON.stringify(vm.runInContext('A07', ctx)));
