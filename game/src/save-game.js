// Campaign persistence in localStorage, guarded so private-mode browsers
// and file:// pages still play (progress then lives for the session only).
'use strict';
window.EL = window.EL || {};

EL.freshSave = function () {
  return {
    credits: 350, unlocked: 1, grades: {}, owned: {}, story: null,
    stats: { stages: 0, rings: 0, drops: 0, fires: 0, rescues: 0, formationSec: 0,
             sLandings: 0, sorties: 0, creditsEarned: 0, refitsOwned: 0, cleanSorties: 0 },
  };
};
EL.loadSave = function () {
  try {
    var raw = window.localStorage.getItem('emberline-save-v1');
    if (!raw) return EL.freshSave();
    var s = JSON.parse(raw), base = EL.freshSave();
    for (var k in base) if (s[k] === undefined) s[k] = base[k];
    for (var j in base.stats) if (s.stats[j] === undefined) s.stats[j] = 0;
    return s;
  } catch (e) { return EL.freshSave(); }
};
EL.storeSave = function (save) {
  save.stats.refitsOwned = Object.keys(save.owned).filter(function (k) { return save.owned[k]; }).length;
  try { window.localStorage.setItem('emberline-save-v1', JSON.stringify(save)); } catch (e) { /* session-only */ }
};
EL.wipeSave = function () {
  try { window.localStorage.removeItem('emberline-save-v1'); } catch (e) { /* nothing to wipe */ }
  return EL.freshSave();
};
