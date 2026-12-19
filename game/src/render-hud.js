// Flight HUD: compass tape, speed/altitude tapes, throttle/fuel/hull bars,
// minimap, objective marker with distance, and the stage banner. Text is
// sized to stay readable when a screenshot is shrunk to thumbnail width.
'use strict';
window.EL = window.EL || {};

function hudPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,18,28,0.58)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(160,210,240,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
}
EL.hudPanel = hudPanel;

EL.drawHud = function (ctx, cam, plane, profile, mission, save, banner, t, cockpit) {
  var w = cam.w, h = cam.h;
  var speedKt = Math.round(plane.speed * EL.KT);
  var ground = Math.max(EL.groundHeight(plane.x, plane.z), 0);
  var altFt = Math.round((plane.y - ground) * 3.281);
  var headingDeg = ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
  ctx.textBaseline = 'middle';

  // Compass tape across the top centre.
  var tapeW = Math.min(520, w * 0.44), tapeX = w / 2 - tapeW / 2;
  hudPanel(ctx, tapeX, 14, tapeW, 44);
  ctx.save(); ctx.beginPath(); ctx.rect(tapeX + 4, 16, tapeW - 8, 40); ctx.clip();
  ctx.textAlign = 'center'; ctx.font = '700 19px system-ui, sans-serif';
  for (var d = -60; d <= 60; d += 10) {
    var deg = ((Math.round(headingDeg / 10) * 10 + d) % 360 + 360) % 360;
    var x = w / 2 + (d - (headingDeg % 10)) * (tapeW / 130);
    var label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(deg / 10);
    ctx.fillStyle = deg % 90 === 0 ? '#ffd94d' : '#dcebf5';
    ctx.fillText(label, x, 37);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.moveTo(w / 2 - 8, 58); ctx.lineTo(w / 2 + 8, 58); ctx.lineTo(w / 2, 68); ctx.closePath(); ctx.fill();
  ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(headingDeg)).padStart(3, '0') + '°', w / 2, 86);

  // Speed tape (left) and altitude tape (right). In the cockpit the tapes
  // get a roomier panel inset from the pillars, with every value drawn
  // whole inside the frame.
  if (cockpit) {
    drawTape(ctx, 26, h * 0.285, speedKt, 'KT', 10, plane.stalled ? '#ff6b5e' : '#fff', true);
    drawTape(ctx, w - 138, h * 0.285, altFt, 'FT AGL', 100, '#fff', true);
  } else {
    drawTape(ctx, 18, h * 0.30, speedKt, 'KT', 10, plane.stalled ? '#ff6b5e' : '#fff');
    drawTape(ctx, w - 118, h * 0.30, altFt, 'FT AGL', 100, '#fff');
  }
  if (plane.stalled) {
    ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#ff5147'; ctx.textAlign = 'center';
    if (Math.sin(t * 9) > -0.3) ctx.fillText('⚠ STALL', w / 2, h * 0.24);
  }

  // Bottom-left: throttle / fuel / hull bars (the cockpit gauges cover these).
  var bx = 18, by = h - 128, bw = 230;
  if (!cockpit) {
  hudPanel(ctx, bx - 8, by - 14, bw + 16, 128);
  bar(ctx, bx, by, bw, 'THROTTLE', plane.throttle, '#ffb347', Math.round(plane.throttle * 100) + '%');
  bar(ctx, bx, by + 38, bw, 'FUEL', plane.fuel / profile.fuelCap, plane.fuel / profile.fuelCap < 0.2 ? '#ff5147' : '#57c7e8',
      Math.round(plane.fuel) + ' / ' + profile.fuelCap);
  bar(ctx, bx, by + 76, bw, 'HULL', plane.hull / 100, plane.hull < 35 ? '#ff5147' : '#7dd87d', Math.round(plane.hull) + '%');
  ctx.font = '700 17px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#dcebf5';
  ctx.fillText((plane.gear ? 'GEAR ▼' : 'GEAR ▲') + '   FLAP ' + ['UP', '½', 'FULL'][plane.flap] +
               '   ' + (plane.vspeed >= 0 ? '▲' : '▼') + ' ' + Math.abs(Math.round(plane.vspeed * 196.85)) + ' fpm', bx, by + 112);
  }

  // Objective panel top-left: sortie, stage, goal and progress.
  hudPanel(ctx, 18, 14, 340, 104);
  ctx.textAlign = 'left';
  ctx.font = '800 21px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('SORTIE ' + mission.sortie.n + ' · STAGE ' + mission.stage + '/2', 34, 38);
  ctx.font = '700 20px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText(mission.stage === 2 ? 'Return home & land' : mission.sortie.goal, 34, 66);
  ctx.font = '600 17px system-ui, sans-serif'; ctx.fillStyle = '#b9d4e6';
  var prog = mission.stage === 2 ? 'Grade: speed · sink · centreline'
    : 'Progress ' + (mission.sortie.type === 'escort' || mission.sortie.type === 'rescue'
        ? Math.floor(mission.progress) + 's / ' + mission.need + 's'
        : Math.floor(mission.progress) + ' / ' + mission.need);
  ctx.fillText(prog + '    ⛁ ' + save.credits + ' cr', 34, 94);
  if (mission.sortie.type === 'scoop' && mission.stage === 1) {
    bar(ctx, 34, 122, 300, 'SCOOP', mission.scoopFill, '#57c7e8', Math.round(mission.scoopFill * 100) + '%');
  }

  drawMinimap(ctx, cam, plane, mission, profile);
  if (!mission.done) drawObjectiveMarker(ctx, cam, plane, mission, t, cockpit);

  if (banner && banner.until > t) {
    // Slim banner strip: the scene, not the title, owns the cover. The one
    // exception is the touchdown grade pop (banner.big): the grade is the
    // payoff of every sortie, so it lands big before the debrief card.
    var big = !!banner.big;
    ctx.font = '900 ' + (big ? 54 : 30) + 'px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = big ? 'rgba(8,14,22,0.72)' : 'rgba(8,14,22,0.52)';
    var bw2 = ctx.measureText(banner.text).width + (big ? 72 : 48);
    var by2 = h * (big ? 0.178 : 0.132), bh2 = big ? 82 : 46;
    ctx.beginPath(); ctx.roundRect(w / 2 - bw2 / 2, by2, bw2, bh2, 14); ctx.fill();
    if (big) { ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.fillStyle = '#ffd94d'; ctx.fillText(banner.text, w / 2, by2 + bh2 / 2 + 2);
    if (banner.sub) {
      ctx.font = '700 ' + (big ? 24 : 19) + 'px system-ui, sans-serif';
      if (big) {
        // Dark pill behind the WHAT HAPPENED line so it reads over any sky.
        var subW = ctx.measureText(banner.sub).width + 44;
        ctx.fillStyle = 'rgba(8,14,22,0.62)';
        ctx.beginPath(); ctx.roundRect(w / 2 - subW / 2, by2 + bh2 + 8, subW, 44, 12); ctx.fill();
      }
      ctx.fillStyle = '#fff';
      ctx.shadowColor = 'rgba(6,20,32,0.65)'; ctx.shadowBlur = 6;
      ctx.fillText(banner.sub, w / 2, by2 + bh2 + (big ? 31 : 22));
      ctx.shadowBlur = 0;
    }
  }
  // Slim title in the corner (never a big cover badge).
  ctx.font = '800 17px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('EMBERLINE · Ashen Coast', w - 18, h - 20);
};

function drawTape(ctx, x, y, value, unit, step, colour, roomy) {
  if (roomy) {
    // Cockpit tape: taller panel, values spaced so each one sits whole
    // inside the window — nothing is sliced by the clip edge, the unit
    // label never collides with the top value, and tick marks flank the
    // numbers. Values that would cross the window edge are not drawn.
    var pw = 112, ph = 208, cx = x + pw / 2, winTop = y + 38, winBot = y + 146;
    var midY = (winTop + winBot) / 2;
    hudPanel(ctx, x, y, pw, ph);
    ctx.textAlign = 'center';
    ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
    ctx.fillText(unit, cx, y + 21);
    ctx.save(); ctx.beginPath(); ctx.rect(x + 4, winTop, pw - 8, winBot - winTop); ctx.clip();
    ctx.font = '700 19px system-ui, sans-serif';
    var rbase = Math.round(value / step) * step;
    for (var ri = -3; ri <= 3; ri++) {
      var rv = rbase + ri * step;
      var ryy = midY - (rv - value) / step * 33;
      if (ryy < winTop + 13 || ryy > winBot - 13) continue;
      ctx.strokeStyle = 'rgba(180,215,240,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + 12, ryy); ctx.lineTo(x + 24, ryy);
      ctx.moveTo(x + pw - 24, ryy); ctx.lineTo(x + pw - 12, ryy);
      ctx.stroke();
      ctx.fillStyle = rv === rbase ? '#ffd94d' : 'rgba(226,240,250,0.92)';
      ctx.fillText(String(rv), cx, ryy);
    }
    ctx.restore();
    ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2.5;
    ctx.strokeRect(x + 10, midY - 18, pw - 20, 36);
    ctx.font = '900 28px system-ui, sans-serif'; ctx.fillStyle = colour;
    ctx.fillText(String(value), cx, y + ph - 24);
    return;
  }
  hudPanel(ctx, x, y, 100, 190);
  ctx.textAlign = 'center';
  ctx.font = '600 15px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
  ctx.fillText(unit, x + 50, y + 20);
  ctx.save(); ctx.beginPath(); ctx.rect(x + 3, y + 30, 94, 104); ctx.clip();
  ctx.font = '700 18px system-ui, sans-serif';
  var base = Math.round(value / step) * step;
  for (var i = -3; i <= 3; i++) {
    var v = base + i * step;
    var yy = y + 95 - (v - value) / step * 34;
    ctx.fillStyle = i === 0 ? '#ffd94d' : 'rgba(220,235,245,0.8)';
    ctx.fillText(String(v), x + 50, yy);
  }
  ctx.restore();
  ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 2.5;
  ctx.strokeRect(x + 8, y + 78, 84, 34);
  ctx.font = '900 26px system-ui, sans-serif'; ctx.fillStyle = colour;
  ctx.fillText(String(value), x + 50, y + 172);
}

function bar(ctx, x, y, w, label, frac, colour, valueText) {
  ctx.font = '700 15px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#b9d4e6';
  ctx.fillText(label, x, y);
  ctx.textAlign = 'right'; ctx.fillStyle = '#fff'; ctx.fillText(valueText, x + w, y);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.beginPath(); ctx.roundRect(x, y + 10, w, 13, 6); ctx.fill();
  ctx.fillStyle = colour;
  ctx.beginPath(); ctx.roundRect(x, y + 10, Math.max(6, w * EL.clamp(frac, 0, 1)), 13, 6); ctx.fill();
}
EL.hudBar = bar;

function drawMinimap(ctx, cam, plane, mission, profile) {
  var size = 168, x = cam.w - size - 18, y = 14;
  hudPanel(ctx, x - 6, y - 6, size + 12, size + 12);
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, size, size, 8); ctx.clip();
  ctx.fillStyle = '#174a63'; ctx.fillRect(x, y, size, size);
  var scale = size / 11500, cx = x + size / 2, cy = y + size / 2;
  var toMap = function (wx, wz) { return { x: cx + wx * scale, y: cy + wz * scale }; };
  EL.ISLANDS.forEach(function (isle) {
    var p = toMap(isle.x, isle.z);
    ctx.fillStyle = isle.kind === 'volcano' ? '#8a5a44' : isle.kind === 'glacier' ? '#dfeaf2' : '#5d8a4e';
    ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(4, isle.r * scale), 0, 7); ctx.fill();
  });
  var home = toMap(0, 0);
  ctx.fillStyle = '#fff'; ctx.fillRect(home.x - 1.5, home.y - 7, 3, 14);
  var target = EL.missionTarget(mission, plane);
  var tp = toMap(target.x, target.z);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(tp.x, tp.y, 6, 0, 7); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
  if (profile.hud >= 3) { // radar refit shows every ring and the formation
    ctx.fillStyle = '#8fd8ff';
    mission.rings.forEach(function (r) { var rp = toMap(r.x, r.z); ctx.beginPath(); ctx.arc(rp.x, rp.y, 3, 0, 7); ctx.fill(); });
  }
  var pp = toMap(plane.x, plane.z);
  ctx.save(); ctx.translate(pp.x, pp.y); ctx.rotate(plane.heading);
  ctx.fillStyle = '#ff7a3c';
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(6, 7); ctx.lineTo(0, 3); ctx.lineTo(-6, 7); ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
  ctx.font = '700 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#dcebf5';
  ctx.fillText('ASHEN COAST', x + size / 2, y + size + 2);
}

function drawObjectiveMarker(ctx, cam, plane, mission, t, cockpit) {
  var target = EL.missionTarget(mission, plane);
  var dist = Math.round(Math.sqrt(Math.pow(plane.x - target.x, 2) + Math.pow(plane.y - target.y, 2) + Math.pow(plane.z - target.z, 2)));
  var p = cam.project(target.x, target.y, target.z);
  var w = cam.w, h = cam.h;
  var mx, my;
  if (p && p.x > 30 && p.x < w - 30 && p.y > 30 && p.y < h - 30) { mx = p.x; my = p.y; }
  else { // clamp to the screen edge with a direction arrow
    var ang = Math.atan2((p ? p.y : h / 2) - h / 2, (p ? p.x : w / 2) - w / 2);
    if (!p) ang = EL.wrapAngle(Math.atan2(target.x - plane.x, -(target.z - plane.z)) - plane.heading) - Math.PI / 2;
    mx = EL.clamp(w / 2 + Math.cos(ang) * w * 0.42, 60, w - 60);
    my = EL.clamp(h / 2 + Math.sin(ang) * h * 0.38, 90, h - 90);
  }
  var pulse = 1 + Math.sin(t * 5) * 0.12;
  ctx.save(); ctx.translate(mx, my); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#ffd94d'; ctx.strokeStyle = '#7a5200'; ctx.lineWidth = 2;
  var s = 13 * pulse;
  ctx.fillRect(-s / 2, -s / 2, s, s); ctx.strokeRect(-s / 2, -s / 2, s, s);
  ctx.restore();
  ctx.font = '800 19px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,14,22,0.6)';
  var label = target.label + ' · ' + (dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + ' m');
  var lw = ctx.measureText(label).width + 28;
  // Label hangs below the marker so it never covers the ring it names
  // (closer in cockpit view, where the dash owns the lower frame).
  var labelDy = cockpit ? 22 : 54;
  ctx.beginPath(); ctx.roundRect(mx - lw / 2, my + labelDy, lw, 34, 9); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(label, mx, my + labelDy + 18);
}
