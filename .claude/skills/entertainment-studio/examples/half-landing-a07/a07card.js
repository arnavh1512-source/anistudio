// end card: black, the series name (Entertainment IP carries its own brand, never the Think! logo)
S.a07card = (u, t) => { x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#16140f'; x.fillRect(0, 0, W, H); const k = smooth(t / .5);
  x.globalAlpha = k; x.fillStyle = '#f3e7cf'; x.font = '700 120px Inst, sans-serif'; x.textAlign = 'center'; x.fillText('HALF', W / 2, H / 2 - 20); x.fillText('LANDING', W / 2, H / 2 + 110);
  x.fillStyle = '#c77d1a'; x.font = '700 38px Inst, sans-serif'; x.fillText('A07 · TOP SHELF', W / 2, H / 2 + 200); x.globalAlpha = 1 };
