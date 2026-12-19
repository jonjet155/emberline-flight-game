// Sky, sun/moon, stars, clouds and sea sparkle for each time of day.
'use strict';
window.EL = window.EL || {};

EL.PALETTES = {
  day:   { top: '#2e6fb7', mid: '#7db8dd', low: '#cfe8ef', sun: '#fff3c4', sea: '#1d6f8e', seaHi: '#3fa3c4', fog: 'rgba(190,220,235,', amb: 1 },
  dawn:  { top: '#3c4a7d', mid: '#c97e6a', low: '#f2c48d', sun: '#ffd9a0', sea: '#2a5d7d', seaHi: '#7fa8bd', fog: 'rgba(235,195,170,', amb: 0.92 },
  dusk:  { top: '#35406e', mid: '#b85c4e', low: '#f0a35e', sun: '#ffb347', sea: '#274b6b', seaHi: '#6d93a8', fog: 'rgba(230,175,140,', amb: 0.9 },
  // Night is twilight on the Ashen Coast: indigo overhead melting into a
  // warm afterglow band on the horizon, copper light on the sea, and
  // terrain lit well enough to read its shading (afterglow flag).
  night: { top: '#0d1738', mid: '#2e3460', low: '#c96a4a', sun: '#f5e9d0', sea: '#122c44', seaHi: '#8a5a48', fog: 'rgba(198,124,92,', amb: 0.68, afterglow: true },
  storm: { top: '#39434e', mid: '#5d6a72', low: '#93a0a2', sun: '#cfd4cd', sea: '#33565e', seaHi: '#5f858a', fog: 'rgba(140,155,155,', amb: 0.78 },
};

EL.drawSky = function (ctx, cam, palette, timeOfDay, t) {
  var w = cam.w, h = cam.h;
  var horizon = h / 2 + Math.tan(cam.pitch) * cam.focal;
  var g = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  if (palette.afterglow) {
    // Keep the upper sky deep so HUD text stays readable; the warmth is a
    // band hugging the horizon, not a wash over the whole frame.
    g.addColorStop(0, palette.top); g.addColorStop(0.52, palette.mid);
    g.addColorStop(0.84, '#7a4750'); g.addColorStop(1, palette.low);
  } else {
    g.addColorStop(0, palette.top); g.addColorStop(0.62, palette.mid); g.addColorStop(1, palette.low);
  }
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Sea fills everything below the horizon; terrain paints over it. The
  // gradient runs pale at the horizon to deep water under the aircraft.
  var sg = ctx.createLinearGradient(0, horizon, 0, h);
  sg.addColorStop(0, palette.seaHi);
  sg.addColorStop(0.14, EL.shade(palette.sea, 1.14));
  sg.addColorStop(0.45, palette.sea);
  sg.addColorStop(1, EL.shade(palette.sea, 0.68));
  ctx.fillStyle = sg; ctx.fillRect(0, Math.max(0, horizon), w, h);
  if (palette.afterglow) {
    // The set sun still burns west of north: a broad warm glow centred on
    // the horizon, spilling a copper reflection column down the sea.
    var glowX = w * 0.30;
    ctx.save();
    ctx.translate(glowX, horizon); ctx.scale(1, 0.42);
    var ag = ctx.createRadialGradient(0, 0, 10, 0, 0, w * 0.46);
    ag.addColorStop(0, 'rgba(255,166,88,0.46)');
    ag.addColorStop(0.45, 'rgba(232,110,70,0.22)');
    ag.addColorStop(1, 'rgba(200,80,60,0)');
    ctx.fillStyle = ag; ctx.beginPath(); ctx.arc(0, 0, w * 0.46, 0, 7); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.translate(glowX, horizon + (h - horizon) * 0.34); ctx.scale(0.34, 1);
    var refl = ctx.createRadialGradient(0, 0, 6, 0, 0, (h - horizon) * 0.62);
    refl.addColorStop(0, 'rgba(255,178,110,0.34)');
    refl.addColorStop(1, 'rgba(255,140,80,0)');
    ctx.fillStyle = refl; ctx.beginPath(); ctx.arc(0, 0, (h - horizon) * 0.62, 0, 7); ctx.fill();
    ctx.restore();
    // Layered stratus: dark mauve banks with fire-lit undersides, stacked
    // toward the horizon so the sky itself has depth planes.
    for (var band = 0; band < 9; band++) {
      var bf2 = band / 8;
      var by2 = horizon * (0.42 + bf2 * 0.53);
      var bx2 = w * (0.06 + EL.hash2(band, 41) * 0.80);
      var bw2 = w * (0.16 + EL.hash2(band, 43) * 0.24) * (0.7 + bf2 * 0.6);
      var bh2 = 4.5 + bf2 * 9;
      ctx.fillStyle = 'rgba(255,150,90,' + (0.14 + bf2 * 0.22) + ')';
      ctx.beginPath(); ctx.ellipse(bx2, by2 + bh2 * 0.55, bw2 / 2, bh2 * 0.42, 0, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(40,36,66,' + (0.38 + bf2 * 0.24) + ')';
      ctx.beginPath(); ctx.ellipse(bx2, by2, bw2 / 2, bh2 * 0.62, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx2 - bw2 * 0.28, by2 + bh2 * 0.30, bw2 * 0.30, bh2 * 0.45, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(bx2 + bw2 * 0.30, by2 + bh2 * 0.24, bw2 * 0.32, bh2 * 0.48, 0, 0, 7); ctx.fill();
    }
  }
  // Shimmer bands drifting on the swell (terrain covers them over land).
  var shimmer = timeOfDay === 'night' ? 0.9 : 1;
  ctx.lineCap = 'round';
  for (var b = 0; b < 52; b++) {
    var bf = Math.pow(EL.hash2(b, 71), 1.5);
    var by = horizon + 6 + bf * (h - horizon - 14);
    if (by < 0 || by > h) continue;
    var bx = EL.hash2(b, 83) * w;
    var blen = (26 + EL.hash2(b, 97) * 110) * (0.35 + bf);
    var tw = 0.5 + 0.5 * Math.sin(t * 2.2 + b * 2.39);
    ctx.strokeStyle = palette.afterglow
      ? 'rgba(255,196,140,' + ((0.05 + 0.16 * tw * bf) * shimmer) + ')'
      : 'rgba(225,246,255,' + ((0.05 + 0.13 * tw * bf) * shimmer) + ')';
    ctx.lineWidth = 1.4 + bf * 2.2;
    ctx.beginPath(); ctx.moveTo(bx - blen / 2, by); ctx.lineTo(bx + blen / 2, by); ctx.stroke();
  }

  if (timeOfDay === 'night') {
    // Stars only where the afterglow has faded: the top half of the sky.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var i = 0; i < 130; i++) {
      var sx = EL.hash2(i, 7) * w, sy = Math.pow(EL.hash2(i, 13), 1.6) * horizon * 0.62;
      ctx.globalAlpha = (0.35 + EL.hash2(i, 21) * 0.65) * (1 - sy / (horizon * 0.75));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    // Crescent moon high over the strip, clear of the compass tape.
    var moonRel = EL.wrapAngle(0.46 - cam.heading);
    if (Math.abs(moonRel) < 1.1) {
      var mx = w / 2 + Math.tan(moonRel) * cam.focal;
      var my = horizon * 0.17 + Math.tan(cam.pitch) * cam.focal * 0.4;
      var mg = ctx.createRadialGradient(mx, my, 4, mx, my, 74);
      mg.addColorStop(0, 'rgba(245,233,208,0.5)'); mg.addColorStop(1, 'rgba(245,233,208,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 74, 0, 7); ctx.fill();
      ctx.fillStyle = '#f5e9d0'; ctx.beginPath(); ctx.arc(mx, my, 19, 0, 7); ctx.fill();
      ctx.fillStyle = palette.top; ctx.beginPath(); ctx.arc(mx + 10, my - 5, 16, 0, 7); ctx.fill();
    }
  }
  // Sun (or moon) placed by heading so it sweeps as the plane turns.
  var sunHeading = timeOfDay === 'dawn' ? 1.35 : timeOfDay === 'dusk' ? -1.5 : 0.7;
  var rel = EL.wrapAngle(sunHeading - cam.heading);
  if (timeOfDay !== 'night' && Math.abs(rel) < 1.25) {
    var sunX = w / 2 + Math.tan(rel) * cam.focal;
    var sunY = horizon - h * (timeOfDay === 'day' ? 0.34 : 0.13) + Math.tan(cam.pitch) * cam.focal * 0.4;
    var glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 150);
    glow.addColorStop(0, palette.sun); glow.addColorStop(0.18, palette.sun + 'cc'); glow.addColorStop(1, 'rgba(255,240,200,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(sunX, sunY, 150, 0, 7); ctx.fill();
    ctx.fillStyle = palette.sun; ctx.beginPath(); ctx.arc(sunX, sunY, timeOfDay === 'night' ? 21 : 27, 0, 7); ctx.fill();
    if (timeOfDay === 'night') { ctx.fillStyle = palette.mid; ctx.beginPath(); ctx.arc(sunX + 11, sunY - 6, 18, 0, 7); ctx.fill(); }
  }
  // Drifting cloud banks, projected so they parallax with the flight.
  for (var c = 0; c < 26; c++) {
    var cx = (EL.hash2(c, 31) - 0.5) * 9000 + Math.sin(t * 0.01 + c) * 60;
    var cz = (EL.hash2(c, 47) - 0.5) * 9000;
    var cy = 780 + EL.hash2(c, 59) * 420;
    var p = cam.project(cx, cy, cz);
    if (!p || p.depth < 1100) continue;
    var s = Math.min(240, 20000 / p.depth * 10);
    ctx.fillStyle = timeOfDay === 'night' ? 'rgba(30,42,70,0.75)' : timeOfDay === 'storm' ? 'rgba(70,80,88,0.8)' : 'rgba(255,255,255,0.82)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, s, s * 0.3, 0, 0, 7);
    ctx.ellipse(p.x - s * 0.45, p.y + s * 0.08, s * 0.6, s * 0.22, 0, 0, 7);
    ctx.ellipse(p.x + s * 0.5, p.y + s * 0.06, s * 0.65, s * 0.24, 0, 0, 7);
    ctx.fill();
  }
  // Sea sparkle: short bright strokes on a deterministic lattice, each
  // twinkling on its own phase so the surface glitters instead of sitting flat.
  var step = 240;
  var gx0 = Math.floor((cam.x - 3000) / step), gz0 = Math.floor((cam.z - 3000) / step);
  for (var ix = gx0; ix < gx0 + 26; ix++) for (var iz = gz0; iz < gz0 + 26; iz++) {
    if (EL.hash2(ix * 5, iz * 3) < 0.38) continue;
    var wx = ix * step + EL.hash2(ix, iz) * 130, wz = iz * step + EL.hash2(iz, ix) * 130;
    if (EL.groundHeight(wx, wz) > 1) continue;
    var q = cam.project(wx, 0.5, wz);
    if (!q || q.depth > 3000 || q.x < -40 || q.x > w + 40 || q.y < horizon || q.y > h + 10) continue;
    var twinkle = 0.5 + 0.5 * Math.sin(t * 3.1 + ix * 12.9 + iz * 7.7);
    var alpha = timeOfDay === 'night'
      ? 0.20 + 0.42 * twinkle * twinkle
      : 0.16 + 0.38 * twinkle * twinkle;
    ctx.strokeStyle = timeOfDay === 'night'
      ? 'rgba(255,205,155,' + alpha + ')' : 'rgba(255,255,255,' + alpha + ')';
    ctx.lineWidth = Math.max(1.4, 1500 / q.depth);
    var len = Math.max(3, 1500 / q.depth * (0.65 + 0.55 * twinkle));
    ctx.beginPath(); ctx.moveTo(q.x - len, q.y); ctx.lineTo(q.x + len, q.y); ctx.stroke();
  }
};
