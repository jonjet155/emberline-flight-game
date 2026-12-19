// WHAT HAPPENED debrief card after each stage, plus the pause / help
// overlay. Both float over the frozen flight scene so the world stays
// visible behind the text.
'use strict';
window.EL = window.EL || {};

// result: {title, grade, lines:[[label, value]...], credits, note}
EL.drawDebrief = function (ctx, w, h, result) {
  ctx.fillStyle = 'rgba(6,12,20,0.45)'; ctx.fillRect(0, 0, w, h);
  var cardW = 560, cardH = 184 + result.lines.length * 40 + 110;
  var x = w / 2 - cardW / 2, y = h / 2 - cardH / 2;
  ctx.fillStyle = 'rgba(14,24,36,0.94)';
  ctx.beginPath(); ctx.roundRect(x, y, cardW, cardH, 18); ctx.fill();
  ctx.strokeStyle = '#ffb347'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 36px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText(result.title, w / 2, y + 48);
  if (result.grade) {
    ctx.font = '900 62px system-ui, sans-serif';
    ctx.fillStyle = result.grade === 'S' ? '#ffd94d' : result.grade === 'A' ? '#7dd87d' : '#b9d4e6';
    ctx.fillText('★ GRADE ' + result.grade, w / 2, y + 116);
  }
  // The report heading: every debrief reads as what happened, then the numbers.
  ctx.font = '900 22px system-ui, sans-serif'; ctx.fillStyle = '#ffb347';
  ctx.fillText('WHAT HAPPENED', w / 2, y + (result.grade ? 168 : 100));
  var ly = y + (result.grade ? 206 : 138);
  result.lines.forEach(function (line) {
    ctx.font = '600 21px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#b9d4e6';
    ctx.fillText(line[0], x + 56, ly);
    ctx.font = '800 21px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#fff';
    ctx.fillText(line[1], x + cardW - 56, ly);
    ly += 40;
  });
  if (result.credits) {
    ctx.font = '900 26px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffd94d';
    ctx.fillText('⛁ +' + result.credits + ' credits', w / 2, ly + 12);
    ly += 44;
  }
  ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#dcebf5';
  ctx.fillText(result.note || 'Enter — continue', w / 2, y + cardH - 34);
};

EL.drawPause = function (ctx, w, h, muted) {
  ctx.fillStyle = 'rgba(6,12,20,0.55)'; ctx.fillRect(0, 0, w, h);
  var cardW = 640, cardH = 520, x = w / 2 - cardW / 2, y = h / 2 - cardH / 2;
  ctx.fillStyle = 'rgba(14,24,36,0.95)';
  ctx.beginPath(); ctx.roundRect(x, y, cardW, cardH, 18); ctx.fill();
  ctx.strokeStyle = '#57c7e8'; ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '900 38px system-ui, sans-serif'; ctx.fillStyle = '#fff';
  ctx.fillText('PAUSED — EMBERLINE', w / 2, y + 52);
  var rows = [
    ['W / S or ↑ ↓', 'Climb / descend'],
    ['A / D or ← →', 'Bank left / right (mouse: hold + move)'],
    ['Shift / Ctrl', 'Throttle up / down'],
    ['F', 'Flaps (up · half · full)'],
    ['G', 'Landing gear'],
    ['Space', 'Mission action: drop · scoop · winch'],
    ['C', 'Chase ⇄ cockpit camera'],
    ['P / Esc', 'Pause'], ['R', 'Restart stage'],
    ['M', 'Sound ' + (muted ? 'off' : 'on')],
  ];
  rows.forEach(function (row, i) {
    var ry = y + 112 + i * 36;
    ctx.font = '800 20px system-ui, sans-serif'; ctx.textAlign = 'right'; ctx.fillStyle = '#ffd94d';
    ctx.fillText(row[0], x + 250, ry);
    ctx.font = '600 20px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#dcebf5';
    ctx.fillText(row[1], x + 276, ry);
  });
  ctx.font = '700 20px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
  ctx.fillText('P resume · Q quit to campaign map', w / 2, y + cardH - 36);
};
