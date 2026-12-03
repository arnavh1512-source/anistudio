#!/usr/bin/env node
// Frame-fill check: does each shot render at the size it claims? (lesson: learn/dialogue-grammar-02..04, where "close-ups"
// rendered as full-body wides and I reported the code change instead of measuring the frame.)
//   node shot_scale.mjs <workspace> [<take-id>]   (after ep_build.py; reads film/shot_*.html)
// For every shot whose scene calls frameShot(), it seeks to mid-shot and reads the share of frame height that the subject's
// head-to-hip span covers. Below the floor for its kind = the shot looks wider than its label. Exit code 1 if any shot fails.
import { readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { loadChromium } from "../../motion/scripts/render.mjs";
// head-to-hip share of frame height each kind should reach (a CU crops below the shoulders, so its share passes 1)
// derived from frameShot's own design spans on a seated 1.6x figure (CU ~0.89, MCU ~0.77, MS ~0.56, TWO ~0.49) with tolerance
export const FLOOR = { CU: 0.75, MCU: 0.62, MS: 0.45, TWO: 0.38, WS: 0.3 };
export function verdict(kind, share) { const f = FLOOR[kind]; if (f === undefined) return "unknown kind"; return share >= f ? "ok" : `renders wider than ${kind} (${share} < ${f})`; }
async function main(ws, takeId) {
  const manifest = JSON.parse(readFileSync(path.join(ws, "workspace.json"), "utf8"));
  const takes = manifest.takes || [];
  const id = takeId || manifest.selected?.take || takes[0]?.id;
  const take = takes.find(t => t.id === id);
  if (!take) throw new Error(id ? `unknown take: ${id}` : "no take yet: run ep_build.py first");
  const executablePath = process.env.MOTION_CHROMIUM;
  const browser = await loadChromium().launch(executablePath ? { executablePath } : {});
  let bad = 0;
  try {
    const page = await browser.newPage();
    for (const shot of take.shots) {
      const errors = [];
      const onError = error => errors.push(error.message);
      page.on("pageerror", onError);
      await page.goto(pathToFileURL(path.join(ws, "film", `shot_${shot.render_key}.html`)).href);
      const viewport = await page.evaluate(() => {
        const { width, height } = window.MOTION;
        return { width, height };
      });
      await page.setViewportSize(viewport);
      const info = await page.evaluate(async t => {
        await document.fonts.ready;
        window.__shotinfo = null;
        await window.seek(t);
        return window.__shotinfo;
      }, shot.dur / 2);
      page.off("pageerror", onError);
      if (errors.length) throw new Error(`${shot.id}: ${errors.join("; ")}`);
      if (!info) {
        console.log(`${shot.id} (no frameShot: not checked)`);
        continue;
      }
      const result = verdict(info.kind, info.share);
      if (result !== "ok") bad++;
      console.log(`${shot.id} ${info.kind} subject ${info.share}: ${result}`);
    }
  } finally {
    await browser.close();
  }
  process.exitCode = bad ? 1 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(path.resolve(process.argv[2] || "."), process.argv[3]).catch(error => {
    console.error(error.message);
    process.exitCode = 2;
  });
}
