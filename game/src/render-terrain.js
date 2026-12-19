// Heightfield terrain painted far-to-near (painter's algorithm), plus the
// runway, trees, volcano smoke, mission rings and objective markers.
'use strict';
window.EL = window.EL || {};

function shade(hex, f) {
  var n = parseInt(hex.slice(1), 16);
  var r = Math.min(255, ((n >> 16) & 255) * f), g = Math.min(255, ((n >> 8) & 255) * f), b = Math.min(255, (n & 255) * f);
  return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
}
EL.shade = shade;

// Continuous height ramp: colour blends between stops instead of jumping
// at thresholds, so slopes read as shaded ground, not a checkerboard.
function hexRgb(hex) {
  var n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rampColour(stops, h) {
  if (h <= stops[0][0]) return stops[0][1];
  for (var i = 1; i < stops.length; i++) {
    if (h <= stops[i][0]) {
      var a = stops[i - 1][1], b = stops[i][1];
      var f = (h - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]);
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
    }
  }
  return stops[stops.length - 1][1];
}
var RAMPS = {
  green:   [[0, '#dfc99b'], [4, '#c2ba88'], [12, '#8fb464'], [30, '#74a857'], [75, '#5c8a4b'], [135, '#4c7a3f'], [195, '#5d7a4a'], [265, '#7d8478'], [350, '#8d9299']],
  glacier: [[0, '#b9d2e2'], [28, '#d7e8f2'], [75, '#eef4f8'], [160, '#ffffff']],
  volcano: [[0, '#8a7358'], [85, '#77604c'], [185, '#63503f'], [330, '#4a3a36'], [540, '#3c2f2c']],
  canyon:  [[0, '#c99a68'], [65, '#c08a58'], [175, '#a9714b'], [310, '#8d5a3c']],
};

// Precompute stop colours as rgb triples once; parsing hex per quad per
// frame is the kind of cost that quietly halves the frame rate.
Object.keys(RAMPS).forEach(function (k) {
  RAMPS[k] = RAMPS[k].map(function (s) { return [s[0], hexRgb(s[1])]; });
});

// Biome colour from height, slope direction and which island the quad is on.
// gx/gz are the height gradients: west/north-facing slopes catch the sun,
// east/south-facing slopes fall into shade (a simple hillshade).
function groundColour(x, z, h, gx, gz, amb, afterglow) {
  var ramp = RAMPS.green;
  var dgx = x + 2400, dgz = z + 4300, dvx = x - 1500, dvz = z - 3300, dcx = x + 900, dcz = z - 2900;
  if (dgx * dgx + dgz * dgz < 1080 * 1080) ramp = RAMPS.glacier;
  else if (dvx * dvx + dvz * dvz < 1250 * 1250) ramp = RAMPS.volcano;
  else if (dcx * dcx + dcz * dcz < 980 * 980) ramp = RAMPS.canyon;
  var c = rampColour(ramp, h);
  var hill = EL.clamp(0.94 + gx * 0.42 + gz * 0.24, 0.74, 1.10);
  var f = amb * hill * (0.99 + EL.smoothNoise(x / 260, z / 260) * 0.02);
  if (afterglow) {
    // Twilight patchwork: field-scale tone changes and a warm cast, so the
    // home island reads as worked ground in raking light, not a flat sheet.
    f *= 0.66 + EL.smoothNoise(x / 95, z / 95) * 0.40;
    f *= 0.94 + EL.smoothNoise(x / 34, z / 34) * 0.12;
    return 'rgb(' + Math.min(255, c[0] * f * 1.20 | 0) + ',' + Math.min(255, c[1] * f * 0.94 | 0) + ',' + Math.min(255, c[2] * f * 0.70 | 0) + ')';
  }
  return 'rgb(' + Math.min(255, c[0] * f | 0) + ',' + Math.min(255, c[1] * f | 0) + ',' + Math.min(255, c[2] * f | 0) + ')';
}
function hexAlpha(hex, a) {
  var c = hexRgb(hex);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
}

EL.drawTerrain = function (ctx, cam, palette, t) {
  drawTerrainPass(ctx, cam, palette, 260, 5600, 2350); // far coast + volcano silhouette
  drawTerrainPass(ctx, cam, palette, 78, 2500, 0);     // near detail
  // Ridge silhouettes ride over the far edge of the near pass: their bases
  // sit in the horizon band, so they layer the coast without covering the
  // foreground ground.
  if (palette.afterglow) drawDistantIsles(ctx, cam);
  drawTrees(ctx, cam, palette);
  drawRunway(ctx, cam, palette, t);
  drawVolcanoSmoke(ctx, cam, t);
  if (palette.afterglow) drawCoastLights(ctx, cam, t);
};

// Twilight depth planes: the far islands as layered ridge silhouettes
// against the afterglow, paler and mauver with distance. Drawn from the
// real island positions and heights, under the near terrain pass.
function drawDistantIsles(ctx, cam) {
  var right = { x: Math.cos(cam.heading), z: Math.sin(cam.heading) };
  var isles = EL.ISLANDS.map(function (isle, i) {
    return { isle: isle, i: i, d: EL.dist2d(isle.x, isle.z, cam.x, cam.z) };
  }).filter(function (e) { return e.d > 1500 && e.d < 6800; })
    .sort(function (a, b) { return b.d - a.d; });
  isles.forEach(function (e) {
    var isle = e.isle;
    var peak = cam.project(isle.x, isle.h * 0.94, isle.z);
    if (!peak || peak.x < -260 || peak.x > cam.w + 260) return;
    var fade = EL.clamp((e.d - 1500) / 4800, 0, 1);
    var rC = Math.round(56 + fade * 78), gC = Math.round(54 + fade * 42), bC = Math.round(82 + fade * 30);
    ctx.fillStyle = 'rgba(' + rC + ',' + gC + ',' + bC + ',' + (0.92 - fade * 0.34) + ')';
    ctx.beginPath();
    var steps = 14;
    for (var s = 0; s <= steps; s++) {
      var f = s / steps * 2 - 1;                    // -1 .. 1 across the island
      var wx = isle.x + right.x * f * isle.r * 0.92;
      var wz = isle.z + right.z * f * isle.r * 0.92;
      var ridge = isle.h * Math.pow(Math.max(0, 1 - f * f), 0.72) *
                  (0.82 + EL.hash2(e.i * 9 + s, 17) * 0.30);
      var p = cam.project(wx, Math.max(ridge, 1.5), wz);
      if (!p) continue;
      if (s === 0) {
        var baseL = cam.project(wx, -3, wz);
        ctx.moveTo(baseL ? baseL.x : p.x, baseL ? baseL.y : p.y);
      }
      ctx.lineTo(p.x, p.y);
      if (s === steps) {
        var baseR = cam.project(wx, -3, wz);
        if (baseR) ctx.lineTo(baseR.x, baseR.y);
      }
    }
    ctx.closePath(); ctx.fill();
    // A warm rim along the ridge crest where it catches the last light.
    ctx.strokeStyle = 'rgba(255,166,100,' + (0.34 - fade * 0.18) + ')';
    ctx.lineWidth = 1.6; ctx.stroke();
  });
}

// Lit coast at twilight: the Ember Cay lighthouse west of the strip with
// its rotating beam, plus village windows strung along the island shores.
function drawCoastLights(ctx, cam, t) {
  EL.ISLANDS.forEach(function (isle, ii) {
    if (EL.dist2d(isle.x, isle.z, cam.x, cam.z) > 3400) return;
    for (var i = 0; i < 26; i++) {
      if (EL.hash2(ii * 31 + i, 53) < 0.38) continue;
      var a = EL.hash2(i, ii * 7 + 3) * Math.PI * 2;
      var rr = isle.r * (0.55 + EL.hash2(i, 61) * 0.30);
      var x = isle.x + Math.cos(a) * rr, z = isle.z + Math.sin(a) * rr;
      var gh = EL.groundHeight(x, z);
      if (gh < 2 || EL.onRunway(x, z)) continue;
      var p = cam.project(x, gh + 5, z);
      if (!p || p.depth < 90 || p.depth > 3200 || p.x < -20 || p.x > cam.w + 20) continue;
      var r = Math.max(1.3, 1500 / p.depth);
      var tw = 0.75 + 0.25 * Math.sin(t * 2.4 + i * 3.7 + ii);
      var g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4.2);
      g.addColorStop(0, 'rgba(255,196,110,' + 0.85 * tw + ')');
      g.addColorStop(1, 'rgba(255,170,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r * 4.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe3ae'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.62, 0, 7); ctx.fill();
    }
  });
  // Lighthouse on the west point of Ember Cay.
  var lx = -335, lz = -245, lg = Math.max(EL.groundHeight(lx, lz), 4);
  var base = cam.project(lx, lg, lz), top = cam.project(lx, lg + 52, lz);
  if (!base || !top || base.depth > 3200) return;
  var beamHeading = t * 0.45 - 4.725;
  var beamDir = EL.forwardVec(beamHeading);
  var beamEnd = cam.project(lx + beamDir.x * 1150, lg + 40, lz + beamDir.z * 1150);
  if (beamEnd) {
    var beamGrad = ctx.createLinearGradient(top.x, top.y, beamEnd.x, beamEnd.y);
    beamGrad.addColorStop(0, 'rgba(255,232,170,0.42)');
    beamGrad.addColorStop(1, 'rgba(255,220,150,0)');
    var dx = beamEnd.x - top.x, dy = beamEnd.y - top.y;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    var px = -dy / len, py = dx / len, spread = len * 0.055;
    ctx.fillStyle = beamGrad;
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(beamEnd.x + px * spread, beamEnd.y + py * spread);
    ctx.lineTo(beamEnd.x - px * spread, beamEnd.y - py * spread);
    ctx.closePath(); ctx.fill();
  }
  var towerW = Math.max(5, 5200 / base.depth);
  var towerH = base.y - top.y;
  for (var bandI = 0; bandI < 4; bandI++) {
    var y0 = base.y - towerH * bandI / 4, y1 = base.y - towerH * (bandI + 1) / 4;
    var w0 = towerW * (1 - bandI * 0.10), w1 = towerW * (1 - (bandI + 1) * 0.10);
    ctx.fillStyle = bandI % 2 ? '#e8ddc8' : '#b44a38';
    ctx.beginPath();
    ctx.moveTo(base.x - w0, y0); ctx.lineTo(base.x + w0, y0);
    ctx.lineTo(base.x + w1, y1); ctx.lineTo(base.x - w1, y1);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#2c2c30';
  ctx.fillRect(top.x - towerW * 0.72, top.y - towerH * 0.10, towerW * 1.44, towerH * 0.10);
  var lampR = Math.max(3, 3400 / base.depth);
  var lamp = ctx.createRadialGradient(top.x, top.y - towerH * 0.05, 0, top.x, top.y - towerH * 0.05, lampR * 5);
  lamp.addColorStop(0, 'rgba(255,240,190,0.98)');
  lamp.addColorStop(0.35, 'rgba(255,214,130,0.55)');
  lamp.addColorStop(1, 'rgba(255,200,110,0)');
  ctx.fillStyle = lamp;
  ctx.beginPath(); ctx.arc(top.x, top.y - towerH * 0.05, lampR * 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff6da';
  ctx.beginPath(); ctx.arc(top.x, top.y - towerH * 0.05, lampR * 0.62, 0, 7); ctx.fill();
}

function drawTerrainPass(ctx, cam, palette, step, radius, innerRadius) {
  var gx0 = Math.floor((cam.x - radius) / step), gz0 = Math.floor((cam.z - radius) / step);
  var quads = [];
  var heights = {};
  var H = function (ix, iz) {
    var k = ix + ',' + iz;
    if (heights[k] === undefined) heights[k] = EL.groundHeight(ix * step, iz * step);
    return heights[k];
  };
  for (var ix = gx0; ix < gx0 + (radius * 2 / step); ix++) {
    for (var iz = gz0; iz < gz0 + (radius * 2 / step); iz++) {
      var cx = ix * step + step / 2, cz = iz * step + step / 2;
      var dc = EL.dist2d(cx, cz, cam.x, cam.z);
      if (dc > radius || dc < innerRadius) continue;
      var h00 = H(ix, iz), h10 = H(ix + 1, iz), h01 = H(ix, iz + 1), h11 = H(ix + 1, iz + 1);
      var hMax = Math.max(h00, h10, h01, h11);
      var hAvg = (h00 + h10 + h01 + h11) / 4;
      if (hMax < 0.4 || (step <= 95 && hAvg < 1.2 && hMax < 6)) {
        // Shallow fringe near the coast: translucent turquoise over the sea
        // gradient so depth shoals visibly toward every beach. Mostly-drowned
        // shore quads join the fringe instead of painting a sand apron.
        if (step <= 95 && hMax > -11) quads.push({ ix: ix, iz: iz, d: dc, h: hAvg, water: true });
        continue;
      }
      // Wide-stencil gradient: micro-noise in the heightfield must not flip
      // the hillshade from quad to quad (that was the checkerboard).
      quads.push({ ix: ix, iz: iz, d: dc, h: hAvg,
                   gx: (H(ix + 2, iz) + H(ix + 2, iz + 1) - H(ix - 1, iz) - H(ix - 1, iz + 1)) / (6 * step),
                   gz: (H(ix, iz + 2) + H(ix + 1, iz + 2) - H(ix, iz - 1) - H(ix + 1, iz - 1)) / (6 * step) });
    }
  }
  quads.sort(function (a, b) { return b.d - a.d; });
  for (var q = 0; q < quads.length; q++) {
    var quad = quads[q], x0 = quad.ix * step, z0 = quad.iz * step;
    var pts = [
      cam.project(x0, Math.max(H(quad.ix, quad.iz), -2), z0),
      cam.project(x0 + step, Math.max(H(quad.ix + 1, quad.iz), -2), z0),
      cam.project(x0 + step, Math.max(H(quad.ix + 1, quad.iz + 1), -2), z0 + step),
      cam.project(x0, Math.max(H(quad.ix, quad.iz + 1), -2), z0 + step),
    ];
    if (pts.some(function (p) { return !p; })) continue;
    ctx.fillStyle = quad.water
      ? hexAlpha(palette.seaHi, EL.clamp(0.20 + quad.h * 0.02, 0, 0.20))
      : groundColour(x0 + step / 2, z0 + step / 2, quad.h, quad.gx, quad.gz, palette.amb, palette.afterglow);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath(); ctx.fill();
    // Distance haze so the coast melts into the horizon, without washing
    // the volcano out to grey.
    if (quad.d > 1600) {
      ctx.fillStyle = palette.fog + Math.min(0.42, (quad.d - 1600) / 2400) + ')';
      ctx.fill();
    }
  }
}

function drawTrees(ctx, cam, palette) {
  var step = 150;
  var gx0 = Math.floor((cam.x - 1500) / step), gz0 = Math.floor((cam.z - 1500) / step);
  var trees = [];
  for (var ix = gx0; ix < gx0 + 21; ix++) for (var iz = gz0; iz < gz0 + 21; iz++) {
    if (EL.hash2(ix * 3, iz * 7) < (palette.afterglow ? 0.16 : 0.42)) continue;
    var x = ix * step + EL.hash2(ix, iz) * 110, z = iz * step + EL.hash2(iz, ix) * 110;
    var h = EL.groundHeight(x, z);
    if (h < 6 || h > 150 || EL.onRunway(x, z)) continue;
    if (EL.dist2d(x, z, -2400, -4300) < 1000 || EL.dist2d(x, z, 1500, 3300) < 800) continue;
    var p = cam.project(x, h, z);
    if (p && p.depth > 60 && p.depth < 1500) trees.push({ p: p, s: EL.hash2(ix, iz * 2) });
  }
  trees.sort(function (a, b) { return b.p.depth - a.p.depth; });
  trees.forEach(function (tr) {
    var hgt = Math.max(3, 1500 / tr.p.depth * (7 + tr.s * 5) * (palette.afterglow ? 1.22 : 1));
    ctx.fillStyle = shade('#2c5a30', palette.amb);
    ctx.beginPath();
    ctx.moveTo(tr.p.x, tr.p.y - hgt);
    ctx.lineTo(tr.p.x - hgt * 0.34, tr.p.y);
    ctx.lineTo(tr.p.x + hgt * 0.34, tr.p.y);
    ctx.closePath(); ctx.fill();
    if (palette.afterglow) {
      // West flank catches the afterglow; the east side stays in shade.
      ctx.fillStyle = 'rgba(214,138,74,0.55)';
      ctx.beginPath();
      ctx.moveTo(tr.p.x, tr.p.y - hgt);
      ctx.lineTo(tr.p.x - hgt * 0.34, tr.p.y);
      ctx.lineTo(tr.p.x - hgt * 0.05, tr.p.y);
      ctx.closePath(); ctx.fill();
    }
  });
}

function drawRunway(ctx, cam, palette, t) {
  var R = EL.RUNWAY;
  var corners = [
    cam.project(R.x - R.halfWidth, R.y + 0.4, R.zFar), cam.project(R.x + R.halfWidth, R.y + 0.4, R.zFar),
    cam.project(R.x + R.halfWidth, R.y + 0.4, R.zNear), cam.project(R.x - R.halfWidth, R.y + 0.4, R.zNear),
  ];
  if (corners.some(function (p) { return !p; })) return;
  ctx.fillStyle = shade(palette.afterglow ? '#565259' : '#3c4148', Math.max(0.6, palette.amb));
  ctx.beginPath();
  corners.forEach(function (p, i) { i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); });
  ctx.closePath(); ctx.fill();
  // Centreline dashes and threshold bars.
  ctx.fillStyle = 'rgba(245,245,240,0.92)';
  for (var z = R.zFar + 40; z < R.zNear - 30; z += 90) {
    var a = cam.project(R.x - 1.6, R.y + 0.6, z), b = cam.project(R.x + 1.6, R.y + 0.6, z),
        c = cam.project(R.x + 1.6, R.y + 0.6, z + 46), d = cam.project(R.x - 1.6, R.y + 0.6, z + 46);
    if (!a || !b || !c || !d) continue;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
  }
  if (palette.afterglow) {
    // Twilight strip dressing: edge stripes, threshold piano keys, a green
    // threshold bar, red far-end bar and the PAPI glidepath lights, so the
    // approach reads as a real lit runway from short final.
    var strip = function (x0, x1, z0, z1, style) {
      var a = cam.project(x0, R.y + 0.7, z0), b = cam.project(x1, R.y + 0.7, z0),
          c = cam.project(x1, R.y + 0.7, z1), d = cam.project(x0, R.y + 0.7, z1);
      if (!a || !b || !c || !d) return;
      ctx.fillStyle = style;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill();
    };
    strip(R.x - R.halfWidth, R.x - R.halfWidth + 2.2, R.zFar, R.zNear, 'rgba(240,238,230,0.85)');
    strip(R.x + R.halfWidth - 2.2, R.x + R.halfWidth, R.zFar, R.zNear, 'rgba(240,238,230,0.85)');
    for (var key = -3; key <= 3; key++) {
      if (!key) continue;
      strip(R.x + key * 6.4 - 1.7, R.x + key * 6.4 + 1.7, R.zNear - 58, R.zNear - 14, 'rgba(248,248,242,0.95)');
    }
    strip(R.x - 13, R.x - 4, R.zNear - 150, R.zNear - 112, 'rgba(248,248,242,0.8)');
    strip(R.x + 4, R.x + 13, R.zNear - 150, R.zNear - 112, 'rgba(248,248,242,0.8)');
    strip(R.x - R.halfWidth, R.x + R.halfWidth, R.zNear - 7, R.zNear - 1, 'rgba(70,255,150,0.9)');
    strip(R.x - R.halfWidth, R.x + R.halfWidth, R.zFar + 1, R.zFar + 7, 'rgba(255,80,70,0.9)');
    // PAPI: two white, two red = on the glidepath.
    for (var papi = 0; papi < 4; papi++) {
      var pp = cam.project(R.x - R.halfWidth - 16 - papi * 7, R.y + 3, R.zNear - 95);
      if (!pp) continue;
      var pr = Math.max(2.4, 640 / pp.depth);
      var pg = ctx.createRadialGradient(pp.x, pp.y, 0, pp.x, pp.y, pr * 2.7);
      var pcol = papi < 2 ? '255,244,220' : '255,70,55';
      pg.addColorStop(0, 'rgba(' + pcol + ',0.95)');
      pg.addColorStop(1, 'rgba(' + pcol + ',0)');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(pp.x, pp.y, pr * 2.7, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgb(' + pcol + ')';
      ctx.beginPath(); ctx.arc(pp.x, pp.y, pr * 0.66, 0, 7); ctx.fill();
    }
  }
  // Edge lights: always lit, they carry the night landing.
  for (var lz = R.zFar; lz <= R.zNear; lz += 105) {
    [-1, 1].forEach(function (side) {
      var p = cam.project(R.x + side * (R.halfWidth + 4), R.y + 2.5, lz);
      if (!p) return;
      var r = Math.max(1.6, 260 / p.depth);
      var glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 4);
      glow.addColorStop(0, 'rgba(255,214,120,0.95)'); glow.addColorStop(1, 'rgba(255,214,120,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, r * 4, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffe9a8'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    });
  }
  // Hangar + windsock beside the strip so home reads at a glance.
  var hangar = cam.project(120, R.y, 180);
  if (hangar && hangar.depth < 2400) {
    var s = 9000 / hangar.depth;
    ctx.fillStyle = shade('#8a4b38', palette.amb);
    ctx.fillRect(hangar.x - s, hangar.y - s * 0.55, s * 2, s * 0.55);
    ctx.fillStyle = shade('#5d3226', palette.amb);
    ctx.beginPath(); ctx.moveTo(hangar.x - s * 1.1, hangar.y - s * 0.55);
    ctx.lineTo(hangar.x, hangar.y - s * 0.95); ctx.lineTo(hangar.x + s * 1.1, hangar.y - s * 0.55);
    ctx.closePath(); ctx.fill();
    if (palette.afterglow) {
      // Lamplit hangar windows and an apron floodlight pool.
      var flood = ctx.createRadialGradient(hangar.x, hangar.y - s * 0.3, 0, hangar.x, hangar.y - s * 0.3, s * 2.1);
      flood.addColorStop(0, 'rgba(255,205,130,0.42)');
      flood.addColorStop(1, 'rgba(255,190,110,0)');
      ctx.fillStyle = flood;
      ctx.beginPath(); ctx.arc(hangar.x, hangar.y - s * 0.3, s * 2.1, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd98a';
      for (var win = -2; win <= 2; win++) {
        ctx.fillRect(hangar.x + win * s * 0.34 - s * 0.09, hangar.y - s * 0.42, s * 0.18, s * 0.24);
      }
    }
  }
}

function drawVolcanoSmoke(ctx, cam, t) {
  var vx = 1500, vz = 3300, vy = EL.groundHeight(vx, vz);
  // Lava glow in the crater.
  var crater = cam.project(vx, vy + 26, vz);
  if (crater && crater.depth < 6000) {
    var r = Math.max(3, 26000 / crater.depth);
    var g = ctx.createRadialGradient(crater.x, crater.y, 0, crater.x, crater.y, r * 2.2);
    g.addColorStop(0, 'rgba(255,120,40,0.9)'); g.addColorStop(0.5, 'rgba(220,70,25,0.45)'); g.addColorStop(1, 'rgba(200,60,20,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(crater.x, crater.y, r * 2.2, 0, 7); ctx.fill();
  }
  // Smoke column: puffs rise, drift and grow; none spawn near the camera.
  for (var i = 0; i < 22; i++) {
    var phase = (t * 0.045 + i / 22) % 1;
    var px = vx + phase * 420 + Math.sin(i * 7.3) * 40;
    var py = vy + 40 + phase * 620;
    var pz = vz + phase * 180 + Math.cos(i * 5.1) * 40;
    var p = cam.project(px, py, pz);
    if (!p || p.depth < 420) continue;
    var rad = Math.min(190, (26 + phase * 130) * 620 / p.depth);
    ctx.fillStyle = 'rgba(88,82,84,' + (0.5 * (1 - phase) + 0.08) + ')';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, rad, rad * 0.62, 0, 0, 7); ctx.fill();
  }
}

// Glowing objective rings, drop/fire/beacon markers and the falling crate.
EL.drawMissionObjects = function (ctx, cam, mission, t) {
  mission.rings.forEach(function (ring, idx) {
    var active = idx === mission.ringIdx && mission.stage === 1;
    var done = idx < mission.ringIdx;
    var centre = cam.project(ring.x, ring.y, ring.z);
    if (!centre || centre.depth > 5200) return;
    var colour = done ? 'rgba(120,220,150,0.4)' : active ? '#ffd94d' : 'rgba(150,212,245,0.85)';
    var ringPath = function (scaleR) {
      ctx.beginPath();
      for (var i = 0; i <= 36; i++) {
        var a = (i / 36) * Math.PI * 2;
        // Ring plane faces its heading so it reads as a gate to thread.
        var px = ring.x + Math.cos(a) * ring.r * scaleR * Math.cos(ring.heading);
        var pz = ring.z + Math.cos(a) * ring.r * scaleR * Math.sin(ring.heading);
        var py = ring.y + Math.sin(a) * ring.r * scaleR;
        var p = cam.project(px, py, pz);
        if (!p) { ctx.moveTo(centre.x, centre.y); continue; }
        i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
      }
    };
    if (active) {
      // Wide soft halo, a pulsing outer echo, then the bright gate itself
      // with a white-hot core: the active ring owns its patch of sky.
      ctx.strokeStyle = 'rgba(255,190,46,0.20)';
      ctx.lineWidth = Math.max(7, 6200 / centre.depth);
      ringPath(1.02); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,217,77,' + (0.30 + 0.16 * Math.sin(t * 4)) + ')';
      ctx.lineWidth = Math.max(1.6, 1300 / centre.depth);
      ringPath(1.14 + 0.035 * Math.sin(t * 4)); ctx.stroke();
      ctx.shadowColor = '#ffbe2e'; ctx.shadowBlur = 24;
    }
    if (!active && !done) { ctx.shadowColor = 'rgba(90,180,240,0.8)'; ctx.shadowBlur = 9; }
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(2.4, (active ? 2700 : 3600) / centre.depth);
    ringPath(1); ctx.stroke(); ctx.shadowBlur = 0;
    if (active) {
      ctx.strokeStyle = 'rgba(255,252,238,0.9)';
      ctx.lineWidth = Math.max(1.2, 850 / centre.depth);
      ringPath(1); ctx.stroke();
    }
    if (active) { // short pulsing beacon beam so the next ring is findable
      var top = cam.project(ring.x, ring.y + ring.r * 1.45, ring.z);
      if (top) {
        ctx.strokeStyle = 'rgba(255,217,77,' + (0.35 + 0.25 * Math.sin(t * 4)) + ')';
        ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(centre.x, centre.y); ctx.lineTo(top.x, top.y); ctx.stroke();
      }
    }
  });
  mission.markers.forEach(function (mk) {
    var p = cam.project(mk.x, mk.y, mk.z);
    if (!p || p.depth > 5200) return;
    if (mk.kind === 'drop') {
      ctx.strokeStyle = '#7dff8a'; ctx.lineWidth = Math.max(2, 1200 / p.depth);
      ctx.beginPath(); ctx.ellipse(p.x, p.y, Math.max(8, 26000 / p.depth), Math.max(3, 8000 / p.depth), 0, 0, 7); ctx.stroke();
    } else if (mk.kind === 'fire') {
      for (var i = 0; i < 9; i++) {
        var fx = mk.x + (EL.hash2(i, 3) - 0.5) * 150, fz = mk.z + (EL.hash2(i, 9) - 0.5) * 150;
        var fp = cam.project(fx, Math.max(EL.groundHeight(fx, fz), 0) + 16 + Math.sin(t * 6 + i) * 7, fz);
        if (!fp) continue;
        var fr = Math.max(3, 9000 / fp.depth);
        var fg = ctx.createRadialGradient(fp.x, fp.y, 0, fp.x, fp.y, fr * 2);
        fg.addColorStop(0, 'rgba(255,190,60,0.95)'); fg.addColorStop(0.55, 'rgba(240,90,25,0.7)'); fg.addColorStop(1, 'rgba(200,50,15,0)');
        ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fp.x, fp.y, fr * 2, 0, 7); ctx.fill();
      }
    } else if (mk.kind === 'beacon') {
      var pulse = 0.5 + 0.5 * Math.sin(t * 5);
      ctx.fillStyle = 'rgba(255,90,80,' + (0.55 + pulse * 0.45) + ')';
      ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(4, 1400 / p.depth), 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,120,100,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, Math.max(10, 30000 / p.depth * (0.6 + pulse * 0.5)), Math.max(3, 9000 / p.depth), 0, 0, 7); ctx.stroke();
    }
  });
  if (mission.cargo) {
    var c = mission.cargo, cp = cam.project(c.x, c.y, c.z);
    if (cp) {
      var s = Math.max(3, 2600 / cp.depth);
      ctx.fillStyle = '#c98d4b'; ctx.fillRect(cp.x - s / 2, cp.y, s, s * 0.8);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cp.x, cp.y - s * 0.4, s * 0.95, Math.PI, 0); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cp.x - s * 0.95, cp.y - s * 0.4); ctx.lineTo(cp.x, cp.y);
      ctx.moveTo(cp.x + s * 0.95, cp.y - s * 0.4); ctx.lineTo(cp.x, cp.y); ctx.stroke();
    }
  }
};
