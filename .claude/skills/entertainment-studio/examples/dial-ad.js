// Original Mica Field lamp proof. Assets enter through the studio's shot version pins.
S.dialAd = function(p, t, dur, args) {
  const brand = window.ASSETS[args.identity];
  const lamp = window.ASSETS[args.product];
  const ease = n => { const k = Math.min(1, Math.max(0, n)); return k * k * (3 - 2 * k); };
  const phase = args.beat;
  const turn = ease((t - 1.45) / 2.9);
  const light = phase === 'need' ? .05 : phase === 'reveal' ? .12 + .12 * ease(t / 2) : phase === 'demonstration' ? .24 + .76 * turn : 1;
  const unit = W / 1080;
  x.save();
  x.scale(unit, unit);
  const h = H / unit, floor = h * .655;
  const wall = x.createLinearGradient(0, 0, 760, floor);
  wall.addColorStop(0, brand.wall); wall.addColorStop(1, '#34433f');
  x.fillStyle = wall; x.fillRect(0, 0, 1080, h);
  x.fillStyle = '#1d2c28'; x.fillRect(0, floor, 1080, h - floor);
  x.fillStyle = '#47544c'; x.fillRect(0, floor, 1080, 2);
  function halo(px, py, width, height, opacity) {
    x.save(); x.translate(px, py); x.scale(width, height);
    const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(255,218,151,${opacity})`); g.addColorStop(1, 'rgba(255,218,151,0)');
    x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore();
  }
  function stroke(points, width, color) {
    x.strokeStyle = color; x.lineWidth = width; x.lineJoin = 'round'; x.lineCap = 'round';
    x.beginPath(); x.moveTo(...points[0]); for (const pt of points.slice(1)) x.lineTo(...pt); x.stroke();
  }
  halo(515, floor + 33, 509, 188, light * .79);
  const pageSlide = phase === 'need' ? 160 * (1 - ease(t / 3)) : 0;
  x.save(); x.translate(219 + pageSlide, floor + 28); x.transform(1, .09, -.29, .62, 0, 0);
  x.shadowColor = '#0c1512'; x.shadowBlur = 24; x.shadowOffsetY = 14;
  x.fillStyle = light > .4 ? '#e1c794' : '#5d6357'; x.fillRect(-45, -20, 450, 188);
  x.shadowBlur = 0; x.shadowOffsetY = 0;
  x.fillStyle = light > .4 ? '#f7dfb5' : '#737b70'; x.fillRect(-37, -27, 432, 179);
  for (let row = 0; row < 6; row++) stroke([[-11, row * 22], [352 - (row % 3) * 43, row * 22]], 1.6, '#746a59');
  if (phase === 'payoff' && t > .65 && t < 3.0) {
    const turnPage = ease((t - .65) / 2.35);
    const tip = 391 - 408 * turnPage, lift = 92 * Math.sin(Math.PI * turnPage);
    x.fillStyle = '#d5b481'; x.beginPath(); x.moveTo(-32, 152); x.lineTo(tip + 15, 145 - lift); x.lineTo(tip + 8, -10 - lift); x.lineTo(-32, -22); x.closePath(); x.fill();
    x.fillStyle = '#f7e3ba'; x.beginPath(); x.moveTo(-33, 145); x.bezierCurveTo(92, 146, tip + 10, 158 - lift, tip, 145 - lift); x.lineTo(tip, -17 - lift); x.lineTo(-33, -23); x.closePath(); x.fill();
  }
  x.restore();
  if (phase !== 'need') {
    const close = phase === 'demonstration';
    const px = close ? 610 : 708, py = floor + 34;
    const zoom = close ? 1.37 : .93 + .07 * ease(p);
    x.save(); x.translate(px, py); x.scale(zoom, zoom);
    const shade = lamp.shadeWidth;
    halo(-15, -350, 335, 247, light * .21);
    x.fillStyle = '#121d19'; x.beginPath(); x.ellipse(15, 26, 180, 27, 0, 0, Math.PI * 2); x.fill();
    const body = x.createLinearGradient(-110, 0, 125, -70);
    body.addColorStop(0, '#232d28'); body.addColorStop(.52, lamp.body); body.addColorStop(1, lamp.highlight);
    stroke([[26, -23], [92, -299], [-4, -385]], 25, '#222e28');
    stroke([[28, -30], [92, -301], [-4, -387]], 12, lamp.highlight);
    x.fillStyle = body; x.beginPath(); x.ellipse(0, 0, 147, 38, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = lamp.body; x.beginPath(); x.ellipse(0, -14, 143, 32, 0, 0, Math.PI * 2); x.fill();
    x.fillStyle = body; x.beginPath(); x.roundRect(-shade / 2 - 24, -411, shade, 53, 18); x.fill();
    x.fillStyle = light > .4 ? brand.accent : '#8f927d'; x.beginPath(); x.ellipse(-24, -361, shade / 2 - 11, 8, 0, 0, Math.PI * 2); x.fill();
    x.translate(-63, -17);
    x.fillStyle = '#212b25'; x.beginPath(); x.arc(0, 0, 30, 0, Math.PI * 2); x.fill();
    x.fillStyle = lamp.highlight; x.beginPath(); x.arc(0, -4, 23, 0, Math.PI * 2); x.fill();
    const angle = -2.38 + 4.35 * light;
    stroke([[Math.cos(angle)*8, -4+Math.sin(angle)*8], [Math.cos(angle)*17, -4+Math.sin(angle)*17]], 3, '#f8e4ae');
    if (close) {
      x.strokeStyle = brand.accent; x.lineWidth = 2; x.globalAlpha = .45 + .4 * ease(p);
      x.beginPath(); x.arc(0, -4, 43, 2.76, 6.49); x.stroke();
      x.globalAlpha = 1;
      const grip = ease((t - .35) / 1.1) * (1 - ease((t - 4.4) / .9));
      if (grip > 0) {
        x.save(); x.translate(138 * (1 - grip), 55 * (1 - grip));
        x.rotate(-.08 + .52 * turn);
        stroke([[286, 110], [93, 34], [36, 18], [13, 8]], 32, '#815e46');
        stroke([[63, 34], [39, -14], [13, -23]], 16, '#b48763');
        stroke([[69, 43], [35, 36], [12, 18]], 21, '#a47658');
        x.restore();
      }
    }
    x.restore();
  }
  x.fillStyle = brand.ink;
  x.font = '700 33px Inst, sans-serif'; x.fillText(brand.name, 101, h * .142);
  x.font = '700 69px Inst, sans-serif';
  args.headline.forEach((line, i) => x.fillText(line, 101, h * .23 + i * 79));
  x.fillStyle = brand.accent; x.font = '500 36px Inst, sans-serif';
  x.fillText(args.subline, 101, h * .335);
  x.restore();
};
