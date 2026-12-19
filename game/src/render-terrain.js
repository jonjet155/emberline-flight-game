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

// Biome colour from height, slope and which island the quad belongs to.
function groundColour(x, z, h, slope, amb) {
  var volcano = EL.dist2d(x, z, 1500, 3300) < 1250;
  var glacier = EL.dist2d(x, z, -2400, -4300) < 1080;
  var canyon = EL.dist2d(x, z, -900, 2900) < 980;
  var c;
  if (h < 2.5) c = '#e3cf9e';                                    // sand
  else if (glacier) c = h > 60 ? '#eef4f8' : '#cfe2ec';          // ice and snow
  else if (volcano) c = h > 330 ? '#4a3a36' : h > 150 ? '#6b5548' : '#7d6a52'; // ash slopes
  else if (canyon) c = h > 170 ? '#a9714b' : '#c08a58';          // red rock
  else if (h > 210) c = '#8d9299';                               // bare peak
  else if (h > 120) c = '#5d7a4a';                               // high scrub
  else if (h > 34) c = '#4c7a3f';                                // forest green
  else c = '#6da354';                                            // meadow
  var f = amb * (1 - Math.min(0.42, slope * 0.55)) * (0.93 + EL.smoothNoise(x / 340, z / 340) * 0.14);
  return shade(c, f);
}

EL.drawTerrain = function (ctx, cam, palette, t) {
  drawTerrainPass(ctx, cam, palette, 300, 5600, 2350); // far coast + volcano silhouette
  drawTerrainPass(ctx, cam, palette, 95, 2500, 0);     // near detail
  drawTrees(ctx, cam, palette);
  drawRunway(ctx, cam, palette, t);
  drawVolcanoSmoke(ctx, cam, t);
};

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
      if (hMax < 0.4) continue; // open sea is the sky pass's job
      quads.push({ ix: ix, iz: iz, d: dc, h: (h00 + h10 + h01 + h11) / 4,
                   slope: Math.abs(h10 - h00) / step + Math.abs(h01 - h00) / step });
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
    ctx.fillStyle = groundColour(x0 + step / 2, z0 + step / 2, quad.h, quad.slope, palette.amb);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (var i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath(); ctx.fill();
    // Distance haze so the coast melts into the horizon.
    if (quad.d > 1300) {
      ctx.fillStyle = palette.fog + Math.min(0.62, (quad.d - 1300) / 1900) + ')';
      ctx.fill();
    }
  }
}

function drawTrees(ctx, cam, palette) {
  var step = 150;
  var gx0 = Math.floor((cam.x - 1500) / step), gz0 = Math.floor((cam.z - 1500) / step);
  var trees = [];
  for (var ix = gx0; ix < gx0 + 21; ix++) for (var iz = gz0; iz < gz0 + 21; iz++) {
    if (EL.hash2(ix * 3, iz * 7) < 0.42) continue;
    var x = ix * step + EL.hash2(ix, iz) * 110, z = iz * step + EL.hash2(iz, ix) * 110;
    var h = EL.groundHeight(x, z);
    if (h < 6 || h > 150 || EL.onRunway(x, z)) continue;
    if (EL.dist2d(x, z, -2400, -4300) < 1000 || EL.dist2d(x, z, 1500, 3300) < 800) continue;
    var p = cam.project(x, h, z);
    if (p && p.depth > 60 && p.depth < 1500) trees.push({ p: p, s: EL.hash2(ix, iz * 2) });
  }
  trees.sort(function (a, b) { return b.p.depth - a.p.depth; });
  trees.forEach(function (tr) {
    var hgt = Math.max(3, 1500 / tr.p.depth * (7 + tr.s * 5));
    ctx.fillStyle = shade('#2c5a30', palette.amb);
    ctx.beginPath();
    ctx.moveTo(tr.p.x, tr.p.y - hgt);
    ctx.lineTo(tr.p.x - hgt * 0.34, tr.p.y);
    ctx.lineTo(tr.p.x + hgt * 0.34, tr.p.y);
    ctx.closePath(); ctx.fill();
  });
}

function drawRunway(ctx, cam, palette, t) {
  var R = EL.RUNWAY;
  var corners = [
    cam.project(R.x - R.halfWidth, R.y + 0.4, R.zFar), cam.project(R.x + R.halfWidth, R.y + 0.4, R.zFar),
    cam.project(R.x + R.halfWidth, R.y + 0.4, R.zNear), cam.project(R.x - R.halfWidth, R.y + 0.4, R.zNear),
  ];
  if (corners.some(function (p) { return !p; })) return;
  ctx.fillStyle = shade('#3c4148', Math.max(0.6, palette.amb));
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
    var colour = done ? 'rgba(120,220,150,0.35)' : active ? '#ffd94d' : 'rgba(140,200,235,0.55)';
    ctx.strokeStyle = colour;
    ctx.lineWidth = Math.max(2, 1500 / centre.depth);
    if (active) { ctx.shadowColor = '#ffbe2e'; ctx.shadowBlur = 18; }
    ctx.beginPath();
    for (var i = 0; i <= 28; i++) {
      var a = (i / 28) * Math.PI * 2;
      // Ring plane faces its heading so it reads as a gate to thread.
      var px = ring.x + Math.cos(a) * ring.r * Math.cos(ring.heading);
      var pz = ring.z + Math.cos(a) * ring.r * Math.sin(ring.heading);
      var py = ring.y + Math.sin(a) * ring.r;
      var p = cam.project(px, py, pz);
      if (!p) { ctx.moveTo(centre.x, centre.y); continue; }
      i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    }
    ctx.stroke(); ctx.shadowBlur = 0;
    if (active) { // pulsing beacon beam so the next ring is findable
      var top = cam.project(ring.x, ring.y + 260, ring.z);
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
