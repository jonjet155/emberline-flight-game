// Campaign map: the whole Ashen Coast with ten sortie nodes, their grades
// and locks, the storm front closing the frontier field with its divert
// route and fuel margin, a briefing card for the selected sortie, and
// the title. Returns { nodes, buttons } for click handling.
'use strict';
window.EL = window.EL || {};

EL.drawCampaignMap = function (ctx, w, h, save, selected, t) {
  var sea = ctx.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, '#1b5d7d'); sea.addColorStop(1, '#0f3d57');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, w, h);
  // Chart grid + compass rose for the nautical-chart feel.
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1;
  for (var gx = 0; gx < w; gx += 90) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
  for (var gy = 0; gy < h; gy += 90) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

  var mapW = w * 0.66, scale = Math.min(mapW / 10800, h / 13100);
  var ox = mapW / 2 + 85, oy = h / 2 + 78;
  // Storm front over the frontier field + the selected sortie's fuel plan.
  var profile = EL.refitProfile(save.owned);
  var frontier = EL.SORTIES[save.unlocked - 1];
  var front = frontier ? EL.frontFor(save, frontier) : null;
  var plan = EL.divertPlan(save, EL.SORTIES[selected - 1], profile);
  var toMap = function (wx, wz) { return { x: ox + wx * scale, y: oy + wz * scale }; };
  // Sparkle on the chart sea.
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  for (var i = 0; i < 90; i++) ctx.fillRect(EL.hash2(i, 3) * mapW, EL.hash2(i, 8) * h, 3, 2);

  // Islands as shaded blobs with names.
  EL.ISLANDS.forEach(function (isle) {
    var p = toMap(isle.x, isle.z), r = Math.max(16, isle.r * scale);
    ctx.fillStyle = 'rgba(240,220,170,0.9)';
    ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.12, 0, 7); ctx.fill();
    ctx.fillStyle = isle.kind === 'volcano' ? '#7d5a48' : isle.kind === 'glacier' ? '#e6f0f6'
      : isle.kind === 'canyon' ? '#c08a58' : isle.kind === 'forest' ? '#3f6b35' : '#5d8a4e';
    ctx.beginPath();
    for (var a = 0; a <= 14; a++) {
      var ang = a / 14 * Math.PI * 2;
      var rr = r * (0.82 + EL.hash2(isle.x + a, isle.z) * 0.3);
      var px = p.x + Math.cos(ang) * rr, py = p.y + Math.sin(ang) * rr * 0.86;
      a === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    if (isle.kind === 'volcano') {
      ctx.fillStyle = '#ff7a30'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.2, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(90,85,88,0.55)';
      for (var s2 = 0; s2 < 4; s2++) {
        ctx.beginPath(); ctx.ellipse(p.x + 14 + s2 * 20, p.y - 22 - s2 * 15, 17 + s2 * 7, 10 + s2 * 4, 0, 0, 7); ctx.fill();
      }
    }
    ctx.font = '600 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.shadowColor = 'rgba(6,24,36,0.85)'; ctx.shadowBlur = 4;
    // Frostbite Shelf's name sits in open sea west of the shelf: below the
    // island it would land on the Vesper Isle node. The closed field's
    // name is replaced by its FIELD CLOSED tag under the node.
    if (front && isle === front.closed) { /* tag drawn with the node */ }
    else if (isle.name === 'Frostbite Shelf') ctx.fillText(isle.name, p.x - r - 62, p.y + 2);
    else ctx.fillText(isle.name, p.x, p.y + r + 17);
    ctx.shadowBlur = 0;
  });
  // Home strip marker. The HOME tag sits west of the strip in open sea so
  // it clears the Ember Cay blob and the route lines leaving it.
  var home = toMap(0, 0);
  ctx.fillStyle = '#fff'; ctx.fillRect(home.x - 3, home.y - 16, 6, 32);
  ctx.font = '800 15px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d'; ctx.textAlign = 'right';
  ctx.shadowColor = 'rgba(6,24,36,0.85)'; ctx.shadowBlur = 4;
  ctx.fillText('HOME', home.x - 48, home.y - 20);
  ctx.shadowBlur = 0;

  // Storm front: a dark scalloped band lying across the closed field.
  // The node itself is drawn later, on top, so its number stays readable.
  if (front) {
    var fp = toMap(front.closed.x, front.closed.z);
    ctx.save();
    ctx.translate(fp.x, fp.y); ctx.rotate(-0.52);
    for (var b = -5; b <= 5; b++) {
      var bx = b * 34, br = 46 - Math.abs(b) * 4.5;
      ctx.fillStyle = 'rgba(34,44,60,0.88)';
      ctx.beginPath(); ctx.arc(bx, (b % 2 ? -13 : 11), br, 0, 7); ctx.fill();
      ctx.fillStyle = 'rgba(70,88,110,0.85)';
      ctx.beginPath(); ctx.arc(bx - 8, (b % 2 ? -24 : 0), br * 0.55, 0, 7); ctx.fill();
    }
    // Rain streaks under the band + one lightning bolt.
    ctx.strokeStyle = 'rgba(170,210,240,0.55)'; ctx.lineWidth = 2;
    for (var rn = -4; rn <= 4; rn++) {
      ctx.beginPath();
      ctx.moveTo(rn * 36 + 8, 34); ctx.lineTo(rn * 36 - 4, 58); ctx.stroke();
    }
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(58, -6); ctx.lineTo(38, 30); ctx.lineTo(52, 30); ctx.lineTo(34, 66);
    ctx.lineTo(66, 22); ctx.lineTo(52, 22); ctx.lineTo(72, -6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
    ctx.font = '900 16px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(6,24,36,0.9)'; ctx.shadowBlur = 5;
    ctx.fillStyle = '#cfe3f2';
    ctx.fillText('STORM FRONT', fp.x - 158, fp.y - 50);
    ctx.shadowBlur = 0;
  }

  // Route line through the sortie nodes in campaign order.
  ctx.strokeStyle = 'rgba(255,217,77,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([9, 8]);
  ctx.beginPath();
  EL.SORTIES.forEach(function (s, idx) {
    var isle = EL.ISLANDS[s.island], p = toMap(isle.x, isle.z);
    idx === 0 ? ctx.moveTo(home.x, home.y) : null;
    ctx.lineTo(p.x, p.y);
  });
  ctx.stroke(); ctx.setLineDash([]);

  // Divert route for the selected sortie: home -> reef lagoon -> closed
  // field, in cyan over the campaign line, arrow into the closed field.
  if (plan) {
    var altP = toMap(plan.alternate.x, plan.alternate.z);
    var destP = toMap(plan.closed.x, plan.closed.z);
    ctx.strokeStyle = '#39d5e8'; ctx.lineWidth = 4; ctx.setLineDash([11, 7]);
    // Second leg bows west of the other nodes so the whole divert
    // route stays visible instead of hiding behind them.
    var ctrl = { x: destP.x - 78, y: altP.y - 72 };
    ctx.beginPath();
    ctx.moveTo(home.x, home.y); ctx.lineTo(altP.x, altP.y);
    ctx.quadraticCurveTo(ctrl.x, ctrl.y, destP.x, destP.y);
    ctx.stroke(); ctx.setLineDash([]);
    var ang = Math.atan2(destP.y - ctrl.y, destP.x - ctrl.x);
    ctx.fillStyle = '#39d5e8';
    ctx.beginPath();
    ctx.moveTo(destP.x - Math.cos(ang) * 30, destP.y - Math.sin(ang) * 30);
    ctx.lineTo(destP.x - Math.cos(ang - 0.42) * 48, destP.y - Math.sin(ang - 0.42) * 48);
    ctx.lineTo(destP.x - Math.cos(ang + 0.42) * 48, destP.y - Math.sin(ang + 0.42) * 48);
    ctx.closePath(); ctx.fill();
    // Waypoint ring + tag at the lagoon.
    ctx.strokeStyle = '#39d5e8'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(altP.x, altP.y, 36, 0, 7); ctx.stroke();
    ctx.font = '900 15px system-ui, sans-serif'; ctx.textAlign = 'center';
    var tag = 'DIVERT VIA ' + plan.alternate.name.toUpperCase();
    var tagW = ctx.measureText(tag).width + 22;
    ctx.fillStyle = 'rgba(8,44,58,0.92)';
    ctx.beginPath(); ctx.roundRect(altP.x - tagW / 2, altP.y + 58, tagW, 26, 8); ctx.fill();
    ctx.strokeStyle = '#39d5e8'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#aeeaf5';
    ctx.fillText(tag, altP.x, altP.y + 72);
  }

  // Sortie nodes: number, lock or grade, selection ring.
  var nodes = [];
  EL.SORTIES.forEach(function (s) {
    var isle = EL.ISLANDS[s.island], p = toMap(isle.x, isle.z);
    var locked = s.n > save.unlocked;
    var grade = save.grades[s.n];
    nodes.push({ x: p.x, y: p.y, r: 27, sortie: s.n });
    if (s.n === selected) {
      ctx.strokeStyle = '#ffd94d'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(p.x, p.y, 34 + Math.sin(t * 4) * 3, 0, 7); ctx.stroke();
    }
    var closed = front && s.n === save.unlocked;
    ctx.fillStyle = locked ? '#5a6672' : closed ? '#b03a2e' : grade ? '#2e8b57' : '#d8542e';
    ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    if (locked) {
      ctx.font = '800 19px system-ui, sans-serif'; ctx.fillText('🔒', p.x, p.y - 6);
      ctx.font = '900 15px system-ui, sans-serif'; ctx.fillText(String(s.n), p.x, p.y + 15);
    } else {
      ctx.font = '900 24px system-ui, sans-serif'; ctx.fillText(String(s.n), p.x, p.y + (grade ? -4 : 1));
      if (grade) { ctx.font = '900 17px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8'; ctx.fillText('★ ' + grade, p.x, p.y + 16); }
    }
    if (closed) {
      // ✕ badge: this field cannot be flown to directly.
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(p.x + 21, p.y - 21, 13, 0, 7); ctx.fill();
      ctx.strokeStyle = '#b03a2e'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(p.x + 15, p.y - 27); ctx.lineTo(p.x + 27, p.y - 15);
      ctx.moveTo(p.x + 27, p.y - 27); ctx.lineTo(p.x + 15, p.y - 15);
      ctx.stroke();
      ctx.font = '900 15px system-ui, sans-serif'; ctx.fillStyle = '#ffb199';
      ctx.shadowColor = 'rgba(6,24,36,0.9)'; ctx.shadowBlur = 5;
      ctx.fillText(front.closed.name.toUpperCase() + ' FIELD CLOSED', p.x - 52, p.y + 64);
      ctx.shadowBlur = 0;
    }
  });

  // Title block, slim and top-left.
  ctx.textAlign = 'left';
  ctx.font = '900 44px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('EMBERLINE', 34, 58);
  ctx.font = '700 20px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('Ten Sorties over the Ashen Coast', 36, 90);
  ctx.font = '600 17px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
  ctx.fillText('10 sorties · 20 stages · 18 refits · 20 feats', 36, 118);

  // Briefing card for the selected sortie. When the front closes this
  // field the card becomes the decision: fuel planner margin first,
  // then divert vs push buttons (also clickable, returned to the caller).
  var s = EL.SORTIES[selected - 1];
  var cardX = w * 0.685, cardY = 96, cardW = w - cardX - 30;
  var buttons = [];
  EL.hudPanel(ctx, cardX, cardY, cardW, 470);
  ctx.textAlign = 'left';
  ctx.font = '800 19px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
  ctx.fillText('SORTIE ' + s.n + ' OF 10 · ' + s.time.toUpperCase() + ' · WIND ' + s.wind + ' m/s', cardX + 24, cardY + 38);
  ctx.font = '900 34px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  wrapText(ctx, s.name, cardX + 24, cardY + 80, cardW - 48, 38, 2);
  if (plan) {
    ctx.font = '600 18px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
    wrapText(ctx, s.brief, cardX + 24, cardY + 124, cardW - 48, 25, 3);
    ctx.font = '800 19px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
    ctx.fillText('Stage 1: ' + s.goal, cardX + 24, cardY + 202);
    ctx.fillStyle = '#b9d4e6';
    ctx.fillText('Stage 2: Return & graded landing', cardX + 24, cardY + 228);
    // Decision box: closed field, divert route, fuel margin, push terms.
    ctx.fillStyle = 'rgba(176,58,46,0.20)';
    ctx.beginPath(); ctx.roundRect(cardX + 20, cardY + 244, cardW - 40, 140, 12); ctx.fill();
    ctx.strokeStyle = '#ff7a5c'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '900 19px system-ui, sans-serif'; ctx.fillStyle = '#ffb199';
    ctx.fillText('⚠ ' + plan.closed.name.toUpperCase() + ' FIELD CLOSED', cardX + 36, cardY + 270);
    ctx.font = '700 17px system-ui, sans-serif'; ctx.fillStyle = '#aeeaf5';
    ctx.fillText('DIVERT via ' + plan.alternate.name + ' · ' + plan.divertKm.toFixed(1) + ' km', cardX + 36, cardY + 296);
    ctx.font = '900 20px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText('FUEL PLANNER ' + plan.fuelNeed + '/' + plan.fuelCap, cardX + 36, cardY + 324);
    ctx.fillStyle = plan.enough ? '#7ee787' : '#ff7a5c';
    ctx.fillText('margin ' + (plan.margin >= 0 ? '+' : '') + plan.margin +
      (plan.enough ? ' ✓ ENOUGH' : ' ✕ NOT ENOUGH'), cardX + 36, cardY + 350);
    ctx.font = '700 16px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
    ctx.fillText('Push: +' + plan.pushWind + ' m/s gusts, +30% reward', cardX + 36, cardY + 374);
    ctx.font = '700 19px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText('Reward ' + s.reward + ' cr', cardX + 24, cardY + 400);
    var bw = (cardW - 60) / 2;
    ctx.fillStyle = plan.enough ? '#1599b5' : '#5a6672';
    ctx.beginPath(); ctx.roundRect(cardX + 24, cardY + 412, bw, 44, 10); ctx.fill();
    ctx.fillStyle = '#d8542e';
    ctx.beginPath(); ctx.roundRect(cardX + 36 + bw, cardY + 412, bw, 44, 10); ctx.fill();
    ctx.font = '900 18px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(plan.enough ? 'D · DIVERT' : 'D · NO FUEL', cardX + 24 + bw / 2, cardY + 435);
    ctx.fillText('P · PUSH FRONT', cardX + 36 + bw * 1.5, cardY + 435);
    buttons.push({ x: cardX + 24, y: cardY + 412, w: bw, h: 44, mode: 'divert' });
    buttons.push({ x: cardX + 36 + bw, y: cardY + 412, w: bw, h: 44, mode: 'push' });
  } else {
    ctx.font = '600 19px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
    wrapText(ctx, s.brief, cardX + 24, cardY + 168, cardW - 48, 27, 5);
    ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
    ctx.fillText('Stage 1: ' + s.goal, cardX + 24, cardY + 322);
    ctx.fillStyle = '#b9d4e6';
    ctx.fillText('Stage 2: Return & graded landing', cardX + 24, cardY + 352);
    ctx.font = '700 19px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    ctx.fillText('Reward ' + s.reward + ' cr' + (save.grades[s.n] ? '   ·   Best grade ★ ' + save.grades[s.n] : ''), cardX + 24, cardY + 392);
    var lockedSel = s.n > save.unlocked;
    ctx.fillStyle = lockedSel ? '#5a6672' : '#d8542e';
    ctx.beginPath(); ctx.roundRect(cardX + 24, cardY + 412, cardW - 48, 44, 10); ctx.fill();
    ctx.font = '900 22px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
    ctx.fillText(lockedSel ? '🔒 LOCKED — clear sortie ' + (s.n - 1) : '▶  FLY  (Enter)', cardX + cardW / 2, cardY + 435);
  }

  // Footer: credits, feats, controls.
  ctx.textAlign = 'left'; ctx.font = '800 21px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('⛁ ' + save.credits + ' credits', 34, h - 64);
  ctx.fillStyle = '#dcebf5'; ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('★ Feats ' + EL.featsDone(save) + '/20    🔧 Refits ' + save.stats.refitsOwned + '/18    [H] Hangar', 34, h - 32);
  ctx.textAlign = 'right'; ctx.font = '600 16px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText(plan ? 'D divert · P push the front · H hangar · M mute'
                    : 'Click a node or ← → · Enter fly · H hangar · M mute', w - 30, h - 32);
  return { nodes: nodes, buttons: buttons };
};

function wrapText(ctx, text, x, y, maxW, lineH, maxLines) {
  var words = text.split(' '), line = '', lines = 0;
  for (var i = 0; i < words.length; i++) {
    var test = line ? line + ' ' + words[i] : words[i];
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lineH); lines++; line = words[i];
      if (lines >= maxLines) return;
    } else line = test;
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lineH);
}
EL.wrapText = wrapText;
