// Twenty feats (achievements) with live progress, fed by save-game stats.
'use strict';
window.EL = window.EL || {};

// stat: key in save.stats; need: value that completes the feat.
EL.FEATS = [
  { id: 'first-flight', name: 'First Flight',      desc: 'Complete any stage',            stat: 'stages',       need: 1 },
  { id: 'ring-runner',  name: 'Ring Runner',       desc: 'Fly through 25 rings',          stat: 'rings',        need: 25 },
  { id: 'ring-master',  name: 'Ring Master',       desc: 'Fly through 75 rings',          stat: 'rings',        need: 75 },
  { id: 'postman',      name: 'Coast Postman',     desc: 'Land 3 cargo drops in zone',    stat: 'drops',        need: 3 },
  { id: 'firewatch',    name: 'Firewatch',         desc: 'Douse 4 fire fronts',           stat: 'fires',        need: 4 },
  { id: 'lifeline',     name: 'Lifeline',          desc: 'Winch a crew aboard',           stat: 'rescues',      need: 1 },
  { id: 'canyon-rat',   name: 'Canyon Rat',        desc: 'Clear Slate Slalom',            stat: 'sortie5',      need: 1 },
  { id: 'storm-rider',  name: 'Storm Rider',       desc: 'Clear Storm Intercept',         stat: 'sortie6',      need: 1 },
  { id: 'night-owl',    name: 'Night Owl',         desc: 'Clear Vesper Night Mail',       stat: 'sortie7',      need: 1 },
  { id: 'wingman',      name: 'Wingman',           desc: 'Hold formation 45 s',           stat: 'formationSec', need: 45 },
  { id: 'ice-runner',   name: 'Ice Runner',        desc: 'Clear Frostbite Crosswind',     stat: 'sortie9',      need: 1 },
  { id: 'ash-walker',   name: 'Ash Walker',        desc: 'Clear Ashen Escape',            stat: 'sortie10',     need: 1 },
  { id: 'greased',      name: 'Greased It',        desc: 'Earn an S landing grade',       stat: 'sLandings',    need: 1 },
  { id: 'silk',         name: 'Silk Touch',        desc: 'Earn 5 S landing grades',       stat: 'sLandings',    need: 5 },
  { id: 'half-coast',   name: 'Half the Coast',    desc: 'Clear 5 sorties',               stat: 'sorties',      need: 5 },
  { id: 'whole-coast',  name: 'Whole Ashen Coast', desc: 'Clear all 10 sorties',          stat: 'sorties',      need: 10 },
  { id: 'rich',         name: 'Hangar Rich',       desc: 'Earn 5,000 credits in all',     stat: 'creditsEarned',need: 5000 },
  { id: 'tinkerer',     name: 'Tinkerer',          desc: 'Own 6 refits',                  stat: 'refitsOwned',  need: 6 },
  { id: 'masterwright', name: 'Masterwright',      desc: 'Own all 18 refits',             stat: 'refitsOwned',  need: 18 },
  { id: 'untouched',    name: 'Untouched',         desc: 'Finish a sortie at 100% hull',  stat: 'cleanSorties', need: 1 },
];

EL.featProgress = function (save, feat) {
  var v = (save.stats && save.stats[feat.stat]) || 0;
  return { value: Math.min(v, feat.need), need: feat.need, done: v >= feat.need };
};
EL.featsDone = function (save) {
  return EL.FEATS.filter(function (f) { return EL.featProgress(save, f).done; }).length;
};
