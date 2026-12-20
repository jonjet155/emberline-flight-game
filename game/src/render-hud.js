// Flight HUD: compass tape, speed/altitude tapes, throttle/fuel/hull bars,
// minimap, objective marker with distance, and the stage banner. Text is
// sized to stay readable when a screenshot is shrunk to thumbnail width.
'use strict';
window.EL = window.EL || {};

function hudPanel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(7,13,21,0.85)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(170,220,250,0.55)'; ctx.lineWidth = 2; ctx.stroke();
}
EL.hudPanel = hudPanel;

EL.drawHud = function (ctx, cam, plane, profile, mission, save, banner, t, cockpit, story) {
  var w = cam.w, h = cam.h;
  var speedKt = Math.round(plane.speed * EL.KT);
  var ground = Math.max(EL.groundHeight(plane.x, plane.z), 0);
  var altFt = Math.round((plane.y - ground) * 3.281);
  var headingDeg = ((plane.heading * 180 / Math.PI) % 360 + 360) % 360;
  ctx.textBaseline = 'middle';

  // The one story clock, big at top centre on every screen: the ash front
  // coming off Mount Ashen. Everything else pays minutes into this number.
  if (story) drawFrontClock(ctx, w / 2, 12, story);

  // Compass tape across the top centre, under the clock.
  var tapeW = Math.min(520, w * 0.44), tapeX = w / 2 - tapeW / 2;
  hudPanel(ctx, tapeX, 78, tapeW, 44);
  ctx.save(); ctx.beginPath(); ctx.rect(tapeX + 4, 80, tapeW - 8, 40); ctx.clip();
  ctx.textAlign = 'center'; ctx.font = '700 19px system-ui, sans-serif';
  for (var d = -60; d <= 60; d += 10) {
    var deg = ((Math.round(headingDeg / 10) * 10 + d) % 360 + 360) % 360;
    var x = w / 2 + (d - (headingDeg % 10)) * (tapeW / 130);
    var label = deg === 0 ? 'N' : deg === 90 ? 'E' : deg === 180 ? 'S' : deg === 270 ? 'W' : String(deg / 10);
    ctx.fillStyle = deg % 90 === 0 ? '#ffd94d' : '#dcebf5';
    ctx.fillText(label, x, 101);
  }
  ctx.restore();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.moveTo(w / 2 - 8, 122); ctx.lineTo(w / 2 + 8, 122); ctx.lineTo(w / 2, 132); ctx.closePath(); ctx.fill();
  ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(6,20,32,0.8)'; ctx.shadowBlur = 6;
  ctx.fillText(String(Math.round(headingDeg)).padStart(3, '0') + '°', w / 2, 150);
  ctx.shadowBlur = 0;

  // Speed tape (left) and altitude tape (right) in chase view; the cockpit
  // gauges carry those numbers, so its sides hold the part-damage chips.
  if (!cockpit) {
    drawTape(ctx, 18, h * 0.335, speedKt, 'KT', 10, plane.stalled ? '#ff6b5e' : '#fff');
    drawTape(ctx, w - 118, h * 0.335, altFt, 'FT AGL', 100, '#fff');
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

  // Objective panel top-left: aircraft, sortie, goal, and the checklist
  // goals with the ones already earned ticked off.
  var checklist = story ? story.checklist : [];
  hudPanel(ctx, 18, 14, 358, 118 + checklist.length * 27);
  ctx.textAlign = 'left';
  ctx.font = '900 23px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText(EL.PLANE_NAME + ' · SORTIE ' + mission.sortie.n + ' · STAGE ' + mission.stage + '/2', 34, 38);
  ctx.font = '800 22px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText(mission.stage === 2 ? 'Return home & land' : mission.sortie.goal, 34, 66);
  ctx.font = '700 18px system-ui, sans-serif'; ctx.fillStyle = '#cfe6f5';
  var prog = mission.stage === 2 ? 'Grade: speed·sink·centre'
    : 'Progress ' + (mission.sortie.type === 'escort' || mission.sortie.type === 'rescue'
        ? Math.floor(mission.progress) + 's / ' + mission.need + 's'
        : Math.floor(mission.progress) + ' / ' + mission.need);
  var toGo = mission.stage === 1 && mission.need > mission.progress ? ' · ' + Math.ceil(mission.need - mission.progress) + ' to go' : '';
  ctx.fillText(prog + toGo + '    ⛁ ' + save.credits + ' cr', 34, 94);
  checklist.forEach(function (item, i) {
    var cy = 124 + i * 27;
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillStyle = item.done ? '#7dd87d' : 'rgba(185,212,230,0.55)';
    ctx.fillText(item.done ? '☑' : '☐', 34, cy);
    ctx.font = (item.done ? '800' : '700') + ' 18px system-ui, sans-serif';
    ctx.fillStyle = item.done ? '#c9ecd0' : '#dcebf5';
    ctx.fillText(item.label, 60, cy);
  });
  if (mission.sortie.type === 'scoop' && mission.stage === 1) {
    bar(ctx, 34, 122 + checklist.length * 25, 300, 'SCOOP', mission.scoopFill, '#57c7e8', Math.round(mission.scoopFill * 100) + '%');
  }

  drawMinimap(ctx, cam, plane, mission, profile);
  drawObjectiveMarker(ctx, cam, plane, mission, t, cockpit, story);

  if (banner && banner.until > t) {
    // Slim banner strip under the compass: the scene owns the cover.
    ctx.font = '900 37px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(7,13,21,0.88)';
    var bw2 = ctx.measureText(banner.text).width + 56;
    ctx.beginPath(); ctx.roundRect(w / 2 - bw2 / 2, 162, bw2, 56, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,77,0.65)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#ffd94d'; ctx.fillText(banner.text, w / 2, 191);
    if (banner.sub) {
      ctx.font = '800 21px system-ui, sans-serif';
      var sw2 = ctx.measureText(banner.sub).width + 40;
      ctx.fillStyle = 'rgba(7,13,21,0.82)';
      ctx.beginPath(); ctx.roundRect(w / 2 - sw2 / 2, 226, sw2, 38, 11); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.fillText(banner.sub, w / 2, 246);
    }
  }
  if (story) {
    if (cockpit) { drawPartChips(ctx, w, h, plane, story); drawLandingCheck(ctx, plane, story); }
    else { drawInstrumentStrip(ctx, w, h, plane, mission, story); drawCampaignPlate(ctx, w, h, save, plane); }
    if (story.decision) drawDecisionCard(ctx, w, h, story.decision);
  }
};

// The front clock panel, shared by flight HUD, map and turnaround so the
// countdown reads as one thread on every screen.
function drawFrontClock(ctx, cx, y, story) {
  var phase = EL.frontPhase(story);
  var urgent = story.frontSec <= 600;
  hudPanel(ctx, cx - 226, y, 452, 64);
  ctx.textAlign = 'left';
  ctx.font = '900 19px system-ui, sans-serif'; ctx.fillStyle = urgent ? '#ff8a7a' : '#ffd94d';
  ctx.fillText('FRONT LANDFALL IN', cx - 208, y + 21);
  var phaseNo = phase.id === 'landfall' ? 'PHASE 3/3 · THE WALL' : phase.id === 'rain' ? 'PHASE 2/3 · OUTER BAND' : 'PHASE 1/3 · OFFSHORE';
  var wallNm = (story.frontSec / 300).toFixed(1);
  ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#cfe6f5';
  ctx.fillText(phaseNo + ' · wall ' + wallNm + ' NM', cx - 208, y + 45);
  ctx.textAlign = 'right';
  ctx.font = '900 50px system-ui, sans-serif'; ctx.fillStyle = urgent ? '#ff5147' : '#fff';
  ctx.fillText(EL.fmtClock(story.frontSec), cx + 208, y + 34);
}
EL.drawFrontClock = drawFrontClock;

// Campaign plate, chase view right side: score, feats and refits owned,
// all read live from the save so the cover shows the campaign behind it.
function drawCampaignPlate(ctx, w, h, save, plane) {
  var score = save.stats.creditsEarned * 25 + save.stats.rings * 100 + save.stats.sLandings * 1000;
  var refits = Object.keys(save.owned).filter(function (k) { return save.owned[k]; }).length;
  var x = w - 252, y = h - 238;
  hudPanel(ctx, x, y, 234, 104);
  ctx.textAlign = 'left';
  ctx.font = '800 15px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
  ctx.fillText('SCORE', x + 16, y + 24);
  ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText(score.toLocaleString('en-US'), x + 16, y + 54);
  ctx.font = '800 16.5px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('★ Feats ' + EL.featsDone(save) + '/20 · Refits ' + refits + '/18', x + 16, y + 84);
  if (Math.abs(plane.roll) > 0.2) {
    var bank = Math.round(Math.abs(plane.roll) * 180 / Math.PI);
    var bTxt = 'CLEAN TURN · ' + bank + '° BANK';
    ctx.font = '900 18px system-ui, sans-serif';
    var bW = ctx.measureText(bTxt).width + 32;
    ctx.fillStyle = 'rgba(7,13,21,0.85)';
    ctx.beginPath(); ctx.roundRect(18, h - 238, bW, 38, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(125,216,125,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#7dd87d'; ctx.fillText(bTxt, 34, h - 218);
  }
}

// Landing checklist plate, cockpit left: every line read off live state.
function drawLandingCheck(ctx, plane, story) {
  var rows = [
    ['GEAR ' + (plane.gear ? 'DOWN' : 'UP'), plane.gear],
    ['FLAPS ' + ['UP', '½', 'FULL'][plane.flap], plane.flap > 0],
    [Math.round(plane.speed * EL.KT) + ' KT ON SPEED', plane.speed * EL.KT < 85],
    ['SINK ' + Math.round(plane.vspeed * 196.85) + ' FPM', plane.vspeed > -3.5],
    ['WINGS ' + (Math.abs(plane.roll) < 0.12 ? 'LEVEL' : 'BANKED'), Math.abs(plane.roll) < 0.12],
  ];
  hudPanel(ctx, 18, 252, 252, 44 + rows.length * 27);
  ctx.textAlign = 'left';
  ctx.font = '900 17px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('LANDING CHECK', 34, 276);
  rows.forEach(function (row, i) {
    ctx.font = '800 16.5px system-ui, sans-serif';
    ctx.fillStyle = row[1] ? '#7dd87d' : '#ffb347';
    ctx.fillText((row[1] ? '✓ ' : '○ ') + row[0], 34, 304 + i * 27);
  });
}

function partColour(v) { return v < 45 ? '#ff5147' : v < 70 ? '#ffb347' : v < 85 ? '#ffd94d' : '#7dd87d'; }

// Dense instrument strip along the bottom in chase view: per-part damage
// with its consequence, feel multiplier, gust and bingo margin, radio above.
function drawInstrumentStrip(ctx, w, h, plane, mission, story) {
  var fx = EL.partEffects(plane.parts);
  var feel = EL.feelTier(story.feelChain);
  var phase = EL.frontPhase(story);
  var bingoMargin = Math.round(plane.fuel) - EL.legBurnKg(EL.dist2d(plane.x, plane.z, 0, 0)) - 8 - EL.RESERVE_KG;
  var cells = [
    ['FLOAT ' + Math.round(plane.parts.float) + '%', fx.lines.float, partColour(plane.parts.float)],
    ['ENGINE ' + Math.round(plane.parts.engine) + '%', fx.lines.engine, partColour(plane.parts.engine)],
    ['GEAR ' + Math.round(plane.parts.gear) + '%', fx.lines.gear, partColour(plane.parts.gear)],
    [feel.label + ' ×' + feel.mult.toFixed(1), 'smooth reward', '#8fd8ff'],
    ['GUST +' + (phase.gust + story.gustBonus) + ' m/s', phase.id === 'landfall' ? 'THE WALL' : phase.id === 'rain' ? 'OUTER BAND' : 'OFFSHORE', '#dcebf5'],
    ['BINGO ' + (bingoMargin >= 0 ? '+' : '') + bingoMargin + ' kg', 'margin over reserve', bingoMargin < 0 ? '#ff5147' : '#7dd87d'],
  ];
  var sx = 272, sw = w - sx - 18, sy = h - 70;
  hudPanel(ctx, sx, sy, sw, 58);
  var cellW = sw / cells.length;
  cells.forEach(function (cell, i) {
    var cx = sx + i * cellW + 14;
    if (i) { ctx.strokeStyle = 'rgba(160,210,240,0.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx + i * cellW, sy + 9); ctx.lineTo(sx + i * cellW, sy + 49); ctx.stroke(); }
    ctx.textAlign = 'left';
    ctx.font = '900 20px system-ui, sans-serif'; ctx.fillStyle = cell[2];
    ctx.fillText(cell[0], cx, sy + 19);
    ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#cfe6f5';
    ctx.fillText(cell[1], cx, sy + 42);
  });
  if (story.feelChain >= 4) {
    var score = Math.round(story.feelChain * 400 * feel.mult / 100) * 100;
    var sTxt = '+' + score.toLocaleString('en-US') + ' ON SPEED · ' + feel.label + ' ×' + feel.mult.toFixed(1);
    ctx.font = '900 20px system-ui, sans-serif';
    var sW = ctx.measureText(sTxt).width + 34;
    ctx.fillStyle = 'rgba(7,13,21,0.85)';
    ctx.beginPath(); ctx.roundRect(18, sy - 118, sW, 38, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(143,216,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#8fd8ff';
    ctx.fillText(sTxt, 35, sy - 98);
  }
  drawRadioLine(ctx, w - 18, sy - 26, story);
}

// Cockpit variant: four part chips stacked under the minimap, feel by compass.
function drawPartChips(ctx, w, h, plane, story) {
  var fx = EL.partEffects(plane.parts);
  var chips = [
    ['FLOAT ' + Math.round(plane.parts.float) + '% · ' + fx.lines.float, partColour(plane.parts.float)],
    ['ENGINE ' + Math.round(plane.parts.engine) + '% · ' + fx.lines.engine, partColour(plane.parts.engine)],
    ['HULL ' + Math.round(plane.parts.hull) + '% · ' + fx.lines.hull, partColour(plane.parts.hull)],
    ['GEAR ' + Math.round(plane.parts.gear) + '% · ' + fx.lines.gear, partColour(plane.parts.gear)],
  ];
  ctx.font = '800 16.5px system-ui, sans-serif';
  chips.forEach(function (chip, i) {
    var x = w - 312, y = 212 + i * 44;
    hudPanel(ctx, x, y, 294, 36);
    ctx.textAlign = 'left'; ctx.fillStyle = chip[1];
    ctx.fillText(chip[0], x + 16, y + 19);
  });
  var feel = EL.feelTier(story.feelChain);
  ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#8fd8ff';
  ctx.fillText(feel.label + ' ×' + feel.mult.toFixed(1), w / 2, 170);
  ctx.font = '700 14.5px system-ui, sans-serif'; ctx.fillStyle = '#cfe6f5';
  ctx.fillText('STEADY ×1.0 → SMOOTH ×1.2 → ON RAILS ×1.5', w / 2, 192);
}

function drawRadioLine(ctx, rightX, y, story) {
  if (!story.radio) return;
  var text = story.radio.who + ': “' + story.radio.text + '”';
  ctx.font = '800 17.5px system-ui, sans-serif';
  var tw = ctx.measureText(text).width + 28;
  hudPanel(ctx, rightX - tw, y - 17, tw, 34);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(text, rightX - 14, y + 1);
}
EL.drawRadioLine = drawRadioLine;

// A priced decision: two big keys, what each costs, what each risks.
function drawDecisionCard(ctx, w, h, decision) {
  var cw = 640, ch = 196, x = w / 2 - cw / 2, y = h * 0.30;
  ctx.fillStyle = 'rgba(10,16,26,0.88)';
  ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 16); ctx.fill();
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText(decision.title, w / 2, y + 34);
  ctx.font = 'italic 700 17px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Tamsin, Ashen Tower: “' + decision.quote + '”', w / 2, y + 64);
  decision.options.forEach(function (opt, i) {
    var ox = x + 24 + i * (cw / 2 - 12), ow = cw / 2 - 36, oy = y + 84, oh = 92;
    ctx.fillStyle = i === 0 ? 'rgba(46,139,87,0.30)' : 'rgba(216,84,46,0.30)';
    ctx.beginPath(); ctx.roundRect(ox, oy, ow, oh, 12); ctx.fill();
    ctx.strokeStyle = i === 0 ? '#2e8b57' : '#d8542e'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '900 34px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(opt.key, ox + 16, oy + 34);
    ctx.font = '900 22px system-ui, sans-serif';
    ctx.fillText(opt.label, ox + 52, oy + 34);
    ctx.font = '800 19px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
    ctx.fillText(opt.price, ox + 16, oy + 62);
    ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
    ctx.fillText(opt.detail, ox + 16, oy + 82);
  });
}

function drawTape(ctx, x, y, value, unit, step, colour) {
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
  var homeNm = (Math.sqrt(plane.x * plane.x + plane.z * plane.z) / 1852).toFixed(1);
  ctx.font = '800 15px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
  ctx.fillText('ASHEN COAST · HOME ' + homeNm + ' NM', x + size + 2, y + size + 2);
}

function drawObjectiveMarker(ctx, cam, plane, mission, t, cockpit, story) {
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
  ctx.font = '900 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(7,13,21,0.88)';
  var label = target.label + ' · ' + (dist >= 1000 ? (dist / 1000).toFixed(1) + ' km' : dist + ' m') +
    ' · ' + (dist / 1852).toFixed(2) + ' NM';
  if (mission.stage === 2) {
    var xwind = story ? Math.round((EL.frontPhase(story).gust + (story.gustBonus || 0)) * 1.94) : 6;
    label += ' · ON GLIDESLOPE · XWIND ' + xwind + ' KT';
  } else if (mission.sortie.type === 'rings') label += ' · ≤130 KT';
  var lw = ctx.measureText(label).width + 28;
  // Label hangs below the marker so it never covers the ring it names
  // (closer in cockpit view, where the dash owns the lower frame).
  var labelDy = cockpit ? 22 : 54;
  ctx.beginPath(); ctx.roundRect(mx - lw / 2, my + labelDy, lw, 34, 9); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(label, mx, my + labelDy + 18);
}
