// The player's seaplane in chase view (big, detailed, banking with the
// controls), escort formation mates, and the cockpit with live instruments.
'use strict';
window.EL = window.EL || {};

// Chase-view aircraft centred at (cx, cy); size in px of half wingspan.
EL.drawChasePlane = function (ctx, cx, cy, size, plane, t) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(plane.roll * 0.92);
  ctx.scale(1, 0.88); // foreshorten the fuselage: rear three-quarter, not top-down
  var s = size;
  // Layered shadow on the water/terrain below, offset from the sun side:
  // three soft ellipses read as a real cast shadow, not a sticker.
  [[0.16,0.50,0.86,0.22,0.10],[0.13,0.47,0.74,0.18,0.13],[0.10,0.44,0.60,0.14,0.15]].forEach(function (sh) {
    ctx.fillStyle = 'rgba(6,26,40,' + sh[4] + ')';
    ctx.beginPath(); ctx.ellipse(s * sh[0], s * sh[1], s * sh[2], s * sh[3], 0, 0, 7); ctx.fill();
  });
  // Wing underside thickness: a darker copy dropped a few px gives the
  // wing a leading-edge face, so it reads as a slab in 3/4 view.
  ctx.fillStyle = '#b8a888';
  ctx.beginPath();
  ctx.moveTo(-s, s * 0.16); ctx.lineTo(-s * 0.16, -s * 0.04); ctx.lineTo(s * 0.16, -s * 0.04);
  ctx.lineTo(s, s * 0.16); ctx.lineTo(s * 0.96, s * 0.30); ctx.lineTo(-s * 0.96, s * 0.30);
  ctx.closePath(); ctx.fill();
  // Main wing with ember-orange tips and aileron split lines.
  var wingGrad = ctx.createLinearGradient(-s, 0, s, 0);
  wingGrad.addColorStop(0, '#d8542e'); wingGrad.addColorStop(0.16, '#f3ead8');
  wingGrad.addColorStop(0.5, '#fbf5e6'); wingGrad.addColorStop(0.84, '#f3ead8'); wingGrad.addColorStop(1, '#d8542e');
  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(-s, s * 0.10); ctx.lineTo(-s * 0.16, -s * 0.10); ctx.lineTo(s * 0.16, -s * 0.10);
  ctx.lineTo(s, s * 0.10); ctx.lineTo(s * 0.96, s * 0.24); ctx.lineTo(-s * 0.96, s * 0.24);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,40,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(90,60,40,0.35)';
  [-0.62, 0.62].forEach(function (f) {
    ctx.beginPath(); ctx.moveTo(s * f, s * 0.02); ctx.lineTo(s * f, s * 0.22); ctx.stroke();
  });
  // Sun highlight along the leading edge + rib shading across the wing.
  ctx.strokeStyle = 'rgba(255,246,220,0.85)'; ctx.lineWidth = Math.max(2, s * 0.018);
  ctx.beginPath(); ctx.moveTo(-s * 0.97, s * 0.09); ctx.lineTo(-s * 0.16, -s * 0.09);
  ctx.lineTo(s * 0.16, -s * 0.09); ctx.lineTo(s * 0.97, s * 0.09); ctx.stroke();
  ctx.strokeStyle = 'rgba(120,90,60,0.20)'; ctx.lineWidth = 1.5;
  for (var rib = -4; rib <= 4; rib++) { if (!rib) continue;
    ctx.beginPath(); ctx.moveTo(s * rib * 0.19, s * (0.02 - Math.abs(rib) * 0.012));
    ctx.lineTo(s * rib * 0.19, s * 0.23); ctx.stroke(); }
  // Warm sun wash on the lit (left) wing, cool shade on the far wing.
  var sunWash = ctx.createLinearGradient(-s, 0, s, 0);
  sunWash.addColorStop(0, 'rgba(255,190,110,0.28)'); sunWash.addColorStop(0.5, 'rgba(255,190,110,0)');
  sunWash.addColorStop(1, 'rgba(40,70,110,0.22)');
  ctx.fillStyle = sunWash;
  ctx.beginPath();
  ctx.moveTo(-s, s * 0.10); ctx.lineTo(-s * 0.16, -s * 0.10); ctx.lineTo(s * 0.16, -s * 0.10);
  ctx.lineTo(s, s * 0.10); ctx.lineTo(s * 0.96, s * 0.24); ctx.lineTo(-s * 0.96, s * 0.24);
  ctx.closePath(); ctx.fill();
  // Flaps droop when deployed.
  if (plane.flap > 0) {
    ctx.fillStyle = '#e8dcc2';
    [-1, 1].forEach(function (side) {
      ctx.beginPath();
      ctx.moveTo(side * s * 0.18, s * 0.22); ctx.lineTo(side * s * 0.58, s * 0.22);
      ctx.lineTo(side * s * 0.58, s * (0.22 + plane.flap * 0.13)); ctx.lineTo(side * s * 0.18, s * (0.22 + plane.flap * 0.13));
      ctx.closePath(); ctx.fill();
    });
  }
  // Fuselage: tapered body, ember cheatline, tail fin with the line's mark.
  var body = ctx.createLinearGradient(0, -s * 0.5, 0, s * 0.55);
  body.addColorStop(0, '#fbf5e6'); body.addColorStop(0.6, '#efe2c8'); body.addColorStop(1, '#d9c49c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.52);
  ctx.bezierCurveTo(s * 0.15, -s * 0.34, s * 0.17, s * 0.05, s * 0.10, s * 0.42);
  ctx.lineTo(s * 0.05, s * 0.58); ctx.lineTo(-s * 0.05, s * 0.58); ctx.lineTo(-s * 0.10, s * 0.42);
  ctx.bezierCurveTo(-s * 0.17, s * 0.05, -s * 0.15, -s * 0.34, 0, -s * 0.52);
  ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(90,60,40,0.5)'; ctx.stroke();
  // Fuselage side shading: dark belly curve + bright spine, so the body
  // is a rounded tube, not a flat silhouette.
  ctx.fillStyle = 'rgba(105,75,50,0.30)';
  ctx.beginPath();
  ctx.moveTo(s * 0.02, -s * 0.50);
  ctx.bezierCurveTo(s * 0.15, -s * 0.32, s * 0.17, s * 0.05, s * 0.10, s * 0.42);
  ctx.lineTo(s * 0.05, s * 0.58); ctx.lineTo(s * 0.01, s * 0.58);
  ctx.bezierCurveTo(s * 0.05, s * 0.10, s * 0.04, -s * 0.25, s * 0.02, -s * 0.50);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,248,228,0.9)'; ctx.lineWidth = Math.max(2, s * 0.02);
  ctx.beginPath(); ctx.moveTo(-s * 0.045, -s * 0.44);
  ctx.bezierCurveTo(-s * 0.10, -s * 0.15, -s * 0.09, s * 0.20, -s * 0.05, s * 0.50); ctx.stroke();
  ctx.fillStyle = '#d8542e';
  ctx.fillRect(-s * 0.115, s * 0.16, s * 0.23, s * 0.055);
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.fillRect(-s * 0.115, s * 0.16, s * 0.10, s * 0.055);
  // Canopy glass with a sky reflection streak.
  var glass = ctx.createLinearGradient(-s * 0.1, -s * 0.3, s * 0.1, s * 0.05);
  glass.addColorStop(0, '#bfe3f2'); glass.addColorStop(0.5, '#4d7d99'); glass.addColorStop(1, '#2c4d63');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -s * 0.12, s * 0.105, s * 0.20, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,20,0.6)'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-s * 0.035, -s * 0.19, s * 0.03, s * 0.10, 0.35, 0, 7); ctx.fill();
  // Tailplane with its own shaded underside, fin with a lit side face.
  ctx.fillStyle = '#c4b294';
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, s * 0.56); ctx.lineTo(0, s * 0.46); ctx.lineTo(s * 0.34, s * 0.56);
  ctx.lineTo(s * 0.30, s * 0.66); ctx.lineTo(-s * 0.30, s * 0.66); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f3ead8';
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, s * 0.52); ctx.lineTo(0, s * 0.42); ctx.lineTo(s * 0.34, s * 0.52);
  ctx.lineTo(s * 0.30, s * 0.62); ctx.lineTo(-s * 0.30, s * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d8542e';
  ctx.beginPath();
  ctx.moveTo(-s * 0.035, s * 0.60); ctx.lineTo(0, s * 0.30); ctx.lineTo(s * 0.035, s * 0.60);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,205,160,0.55)';
  ctx.beginPath();
  ctx.moveTo(-s * 0.035, s * 0.60); ctx.lineTo(0, s * 0.30); ctx.lineTo(0, s * 0.60);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 ' + Math.round(s * 0.09) + 'px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.fillText('07', 0, s * 0.545);
  // Pontoons (she is a seaplane) and gear legs when down.
  [-1, 1].forEach(function (side) {
    ctx.strokeStyle = '#6b5844'; ctx.lineWidth = Math.max(2, s * 0.022);
    ctx.beginPath(); ctx.moveTo(side * s * 0.10, s * 0.18); ctx.lineTo(side * s * 0.30, s * 0.44); ctx.stroke();
    // Float as a shaded cylinder: lit top, dark belly, ember step band.
    var floatGrad = ctx.createLinearGradient(side * s * 0.24, 0, side * s * 0.36, 0);
    floatGrad.addColorStop(0, side < 0 ? '#fdf6e3' : '#c9b48e');
    floatGrad.addColorStop(0.55, '#e9dfc9'); floatGrad.addColorStop(1, '#a68f68');
    ctx.fillStyle = floatGrad;
    ctx.beginPath(); ctx.ellipse(side * s * 0.30, s * 0.47, s * 0.055, s * 0.17, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,40,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#d8542e';
    ctx.fillRect(side * s * 0.30 - s * 0.052, s * 0.50, s * 0.104, s * 0.035);
    ctx.strokeStyle = 'rgba(255,248,228,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(side * s * 0.30 - s * 0.03, s * 0.33);
    ctx.lineTo(side * s * 0.30 - s * 0.035, s * 0.58); ctx.stroke();
    if (plane.gear) {
      ctx.fillStyle = '#2b2b2e';
      ctx.beginPath(); ctx.arc(side * s * 0.30, s * 0.60, s * 0.055, 0, 7); ctx.fill();
      ctx.fillStyle = '#9aa0a6'; ctx.beginPath(); ctx.arc(side * s * 0.30, s * 0.60, s * 0.024, 0, 7); ctx.fill();
    }
  });
  // Propeller blur disc at the nose, brighter with throttle.
  var propR = s * 0.30;
  ctx.fillStyle = 'rgba(240,240,235,' + (0.10 + plane.throttle * 0.16) + ')';
  ctx.beginPath(); ctx.ellipse(0, -s * 0.52, propR, propR * 0.30, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(70,60,50,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, -s * 0.52, propR, propR * 0.30, 0, 0, 7); ctx.stroke();
  var bladeA = t * (6 + plane.throttle * 40);
  ctx.strokeStyle = 'rgba(50,42,34,0.75)'; ctx.lineWidth = Math.max(2, s * 0.03);
  ctx.beginPath();
  ctx.moveTo(Math.cos(bladeA) * propR, -s * 0.52 + Math.sin(bladeA) * propR * 0.30);
  ctx.lineTo(-Math.cos(bladeA) * propR, -s * 0.52 - Math.sin(bladeA) * propR * 0.30);
  ctx.stroke();
  ctx.fillStyle = '#d8542e'; ctx.beginPath(); ctx.arc(0, -s * 0.52, s * 0.045, 0, 7); ctx.fill();
  // Wingtip nav lights.
  ctx.fillStyle = '#ff4d4d'; ctx.beginPath(); ctx.arc(-s * 0.99, s * 0.16, Math.max(2.5, s * 0.02), 0, 7); ctx.fill();
  ctx.fillStyle = '#3dff7a'; ctx.beginPath(); ctx.arc(s * 0.99, s * 0.16, Math.max(2.5, s * 0.02), 0, 7); ctx.fill();
  ctx.restore();
};

// A distant formation mate: simple silhouette with the same paint.
EL.drawTrafficPlane = function (ctx, cam, x, y, z, heading, roll, t) {
  var p = cam.project(x, y, z);
  if (!p || p.depth > 4000) return;
  var s = Math.max(6, 9000 / p.depth);
  ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(roll || 0);
  ctx.fillStyle = '#e8dcc2';
  ctx.beginPath();
  ctx.moveTo(-s, s * 0.12); ctx.lineTo(0, -s * 0.08); ctx.lineTo(s, s * 0.12);
  ctx.lineTo(s * 0.9, s * 0.26); ctx.lineTo(-s * 0.9, s * 0.26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d8542e'; ctx.fillRect(-s * 0.08, -s * 0.3, s * 0.16, s * 0.75);
  ctx.fillStyle = '#4d7d99'; ctx.beginPath(); ctx.ellipse(0, -s * 0.05, s * 0.09, s * 0.16, 0, 0, 7); ctx.fill();
  ctx.restore();
};

// ---- Shared lit instrument panel -------------------------------------------
// One panel, two stagings: a slim strip along the cover's bottom edge and
// the full cockpit dash. Every needle reads live plane state (speed, roll,
// pitch, heading, sink, fuel split, hull, engine heat, throttle), and the
// annunciator row lights from gear/flap/fuel/stall/engine condition.

function gaugeBezel(ctx, cx, cy, r) {
  var g = ctx.createRadialGradient(cx - r * 0.4, cy - r * 0.45, r * 0.2, cx, cy, r);
  g.addColorStop(0, '#2c2c30'); g.addColorStop(0.75, '#141416'); g.addColorStop(1, '#050506');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9a45c'; ctx.lineWidth = Math.max(2, r * 0.055); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,235,190,0.35)'; ctx.lineWidth = 1.2;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.93, Math.PI * 1.05, Math.PI * 1.65); ctx.stroke();
}
function gaugeTicks(ctx, cx, cy, r, n, a0, a1, labels, labelScale) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (var i = 0; i <= n; i++) {
    var a = a0 + (a1 - a0) * i / n;
    var major = labels && labels[i] != null;
    ctx.strokeStyle = major ? '#f2e7cf' : 'rgba(242,231,207,0.55)';
    ctx.lineWidth = major ? 2.4 : 1.4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r * (major ? 0.78 : 0.84), cy + Math.sin(a) * r * (major ? 0.78 : 0.84));
    ctx.lineTo(cx + Math.cos(a) * r * 0.93, cy + Math.sin(a) * r * 0.93);
    ctx.stroke();
    if (major) {
      ctx.font = '800 ' + Math.round(r * (labelScale || 0.24)) + 'px system-ui, sans-serif';
      ctx.fillStyle = '#f2e7cf';
      ctx.fillText(labels[i], cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62);
    }
  }
}
function gaugeNeedle(ctx, cx, cy, r, a, colour) {
  ctx.strokeStyle = colour || '#ffb347'; ctx.lineWidth = Math.max(2.5, r * 0.06); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - Math.cos(a) * r * 0.18, cy - Math.sin(a) * r * 0.18);
  ctx.lineTo(cx + Math.cos(a) * r * 0.80, cy + Math.sin(a) * r * 0.80);
  ctx.stroke();
  ctx.fillStyle = '#e8ecf2'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, r * 0.09), 0, 7); ctx.fill();
  ctx.fillStyle = '#3a3a3e'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(1.5, r * 0.04), 0, 7); ctx.fill();
}
function gaugeCaption(ctx, cx, cy, r, top, digital) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (top) {
    ctx.font = '800 ' + Math.round(r * 0.185) + 'px system-ui, sans-serif';
    ctx.fillStyle = '#cfe0ee'; ctx.fillText(top, cx, cy + r * 0.13);
  }
  if (digital != null) {
    ctx.font = '900 ' + Math.round(r * 0.30) + 'px system-ui, sans-serif';
    var tw = ctx.measureText(digital).width + r * 0.22;
    ctx.fillStyle = 'rgba(255,244,214,0.92)';
    ctx.beginPath(); ctx.roundRect(cx - tw / 2, cy + r * 0.30, tw, r * 0.40, 4); ctx.fill();
    ctx.fillStyle = '#241a10'; ctx.fillText(digital, cx, cy + r * 0.51);
  }
}
var G_A0 = Math.PI * 0.75, G_A1 = Math.PI * 2.25; // 270-degree sweep

function drawAirspeed(ctx, cx, cy, r, kt) {
  gaugeBezel(ctx, cx, cy, r);
  // Green/yellow/red arcs by speed band.
  [[55, 130, '#3fae5a'], [130, 165, '#e8b93c'], [165, 180, '#d84a3a']].forEach(function (arc) {
    ctx.strokeStyle = arc[2]; ctx.lineWidth = r * 0.09;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.87, G_A0 + (G_A1 - G_A0) * arc[0] / 180, G_A0 + (G_A1 - G_A0) * arc[1] / 180);
    ctx.stroke();
  });
  var labels = [];
  for (var v = 0; v <= 180; v += 20) labels[v / 10] = v === 0 ? null : String(v);
  gaugeTicks(ctx, cx, cy, r, 18, G_A0, G_A1, labels, 0.21);
  gaugeCaption(ctx, cx, cy, r, 'AIRSPEED', String(Math.round(kt)));
  gaugeNeedle(ctx, cx, cy, r, G_A0 + (G_A1 - G_A0) * EL.clamp(kt, 0, 180) / 180);
}
function drawAttitude(ctx, cx, cy, r, plane) {
  gaugeBezel(ctx, cx, cy, r);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.94, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-plane.roll);
  var pitchOff = EL.clamp(plane.pitch, -0.5, 0.5) * r * 1.15;
  var sky = ctx.createLinearGradient(0, -r, 0, pitchOff);
  sky.addColorStop(0, '#7fc4de'); sky.addColorStop(1, '#cfe8dd');
  ctx.fillStyle = sky; ctx.fillRect(-r * 1.5, -r * 1.5 + pitchOff, r * 3, r * 1.5);
  var gnd = ctx.createLinearGradient(0, pitchOff, 0, r);
  gnd.addColorStop(0, '#a8763e'); gnd.addColorStop(1, '#6e4a26');
  ctx.fillStyle = gnd; ctx.fillRect(-r * 1.5, pitchOff, r * 3, r * 1.5);
  ctx.fillStyle = '#fff'; ctx.fillRect(-r * 1.5, pitchOff - 1.5, r * 3, 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
  [-0.42, -0.21, 0.21, 0.42].forEach(function (f) {
    var wLine = r * (Math.abs(f) > 0.3 ? 0.34 : 0.52);
    ctx.beginPath(); ctx.moveTo(-wLine, pitchOff + f * r); ctx.lineTo(wLine, pitchOff + f * r); ctx.stroke();
  });
  ctx.restore();
  // Fixed aircraft symbol + roll pointer.
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = Math.max(3, r * 0.07); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy); ctx.lineTo(cx - r * 0.20, cy); ctx.lineTo(cx, cy + r * 0.14);
  ctx.lineTo(cx + r * 0.20, cy); ctx.lineTo(cx + r * 0.62, cy); ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.94); ctx.lineTo(cx - r * 0.11, cy - r * 0.74);
  ctx.lineTo(cx + r * 0.11, cy - r * 0.74); ctx.closePath(); ctx.fill();
  ctx.textAlign = 'center'; ctx.font = '800 ' + Math.round(r * 0.19) + 'px system-ui, sans-serif';
  ctx.fillStyle = '#12303f'; ctx.fillText('ATTITUDE', cx, cy - r * 0.58);
}
function drawAltimeter(ctx, cx, cy, r, altFt) {
  gaugeBezel(ctx, cx, cy, r);
  var labels = [];
  for (var i = 0; i <= 10; i++) labels[i] = String(i % 10);
  gaugeTicks(ctx, cx, cy, r, 10, -Math.PI / 2, Math.PI * 1.5, labels, 0.26);
  gaugeCaption(ctx, cx, cy, r, 'ALT · FT', String(Math.round(altFt)));
  gaugeNeedle(ctx, cx, cy, r, -Math.PI / 2 + (altFt % 1000) / 1000 * Math.PI * 2);
  // Thousands hand, shorter and fatter.
  var a2 = -Math.PI / 2 + (altFt % 10000) / 10000 * Math.PI * 2;
  ctx.strokeStyle = '#f2e7cf'; ctx.lineWidth = Math.max(3, r * 0.10); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(a2) * r * 0.45, cy + Math.sin(a2) * r * 0.45); ctx.stroke();
}
function drawTurnCoord(ctx, cx, cy, r, plane) {
  gaugeBezel(ctx, cx, cy, r);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 ' + Math.round(r * 0.20) + 'px system-ui, sans-serif'; ctx.fillStyle = '#cfe0ee';
  ctx.fillText('TURN COORD', cx, cy - r * 0.52);
  ctx.font = '900 ' + Math.round(r * 0.26) + 'px system-ui, sans-serif'; ctx.fillStyle = '#f2e7cf';
  ctx.fillText('L', cx - r * 0.66, cy + r * 0.42);
  ctx.fillText('R', cx + r * 0.66, cy + r * 0.42);
  // Mini wing tilting with roll.
  ctx.save(); ctx.translate(cx, cy - r * 0.05); ctx.rotate(plane.roll * 0.9);
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = Math.max(3, r * 0.08); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 0.68, 0); ctx.lineTo(-r * 0.16, -r * 0.10);
  ctx.lineTo(r * 0.16, -r * 0.10); ctx.lineTo(r * 0.68, 0); ctx.stroke();
  ctx.restore();
  // Slip ball in its curved tube, driven by roll + float pull.
  var pull = plane.parts ? EL.partEffects(plane.parts).pull : 0;
  var ballX = EL.clamp(plane.roll * 0.55 + pull * 6, -0.6, 0.6) * r;
  ctx.strokeStyle = 'rgba(220,235,245,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.10, r * 0.62, Math.PI * 0.28, Math.PI * 0.72); ctx.stroke();
  ctx.fillStyle = '#57c7e8';
  ctx.beginPath(); ctx.arc(cx + ballX, cy + r * 0.70 - Math.abs(ballX) * 0.12, r * 0.11, 0, 7); ctx.fill();
  ctx.strokeStyle = '#f2e7cf'; ctx.lineWidth = 2;
  [-0.16, 0.16].forEach(function (f) {
    ctx.beginPath(); ctx.moveTo(cx + f * r, cy + r * 0.56); ctx.lineTo(cx + f * r, cy + r * 0.80); ctx.stroke();
  });
}
function drawCompass(ctx, cx, cy, r, headingDeg) {
  gaugeBezel(ctx, cx, cy, r);
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.94, 0, 7); ctx.clip();
  ctx.translate(cx, cy); ctx.rotate(-headingDeg * Math.PI / 180);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (var d = 0; d < 360; d += 15) {
    var a = d * Math.PI / 180 - Math.PI / 2;
    var card = d % 90 === 0;
    ctx.strokeStyle = card ? '#ffd94d' : 'rgba(242,231,207,0.6)';
    ctx.lineWidth = card ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r * 0.80, Math.sin(a) * r * 0.80);
    ctx.lineTo(Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93);
    ctx.stroke();
    if (d % 30 === 0) {
      ctx.save();
      ctx.translate(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62);
      ctx.rotate(a + Math.PI / 2);
      ctx.font = '900 ' + Math.round(r * (card ? 0.30 : 0.22)) + 'px system-ui, sans-serif';
      ctx.fillStyle = card ? '#ffd94d' : '#f2e7cf';
      ctx.fillText(d === 0 ? 'N' : d === 90 ? 'E' : d === 180 ? 'S' : d === 270 ? 'W' : String(d / 10), 0, 0);
      ctx.restore();
    }
  }
  ctx.restore();
  // Fixed lubber line + aircraft symbol.
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.96); ctx.lineTo(cx - r * 0.10, cy - r * 0.76);
  ctx.lineTo(cx + r * 0.10, cy - r * 0.76); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = Math.max(2.5, r * 0.06); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(cx - r * 0.34, cy); ctx.lineTo(cx + r * 0.34, cy);
  ctx.moveTo(cx, cy - r * 0.30); ctx.lineTo(cx, cy + r * 0.34); ctx.stroke();
  gaugeCaption(ctx, cx, cy, r, null, String(Math.round(headingDeg)).padStart(3, '0') + '°');
}
function drawVertSpeed(ctx, cx, cy, r, fpm) {
  gaugeBezel(ctx, cx, cy, r);
  var labels = ['0', '5', '10', '15', '20', null, '-20', '-15', '-10', '-5'];
  // 0 at left, climb up over the top, sink down the bottom (x100 fpm).
  gaugeTicks(ctx, cx, cy, r, 9, Math.PI, Math.PI + Math.PI * 1.5,
    ['0', '5', '10', '15', '20', '', '-20', '-15', '-10', '-5'].map(function (v) { return v === '' ? null : v; }), 0.20);
  gaugeCaption(ctx, cx, cy, r, 'VERT ×100', (fpm > 0 ? '+' : '') + Math.round(fpm));
  var frac = EL.clamp(fpm, -2000, 2000) / 2000; // -1..1
  var a = Math.PI + (frac >= 0 ? frac * Math.PI * 0.75 : Math.PI * 1.5 + frac * Math.PI * 0.75);
  gaugeNeedle(ctx, cx, cy, r, a);
}
function drawSmallGauge(ctx, cx, cy, r, label, frac, digital, danger) {
  gaugeBezel(ctx, cx, cy, r);
  ctx.strokeStyle = danger ? '#d84a3a' : '#3fae5a'; ctx.lineWidth = r * 0.12;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.84, G_A0, G_A0 + (G_A1 - G_A0) * 0.25); ctx.stroke();
  gaugeTicks(ctx, cx, cy, r, 4, G_A0, G_A1, null);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '800 ' + Math.round(r * 0.34) + 'px system-ui, sans-serif';
  ctx.fillStyle = '#cfe0ee'; ctx.fillText(label, cx, cy - r * 0.36);
  gaugeCaption(ctx, cx, cy, r, null, digital);
  gaugeNeedle(ctx, cx, cy, r, G_A0 + (G_A1 - G_A0) * EL.clamp(frac, 0, 1));
}

EL.drawInstrumentPanel = function (ctx, x, y, w, h, plane, profile) {
  var lampH = Math.round(EL.clamp(h * 0.17, 22, 34));
  var bg = ctx.createLinearGradient(0, y, 0, y + h);
  bg.addColorStop(0, '#3a2c1e'); bg.addColorStop(0.14, '#241a12'); bg.addColorStop(1, '#120d09');
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,90,0.75)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.textBaseline = 'middle';

  // Annunciator row: each lamp lit only when its live condition holds.
  var lamps = [
    ['GEAR ' + (plane.gear ? 'DOWN' : 'UP'), plane.gear, '#3fae5a'],
    ['FLAPS ' + ['UP', '½', 'FULL'][plane.flap], plane.flap > 0, '#e8a93c'],
    ['LANDING LT', plane.gear, '#e8a93c'],
    ['LOW FUEL', plane.fuel < 25, '#d84a3a'],
    ['STALL', !!plane.stalled, '#d84a3a'],
    ['HOT ENG', !!(plane.parts && plane.parts.engine < 70), '#e86a2e'],
  ];
  var lampW = (w - 16) / lamps.length;
  lamps.forEach(function (lamp, i) {
    var lx = x + 8 + i * lampW;
    ctx.fillStyle = lamp[1] ? lamp[2] : 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.roundRect(lx + 3, y + 5, lampW - 6, lampH - 8, 5); ctx.fill();
    ctx.strokeStyle = 'rgba(255,220,170,0.35)'; ctx.lineWidth = 1; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '900 ' + Math.round(EL.clamp(lampH * 0.52, 12, 17)) + 'px system-ui, sans-serif';
    ctx.fillStyle = lamp[1] ? '#fff8ea' : 'rgba(220,200,170,0.45)';
    ctx.fillText(lamp[0], lx + lampW / 2, y + lampH / 2 + 1);
  });

  var speedKt = plane.speed * EL.KT;
  var altFt = Math.max(0, (plane.y - Math.max(EL.groundHeight(plane.x, plane.z), 0)) * 3.281);
  var headingDeg = ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
  var gy = y + lampH + (h - lampH) / 2;
  var r = Math.min((h - lampH) / 2 - 8, 66);

  // Left plate: panel identity + live speed/altitude summary.
  var plateW = 148;
  ctx.textAlign = 'left';
  ctx.font = '900 15px system-ui, sans-serif'; ctx.fillStyle = '#ffb347';
  ctx.fillText('INSTRUMENTS', x + 18, y + lampH + 20);
  ctx.font = '800 13px system-ui, sans-serif'; ctx.fillStyle = '#7dd87d';
  ctx.fillText('● PANEL LIGHTS ON', x + 18, y + lampH + 42);
  ctx.font = '900 ' + Math.round(EL.clamp(h * 0.17, 19, 24)) + 'px system-ui, sans-serif';
  ctx.fillStyle = '#fff3d6';
  ctx.fillText(EL.PLANE_NAME, x + 18, gy + (h > 170 ? 6 : 14));
  ctx.font = '800 14px system-ui, sans-serif'; ctx.fillStyle = '#cfe0ee';
  ctx.fillText(Math.round(speedKt) + ' KT · ' + Math.round(altFt) + ' FT', x + 18, y + h - 18);

  // Six primary gauges.
  var thrW = 96, smallW = Math.round(r * 2.35);
  var zoneX = x + plateW, zoneW = w - plateW - thrW - smallW - 18;
  var step = zoneW / 6;
  var centres = [];
  for (var i = 0; i < 6; i++) centres.push(zoneX + step * (i + 0.5));
  drawAirspeed(ctx, centres[0], gy, r, speedKt);
  drawAttitude(ctx, centres[1], gy, r, plane);
  drawAltimeter(ctx, centres[2], gy, r, altFt);
  drawTurnCoord(ctx, centres[3], gy, r, plane);
  drawCompass(ctx, centres[4], gy, r, headingDeg);
  drawVertSpeed(ctx, centres[5], gy, r, plane.vspeed * 196.85);

  // 2x2 secondary gauges: fuel L/R split, hull, engine heat.
  var sr = r * 0.52;
  var sx = zoneX + zoneW + smallW / 2, syOff = (h - lampH) / 4;
  var fuelHalf = plane.fuel / 2, fuelHalfCap = Math.max(1, profile.fuelCap / 2);
  var engTemp = Math.round(58 + plane.throttle * 46 + (plane.parts ? (100 - plane.parts.engine) * 0.85 : 0));
  drawSmallGauge(ctx, sx - sr - 4, gy - syOff + 4, sr, 'FUEL L', fuelHalf / fuelHalfCap,
    String(Math.round(fuelHalf)), fuelHalf < 14);
  drawSmallGauge(ctx, sx + sr + 4, gy - syOff + 4, sr, 'FUEL R', fuelHalf / fuelHalfCap,
    String(Math.round(fuelHalf)), fuelHalf < 14);
  drawSmallGauge(ctx, sx - sr - 4, gy + syOff - 2, sr, 'HULL', plane.hull / 100,
    Math.round(plane.hull) + '%', plane.hull < 45);
  drawSmallGauge(ctx, sx + sr + 4, gy + syOff - 2, sr, 'ENG °C', (engTemp - 40) / 110,
    String(engTemp), engTemp > 118);

  // Throttle quadrant: slot, best-range band, knob and %.
  var tx = x + w - thrW / 2 - 8;
  ctx.strokeStyle = 'rgba(255,220,170,0.4)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x + w - thrW - 4, y + lampH + 4, thrW - 4, h - lampH - 10, 8); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 13px system-ui, sans-serif'; ctx.fillStyle = '#cfe0ee';
  ctx.fillText('THROTTLE', tx, y + lampH + 16);
  var slotTop = y + lampH + 30, slotBot = y + h - 34;
  ctx.fillStyle = 'rgba(125,216,125,0.35)';
  ctx.fillRect(tx - 13, slotTop + (slotBot - slotTop) * 0.30, 26, (slotBot - slotTop) * 0.22);
  ctx.fillStyle = '#0a0806';
  ctx.beginPath(); ctx.roundRect(tx - 5, slotTop, 10, slotBot - slotTop, 5); ctx.fill();
  ctx.font = '700 10.5px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da'; ctx.textAlign = 'left';
  ctx.fillText('BEST', tx + 16, slotTop + (slotBot - slotTop) * 0.38);
  ctx.fillText('RANGE', tx + 16, slotTop + (slotBot - slotTop) * 0.38 + 13);
  var knobY = slotBot - plane.throttle * (slotBot - slotTop);
  ctx.fillStyle = '#d8542e'; ctx.beginPath(); ctx.arc(tx, knobY, 13, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,190,0.75)'; ctx.beginPath(); ctx.arc(tx - 4, knobY - 4, 4.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#7a2c14'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(tx, knobY, 13, 0, 7); ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 19px system-ui, sans-serif'; ctx.fillStyle = '#fff3d6';
  ctx.fillText(Math.round(plane.throttle * 100) + '%', tx, y + h - 17);
};

// Cockpit: slanted window pillars over the living scene, glareshield, and
// the full instrument panel owning the lower frame.
EL.drawCockpit = function (ctx, w, h, plane, profile, t) {
  var dashY = h - 220;
  // Window pillars, narrower than before so the coast owns the frame.
  ctx.fillStyle = '#1c1a18';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.065, 0); ctx.lineTo(w * 0.030, dashY + 30);
  ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.935, 0); ctx.lineTo(w * 0.970, dashY + 30);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, w, h * 0.032);
  // Centre post + riveted pillar edges catching the dusk light.
  ctx.fillStyle = 'rgba(28,26,24,0.92)'; ctx.fillRect(w / 2 - 5, 0, 10, 54);
  ctx.strokeStyle = 'rgba(255,180,100,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(w * 0.065, 0); ctx.lineTo(w * 0.030, dashY + 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(w * 0.935, 0); ctx.lineTo(w * 0.970, dashY + 30); ctx.stroke();
  ctx.fillStyle = 'rgba(240,220,190,0.8)';
  for (var rv = 0; rv < 6; rv++) {
    var ry = 60 + rv * 72;
    ctx.beginPath(); ctx.arc(w * 0.058 - rv * 4.4, ry, 2.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(w * 0.942 + rv * 4.4, ry, 2.6, 0, 7); ctx.fill();
  }
  // Glareshield brow over the panel.
  var brow = ctx.createLinearGradient(0, dashY - 16, 0, dashY + 22);
  brow.addColorStop(0, '#4a3826'); brow.addColorStop(1, '#241a12');
  ctx.fillStyle = brow;
  ctx.beginPath();
  ctx.moveTo(w * 0.022, dashY + 24);
  ctx.quadraticCurveTo(w * 0.5, dashY - 30, w * 0.978, dashY + 24);
  ctx.lineTo(w * 0.978, dashY + 34);
  ctx.quadraticCurveTo(w * 0.5, dashY - 14, w * 0.022, dashY + 34);
  ctx.closePath(); ctx.fill();
  EL.drawInstrumentPanel(ctx, 12, dashY + 12, w - 24, h - dashY - 18, plane, profile);
  // Yoke horns peeking over the panel bottom, tilting with roll.
  ctx.save(); ctx.translate(w * 0.5, h - 4); ctx.rotate(plane.roll * 0.8);
  ctx.strokeStyle = '#0d0b09'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-w * 0.075, 6); ctx.quadraticCurveTo(0, -26, w * 0.075, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,200,140,0.5)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-w * 0.075, 0); ctx.quadraticCurveTo(0, -32, w * 0.075, 0); ctx.stroke();
  ctx.restore();
};
