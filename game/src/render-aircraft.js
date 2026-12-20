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
  // Soft shadow blob under the aircraft sells height over the ground.
  ctx.fillStyle = 'rgba(8,30,44,0.20)';
  ctx.beginPath(); ctx.ellipse(s * 0.10, s * 0.42, s * 0.78, s * 0.20, 0, 0, 7); ctx.fill();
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
  ctx.fillStyle = '#d8542e';
  ctx.fillRect(-s * 0.115, s * 0.16, s * 0.23, s * 0.055);
  // Canopy glass with a sky reflection streak.
  var glass = ctx.createLinearGradient(-s * 0.1, -s * 0.3, s * 0.1, s * 0.05);
  glass.addColorStop(0, '#bfe3f2'); glass.addColorStop(0.5, '#4d7d99'); glass.addColorStop(1, '#2c4d63');
  ctx.fillStyle = glass;
  ctx.beginPath(); ctx.ellipse(0, -s * 0.12, s * 0.105, s * 0.20, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(40,30,20,0.6)'; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(-s * 0.035, -s * 0.19, s * 0.03, s * 0.10, 0.35, 0, 7); ctx.fill();
  // Tailplane + fin.
  ctx.fillStyle = '#f3ead8';
  ctx.beginPath();
  ctx.moveTo(-s * 0.34, s * 0.52); ctx.lineTo(0, s * 0.42); ctx.lineTo(s * 0.34, s * 0.52);
  ctx.lineTo(s * 0.30, s * 0.62); ctx.lineTo(-s * 0.30, s * 0.62); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d8542e';
  ctx.beginPath();
  ctx.moveTo(-s * 0.035, s * 0.60); ctx.lineTo(0, s * 0.30); ctx.lineTo(s * 0.035, s * 0.60);
  ctx.closePath(); ctx.fill();
  // Pontoons (she is a seaplane) and gear legs when down.
  [-1, 1].forEach(function (side) {
    ctx.strokeStyle = '#6b5844'; ctx.lineWidth = Math.max(2, s * 0.022);
    ctx.beginPath(); ctx.moveTo(side * s * 0.10, s * 0.18); ctx.lineTo(side * s * 0.30, s * 0.44); ctx.stroke();
    ctx.fillStyle = '#e9dfc9';
    ctx.beginPath(); ctx.ellipse(side * s * 0.30, s * 0.47, s * 0.055, s * 0.17, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(90,60,40,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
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

// Cockpit: pillars, glareshield, six live gauges and a yoke that moves.
EL.drawCockpit = function (ctx, w, h, plane, profile, t) {
  var dashY = h * 0.70;
  // Side pillars and top frame.
  ctx.fillStyle = '#20242c';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(w * 0.10, 0); ctx.lineTo(w * 0.055, dashY); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(w, 0); ctx.lineTo(w * 0.90, 0); ctx.lineTo(w * 0.945, dashY); ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, 0, w, h * 0.045);
  ctx.fillStyle = '#2c313a'; ctx.fillRect(w * 0.10, 0, 4, dashY); ctx.fillRect(w * 0.90 - 4, 0, 4, dashY);
  // Instrument panel.
  var panel = ctx.createLinearGradient(0, dashY, 0, h);
  panel.addColorStop(0, '#333945'); panel.addColorStop(0.12, '#262b34'); panel.addColorStop(1, '#171b21');
  ctx.fillStyle = panel;
  ctx.beginPath();
  ctx.moveTo(w * 0.04, h); ctx.lineTo(w * 0.055, dashY + 26);
  ctx.quadraticCurveTo(w * 0.5, dashY - 34, w * 0.945, dashY + 26);
  ctx.lineTo(w * 0.96, h); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,190,90,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(w * 0.055, dashY + 26);
  ctx.quadraticCurveTo(w * 0.5, dashY - 34, w * 0.945, dashY + 26); ctx.stroke();

  var speedKt = plane.speed * EL.KT;
  var altFt = Math.max(0, (plane.y - Math.max(EL.groundHeight(plane.x, plane.z), 0)) * 3.281);
  var gauges = [
    { label: 'AIRSPEED KT', value: speedKt, max: 220, fmt: function (v) { return Math.round(v); } },
    { label: 'ALTITUDE FT', value: altFt % 10000, max: 10000, fmt: function (v) { return Math.round(altFt); } },
    { label: 'HEADING', value: ((plane.heading * 180 / Math.PI) % 360 + 360) % 360, max: 360, fmt: function (v) { return String(Math.round(v)).padStart(3, '0') + '°'; } },
    { label: 'VERT SPEED', value: plane.vspeed * 196.85, max: 2000, fmt: function (v) { return (v > 0 ? '+' : '') + Math.round(v); } },
    { label: 'FUEL', value: plane.fuel / profile.fuelCap * 100, max: 100, fmt: function (v) { return Math.round(v) + '%'; } },
    { label: 'HULL', value: plane.hull, max: 100, fmt: function (v) { return Math.round(v) + '%'; } },
  ];
  gauges.forEach(function (g, i) {
    var gx = w * (0.20 + i * 0.12), gy = dashY + h * 0.115, r = h * 0.062;
    ctx.fillStyle = '#0d1015'; ctx.beginPath(); ctx.arc(gx, gy, r, 0, 7); ctx.fill();
    ctx.strokeStyle = '#8a93a1'; ctx.lineWidth = 3; ctx.stroke();
    for (var tick = 0; tick < 12; tick++) {
      var ta = tick / 12 * Math.PI * 2 - Math.PI / 2;
      ctx.strokeStyle = 'rgba(230,235,240,0.75)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(gx + Math.cos(ta) * r * 0.82, gy + Math.sin(ta) * r * 0.82);
      ctx.lineTo(gx + Math.cos(ta) * r * 0.94, gy + Math.sin(ta) * r * 0.94);
      ctx.stroke();
    }
    var frac = EL.clamp(g.value / g.max, 0, 1);
    var na = -Math.PI * 0.75 + frac * Math.PI * 1.5;
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(na) * r * 0.78, gy + Math.sin(na) * r * 0.78); ctx.stroke();
    ctx.fillStyle = '#e8ecf2'; ctx.beginPath(); ctx.arc(gx, gy, 4, 0, 7); ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '700 ' + Math.round(h * 0.026) + 'px system-ui, sans-serif';
    ctx.fillStyle = '#ffd98a'; ctx.fillText(g.fmt(g.value), gx, gy + r * 0.52);
    ctx.font = '600 ' + Math.round(h * 0.016) + 'px system-ui, sans-serif';
    ctx.fillStyle = '#aeb8c4'; ctx.fillText(g.label, gx, gy + r + h * 0.028);
  });
  // Fuel split across the wing tanks, under the FUEL gauge.
  ctx.font = '700 ' + Math.round(h * 0.017) + 'px system-ui, sans-serif';
  ctx.fillStyle = '#cfe6f5'; ctx.textAlign = 'center';
  ctx.fillText('L ' + Math.round(plane.fuel / 2) + ' · R ' + Math.round(plane.fuel / 2) + ' kg', w * 0.68, dashY + h * 0.255);
  // Artificial horizon in the middle, above the gauges.
  var hx = w * 0.5, hy = dashY + h * 0.028, hr = h * 0.052;
  ctx.save();
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.clip();
  ctx.translate(hx, hy); ctx.rotate(-plane.roll);
  var pitchOff = plane.pitch * hr * 1.5;
  ctx.fillStyle = '#3d7ca8'; ctx.fillRect(-hr * 1.6, -hr * 1.6 + pitchOff, hr * 3.2, hr * 1.6);
  ctx.fillStyle = '#7a5a38'; ctx.fillRect(-hr * 1.6, pitchOff, hr * 3.2, hr * 1.6);
  ctx.fillStyle = '#fff'; ctx.fillRect(-hr * 1.6, pitchOff - 1.5, hr * 3.2, 3);
  ctx.restore();
  ctx.strokeStyle = '#8a93a1'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(hx, hy, hr, 0, 7); ctx.stroke();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(hx - hr * 0.6, hy); ctx.lineTo(hx - hr * 0.18, hy);
  ctx.lineTo(hx, hy + hr * 0.16); ctx.lineTo(hx + hr * 0.18, hy); ctx.lineTo(hx + hr * 0.6, hy); ctx.stroke();
  // Yoke that tilts with roll input, throttle quadrant on the right.
  ctx.save(); ctx.translate(w * 0.5, h * 0.965); ctx.rotate(plane.roll * 0.8);
  ctx.strokeStyle = '#11141a'; ctx.lineWidth = h * 0.028; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-w * 0.085, 0); ctx.quadraticCurveTo(0, -h * 0.035, w * 0.085, 0); ctx.stroke();
  ctx.restore();
  var tqX = w * 0.865, tqY = dashY + h * 0.05, tqH = h * 0.16;
  ctx.fillStyle = '#14181f'; ctx.fillRect(tqX - 16, tqY, 32, tqH);
  ctx.strokeStyle = '#8a93a1'; ctx.lineWidth = 2; ctx.strokeRect(tqX - 16, tqY, 32, tqH);
  ctx.fillStyle = '#d8542e';
  ctx.beginPath(); ctx.arc(tqX, tqY + tqH * (1 - plane.throttle), 13, 0, 7); ctx.fill();
  ctx.font = '600 ' + Math.round(h * 0.016) + 'px system-ui, sans-serif';
  ctx.fillStyle = '#aeb8c4'; ctx.textAlign = 'center'; ctx.fillText('THROTTLE', tqX, tqY + tqH + h * 0.03);
  // Gear / flap / stall annunciators.
  var lamps = [
    { label: 'GEAR', on: plane.gear, colour: '#3dff7a' },
    { label: 'FLAP', on: plane.flap > 0, colour: '#ffd94d' },
    { label: 'STALL', on: plane.stalled, colour: '#ff4d4d' },
    { label: 'LOW FUEL', on: plane.fuel < 25, colour: '#ffb347' },
    { label: 'HOT ENG', on: !!(plane.parts && plane.parts.engine < 70), colour: '#ff7a3c' },
  ];
  lamps.forEach(function (lamp, i) {
    var lx = w * 0.088, ly = dashY + h * (0.03 + i * 0.05);
    ctx.fillStyle = lamp.on ? lamp.colour : '#2a2f38';
    ctx.beginPath(); ctx.arc(lx, ly, 8, 0, 7); ctx.fill();
    ctx.font = '700 ' + Math.round(h * 0.018) + 'px system-ui, sans-serif';
    ctx.fillStyle = lamp.on ? '#fff' : '#7d8794'; ctx.textAlign = 'left';
    ctx.fillText(lamp.label, lx + 14, ly + 6);
  });
};
