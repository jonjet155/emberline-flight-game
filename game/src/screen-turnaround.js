// Turnaround screen: between sorties Mara Voss can do exactly one job —
// refuel, repair the worst part, or fit a refit — and every job pays its
// minutes off the same ash-front clock. Sortie board, airframe diagram with
// per-part condition and consequences, and the pick-1-of-3 cards.
'use strict';
window.EL = window.EL || {};

function partColourT(v) { return v < 45 ? '#ff5147' : v < 70 ? '#ffb347' : v < 85 ? '#ffd94d' : '#7dd87d'; }

EL.drawTurnaround = function (ctx, w, h, save, story, profile, t) {
  var bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2b3542'); bg.addColorStop(0.72, '#1d242e'); bg.addColorStop(1, '#141a21');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(160,175,195,0.18)'; ctx.lineWidth = 10;
  for (var i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.arc(w / 2, h * 1.04, w * (0.34 + i * 0.13), Math.PI, 0); ctx.stroke();
  }
  for (var lamp = 0; lamp < 4; lamp++) {
    var lx = w * (0.16 + lamp * 0.22), ly = 40;
    var glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 120);
    glow.addColorStop(0, 'rgba(255,205,120,0.45)'); glow.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 120, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.arc(lx, ly, 6, 0, 7); ctx.fill();
  }
  ctx.textBaseline = 'middle';

  // Title, mechanic, and the same front clock as every other screen.
  ctx.textAlign = 'left';
  ctx.font = '900 44px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('TURNAROUND — ' + EL.PLANE_NAME, 34, 46);
  ctx.font = 'italic 700 17.5px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Mara Voss, chief mechanic: “' + EL.QUOTES.mechanicTurnaround + '”', 36, 80);
  ctx.font = '700 17px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
  ctx.fillText('One job only. Every minute on the ramp is weather.', 36, 108);
  EL.drawFrontClock(ctx, w - 226, 16, story);
  ctx.textAlign = 'right'; ctx.font = '900 24px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('⛁ ' + save.credits + ' credits', w - 40, 100);

  drawSortieBoard(ctx, 34, 132, 292, 478, save);
  drawAirframe(ctx, 346, 132, 430, 478, story, profile, save);
  var cards = drawPickCards(ctx, 796, 132, 450, save, story, profile);

  // Bottom strip: radio state + controls.
  EL.hudPanel(ctx, 34, 626, w - 68, 62);
  ctx.textAlign = 'left'; ctx.font = '700 16.5px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(story.radio.who + ': “' + story.radio.text + '”', 54, 648);
  ctx.font = '600 15.5px system-ui, sans-serif'; ctx.fillStyle = '#b9d4e6';
  ctx.fillText(story.turnaroundPicked
    ? 'Job done — front landfall in ' + EL.fmtClock(story.frontSec) + '. Enter: campaign map.'
    : 'Keys 1 / 2 / 3 pick the one job · Q skip to map (no job done)', 54, 674);
  ctx.textAlign = 'right'; ctx.font = '800 17px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('EMBERLINE · Ashen Coast', w - 54, 660);
  return cards;
};

function drawSortieBoard(ctx, x, y, w, h, save) {
  EL.hudPanel(ctx, x, y, w, h);
  ctx.textAlign = 'left';
  ctx.font = '900 19px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('SORTIE BOARD', x + 18, y + 28);
  ctx.font = '600 14.5px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
  ctx.fillText('10 sorties · 20 stages · SAVE SLOT 1', x + 18, y + 52);
  EL.SORTIES.forEach(function (s, i) {
    var ry = y + 78 + i * 40;
    var grade = save.grades[s.n];
    var locked = s.n > save.unlocked;
    if (i) { ctx.strokeStyle = 'rgba(160,210,240,0.14)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x + 16, ry - 20); ctx.lineTo(x + w - 16, ry - 20); ctx.stroke(); }
    ctx.fillStyle = locked ? '#5a6672' : grade ? '#2e8b57' : '#d8542e';
    ctx.beginPath(); ctx.arc(x + 30, ry, 14, 0, 7); ctx.fill();
    ctx.textAlign = 'center'; ctx.font = '900 15px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(locked ? '🔒' : String(s.n), x + 30, ry + 1);
    ctx.textAlign = 'left'; ctx.font = '800 15.5px system-ui, sans-serif';
    ctx.fillStyle = locked ? '#8fa8bc' : '#fff';
    ctx.fillText(s.name, x + 54, ry);
    ctx.textAlign = 'right'; ctx.font = '900 14px system-ui, sans-serif';
    ctx.fillStyle = grade ? '#ffe9a8' : locked ? '#5a6672' : '#ffb347';
    ctx.fillText(grade ? '★ ' + grade : locked ? 'LOCKED' : 'NEXT', x + w - 16, ry);
  });
}

function drawAirframe(ctx, x, y, w, h, story, profile, save) {
  EL.hudPanel(ctx, x, y, w, h);
  var fx = EL.partEffects(story.parts);
  ctx.textAlign = 'left';
  ctx.font = '900 19px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('AIRFRAME — ' + EL.PLANE_NAME, x + 18, y + 28);
  ctx.font = '600 14.5px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
  ctx.fillText('condition % and what it does to the flying', x + 18, y + 52);

  var cx = x + w / 2, cy = y + 248;
  // Wings, fuselage, floats, engine, gear — each tinted by its condition.
  ctx.fillStyle = '#f3ead8';
  ctx.beginPath();
  ctx.moveTo(cx - 168, cy - 8); ctx.lineTo(cx - 24, cy - 34); ctx.lineTo(cx + 24, cy - 34);
  ctx.lineTo(cx + 168, cy - 8); ctx.lineTo(cx + 160, cy + 22); ctx.lineTo(cx - 160, cy + 22);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d8542e';
  ctx.fillRect(cx - 168, cy - 8, 28, 26); ctx.fillRect(cx + 140, cy - 8, 28, 26);
  var hullGrad = ctx.createLinearGradient(0, cy - 150, 0, cy + 150);
  hullGrad.addColorStop(0, '#fbf5e6'); hullGrad.addColorStop(1, '#d9c49c');
  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 148);
  ctx.bezierCurveTo(cx + 34, cy - 90, cx + 36, cy + 40, cx + 16, cy + 128);
  ctx.lineTo(cx - 16, cy + 128);
  ctx.bezierCurveTo(cx - 36, cy + 40, cx - 34, cy - 90, cx, cy - 148);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = partColourT(story.parts.hull); ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#4d7d99';
  ctx.beginPath(); ctx.ellipse(cx, cy - 62, 20, 42, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#f3ead8';
  ctx.beginPath();
  ctx.moveTo(cx - 62, cy + 118); ctx.lineTo(cx, cy + 100); ctx.lineTo(cx + 62, cy + 118);
  ctx.lineTo(cx + 56, cy + 140); ctx.lineTo(cx - 56, cy + 140); ctx.closePath(); ctx.fill();
  // Floats (the bent one is the story) and gear wheels.
  [-1, 1].forEach(function (side) {
    ctx.strokeStyle = '#6b5844'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(cx + side * 22, cy + 6); ctx.lineTo(cx + side * 62, cy + 44); ctx.stroke();
    ctx.fillStyle = partColourT(story.parts.float);
    ctx.beginPath(); ctx.ellipse(cx + side * 64, cy + 58, 13, 52, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(40,30,20,0.55)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = partColourT(story.parts.gear);
    ctx.beginPath(); ctx.arc(cx + side * 64, cy + 118, 12, 0, 7); ctx.fill();
    ctx.fillStyle = '#22252b'; ctx.beginPath(); ctx.arc(cx + side * 64, cy + 118, 6, 0, 7); ctx.fill();
  });
  // Engine cowling + prop disc.
  ctx.fillStyle = partColourT(story.parts.engine);
  ctx.beginPath(); ctx.ellipse(cx, cy - 140, 24, 18, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(50,42,34,0.8)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(cx - 46, cy - 152); ctx.lineTo(cx + 46, cy - 128); ctx.stroke();

  // Callouts with leader lines: part, %, consequence in one breath.
  var callouts = [
    { part: 'engine', bx: cx - 86, by: y + 66, tx: cx, ty: cy - 140 },
    { part: 'float', bx: x + 10, by: cy - 38, tx: cx - 64, ty: cy + 58 },
    { part: 'hull', bx: x + w - 162, by: cy - 88, tx: cx + 30, ty: cy + 10 },
    { part: 'gear', bx: x + w - 162, by: cy + 112, tx: cx + 64, ty: cy + 118 },
  ];
  callouts.forEach(function (c) {
    ctx.strokeStyle = 'rgba(255,217,77,0.65)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(c.bx + 74, c.by + 24); ctx.lineTo(c.tx, c.ty); ctx.stroke();
    ctx.fillStyle = 'rgba(10,18,28,0.82)';
    ctx.beginPath(); ctx.roundRect(c.bx, c.by, 148, 48, 9); ctx.fill();
    ctx.strokeStyle = partColourT(story.parts[c.part]); ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = '900 17px system-ui, sans-serif'; ctx.fillStyle = partColourT(story.parts[c.part]);
    ctx.fillText(c.part.toUpperCase() + ' ' + Math.round(story.parts[c.part]) + '%', c.bx + 74, c.by + 16);
    ctx.font = '600 13px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
    ctx.fillText(fx.lines[c.part], c.bx + 74, c.by + 35);
  });

  var fuelNow = Math.round(story.fuelKg == null ? profile.fuelCap : story.fuelKg);
  ctx.textAlign = 'center';
  ctx.font = '800 17px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('Fuel ' + fuelNow + ' / ' + profile.fuelCap + ' kg · reserve ' + EL.RESERVE_KG +
               ' kg · reward ×' + story.rewardMult.toFixed(1) +
               (story.gustBonus ? ' · gust +' + story.gustBonus : ''), cx, y + h - 42);
  var overall = Math.round((story.parts.float + story.parts.engine + story.parts.hull + story.parts.gear) / 4);
  var refitsOwned = save ? Object.keys(save.owned).filter(function (k) { return save.owned[k]; }).length : 0;
  ctx.font = '700 15px system-ui, sans-serif'; ctx.fillStyle = '#cfe6f5';
  ctx.fillText((story.route === 'divert-lantern' ? 'Route: divert via Lantern Reef'
    : story.route === 'push' ? 'Route: push through the gust front'
    : 'Route: direct, fields permitting') +
    ' · Airframe ' + overall + '% · Refits ' + refitsOwned + '/18', cx, y + h - 16);
}

function drawPickCards(ctx, x, y, w, save, story, profile) {
  ctx.textAlign = 'left';
  ctx.font = '900 30px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('PICK 1 OF 3', x, y + 24);
  ctx.font = '700 16px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
  ctx.fillText('the other two do not happen', x + 196, y + 26);
  var options = EL.turnaroundOptions(story, save, profile);
  var cards = [];
  options.forEach(function (opt, i) {
    var cy = y + 52 + i * 142, ch = 128;
    cards.push({ x: x, y: cy, w: w, h: ch, id: opt.id });
    var picked = story.turnaroundPicked === opt.id;
    var lockedOut = story.turnaroundPicked && !picked;
    ctx.fillStyle = picked ? 'rgba(46,139,87,0.32)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.roundRect(x, cy, w, ch, 14); ctx.fill();
    ctx.strokeStyle = picked ? '#2e8b57' : lockedOut ? 'rgba(120,135,150,0.35)' : '#ffb347';
    ctx.lineWidth = picked ? 3.5 : 2.2; ctx.stroke();
    ctx.globalAlpha = lockedOut ? 0.45 : 1;
    ctx.textAlign = 'center';
    ctx.font = '900 40px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(opt.key, x + 42, cy + 52);
    ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
    ctx.fillText('KEY', x + 42, cy + 84);
    ctx.textAlign = 'left';
    ctx.font = '900 23px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText(opt.label, x + 84, cy + 38);
    ctx.font = '600 17px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
    ctx.fillText(opt.detail, x + 84, cy + 70);
    ctx.font = 'italic 600 14.5px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Mara: “' + opt.quote + '”', x + 84, cy + 98);
    ctx.textAlign = 'right';
    ctx.font = '900 31px system-ui, sans-serif'; ctx.fillStyle = '#ff8a7a';
    ctx.fillText('−' + opt.minutes + ':00', x + w - 22, cy + 40);
    ctx.font = '700 14px system-ui, sans-serif'; ctx.fillStyle = '#b9d4e6';
    ctx.fillText(picked ? '✓ PICKED' : lockedOut ? 'not done' :
      'front → ' + EL.fmtClock(Math.max(0, story.frontSec - opt.minutes * 60)), x + w - 22, cy + 72);
    ctx.globalAlpha = 1;
  });
  return cards;
}
