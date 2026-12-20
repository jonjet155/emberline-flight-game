// Hangar screen: 18 refit cards (6 categories × 3 tiers) bought with
// credits, the plane on the apron, and a slim feats strip along the bottom.
'use strict';
window.EL = window.EL || {};

EL.drawHangar = function (ctx, w, h, save, selected, t, story) {
  var bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#2b3542'); bg.addColorStop(0.72, '#1d242e'); bg.addColorStop(1, '#141a21');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  // Hangar arch ribs + warm lamps.
  ctx.strokeStyle = 'rgba(160,175,195,0.20)'; ctx.lineWidth = 10;
  for (var i = 0; i < 5; i++) {
    ctx.beginPath(); ctx.arc(w / 2, h * 1.02, w * (0.34 + i * 0.13), Math.PI, 0); ctx.stroke();
  }
  for (var lamp = 0; lamp < 4; lamp++) {
    var lx = w * (0.2 + lamp * 0.2), ly = 66;
    var glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 130);
    glow.addColorStop(0, 'rgba(255,205,120,0.5)'); glow.addColorStop(1, 'rgba(255,205,120,0)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(lx, ly, 130, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.arc(lx, ly, 7, 0, 7); ctx.fill();
  }
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.font = '900 38px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('EMBER CAY HANGAR', 34, 52);
  ctx.font = '700 20px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('18 refits · every tier changes how she flies', 36, 88);
  if (story) {
    EL.drawFrontClock(ctx, w / 2, 14, story);
    ctx.textAlign = 'left'; ctx.font = 'italic 600 15.5px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
    ctx.fillText('Mara Voss: “Fit it fast, love — the front is not waiting.”', 36, 112);
  }
  ctx.textAlign = 'right'; ctx.font = '900 28px system-ui, sans-serif'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('⛁ ' + save.credits + ' credits', w - 34, 52);
  ctx.font = '600 17px system-ui, sans-serif'; ctx.fillStyle = '#b9d4e6';
  ctx.fillText('Click a card to buy · Esc / H back to map', w - 34, 84);

  // Category columns, tier rows.
  var gridX = 34, gridY = story ? 130 : 112, colW = (w - 68 - 5 * 12) / 6, rowH = 132;
  var cards = [];
  EL.REFIT_CATS.forEach(function (cat, ci) {
    ctx.font = '800 18px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#9fc3da';
    ctx.fillText(cat.toUpperCase(), gridX + ci * (colW + 12) + colW / 2, gridY + 4);
  });
  EL.REFITS.forEach(function (r, idx) {
    var x = gridX + r.cat * (colW + 12);
    var y = gridY + 26 + (r.tier - 1) * (rowH + 12);
    cards.push({ x: x, y: y, w: colW, h: rowH, id: r.id });
    var owned = !!save.owned[r.id];
    var afford = save.credits >= r.cost;
    ctx.fillStyle = owned ? 'rgba(46,139,87,0.30)' : 'rgba(255,255,255,0.07)';
    ctx.beginPath(); ctx.roundRect(x, y, colW, rowH, 12); ctx.fill();
    ctx.strokeStyle = idx === selected ? '#ffd94d' : owned ? '#2e8b57' : 'rgba(160,190,220,0.35)';
    ctx.lineWidth = idx === selected ? 3.5 : 1.5; ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '800 15px system-ui, sans-serif'; ctx.fillStyle = '#ffb347';
    ctx.fillText('TIER ' + r.tier + ' ' + '★'.repeat(r.tier), x + 12, y + 20);
    ctx.font = '800 18px system-ui, sans-serif'; ctx.fillStyle = '#fff';
    EL.wrapText(ctx, r.name, x + 12, y + 44, colW - 24, 21, 2);
    ctx.font = '600 14.5px system-ui, sans-serif'; ctx.fillStyle = '#c4d8e8';
    EL.wrapText(ctx, r.desc, x + 12, y + 82, colW - 24, 18, 2);
    ctx.font = '900 19px system-ui, sans-serif';
    ctx.fillStyle = owned ? '#7dd87d' : afford ? '#ffd94d' : '#ff8a7a';
    ctx.fillText(owned ? '✓ FITTED' : '⛁ ' + r.cost, x + 12, y + rowH - 16);
  });

  // Feats strip: all twenty, done ones lit, with progress on the rest.
  var fy = gridY + 26 + 3 * (rowH + 12) + 8;
  ctx.font = '800 18px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#ffd94d';
  ctx.fillText('★ FEATS ' + EL.featsDone(save) + '/20', 34, fy + 12);
  var chipW = (w - 68 - 9 * 8) / 10;
  EL.FEATS.forEach(function (feat, i) {
    var cx = 34 + (i % 10) * (chipW + 8);
    var cy = fy + 30 + Math.floor(i / 10) * 46;
    var prog = EL.featProgress(save, feat);
    ctx.fillStyle = prog.done ? 'rgba(255,190,60,0.28)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath(); ctx.roundRect(cx, cy, chipW, 38, 9); ctx.fill();
    ctx.strokeStyle = prog.done ? '#ffbe3c' : 'rgba(160,190,220,0.25)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.font = '700 12.5px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillStyle = prog.done ? '#ffe9a8' : '#b9d4e6';
    ctx.fillText((prog.done ? '★ ' : '') + feat.name, cx + chipW / 2, cy + 13);
    ctx.font = '600 12px system-ui, sans-serif'; ctx.fillStyle = prog.done ? '#ffd98a' : '#8fa8bc';
    ctx.fillText(prog.done ? 'DONE' : prog.value + ' / ' + prog.need, cx + chipW / 2, cy + 29);
  });
  return cards;
};
