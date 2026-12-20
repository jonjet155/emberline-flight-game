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

// Shrink a font until the text fits inside its panel: no label may cross
// the panel border, whatever the sortie/stage numbers make it say.
function fitFont(ctx, text, maxW, weight, startSize) {
  var size = startSize;
  ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  while (size > 10 && ctx.measureText(text).width > maxW) {
    size -= 0.5;
    ctx.font = weight + ' ' + size + 'px system-ui, sans-serif';
  }
  return size;
}
EL.fitFont = fitFont;

// Tamsin Cole's radio profile column: a code-drawn portrait (tower
// controller with headset + mic, dusk sky and tower silhouette behind her)
// in a bordered box, so every radio line reads as a person talking.
function drawTamsinAvatar(ctx, x, y, size) {
  var u = size / 48;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x, y, size, size, 7 * u); ctx.clip();
  var sky = ctx.createLinearGradient(0, y, 0, y + size);
  sky.addColorStop(0, '#2c5d7d'); sky.addColorStop(0.62, '#c96a4a'); sky.addColorStop(1, '#f0a35e');
  ctx.fillStyle = sky; ctx.fillRect(x, y, size, size);
  // Ashen Tower silhouette behind her shoulder.
  ctx.fillStyle = 'rgba(24,34,48,0.75)';
  ctx.fillRect(x + 36 * u, y + 14 * u, 4 * u, 34 * u);
  ctx.beginPath(); ctx.roundRect(x + 32.5 * u, y + 7 * u, 11 * u, 9 * u, 2 * u); ctx.fill();
  ctx.fillStyle = '#ffd94d'; ctx.fillRect(x + 35 * u, y + 10 * u, 6 * u, 3.5 * u);
  ctx.strokeStyle = 'rgba(24,34,48,0.75)'; ctx.lineWidth = 1.6 * u;
  ctx.beginPath(); ctx.moveTo(x + 38 * u, y + 7 * u); ctx.lineTo(x + 38 * u, y + 2 * u); ctx.stroke();
  // Shoulders: navy tower uniform with an ember scarf.
  ctx.fillStyle = '#22364e';
  ctx.beginPath();
  ctx.moveTo(x + 4 * u, y + 48 * u);
  ctx.quadraticCurveTo(x + 6 * u, y + 35 * u, x + 17 * u, y + 33 * u);
  ctx.lineTo(x + 31 * u, y + 33 * u);
  ctx.quadraticCurveTo(x + 42 * u, y + 35 * u, x + 44 * u, y + 48 * u);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d8542e';
  ctx.beginPath();
  ctx.moveTo(x + 18 * u, y + 33 * u); ctx.lineTo(x + 24 * u, y + 41 * u);
  ctx.lineTo(x + 30 * u, y + 33 * u); ctx.lineTo(x + 27 * u, y + 32 * u);
  ctx.lineTo(x + 24 * u, y + 37 * u); ctx.lineTo(x + 21 * u, y + 32 * u);
  ctx.closePath(); ctx.fill();
  // Neck + face.
  ctx.fillStyle = '#d99a72'; ctx.fillRect(x + 21 * u, y + 27 * u, 6 * u, 7 * u);
  ctx.fillStyle = '#eebd96';
  ctx.beginPath(); ctx.ellipse(x + 24 * u, y + 20 * u, 9.5 * u, 10.5 * u, 0, 0, 7); ctx.fill();
  // Dark bob hair framing the face.
  ctx.fillStyle = '#2e2126';
  ctx.beginPath();
  ctx.moveTo(x + 13.5 * u, y + 30 * u);
  ctx.quadraticCurveTo(x + 11 * u, y + 8 * u, x + 24 * u, y + 7.5 * u);
  ctx.quadraticCurveTo(x + 37 * u, y + 8 * u, x + 34.5 * u, y + 30 * u);
  ctx.lineTo(x + 31 * u, y + 30 * u);
  ctx.quadraticCurveTo(x + 33 * u, y + 15 * u, x + 28 * u, y + 12.5 * u);
  ctx.quadraticCurveTo(x + 20 * u, y + 10.5 * u, x + 16.5 * u, y + 15 * u);
  ctx.quadraticCurveTo(x + 15 * u, y + 22 * u, x + 17 * u, y + 30 * u);
  ctx.closePath(); ctx.fill();
  // Eyes, brows, smile.
  ctx.fillStyle = '#2e2126';
  ctx.beginPath(); ctx.arc(x + 20.4 * u, y + 20.5 * u, 1.15 * u, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 27.6 * u, y + 20.5 * u, 1.15 * u, 0, 7); ctx.fill();
  ctx.strokeStyle = '#2e2126'; ctx.lineWidth = 1.1 * u; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + 18.6 * u, y + 17.8 * u); ctx.lineTo(x + 22 * u, y + 17.4 * u); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 26 * u, y + 17.4 * u); ctx.lineTo(x + 29.4 * u, y + 17.8 * u); ctx.stroke();
  ctx.strokeStyle = '#a85a44'; ctx.lineWidth = 1.3 * u;
  ctx.beginPath(); ctx.arc(x + 24 * u, y + 24.6 * u, 3.4 * u, 0.25, Math.PI - 0.25); ctx.stroke();
  ctx.fillStyle = 'rgba(232,130,100,0.45)';
  ctx.beginPath(); ctx.ellipse(x + 17.8 * u, y + 24 * u, 2.2 * u, 1.4 * u, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 30.2 * u, y + 24 * u, 2.2 * u, 1.4 * u, 0, 0, 7); ctx.fill();
  // Headset: band, ember ear cups, mic boom to her mouth.
  ctx.strokeStyle = '#1c2733'; ctx.lineWidth = 2.6 * u;
  ctx.beginPath(); ctx.arc(x + 24 * u, y + 19 * u, 11.5 * u, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke();
  ctx.fillStyle = '#d8542e';
  ctx.beginPath(); ctx.roundRect(x + 10.8 * u, y + 18 * u, 4.6 * u, 8 * u, 2 * u); ctx.fill();
  ctx.beginPath(); ctx.roundRect(x + 32.6 * u, y + 18 * u, 4.6 * u, 8 * u, 2 * u); ctx.fill();
  ctx.strokeStyle = '#1c2733'; ctx.lineWidth = 1.8 * u;
  ctx.beginPath();
  ctx.moveTo(x + 34.5 * u, y + 25.5 * u);
  ctx.quadraticCurveTo(x + 34 * u, y + 30.5 * u, x + 28.6 * u, y + 29.2 * u);
  ctx.stroke();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath(); ctx.arc(x + 28 * u, y + 29 * u, 1.9 * u, 0, 7); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,179,71,0.9)'; ctx.lineWidth = Math.max(1.5, 2 * u);
  ctx.beginPath(); ctx.roundRect(x, y, size, size, 7 * u); ctx.stroke();
  // Live-radio dot on the profile box corner.
  ctx.fillStyle = '#7dd87d'; ctx.strokeStyle = 'rgba(7,13,21,0.9)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x + size - 3 * u, y + 3 * u, 3.4 * u, 0, 7); ctx.fill(); ctx.stroke();
}
EL.drawTamsinAvatar = drawTamsinAvatar;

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

  // Objective panel top-left: aircraft, sortie, goal, and the checklist
  // goals with the ones already earned ticked off.
  var checklist = story ? story.checklist : [];
  hudPanel(ctx, 18, 14, 360, 118 + checklist.length * 27);
  ctx.textAlign = 'left';
  var objTitle = EL.PLANE_NAME + ' · SORTIE ' + mission.sortie.n + ' · STAGE ' + mission.stage + '/2';
  fitFont(ctx, objTitle, 360 - 32, '900', 23); ctx.fillStyle = '#ffd94d';
  ctx.fillText(objTitle, 34, 38);
  var objGoal = mission.stage === 2 ? 'Return home & land' : mission.sortie.goal;
  fitFont(ctx, objGoal, 360 - 32, '800', 22); ctx.fillStyle = '#fff';
  ctx.fillText(objGoal, 34, 66);
  ctx.fillStyle = '#cfe6f5';
  var prog = mission.stage === 2 ? 'Grade: speed·sink·centre'
    : 'Progress ' + (mission.sortie.type === 'escort' || mission.sortie.type === 'rescue'
        ? Math.floor(mission.progress) + 's / ' + mission.need + 's'
        : Math.floor(mission.progress) + ' / ' + mission.need);
  var toGo = mission.stage === 1 && mission.need > mission.progress ? ' · ' + Math.ceil(mission.need - mission.progress) + ' to go' : '';
  var progText = prog + toGo + '    ⛁ ' + save.credits + ' cr';
  fitFont(ctx, progText, 360 - 32, '700', 18);
  ctx.fillText(progText, 34, 94);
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
    if (cockpit) { drawPartChips(ctx, w, h, plane, story); drawLandingCheck(ctx, plane, story);
      if (mission.stage === 2) drawFinalApproach(ctx, w, plane, mission, story); }
    else { drawInstrumentStrip(ctx, w, h, plane, mission, story, profile); drawCampaignPlate(ctx, w, h, save, plane); }
    if (story.decision) drawDecisionCard(ctx, w, h, story.decision, cockpit);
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
  var x = w - 252, y = h - 280;
  hudPanel(ctx, x, y, 234, 62);
  ctx.textAlign = 'left';
  ctx.font = '800 14px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
  ctx.fillText('SCORE', x + 16, y + 20);
  ctx.font = '900 27px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText(score.toLocaleString('en-US'), x + 76, y + 21);
  ctx.font = '800 16.5px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('★ Feats ' + EL.featsDone(save) + '/20 · Refits ' + refits + '/18', x + 16, y + 47);
  if (Math.abs(plane.roll) > 0.2) {
    var bank = Math.round(Math.abs(plane.roll) * 180 / Math.PI);
    var bTxt = 'CLEAN TURN · ' + bank + '° BANK';
    ctx.font = '900 18px system-ui, sans-serif';
    var bW = ctx.measureText(bTxt).width + 32;
    ctx.fillStyle = 'rgba(7,13,21,0.85)';
    ctx.beginPath(); ctx.roundRect(18, h - 280, bW, 38, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(125,216,125,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#7dd87d'; ctx.fillText(bTxt, 34, h - 260);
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

// Cover bottom: the lit cockpit instrument strip (gauges read live state),
// with the per-part damage / gust / bingo chips and the radio line in a
// tidy row directly above it, clear of the banked aircraft.
function drawInstrumentStrip(ctx, w, h, plane, mission, story, profile) {
  var fx = EL.partEffects(plane.parts);
  var feel = EL.feelTier(story.feelChain);
  var phase = EL.frontPhase(story);
  var bingoMargin = Math.round(plane.fuel) - EL.legBurnKg(EL.dist2d(plane.x, plane.z, 0, 0)) - 8 - EL.RESERVE_KG;
  var cells = [
    ['FLOAT ' + Math.round(plane.parts.float) + '%', fx.lines.float, partColour(plane.parts.float)],
    ['ENGINE ' + Math.round(plane.parts.engine) + '%', fx.lines.engine.replace('thrust down ', 'thrust −'), partColour(plane.parts.engine)],
    ['GEAR ' + Math.round(plane.parts.gear) + '%', fx.lines.gear.replace('sink limit ', 'sink '), partColour(plane.parts.gear)],
    ['GUST +' + (phase.gust + story.gustBonus), phase.id === 'landfall' ? 'THE WALL' : phase.id === 'rain' ? 'OUTER BAND' : 'OFFSHORE', '#dcebf5'],
    ['BINGO ' + (bingoMargin >= 0 ? '+' : '') + bingoMargin, 'kg over reserve', bingoMargin < 0 ? '#ff5147' : '#7dd87d'],
  ];
  var sx = 760, sw = w - sx - 18, sy = h - 214;
  hudPanel(ctx, sx, sy, sw, 52);
  var cellW = sw / cells.length;
  cells.forEach(function (cell, i) {
    var cx = sx + i * cellW + 10;
    if (i) { ctx.strokeStyle = 'rgba(160,210,240,0.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx + i * cellW, sy + 8); ctx.lineTo(sx + i * cellW, sy + 44); ctx.stroke(); }
    ctx.textAlign = 'left';
    ctx.font = '900 14.5px system-ui, sans-serif'; ctx.fillStyle = cell[2];
    ctx.fillText(cell[0], cx, sy + 17);
    ctx.font = '700 11.5px system-ui, sans-serif'; ctx.fillStyle = '#cfe6f5';
    ctx.fillText(cell[1], cx, sy + 38);
  });
  if (story.feelChain >= 4) {
    var score = Math.round(story.feelChain * 400 * feel.mult / 100) * 100;
    var sTxt = '+' + score.toLocaleString('en-US') + ' ON SPEED · ' + feel.label + ' ×' + feel.mult.toFixed(1);
    ctx.font = '900 20px system-ui, sans-serif';
    var sW = ctx.measureText(sTxt).width + 34;
    ctx.fillStyle = 'rgba(7,13,21,0.85)';
    ctx.beginPath(); ctx.roundRect(18, h - 238, sW, 38, 11); ctx.fill();
    ctx.strokeStyle = 'rgba(143,216,255,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#8fd8ff';
    ctx.fillText(sTxt, 35, h - 218);
  }
  drawRadioLine(ctx, 748, h - 176, story);
  EL.drawInstrumentPanel(ctx, 12, h - 154, w - 24, 148, plane, profile);
}

// Cockpit variant: per-part damage chips in a row above the dash, radio
// plate bottom-left, feel multiplier by the compass.
function drawPartChips(ctx, w, h, plane, story) {
  var fx = EL.partEffects(plane.parts);
  var chips = [
    ['FLOAT ' + Math.round(plane.parts.float) + '%', fx.lines.float, partColour(plane.parts.float)],
    ['ENGINE ' + Math.round(plane.parts.engine) + '%', fx.lines.engine.replace('thrust down ', 'thrust −'), partColour(plane.parts.engine)],
    ['HULL ' + Math.round(plane.parts.hull) + '%', fx.lines.hull, partColour(plane.parts.hull)],
    ['GEAR ' + Math.round(plane.parts.gear) + '%', fx.lines.gear, partColour(plane.parts.gear)],
  ];
  var sx = 362, sw = 576, sy = h - 268;
  hudPanel(ctx, sx, sy, sw, 46);
  var cellW = sw / chips.length;
  chips.forEach(function (chip, i) {
    var cx = sx + i * cellW + 12;
    if (i) { ctx.strokeStyle = 'rgba(160,210,240,0.25)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sx + i * cellW, sy + 7); ctx.lineTo(sx + i * cellW, sy + 39); ctx.stroke(); }
    ctx.textAlign = 'left';
    ctx.font = '900 16px system-ui, sans-serif'; ctx.fillStyle = chip[2];
    ctx.fillText(chip[0], cx, sy + 16);
    ctx.font = '700 12.5px system-ui, sans-serif'; ctx.fillStyle = '#cfe6f5';
    ctx.fillText(chip[1], cx, sy + 35);
  });
  // Radio plate with Tamsin's profile column, bottom-left above the dash.
  if (story.radio) {
    hudPanel(ctx, 18, h - 286, 338, 64);
    drawTamsinAvatar(ctx, 26, h - 278, 48);
    ctx.textAlign = 'left';
    ctx.font = '900 13px system-ui, sans-serif'; ctx.fillStyle = '#ffb347';
    ctx.fillText(story.radio.who, 86, h - 270);
    ctx.font = '700 14.5px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
    var words = ('“' + story.radio.text + '”').split(' '), line = '', lines = [];
    words.forEach(function (word) {
      if (ctx.measureText(line + ' ' + word).width > 254 && line) { lines.push(line); line = word; }
      else line = line ? line + ' ' + word : word;
    });
    if (line) lines.push(line);
    lines.slice(0, 2).forEach(function (ln, i) { ctx.fillText(ln, 86, h - 250 + i * 18); });
  }
  var feel = EL.feelTier(story.feelChain);
  ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#8fd8ff';
  ctx.shadowColor = 'rgba(6,20,32,0.85)'; ctx.shadowBlur = 6;
  ctx.fillText(feel.label + ' ×' + feel.mult.toFixed(1), w / 2, 168);
  ctx.shadowBlur = 0;
}

// Big phase title centre-frame on final, champion staging: the approach
// itself is the headline, distance/glideslope/xwind/sink read live below it.
function drawFinalApproach(ctx, w, plane, mission, story) {
  var target = EL.missionTarget(mission, plane);
  var distNm = EL.dist2d(plane.x, plane.z, target.x, target.z) / 1852;
  var xwind = Math.round((EL.frontPhase(story).gust + (story.gustBonus || 0)) * 1.94);
  var sinkFpm = Math.round(plane.vspeed * 196.85);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(20,8,4,0.75)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.strokeStyle = 'rgba(24,10,4,0.85)'; ctx.lineJoin = 'round';
  ctx.font = '900 54px system-ui, sans-serif'; ctx.fillStyle = '#ffb347'; ctx.lineWidth = 7;
  ctx.strokeText('FINAL APPROACH', w / 2, 222); ctx.fillText('FINAL APPROACH', w / 2, 222);
  ctx.font = '900 19px system-ui, sans-serif'; ctx.fillStyle = '#fff3d6'; ctx.lineWidth = 5;
  var sub = 'HOME STRIP · ' + distNm.toFixed(2) + ' NM · ON GLIDESLOPE · XWIND ' + xwind + ' KT';
  ctx.strokeText(sub, w / 2, 258); ctx.fillText(sub, w / 2, 258);
  ctx.font = '900 17px system-ui, sans-serif';
  ctx.fillStyle = sinkFpm < -420 ? '#ff9a8a' : '#ffd94d';
  var sinkTxt = (sinkFpm < -420 ? 'DOWNDRAUGHT ' : 'SINK ') + sinkFpm + ' FPM';
  ctx.strokeText(sinkTxt, w / 2, 284); ctx.fillText(sinkTxt, w / 2, 284);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
}

function drawRadioLine(ctx, rightX, y, story) {
  if (!story.radio) return;
  var text = story.radio.who + ': “' + story.radio.text + '”';
  ctx.font = '800 15.5px system-ui, sans-serif';
  var avatar = 34, tw = ctx.measureText(text).width + avatar + 30;
  hudPanel(ctx, rightX - tw, y - 21, tw, 42);
  drawTamsinAvatar(ctx, rightX - tw + 5, y - 17, avatar);
  ctx.textAlign = 'right'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(text, rightX - 13, y + 1);
}
EL.drawRadioLine = drawRadioLine;

// A priced decision: two big keys, what each costs, what each risks. In
// cockpit view it stacks on the right so the approach stays centre-frame;
// in chase view it sits centre as before.
function drawDecisionCard(ctx, w, h, decision, cockpit) {
  if (cockpit) {
    var cw = 310, ch = 238, x = w - cw - 18, y = 212;
    ctx.fillStyle = 'rgba(10,16,26,0.90)';
    ctx.beginPath(); ctx.roundRect(x, y, cw, ch, 14); ctx.fill();
    ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '900 15px system-ui, sans-serif'; ctx.fillStyle = '#ffb347';
    ctx.fillText('DECISION', x + 18, y + 22);
    ctx.font = '900 27px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
    ctx.fillText(decision.title.replace(' — FINAL APPROACH', ''), x + 18, y + 50);
    drawTamsinAvatar(ctx, x + 18, y + 61, 25);
    var quoteText = 'Tamsin: “' + decision.quote + '”';
    fitFont(ctx, quoteText, cw - 18 - 33 - 14, 'italic 700', 12.5); ctx.fillStyle = '#ffe9a8';
    ctx.fillText(quoteText, x + 51, y + 74);
    decision.options.forEach(function (opt, i) {
      var oy = y + 88 + i * 74, oh = 66;
      ctx.fillStyle = i === 0 ? 'rgba(46,139,87,0.32)' : 'rgba(216,84,46,0.32)';
      ctx.beginPath(); ctx.roundRect(x + 14, oy, cw - 28, oh, 10); ctx.fill();
      ctx.strokeStyle = i === 0 ? '#2e8b57' : '#d8542e'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#fff';
      ctx.fillText(opt.key, x + 28, oy + 34);
      ctx.font = '900 20px system-ui, sans-serif';
      ctx.fillText(opt.label, x + 62, oy + 20);
      ctx.font = '900 16.5px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
      ctx.fillText(opt.price, x + 62, oy + 42);
      ctx.font = '700 13.5px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
      ctx.fillText(opt.detail, x + 62, oy + 59);
    });
    return;
  }
  var cw2 = 640, ch2 = 196, x2 = w / 2 - cw2 / 2, y2 = h * 0.30;
  ctx.fillStyle = 'rgba(10,16,26,0.88)';
  ctx.beginPath(); ctx.roundRect(x2, y2, cw2, ch2, 16); ctx.fill();
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText(decision.title, w / 2, y2 + 34);
  ctx.font = 'italic 700 16px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  var chaseQuote = 'Tamsin, Ashen Tower: “' + decision.quote + '”';
  var chaseQuoteW = ctx.measureText(chaseQuote).width;
  drawTamsinAvatar(ctx, w / 2 - chaseQuoteW / 2 - 40, y2 + 49, 30);
  ctx.fillText(chaseQuote, w / 2 + 18, y2 + 64);
  decision.options.forEach(function (opt, i) {
    var ox = x2 + 24 + i * (cw2 / 2 - 12), ow = cw2 / 2 - 36, oy = y2 + 84, oh = 92;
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
  if (cockpit) return; // diamond only: FINAL APPROACH title + chips carry the words
  var lw = ctx.measureText(label).width + 28;
  // Label hangs below the marker so it never covers the ring it names
  // (closer in cockpit view, where the dash owns the lower frame).
  var labelDy = cockpit ? 22 : 54;
  ctx.beginPath(); ctx.roundRect(mx - lw / 2, my + labelDy, lw, 34, 9); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillText(label, mx, my + labelDy + 18);
}
