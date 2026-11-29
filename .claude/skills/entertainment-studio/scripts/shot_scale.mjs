#!/usr/bin/env node
// Frame-fill check: does each shot render at the size it claims? (lesson: learn/dialogue-grammar-02..04, where "close-ups"
// rendered as full-body wides and I reported the code change instead of measuring the frame.)
//   node shot_scale.mjs <workspace>      (after ep_build.py; reads film/shot_*.html)
// For every shot whose scene calls frameShot(), it seeks to mid-shot and reads the share of frame height that the subject's
// head-to-hip span covers. Below the floor for its kind = the shot looks wider than its label. Exit code 1 if any shot fails.
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require("playwright")); } catch { ({ chromium } = require(require.resolve("playwright", { paths: ["/usr/lib/node_modules", "/usr/local/lib/node_modules"] }))); }
// head-to-hip share of frame height each kind should reach (a CU crops below the shoulders, so its share passes 1)
// derived from frameShot's own design spans on a seated 1.6x figure (CU ~0.89, MCU ~0.77, MS ~0.56, TWO ~0.49) with tolerance
export const FLOOR = { CU: 0.75, MCU: 0.62, MS: 0.45, TWO: 0.38, WS: 0.3 };
export function verdict(kind, share) { const f = FLOOR[kind]; if (f === undefined) return "unknown kind"; return share >= f ? "ok" : `renders wider than ${kind} (${share} < ${f})`; }
async function main(ws) {
  // only the shots of the latest take (film/ keeps pages from every earlier build)
  const wsj = JSON.parse(readFileSync(path.join(ws, "workspace.json"), "utf8")); const take = (wsj.takes || []).slice(-1)[0];
  if (!take) { console.error("no take yet: run ep_build.py first"); process.exit(2); }
  const film = path.join(ws, "film"); const pages = take.shots.map(s => `shot_${s.render_key}.html`);
  const browser = await chromium.launch(); let bad = 0;
  for (const f of pages) {
    const key = f.slice(5, -5); const meta = readFileSync(path.join(film, `shot_${key}.js`), "utf8"); const m = /window\.SHOT=(\{.*?\});window\.ASSETS/s.exec(meta); if (!m) continue;
    const shot = JSON.parse(m[1]); const page = await browser.newPage();
    await page.goto(pathToFileURL(path.join(film, f)).href); await page.waitForFunction(() => typeof window.seek === "function");
    await page.evaluate(async t => { window.__shotinfo = null; await window.seek(t); }, shot.dur / 2);
    const info = await page.evaluate(() => window.__shotinfo); await page.close();
    if (!info) { console.log(`${shot.id.padEnd(6)} (no frameShot: not checked)`); continue; }
    const v = verdict(info.kind, info.share); if (v !== "ok") bad++;
    console.log(`${shot.id.padEnd(6)} ${info.kind.padEnd(4)} subject ${String(info.share).padEnd(6)} ${v}${shot.framing ? `   [labelled: ${shot.framing}]` : ""}`);
  }
  await browser.close(); process.exitCode = bad ? 1 : 0;
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) { if (!process.argv[2]) { console.error("usage: shot_scale.mjs <workspace>"); process.exit(2); } await main(path.resolve(process.argv[2])); }
