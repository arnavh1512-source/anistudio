// end card: black, the series name (Entertainment IP carries its own brand, never the Think! logo)
// r6 (owner: the long still moment): a slow creep-in, so the end-card hold is never a frozen frame
S.a07cardr10 = (u, t) => { const cr = 1 + .035 * smooth(t / 3.4); x.setTransform(cr, 0, 0, cr, W / 2 * (1 - cr), H / 2 * (1 - cr)); x.fillStyle = '#16140f'; x.fillRect(-W, -H, 3 * W, 3 * H); const k = smooth(t / .5);
  x.globalAlpha = k; x.fillStyle = '#f3e7cf'; x.font = '700 120px Inst, sans-serif'; x.textAlign = 'center'; x.fillText('HALF', W / 2, H / 2 - 20); x.fillText('LANDING', W / 2, H / 2 + 110);
  x.fillStyle = '#c77d1a'; x.font = '700 38px Inst, sans-serif'; x.fillText('A07 · BASS DROP', W / 2, H / 2 + 200); x.globalAlpha = 1 };
