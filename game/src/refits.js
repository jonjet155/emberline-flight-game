// The hangar catalogue: 18 refits, six categories, three tiers each.
// Every tier changes a real number in flight-physics.js or the HUD.
'use strict';
window.EL = window.EL || {};

EL.REFIT_CATS = ['Engine', 'Wing', 'Fuel Tank', 'Hull', 'Avionics', 'Scoop / Cargo'];
EL.REFITS = [
  { id: 'eng1', cat: 0, tier: 1, name: 'Ember-9 Tune',      cost: 250,  desc: '+12% thrust, crisper throttle',        fx: { thrust: 1.12 } },
  { id: 'eng2', cat: 0, tier: 2, name: 'Twin-Spark Radial', cost: 700,  desc: '+26% thrust, faster climb',            fx: { thrust: 1.26 } },
  { id: 'eng3', cat: 0, tier: 3, name: 'Ashen V-12',        cost: 1600, desc: '+45% thrust, storm-proof power',       fx: { thrust: 1.45 } },
  { id: 'wng1', cat: 1, tier: 1, name: 'Slotted Flaps',     cost: 220,  desc: 'Stall speed −6 kt, softer landings',   fx: { stall: -6 } },
  { id: 'wng2', cat: 1, tier: 2, name: 'Long Gull Wing',    cost: 650,  desc: 'Stall speed −12 kt, tighter turns',    fx: { stall: -12, turn: 1.15 } },
  { id: 'wng3', cat: 1, tier: 3, name: 'Albatross Wing',    cost: 1500, desc: 'Stall speed −18 kt, floats like a gull', fx: { stall: -18, turn: 1.3 } },
  { id: 'ful1', cat: 2, tier: 1, name: 'Belly Tank',        cost: 200,  desc: '+40% fuel capacity',                   fx: { fuel: 1.4 } },
  { id: 'ful2', cat: 2, tier: 2, name: 'Wing Tanks',        cost: 600,  desc: '+85% fuel capacity',                   fx: { fuel: 1.85 } },
  { id: 'ful3', cat: 2, tier: 3, name: 'Ferry Bladder',     cost: 1400, desc: '+140% fuel, cross the whole coast',    fx: { fuel: 2.4 } },
  { id: 'hul1', cat: 3, tier: 1, name: 'Canvas & Dope',     cost: 200,  desc: 'Hull takes 25% less damage',           fx: { resist: 0.75 } },
  { id: 'hul2', cat: 3, tier: 2, name: 'Ashwood Spars',     cost: 620,  desc: 'Hull takes 45% less damage',           fx: { resist: 0.55 } },
  { id: 'hul3', cat: 3, tier: 3, name: 'Ironbark Frame',    cost: 1450, desc: 'Hull takes 65% less damage',           fx: { resist: 0.35 } },
  { id: 'avi1', cat: 4, tier: 1, name: 'Gyro Horizon',      cost: 240,  desc: 'HUD: sink-rate tape + wind readout',   fx: { hud: 1 } },
  { id: 'avi2', cat: 4, tier: 2, name: 'Radio Compass',     cost: 680,  desc: 'HUD: objective bearing needle',        fx: { hud: 2 } },
  { id: 'avi3', cat: 4, tier: 3, name: 'Coastline Radar',   cost: 1550, desc: 'HUD: radar minimap, rings & traffic',  fx: { hud: 3 } },
  { id: 'scp1', cat: 5, tier: 1, name: 'Wide Scoop',        cost: 210,  desc: 'Scoop fills 60% faster, +1 crate',     fx: { scoop: 1.6, crates: 1 } },
  { id: 'scp2', cat: 5, tier: 2, name: 'Twin Buckets',      cost: 640,  desc: 'Scoop fills 2.4× faster, +2 crates',   fx: { scoop: 2.4, crates: 2 } },
  { id: 'scp3', cat: 5, tier: 3, name: 'Fireline Rig',      cost: 1480, desc: 'Scoop fills 3.5× faster, +3 crates',   fx: { scoop: 3.5, crates: 3 } },
];

// Fold the owned tiers (best per category wins) into one physics profile.
EL.refitProfile = function (owned) {
  var p = { thrust: 1, stallKt: 46, turn: 1, fuelCap: 100, resist: 1, hud: 0, scoopRate: 1, crates: 1 };
  EL.REFITS.forEach(function (r) {
    if (!owned[r.id]) return;
    var f = r.fx;
    if (f.thrust) p.thrust = Math.max(p.thrust, f.thrust);
    if (f.stall) p.stallKt = Math.min(p.stallKt, 46 + f.stall);
    if (f.turn) p.turn = Math.max(p.turn, f.turn);
    if (f.fuel) p.fuelCap = Math.max(p.fuelCap, Math.round(100 * f.fuel));
    if (f.resist) p.resist = Math.min(p.resist, f.resist);
    if (f.hud) p.hud = Math.max(p.hud, f.hud);
    if (f.scoop) p.scoopRate = Math.max(p.scoopRate, f.scoop);
    if (f.crates) p.crates = Math.max(p.crates, 1 + f.crates);
  });
  return p;
};
