// Campaign map: the whole Ashen Coast with ten sortie nodes, their grades
// and locks, a briefing card for the selected sortie, and the title.
'use strict';
window.EL = window.EL || {};

EL.drawCampaignMap = function (ctx, w, h, save, selected, t, story) {
  var sea = ctx.createLinearGradient(0, 0, 0, h);
  sea.addColorStop(0, '#1b5d7d'); sea.addColorStop(1, '#0f3d57');
  ctx.fillStyle = sea; ctx.fillRect(0, 0, w, h);
  // Chart grid + compass rose for the nautical-chart feel.
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 1;
  for (var gx = 0; gx < w; gx += 90) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
  for (var gy = 0; gy < h; gy += 90) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

  var mapW = w * 0.66, scale = Math.min(mapW / 10800, h / 12400);
  var ox = mapW / 2 + 85, oy = h / 2 + 66;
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
    // island it would land on the Vesper Isle node.
    if (isle.name === 'Frostbite Shelf') ctx.fillText(isle.name, p.x - r - 62, p.y + 2);
    else if (isle.name === 'Vesper Isle') { ctx.textAlign = 'right'; ctx.fillText(isle.name, p.x - r - 34, p.y + 2); ctx.textAlign = 'center'; }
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

  // Route line through the sortie nodes in campaign order.
  ctx.strokeStyle = 'rgba(255,217,77,0.55)'; ctx.lineWidth = 3; ctx.setLineDash([9, 8]);
  ctx.beginPath();
  EL.SORTIES.forEach(function (s, idx) {
    var isle = EL.ISLANDS[s.island], p = toMap(isle.x, isle.z);
    idx === 0 ? ctx.moveTo(home.x, home.y) : null;
    ctx.lineTo(p.x, p.y);
  });
  ctx.stroke(); ctx.setLineDash([]);

  // The decision on this map: the ash front has closed Vesper Isle, so the
  // way home is the cyan divert via Lantern Reef — or push through the gust.
  var vesper = toMap(EL.ISLANDS[7].x, EL.ISLANDS[7].z);
  var lantern = toMap(EL.ISLANDS[4].x, EL.ISLANDS[4].z);
  if (story) {
    ctx.strokeStyle = '#37e0e8'; ctx.lineWidth = 5; ctx.setLineDash([14, 9]);
    ctx.beginPath(); ctx.moveTo(vesper.x, vesper.y); ctx.lineTo(lantern.x, lantern.y);
    ctx.lineTo(home.x, home.y); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#37e0e8'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(lantern.x, lantern.y, 40, 0, 7); ctx.stroke();
    ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#a8f4f8';
    ctx.shadowColor = 'rgba(6,24,36,0.9)'; ctx.shadowBlur = 5;
    ctx.fillText('DIVERT VIA', lantern.x - 50, lantern.y - 34);
    ctx.fillText('LANTERN REEF', lantern.x - 50, lantern.y - 14);
    ctx.shadowBlur = 0;
    // Ash-front band sitting on Vesper: dark billows + hatch + closed tag.
    for (var fb = 0; fb < 9; fb++) {
      var fbx = vesper.x - 92 + fb * 24, fby = vesper.y - 46 + EL.hash2(fb, 17) * 28;
      ctx.fillStyle = 'rgba(46,42,50,' + (0.55 + EL.hash2(fb, 19) * 0.3) + ')';
      ctx.beginPath(); ctx.ellipse(fbx, fby, 44, 27, 0, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255,81,71,0.85)'; ctx.lineWidth = 3;
    for (var fh = -3; fh <= 3; fh++) {
      ctx.beginPath();
      ctx.moveTo(vesper.x + fh * 26 - 16, vesper.y - 52);
      ctx.lineTo(vesper.x + fh * 26 + 10, vesper.y - 16);
      ctx.stroke();
    }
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
    ctx.fillStyle = locked ? '#5a6672' : grade ? '#2e8b57' : '#d8542e';
    ctx.beginPath(); ctx.arc(p.x, p.y, 26, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    if (locked) { ctx.font = '800 21px system-ui, sans-serif'; ctx.fillText('🔒', p.x, p.y + 1); }
    else {
      ctx.font = '900 24px system-ui, sans-serif'; ctx.fillText(String(s.n), p.x, p.y + (grade ? -4 : 1));
      if (grade) { ctx.font = '900 17px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8'; ctx.fillText('★ ' + grade, p.x, p.y + 16); }
    }
  });

  if (story) {
    // Closed-field tag under the Vesper node, clear of its island name.
    ctx.fillStyle = '#c22e24';
    ctx.beginPath(); ctx.roundRect(vesper.x - 74, vesper.y + 86, 148, 32, 8); ctx.fill();
    ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
    ctx.fillText('✕ FIELD CLOSED', vesper.x, vesper.y + 103);
    EL.drawFrontClock(ctx, w * 0.50, 22, story);
  }

  // Title block, slim and top-left.
  ctx.textAlign = 'left';
  ctx.font = '900 56px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('EMBERLINE', 34, 62);
  ctx.font = '800 23px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('Ten Sorties over the Ashen Coast', 36, 98);
  ctx.font = '700 19px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
  ctx.fillText('10 sorties · 20 stages · 18 refits · 20 feats', 36, 128);

  // Briefing card for the selected sortie, with the fuel planner decision.
  var s = EL.SORTIES[selected - 1];
  var cardX = w * 0.685, cardY = 96, cardW = w - cardX - 30;
  EL.hudPanel(ctx, cardX, cardY, cardW, 552);
  ctx.textAlign = 'left';
  var cardHead = 'SORTIE ' + s.n + ' OF 10 · ' + s.time.toUpperCase() + ' · WIND ' + s.wind + ' m/s';
  EL.fitFont(ctx, cardHead, cardW - 48, '800', 19); ctx.fillStyle = '#9fc3da';
  ctx.fillText(cardHead, cardX + 24, cardY + 36);
  ctx.font = '900 33px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  wrapText(ctx, s.name, cardX + 24, cardY + 76, cardW - 48, 37, 2);
  ctx.font = '600 18px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
  wrapText(ctx, s.brief, cardX + 24, cardY + 140, cardW - 48, 25, 4);
  EL.fitFont(ctx, 'Stage 1: ' + s.goal, cardW - 48, '800', 19); ctx.fillStyle = '#ffd94d';
  ctx.fillText('Stage 1: ' + s.goal, cardX + 24, cardY + 240);
  EL.fitFont(ctx, 'Stage 2: Return & graded landing', cardW - 48, '800', 19);
  ctx.fillStyle = '#b9d4e6';
  ctx.fillText('Stage 2: Return & graded landing', cardX + 24, cardY + 266);
  ctx.font = '700 18px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('Reward ' + s.reward + ' cr' + (save.grades[s.n] ? '   ·   Best grade ★ ' + save.grades[s.n] : ''), cardX + 24, cardY + 292);

  var buttons = [];
  if (story) {
    var plan = EL.divertPlan(story, EL.ISLANDS[s.island]);
    var py = cardY + 312;
    ctx.fillStyle = 'rgba(55,224,232,0.10)';
    ctx.beginPath(); ctx.roundRect(cardX + 18, py, cardW - 36, 118, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(55,224,232,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.font = '900 19px system-ui, sans-serif'; ctx.fillStyle = '#a8f4f8'; ctx.textAlign = 'left';
    ctx.fillText('FUEL PLANNER — ' + EL.PLANE_NAME, cardX + 34, py + 24);
    ctx.font = '600 16.5px system-ui, sans-serif'; ctx.fillStyle = '#dcebf5';
    ctx.fillText('Fuel ' + plan.fuelKg + ' kg · leg ' + plan.legKg +
                 ' kg · reserve ' + plan.reserveKg + ' kg', cardX + 34, py + 48);
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillStyle = plan.marginKg < 0 ? '#ff5147' : '#7dd87d';
    ctx.fillText('MARGIN ' + (plan.marginKg >= 0 ? '+' : '') + plan.marginKg + ' kg', cardX + 34, py + 82);
    ctx.font = '600 14.5px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
    ctx.fillText(plan.fieldClosed ? 'Vesper field closed by the front' : 'direct field still open', cardX + 34, py + 104);
    // D divert / P push buttons, priced on their faces.
    var bw3 = (cardW - 60) / 2, by3 = py + 128;
    [['divert', 'D  DIVERT', 'via Lantern Reef · −4:00', '#1b7f8c'],
     ['push', 'P  PUSH', 'gust +9 · reward ×1.3', '#d8542e']].forEach(function (b, i) {
      var bx3 = cardX + 18 + i * (bw3 + 12);
      buttons.push({ x: bx3, y: by3, w: bw3, h: 48, id: b[0] });
      ctx.fillStyle = b[3];
      ctx.beginPath(); ctx.roundRect(bx3, by3, bw3, 48, 10); ctx.fill();
      ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
      ctx.font = '900 20px system-ui, sans-serif';
      ctx.fillText(b[1], bx3 + bw3 / 2, by3 + 18);
      ctx.font = '600 13.5px system-ui, sans-serif';
      ctx.fillText(b[2], bx3 + bw3 / 2, by3 + 37);
    });
  }
  var lockedSel = s.n > save.unlocked;
  ctx.fillStyle = lockedSel ? '#5a6672' : '#d8542e';
  ctx.beginPath(); ctx.roundRect(cardX + 24, cardY + 496, cardW - 48, 44, 10); ctx.fill();
  ctx.font = '900 22px system-ui, sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center';
  ctx.fillText(lockedSel ? '🔒 LOCKED — clear sortie ' + (s.n - 1) : '▶  FLY  (Enter)', cardX + cardW / 2, cardY + 519);

  if (story) {
    // Radio plate with Tamsin's profile column, bottom-left.
    EL.hudPanel(ctx, 24, h - 144, 450, 66);
    EL.drawTamsinAvatar(ctx, 33, h - 135, 48);
    ctx.textAlign = 'left'; ctx.font = 'italic 700 15px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Tamsin, Ashen Tower: “Vesper field is closed.', 93, h - 119);
    ctx.fillText('Lantern Reef is your way home, Ember 07.”', 93, h - 96);
  }

  // Footer: credits, feats, controls.
  ctx.textAlign = 'left'; ctx.font = '800 21px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('⛁ ' + save.credits + ' credits', 34, h - 64);
  ctx.fillStyle = '#dcebf5'; ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('★ Feats ' + EL.featsDone(save) + '/20    🔧 Refits ' + save.stats.refitsOwned + '/18    [H] Hangar', 34, h - 32);
  ctx.textAlign = 'right'; ctx.font = '600 16px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('← → sortie · Enter fly · D divert · P push · H hangar', w - 30, h - 32);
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
