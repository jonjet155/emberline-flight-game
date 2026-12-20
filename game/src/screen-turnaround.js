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

  // Bottom strip: Tamsin's profile column + radio state + controls.
  EL.hudPanel(ctx, 34, 626, w - 68, 62);
  EL.drawTamsinAvatar(ctx, 44, 634, 46);
  ctx.textAlign = 'left'; ctx.font = '700 15.5px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText(story.radio.who + ': “' + story.radio.text + '”', 104, 648);
  ctx.font = '600 15px system-ui, sans-serif'; ctx.fillStyle = '#b9d4e6';
  ctx.fillText(story.turnaroundPicked
    ? 'Job done — front landfall in ' + EL.fmtClock(story.frontSec) + '. Enter: campaign map.'
    : 'Keys 1 / 2 / 3 pick the one job · Q skip to map (no job done)', 104, 674);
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
  var overall = Math.round((story.parts.float + story.parts.engine + story.parts.hull + story.parts.gear) / 4);
  ctx.textAlign = 'left';
  ctx.font = '900 19px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('AIRFRAME — ' + EL.PLANE_NAME, x + 18, y + 28);
  ctx.textAlign = 'right'; ctx.font = '900 22px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText(overall + '%', x + w - 18, y + 28);
  ctx.textAlign = 'left';
  ctx.font = '600 14.5px system-ui, sans-serif'; ctx.fillStyle = '#9fc3da';
  ctx.fillText('on the ramp · condition % and what it does to the flying', x + 18, y + 52);

  // Hangar mouth behind her: dusk sky, coast hills, warm ramp light.
  ctx.save();
  ctx.beginPath(); ctx.roundRect(x + 8, y + 64, w - 16, h - 150, 10); ctx.clip();
  var sky = ctx.createLinearGradient(0, y + 64, 0, y + 300);
  sky.addColorStop(0, '#3d4a72'); sky.addColorStop(0.55, '#b85c4e'); sky.addColorStop(1, '#f0a35e');
  ctx.fillStyle = sky; ctx.fillRect(x + 8, y + 64, w - 16, 240);
  ctx.fillStyle = '#ffe0ae';
  ctx.beginPath(); ctx.arc(x + w - 88, y + 150, 26, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(52,64,58,0.85)';
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 268); ctx.quadraticCurveTo(x + 110, y + 196, x + 220, y + 252);
  ctx.quadraticCurveTo(x + 320, y + 300, x + w - 8, y + 240);
  ctx.lineTo(x + w - 8, y + 304); ctx.lineTo(x + 8, y + 304); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(38,52,66,0.9)';
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 292); ctx.quadraticCurveTo(x + 150, y + 238, x + 300, y + 288);
  ctx.lineTo(x + w - 8, y + 282); ctx.lineTo(x + w - 8, y + 310); ctx.lineTo(x + 8, y + 310);
  ctx.closePath(); ctx.fill();
  // Ramp concrete with perspective seams and a painted parking line.
  var ramp = ctx.createLinearGradient(0, y + 296, 0, y + h - 86);
  ramp.addColorStop(0, '#9a8468'); ramp.addColorStop(1, '#6e5a42');
  ctx.fillStyle = ramp;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 300); ctx.lineTo(x + w - 8, y + 292);
  ctx.lineTo(x + w - 8, y + h - 86); ctx.lineTo(x + 8, y + h - 86); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,44,28,0.45)'; ctx.lineWidth = 2;
  for (var seam = 0; seam < 5; seam++) {
    ctx.beginPath();
    ctx.moveTo(x + 40 + seam * 92, y + 300);
    ctx.lineTo(x + 6 + seam * 108, y + h - 86); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,217,77,0.75)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + 26, y + h - 118); ctx.lineTo(x + w - 26, y + h - 132); ctx.stroke();
  // Crates, fuel drum and a ladder waiting for Mara's one job.
  ctx.fillStyle = '#7a5c38'; ctx.fillRect(x + 24, y + h - 168, 46, 40);
  ctx.fillStyle = '#8f6d42'; ctx.fillRect(x + 34, y + h - 200, 38, 34);
  ctx.strokeStyle = 'rgba(50,34,18,0.6)'; ctx.lineWidth = 2;
  ctx.strokeRect(x + 24, y + h - 168, 46, 40); ctx.strokeRect(x + 34, y + h - 200, 38, 34);
  ctx.fillStyle = '#b84a2e';
  ctx.beginPath(); ctx.roundRect(x + w - 62, y + h - 176, 34, 52, 6); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,190,0.5)'; ctx.fillRect(x + w - 58, y + h - 176, 7, 52);
  ctx.strokeStyle = '#4a3826'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x + w - 96, y + h - 124); ctx.lineTo(x + w - 76, y + h - 216); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w - 74, y + h - 124); ctx.lineTo(x + w - 58, y + h - 216); ctx.stroke();
  ctx.lineWidth = 3;
  for (var rung = 0; rung < 4; rung++) {
    ctx.beginPath();
    ctx.moveTo(x + w - 92 + rung * 5, y + h - 146 - rung * 22);
    ctx.lineTo(x + w - 70 + rung * 4, y + h - 146 - rung * 22); ctx.stroke();
  }

  var cx = x + w / 2 - 20, cy = y + 238;
  // Cast shadow pooling under fuselage, wing and floats.
  [[0, 118, 196, 30, 0.30], [-30, 108, 150, 22, 0.25]].forEach(function (sh) {
    ctx.fillStyle = 'rgba(30,20,12,' + sh[4] + ')';
    ctx.beginPath(); ctx.ellipse(cx + sh[0], cy + sh[1], sh[2], sh[3], -0.04, 0, 7); ctx.fill();
  });
  // Far wing, smaller and darker, behind the fuselage.
  ctx.fillStyle = '#c9b48e';
  ctx.beginPath();
  ctx.moveTo(cx + 6, cy - 34); ctx.lineTo(cx + 96, cy - 108); ctx.lineTo(cx + 122, cy - 100);
  ctx.lineTo(cx + 44, cy - 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b04a2c';
  ctx.beginPath();
  ctx.moveTo(cx + 96, cy - 108); ctx.lineTo(cx + 122, cy - 100); ctx.lineTo(cx + 104, cy - 78);
  ctx.lineTo(cx + 82, cy - 86); ctx.closePath(); ctx.fill();
  // Far float.
  ctx.strokeStyle = '#5d4a34'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx + 30, cy + 26); ctx.lineTo(cx + 58, cy + 66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 60, cy + 34); ctx.lineTo(cx - 34, cy + 70); ctx.stroke();
  var farFloat = ctx.createLinearGradient(0, cy + 62, 0, cy + 92);
  farFloat.addColorStop(0, '#e6d9bc'); farFloat.addColorStop(1, '#9c8460');
  ctx.fillStyle = farFloat;
  ctx.beginPath(); ctx.ellipse(cx + 8, cy + 80, 108, 15, -0.03, 0, 7); ctx.fill();

  // Fuselage: tapered tube from tail (left) to nose (right), top lit by
  // the dusk, belly in shade, ember cheatline along the flank.
  var body = ctx.createLinearGradient(0, cy - 62, 0, cy + 48);
  body.addColorStop(0, '#fdf6e3'); body.addColorStop(0.45, '#f0e2c6');
  body.addColorStop(0.78, '#d3ba92'); body.addColorStop(1, '#a98a5f');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(cx - 178, cy + 6);
  ctx.bezierCurveTo(cx - 150, cy - 26, cx - 70, cy - 44, cx + 6, cy - 48);
  ctx.bezierCurveTo(cx + 86, cy - 52, cx + 150, cy - 44, cx + 168, cy - 18);
  ctx.bezierCurveTo(cx + 176, cy + 2, cx + 158, cy + 22, cx + 104, cy + 32);
  ctx.bezierCurveTo(cx + 20, cy + 46, cx - 110, cy + 40, cx - 162, cy + 24);
  ctx.bezierCurveTo(cx - 176, cy + 18, cx - 180, cy + 12, cx - 178, cy + 6);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,40,0.55)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,250,235,0.9)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 158, cy - 12);
  ctx.bezierCurveTo(cx - 80, cy - 40, cx + 70, cy - 48, cx + 148, cy - 34); ctx.stroke();
  ctx.strokeStyle = '#d8542e'; ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(cx - 164, cy + 14);
  ctx.bezierCurveTo(cx - 60, cy + 30, cx + 80, cy + 30, cx + 152, cy + 10); ctx.stroke();
  ctx.fillStyle = '#8a4a2a'; ctx.font = '900 21px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('EMBER 07', cx - 118, cy + 2);
  // Cabin windows + canopy glass with sunset reflection.
  var glass = ctx.createLinearGradient(cx + 30, cy - 58, cx + 110, cy - 6);
  glass.addColorStop(0, '#ffd9a0'); glass.addColorStop(0.45, '#7fa8bd'); glass.addColorStop(1, '#2c4d63');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(cx + 34, cy - 46);
  ctx.bezierCurveTo(cx + 62, cy - 62, cx + 104, cy - 58, cx + 122, cy - 34);
  ctx.lineTo(cx + 116, cy - 14); ctx.lineTo(cx + 44, cy - 16);
  ctx.bezierCurveTo(cx + 32, cy - 26, cx + 30, cy - 38, cx + 34, cy - 46);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,24,0.7)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 78, cy - 58); ctx.lineTo(cx + 76, cy - 15); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath(); ctx.ellipse(cx + 58, cy - 40, 16, 6, -0.5, 0, 7); ctx.fill();
  [-96, -62, -28].forEach(function (off) {
    ctx.fillStyle = '#33566b';
    ctx.beginPath(); ctx.roundRect(cx + off, cy - 30, 22, 17, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,217,160,0.65)'; ctx.fillRect(cx + off + 3, cy - 28, 7, 5);
  });
  // Tail fin + tailplane, lit face toward the sunset.
  ctx.fillStyle = '#d8542e';
  ctx.beginPath();
  ctx.moveTo(cx - 182, cy + 8); ctx.lineTo(cx - 168, cy - 62); ctx.lineTo(cx - 138, cy - 58);
  ctx.lineTo(cx - 128, cy + 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,205,160,0.55)';
  ctx.beginPath();
  ctx.moveTo(cx - 182, cy + 8); ctx.lineTo(cx - 168, cy - 62); ctx.lineTo(cx - 156, cy - 60);
  ctx.lineTo(cx - 152, cy + 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '900 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('07', cx - 154, cy - 26);
  ctx.fillStyle = '#e9dfc9';
  ctx.beginPath();
  ctx.moveTo(cx - 196, cy + 22); ctx.lineTo(cx - 128, cy + 8); ctx.lineTo(cx - 118, cy + 24);
  ctx.lineTo(cx - 184, cy + 38); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b8a888';
  ctx.beginPath();
  ctx.moveTo(cx - 184, cy + 38); ctx.lineTo(cx - 118, cy + 24); ctx.lineTo(cx - 116, cy + 31);
  ctx.lineTo(cx - 180, cy + 45); ctx.closePath(); ctx.fill();

  // Near wing: big foreground slab with thickness, ribs and ember tip,
  // sweeping down toward the viewer — the pseudo-3D anchor of the shot.
  ctx.fillStyle = '#a68f68';
  ctx.beginPath();
  ctx.moveTo(cx + 26, cy - 16); ctx.lineTo(cx - 58, cy + 104); ctx.lineTo(cx - 18, cy + 118);
  ctx.lineTo(cx + 66, cy + 2); ctx.closePath(); ctx.fill();
  var wing = ctx.createLinearGradient(cx + 60, cy - 30, cx - 60, cy + 110);
  wing.addColorStop(0, '#fdf6e3'); wing.addColorStop(0.6, '#efe2c8'); wing.addColorStop(1, '#cdb691');
  ctx.fillStyle = wing;
  ctx.beginPath();
  ctx.moveTo(cx + 30, cy - 30); ctx.lineTo(cx - 66, cy + 92); ctx.lineTo(cx - 24, cy + 106);
  ctx.lineTo(cx + 70, cy - 12); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,60,40,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#d8542e';
  ctx.beginPath();
  ctx.moveTo(cx - 66, cy + 92); ctx.lineTo(cx - 24, cy + 106); ctx.lineTo(cx - 8, cy + 84);
  ctx.lineTo(cx - 48, cy + 70); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(120,90,60,0.35)'; ctx.lineWidth = 1.6;
  for (var rib = 1; rib <= 3; rib++) {
    ctx.beginPath();
    ctx.moveTo(cx + 30 - rib * 24, cy - 30 + rib * 30);
    ctx.lineTo(cx + 70 - rib * 24, cy - 12 + rib * 30); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255,248,228,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx + 30, cy - 30); ctx.lineTo(cx - 66, cy + 92); ctx.stroke();
  // Wing strut down to the near float.
  ctx.strokeStyle = '#6b5844'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(cx - 6, cy + 44); ctx.lineTo(cx - 26, cy + 96); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx + 52, cy + 30); ctx.lineTo(cx + 30, cy + 92); ctx.stroke();

  // Near float: shaded cylinder, bent one drooping, ember step band.
  var droop = story.parts.float < 70 ? 7 : 0;
  var nearFloat = ctx.createLinearGradient(0, cy + 84, 0, cy + 124);
  nearFloat.addColorStop(0, '#fdf6e3'); nearFloat.addColorStop(0.5, '#e9dfc9');
  nearFloat.addColorStop(1, '#8f7752');
  ctx.fillStyle = nearFloat;
  ctx.beginPath(); ctx.ellipse(cx - 6, cy + 104 + droop, 132, 19, 0.015, 0, 7); ctx.fill();
  ctx.strokeStyle = partColourT(story.parts.float); ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#d8542e';
  ctx.fillRect(cx + 44, cy + 88 + droop, 12, 32);
  ctx.strokeStyle = 'rgba(255,248,228,0.85)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(cx - 124, cy + 96 + droop); ctx.lineTo(cx + 108, cy + 92 + droop); ctx.stroke();
  // Gear wheels under the floats, tinted by gear condition.
  [[-92, 126], [86, 122]].forEach(function (wp) {
    ctx.fillStyle = '#22252b';
    ctx.beginPath(); ctx.arc(cx + wp[0], cy + wp[1], 15, 0, 7); ctx.fill();
    ctx.fillStyle = partColourT(story.parts.gear);
    ctx.beginPath(); ctx.arc(cx + wp[0], cy + wp[1], 7, 0, 7); ctx.fill();
  });
  // Engine cowling ring + parked prop, blades still, spinner ember.
  ctx.fillStyle = partColourT(story.parts.engine);
  ctx.beginPath(); ctx.ellipse(cx + 166, cy - 8, 15, 27, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#3a2c1e';
  ctx.beginPath(); ctx.ellipse(cx + 172, cy - 8, 9, 20, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(cx + 178, cy - 8); ctx.rotate(0.5);
  ctx.fillStyle = '#4a3826';
  ctx.beginPath(); ctx.ellipse(0, -52, 9, 54, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, 52, 9, 54, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.fillRect(-8, -102, 16, 12); ctx.fillRect(-8, 90, 16, 12);
  ctx.restore();
  ctx.fillStyle = '#d8542e';
  ctx.beginPath(); ctx.ellipse(cx + 180, cy - 8, 10, 13, 0, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,230,200,0.8)';
  ctx.beginPath(); ctx.arc(cx + 176, cy - 14, 3.5, 0, 7); ctx.fill();

  // Mara on her step stool at the cowling, toolbox at her feet.
  var mx = cx + 196, my = cy + 96;
  ctx.fillStyle = '#7a5c38'; ctx.fillRect(mx - 20, my + 26, 44, 10);
  ctx.fillRect(mx - 16, my + 36, 7, 22); ctx.fillRect(mx + 14, my + 36, 7, 22);
  ctx.strokeStyle = '#33404e'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(mx, my - 6); ctx.lineTo(mx - 6, my + 26); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx, my - 6); ctx.lineTo(mx + 12, my + 26); ctx.stroke();
  ctx.fillStyle = '#e86a2e';
  ctx.beginPath(); ctx.roundRect(mx - 13, my - 52, 27, 50, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,180,0.45)'; ctx.fillRect(mx - 13, my - 52, 8, 50);
  ctx.strokeStyle = '#c95a24'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(mx - 8, my - 42); ctx.lineTo(mx - 34, my - 58); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(mx + 10, my - 40); ctx.lineTo(mx + 22, my - 14); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(mx - 36, my - 60, 6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(mx, my - 66, 13, 0, 7); ctx.fill();
  ctx.fillStyle = '#33404e';
  ctx.beginPath(); ctx.arc(mx, my - 70, 13.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(mx - 19, my - 72, 20, 5);
  ctx.fillStyle = '#5d4a34'; ctx.beginPath(); ctx.arc(mx + 5, my - 58, 8, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#b84a2e'; ctx.fillRect(mx - 62, my + 40, 36, 20);
  ctx.strokeStyle = '#7a2c14'; ctx.lineWidth = 3; ctx.strokeRect(mx - 62, my + 40, 36, 20);
  ctx.beginPath(); ctx.moveTo(mx - 52, my + 40); ctx.quadraticCurveTo(mx - 44, my + 28, mx - 36, my + 40); ctx.stroke();
  ctx.restore();

  // Callouts with leader lines to the actual part on the 3D aircraft.
  var callouts = [
    { part: 'engine', bx: x + w - 164, by: y + 72, tx: cx + 164, ty: cy - 22 },
    { part: 'hull', bx: x + 14, by: y + 72, tx: cx - 84, ty: cy - 18 },
    { part: 'float', bx: x + 10, by: y + h - 196, tx: cx - 96, ty: cy + 100 },
    { part: 'gear', bx: x + w - 158, by: y + h - 196, tx: cx + 86, ty: cy + 122 },
  ];
  callouts.forEach(function (c) {
    ctx.strokeStyle = 'rgba(255,217,77,0.8)'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.moveTo(c.bx + 74, c.by + 24); ctx.lineTo(c.tx, c.ty); ctx.stroke();
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(c.tx, c.ty, 4, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(10,18,28,0.86)';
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
  var fuelText = 'Fuel ' + fuelNow + ' / ' + profile.fuelCap + ' kg · reserve ' + EL.RESERVE_KG +
               ' kg · reward ×' + story.rewardMult.toFixed(1) +
               (story.gustBonus ? ' · gust +' + story.gustBonus : '');
  EL.fitFont(ctx, fuelText, w - 24, '800', 17); ctx.fillStyle = '#fff';
  ctx.fillText(fuelText, x + w / 2, y + h - 42);
  var refitsOwned = save ? Object.keys(save.owned).filter(function (k) { return save.owned[k]; }).length : 0;
  var routeText = (story.route === 'divert-lantern' ? 'Route: divert via Lantern Reef'
    : story.route === 'push' ? 'Route: push through the gust front'
    : 'Route: direct, fields permitting') +
    ' · Airframe ' + overall + '% · Refits ' + refitsOwned + '/18';
  EL.fitFont(ctx, routeText, w - 24, '700', 15); ctx.fillStyle = '#cfe6f5';
  ctx.fillText(routeText, x + w / 2, y + h - 16);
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
