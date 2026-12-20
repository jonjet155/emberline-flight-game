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
  // Sea fills everything below the horizon; terrain paints over it. The
  // gradient runs pale at the horizon to deep water under the aircraft.
  var sg = ctx.createLinearGradient(0, horizon, 0, h);
  sg.addColorStop(0, palette.seaHi);
  sg.addColorStop(0.14, EL.shade(palette.sea, 1.14));
  sg.addColorStop(0.45, palette.sea);
  sg.addColorStop(1, EL.shade(palette.sea, 0.68));
  ctx.fillStyle = sg; ctx.fillRect(0, Math.max(0, horizon), w, h);
  // Shimmer bands drifting on the swell (terrain covers them over land).
  var shimmer = timeOfDay === 'night' ? 0.35 : 1;
  ctx.lineCap = 'round';
  for (var b = 0; b < 52; b++) {
    var bf = Math.pow(EL.hash2(b, 71), 1.5);
    var by = horizon + 6 + bf * (h - horizon - 14);
    if (by < 0 || by > h) continue;
    var bx = EL.hash2(b, 83) * w;
    var blen = (26 + EL.hash2(b, 97) * 110) * (0.35 + bf);
    var tw = 0.5 + 0.5 * Math.sin(t * 2.2 + b * 2.39);
    ctx.strokeStyle = 'rgba(225,246,255,' + ((0.05 + 0.13 * tw * bf) * shimmer) + ')';
    ctx.lineWidth = 1.4 + bf * 2.2;
    ctx.beginPath(); ctx.moveTo(bx - blen / 2, by); ctx.lineTo(bx + blen / 2, by); ctx.stroke();
  }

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
  // Layered island ridges on the horizon at dawn/dusk: two silhouette
  // ranges parallaxing with heading, so the window never reads as empty.
  if (timeOfDay === 'dusk' || timeOfDay === 'dawn') {
    [[0.16, 'rgba(84,62,88,0.55)', 46, 1.7], [0.30, 'rgba(52,58,66,0.75)', 30, 2.9]].forEach(function (ridge) {
      ctx.fillStyle = ridge[1];
      ctx.beginPath(); ctx.moveTo(0, horizon + 4);
      for (var rx = 0; rx <= w; rx += 32) {
        var ph = rx / w * ridge[3] * Math.PI + cam.heading * 2.2 + ridge[0] * 9;
        var peak = Math.pow(Math.abs(Math.sin(ph)), 1.6) * ridge[2] +
                   Math.sin(ph * 3.1) * ridge[2] * 0.22;
        ctx.lineTo(rx, horizon + 4 - Math.max(0, peak));
      }
      ctx.lineTo(w, horizon + 4); ctx.closePath(); ctx.fill();
    });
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
    var alpha = (timeOfDay === 'night' ? 0.12 : 0.16) + 0.38 * twinkle * twinkle;
    ctx.strokeStyle = timeOfDay === 'night'
      ? 'rgba(160,200,235,' + alpha + ')' : 'rgba(255,255,255,' + alpha + ')';
    ctx.lineWidth = Math.max(1.4, 1500 / q.depth);
    var len = Math.max(3, 1500 / q.depth * (0.65 + 0.55 * twinkle));
    ctx.beginPath(); ctx.moveTo(q.x - len, q.y); ctx.lineTo(q.x + len, q.y); ctx.stroke();
  }
};

// Two weather phases of the same front, keyed to the story clock: rain bands
// and gust streaks while it is still offshore, then the ash wall itself —
// a dark front filling one side of the sky with drifting ash — at landfall.
EL.drawFrontWall = function (ctx, w, h, story, t) {
  var phase = EL.frontPhase(story);
  if (phase.ash <= 0) return;
  var wallX = w * (1.04 - phase.ash * 0.27);
  var g = ctx.createLinearGradient(wallX - 260, 0, w, 0);
  g.addColorStop(0, 'rgba(52,48,52,0)');
  g.addColorStop(0.55, 'rgba(52,48,52,' + (0.38 * phase.ash) + ')');
  g.addColorStop(1, 'rgba(38,34,40,' + (0.82 * phase.ash) + ')');
  ctx.fillStyle = g; ctx.fillRect(wallX - 260, 0, w - wallX + 260, h);
  // Billowing ash heads along the front edge.
  for (var i = 0; i < 12; i++) {
    var bx = wallX + EL.hash2(i, 41) * 190 - 30;
    var by = EL.hash2(i, 43) * h * 0.62;
    var br = 46 + EL.hash2(i, 47) * 95;
    ctx.fillStyle = 'rgba(58,52,58,' + (0.26 + EL.hash2(i, 53) * 0.24) * phase.ash + ')';
    ctx.beginPath(); ctx.ellipse(bx, by, br, br * 0.62, 0, 0, 7); ctx.fill();
  }
  // Ember flecks in the ash.
  ctx.fillStyle = 'rgba(255,140,60,0.85)';
  for (var e = 0; e < 26; e++) {
    var ex = wallX + ((EL.hash2(e, 61) * 420 + t * 55) % 460);
    var ey = (EL.hash2(e, 67) * h + Math.sin(t * 2 + e) * 14 + h) % h;
    ctx.fillRect(ex, ey, 3, 3);
  }
};
EL.drawRain = function (ctx, w, h, story, t) {
  var phase = EL.frontPhase(story);
  if (phase.rain <= 0.05) return;
  ctx.strokeStyle = 'rgba(200,228,248,' + (0.42 * phase.rain) + ')';
  ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  var slant = 9 + phase.gust * 1.6;
  for (var i = 0; i < 130; i++) {
    var rx = (EL.hash2(i, 71) * (w + 160) + t * (140 + phase.gust * 26)) % (w + 160) - 80;
    var ry = (EL.hash2(i, 73) * h + t * 620) % h;
    ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - slant, ry + 24); ctx.stroke();
  }
};
