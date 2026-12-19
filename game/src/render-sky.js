// Sky, sun/moon, stars, clouds and sea sparkle for each time of day.
'use strict';
window.EL = window.EL || {};

EL.PALETTES = {
  day:   { top: '#2e6fb7', mid: '#7db8dd', low: '#cfe8ef', sun: '#fff3c4', sea: '#1d6f8e', seaHi: '#3fa3c4', fog: 'rgba(190,220,235,', amb: 1 },
  dawn:  { top: '#3c4a7d', mid: '#c97e6a', low: '#f2c48d', sun: '#ffd9a0', sea: '#2a5d7d', seaHi: '#7fa8bd', fog: 'rgba(235,195,170,', amb: 0.92 },
  dusk:  { top: '#35406e', mid: '#b85c4e', low: '#f0a35e', sun: '#ffb347', sea: '#274b6b', seaHi: '#6d93a8', fog: 'rgba(230,175,140,', amb: 0.9 },
  night: { top: '#060b1e', mid: '#101c3a', low: '#1d2c4e', sun: '#e8ecf5', sea: '#0a2036', seaHi: '#1d4258', fog: 'rgba(16,28,58,', amb: 0.55 },
  storm: { top: '#39434e', mid: '#5d6a72', low: '#93a0a2', sun: '#cfd4cd', sea: '#33565e', seaHi: '#5f858a', fog: 'rgba(140,155,155,', amb: 0.78 },
};

EL.drawSky = function (ctx, cam, palette, timeOfDay, t) {
  var w = cam.w, h = cam.h;
  var horizon = h / 2 + Math.tan(cam.pitch) * cam.focal;
  var g = ctx.createLinearGradient(0, 0, 0, Math.max(horizon, 1));
  g.addColorStop(0, palette.top); g.addColorStop(0.62, palette.mid); g.addColorStop(1, palette.low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // Sea fills everything below the horizon; terrain paints over it.
  var sg = ctx.createLinearGradient(0, horizon, 0, h);
  sg.addColorStop(0, palette.seaHi); sg.addColorStop(0.25, palette.sea); sg.addColorStop(1, palette.sea);
  ctx.fillStyle = sg; ctx.fillRect(0, Math.max(0, horizon), w, h);

  if (timeOfDay === 'night') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (var i = 0; i < 130; i++) {
      var sx = EL.hash2(i, 7) * w, sy = EL.hash2(i, 13) * horizon * 0.92;
      ctx.globalAlpha = 0.35 + EL.hash2(i, 21) * 0.65;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }
  // Sun (or moon) placed by heading so it sweeps as the plane turns.
  var sunHeading = timeOfDay === 'night' ? 2.4 : (timeOfDay === 'dawn' ? 1.35 : timeOfDay === 'dusk' ? -1.5 : 0.7);
  var rel = EL.wrapAngle(sunHeading - cam.heading);
  if (Math.abs(rel) < 1.25) {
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
  // Sea sparkle: short bright strokes on a deterministic lattice.
  ctx.strokeStyle = timeOfDay === 'night' ? 'rgba(140,180,220,0.35)' : 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  var step = 260;
  var gx0 = Math.floor((cam.x - 2600) / step), gz0 = Math.floor((cam.z - 2600) / step);
  ctx.beginPath();
  for (var ix = gx0; ix < gx0 + 21; ix++) for (var iz = gz0; iz < gz0 + 21; iz++) {
    var wx = ix * step + EL.hash2(ix, iz) * 150, wz = iz * step + EL.hash2(iz, ix) * 150;
    if (EL.groundHeight(wx, wz) > 1) continue;
    var q = cam.project(wx, 0.5, wz);
    if (!q || q.depth > 2600) continue;
    var len = Math.max(3, 900 / q.depth * (0.7 + 0.3 * Math.sin(t * 2 + ix * 3 + iz)));
    ctx.moveTo(q.x - len, q.y); ctx.lineTo(q.x + len, q.y);
  }
  ctx.stroke();
};
