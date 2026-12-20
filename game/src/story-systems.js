// EMBERLINE story systems: the one thread that ties every screen together.
// A single ash-front countdown (Mount Ashen) runs through cover, cockpit,
// campaign map and turnaround; the aircraft carries per-part damage with
// real flight effects; priced decisions (bingo fuel, go-around, divert vs
// push, turnaround pick-1-of-3) all pay in fuel, minutes off the same clock,
// gust or reward. Pure logic, no rendering: the screens read this state and
// flight-physics.js feels it.
'use strict';
window.EL = window.EL || {};

EL.PLANE_NAME = 'EMBER 07';
EL.CREW = {
  mechanic: { name: 'Mara Voss', role: 'CHIEF MECHANIC' },
  tower: { name: 'Tamsin Cole', role: 'ASHEN TOWER' },
};
EL.QUOTES = {
  towerFront: 'Ember 07, Vesper field is closed. Lantern Reef is your way home.',
  towerBingo: 'Ember 07, that is bingo fuel. Call it.',
  towerGoAround: 'Ember 07, hot and sinking. Your call.',
  towerLandfall: 'Ember 07, the front is on the coast. Come home now.',
  mechanicTurnaround: 'Float is bent, love. Pick one job — the front pays for the rest.',
  mechanicDamage: 'I can hear that float from the ramp. She will pull left all day.',
  mechanicRefuel: 'Sixty kilos in. Mind the gusts.',
  mechanicRepair: 'Float trued. She flies straight again.',
  mechanicRefit: 'New kit fitted. Mind the clock.',
};

EL.RESERVE_KG = 20;          // fuel that must still be in the tanks at touchdown
EL.BURN_KG_PER_KM = 11.9;    // cruise burn used by every fuel plan in the game

EL.newStory = function (saved) {
  var s = {
    frontSec: 29 * 60 + 40,              // ash-front landfall countdown, seconds
    parts: { float: 100, engine: 100, hull: 100, gear: 100 }, // condition %
    fuelKg: null,                        // campaign fuel; null = fill from profile
    rewardMult: 1, gustBonus: 0, route: null,
    fuelLeg: null,                       // {kgLeft,totalKg,rate,via} burning leg
    decision: null, decisionDone: {},
    checklist: [], feelChain: 0,
    radio: { who: 'TAMSIN · ASHEN TOWER', text: EL.QUOTES.towerFront },
    turnaroundPicked: null, landCommit: false,
  };
  if (saved) {
    if (typeof saved.frontSec === 'number') s.frontSec = saved.frontSec;
    if (saved.parts) for (var k in s.parts) if (typeof saved.parts[k] === 'number') s.parts[k] = saved.parts[k];
    if (typeof saved.fuelKg === 'number') s.fuelKg = saved.fuelKg;
    if (typeof saved.rewardMult === 'number') s.rewardMult = saved.rewardMult;
    if (typeof saved.gustBonus === 'number') s.gustBonus = saved.gustBonus;
    if (saved.route) s.route = saved.route;
  }
  return s;
};
EL.serializeStory = function (story) {
  return {
    frontSec: Math.round(story.frontSec), parts: story.parts, fuelKg: story.fuelKg,
    rewardMult: story.rewardMult, gustBonus: story.gustBonus, route: story.route,
  };
};

EL.fmtClock = function (sec) {
  sec = Math.max(0, Math.round(sec));
  var m = Math.floor(sec / 60), s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
};

// Weather phase from the same clock: offshore, rain bands, landfall.
EL.frontPhase = function (story) {
  if (story.frontSec > 1200) return { id: 'offshore', label: 'front offshore', gust: 2, rain: 0.15, ash: 0 };
  if (story.frontSec > 600) return { id: 'rain', label: 'rain bands', gust: 5, rain: 0.75, ash: 0.25 };
  return { id: 'landfall', label: 'landfall', gust: 9, rain: 0.08, ash: 1 };
};

// ---- Per-part damage: condition % in, flight consequences out. ----
EL.partEffects = function (parts) {
  var thrustFactor = 0.55 + 0.45 * parts.engine / 100;
  return {
    thrustFactor: thrustFactor,
    thrustDownPct: Math.round((1 - thrustFactor) * 100),
    // A bent float drags the nose left, harder the worse it is.
    pull: parts.float < 85 ? -(85 - parts.float) / 85 * 0.055 : 0,
    waterOk: parts.float >= 45,
    gearSinkLimit: 2.6 + parts.gear / 100 * 2.6,   // m/s the gear can still take
    gearDrag: (100 - parts.gear) / 100 * 1.8,
    lines: {
      float: parts.float < 45 ? 'NO WATER LANDING' : parts.float < 70 ? 'pulls left'
        : parts.float < 85 ? 'slight pull left' : 'true',
      engine: parts.engine < 92 ? 'thrust down ' + Math.round((1 - thrustFactor) * 100) + '%' : 'full power',
      hull: parts.hull < 60 ? 'fragile — hits bite' : parts.hull < 85 ? 'patched' : 'sound',
      gear: parts.gear < 45 ? 'may not lock' : parts.gear < 85 ? 'sink limit ' + (2.6 + parts.gear / 100 * 2.6).toFixed(1) + ' m/s' : 'locks clean',
    },
  };
};
EL.damageParts = function (plane, hit, onWater) {
  var p = plane.parts;
  p.hull = EL.clamp(p.hull - hit, 0, 100);
  p.float = EL.clamp(p.float - hit * (onWater ? 1.15 : 0.8), 0, 100);
  p.gear = EL.clamp(p.gear - hit * (plane.gear ? 0.7 : 0.3), 0, 100);
  p.engine = EL.clamp(p.engine - hit * 0.35, 0, 100);
  plane.hull = p.hull;
  return p;
};
EL.syncPlaneParts = function (plane, story) {
  plane.parts = { float: story.parts.float, engine: story.parts.engine,
                  hull: story.parts.hull, gear: story.parts.gear };
  plane.hull = plane.parts.hull;
};
EL.worstPart = function (parts) {
  var worst = 'float';
  ['float', 'engine', 'hull', 'gear'].forEach(function (k) { if (parts[k] < parts[worst]) worst = k; });
  return worst;
};

// ---- Fuel planning: every leg priced in kg against the same reserve. ----
EL.legBurnKg = function (distM) { return Math.round(distM / 1000 * EL.BURN_KG_PER_KM); };
EL.fuelPlan = function (fuelKg, legKg) {
  return { fuelKg: Math.round(fuelKg), legKg: legKg, reserveKg: EL.RESERVE_KG,
           marginKg: Math.round(fuelKg) - legKg - EL.RESERVE_KG };
};
// The map decision: the front has closed Vesper Isle, so the way home runs
// via Lantern Reef. Priced from real island distances.
EL.divertPlan = function (story, fromIsland) {
  var lantern = EL.ISLANDS[4];
  var dist = EL.dist2d(fromIsland.x, fromIsland.z, lantern.x, lantern.z)
           + EL.dist2d(lantern.x, lantern.z, 0, 0);
  var plan = EL.fuelPlan(story.fuelKg == null ? 118 : story.fuelKg, EL.legBurnKg(dist));
  plan.via = 'Lantern Reef';
  plan.fromName = fromIsland.name;
  plan.fieldClosed = fromIsland.name === 'Vesper Isle' && story.frontSec <= 1200;
  return plan;
};
EL.applyMapChoice = function (story, choice, plan) {
  if (choice === 'divert') {
    if (plan.marginKg < 0) {
      return { ok: false, summary: 'Divert refused — margin ' + plan.marginKg + ' kg. Refuel or push.' };
    }
    // Spawn the divert fuel leg: it burns down during the next flight.
    story.fuelLeg = { kgLeft: plan.legKg, totalKg: plan.legKg, rate: plan.legKg / 240, via: plan.via };
    story.route = 'divert-lantern';
    story.frontSec = Math.max(0, story.frontSec - 240); // the long way costs 4:00
    story.radio = { who: 'TAMSIN · ASHEN TOWER', text: 'Divert via Lantern Reef approved, Ember 07. Margin +' + plan.marginKg + ' kg.' };
    return { ok: true, summary: 'DIVERT via Lantern Reef — leg ' + plan.legKg + ' kg, margin +' + plan.marginKg + ' kg' };
  }
  // Push: straight through the gust front for a richer reward.
  story.gustBonus = 9;
  story.rewardMult = 1.3;
  story.route = 'push';
  story.frontSec = Math.max(0, story.frontSec - 120);
  story.radio = { who: 'TAMSIN · ASHEN TOWER', text: 'Pushing through it, Ember 07? Gust +9. Godspeed.' };
  return { ok: true, summary: 'PUSH — gust +9 m/s, reward ×1.3' };
};

// ---- Priced flight decisions (keys 1 / 2). ----
EL.bingoDecision = function (story, plane) {
  var distHome = EL.dist2d(plane.x, plane.z, 0, 0);
  var straightBurn = EL.legBurnKg(distHome) + 8;
  var pressBurn = straightBurn + 26;
  var fuel = Math.round(plane.fuel);
  return {
    kind: 'bingo', title: 'BINGO FUEL — CALL IT, EMBER 07',
    quote: EL.QUOTES.towerBingo,
    options: [
      { key: '1', label: 'STRAIGHT IN', price: '−' + straightBurn + ' kg',
        detail: 'margin ' + (fuel - straightBurn - EL.RESERVE_KG >= 0 ? '+' : '') +
                (fuel - straightBurn - EL.RESERVE_KG) + ' kg · stage forfeit' },
      { key: '2', label: 'PRESS ON', price: '−' + pressBurn + ' kg · −2:00 front',
        detail: 'margin ' + (fuel - pressBurn - EL.RESERVE_KG >= 0 ? '+' : '') +
                (fuel - pressBurn - EL.RESERVE_KG) + ' kg · ×1.3 · gust +9' },
    ],
    straightBurn: straightBurn, pressBurn: pressBurn,
  };
};
EL.goAroundDecision = function (story, plane) {
  var sinkFpm = Math.round(Math.abs(plane.vspeed) * 196.85);
  return {
    kind: 'goaround', title: 'GO AROUND? — FINAL APPROACH',
    quote: EL.QUOTES.towerGoAround,
    options: [
      { key: '1', label: 'GO AROUND', price: '−14 kg · −1:15 front',
        detail: 'climb out, gear up, second approach' },
      { key: '2', label: 'LAND NOW', price: 'keep 14 kg',
        detail: 'sink −' + sinkFpm + ' fpm, gear ' + Math.round(plane.parts.gear) + '% — hard landing' },
    ],
  };
};
EL.applyFlightDecision = function (story, plane, mission, idx) {
  var d = story.decision;
  if (!d || idx < 0 || idx > 1) return { ok: false, summary: 'No decision open' };
  story.decision = null;
  story.decisionDone[d.kind] = true;
  if (d.kind === 'bingo' && idx === 0) {
    story.route = 'direct';
    if (mission) mission.stage = 2; // straight in: the stage-1 job is forfeit
    story.radio = { who: 'TAMSIN · ASHEN TOWER', text: 'Straight in, Ember 07. Strip is yours, wind rising.' };
    return { ok: true, summary: 'STRAIGHT IN — home direct' };
  }
  if (d.kind === 'bingo' && idx === 1) {
    story.rewardMult = 1.3; story.gustBonus = 9; story.route = 'push';
    story.frontSec = Math.max(0, story.frontSec - 120);
    story.radio = { who: 'TAMSIN · ASHEN TOWER', text: 'Pressing on at bingo. I will keep the strip lit.' };
    return { ok: true, summary: 'PRESS ON — reward ×1.3, gust +9, front −2:00' };
  }
  if (d.kind === 'goaround' && idx === 0) {
    plane.fuel = Math.max(0, plane.fuel - 14);
    story.frontSec = Math.max(0, story.frontSec - 75);
    plane.throttle = 0.92; plane.pitch = 0.16; plane.gear = false; plane.flap = 1;
    story.landCommit = false;
    story.radio = { who: 'TAMSIN · ASHEN TOWER', text: 'Going around, Ember 07. Circuit is clear, front is not.' };
    return { ok: true, summary: 'GO AROUND — −14 kg, front −1:15' };
  }
  story.landCommit = true;
  story.radio = { who: 'TAMSIN · ASHEN TOWER', text: 'Landing now. Gear at ' + Math.round(plane.parts.gear) + '%, mind the sink.' };
  return { ok: true, summary: 'LAND NOW — committed, hard-landing risk stands' };
};

// ---- Checklist goals + smooth-flight feel multiplier. ----
EL.buildChecklist = function (sortie) {
  return [
    { label: sortie.goal, done: false },
    { label: 'Fuel above bingo', done: false },
    { label: 'Gear down by 500 ft', done: false },
    { label: 'Home before the front', done: false },
  ];
};
EL.feelTier = function (chainSec) {
  if (chainSec >= 10) return { label: 'ON RAILS', mult: 1.5 };
  if (chainSec >= 4) return { label: 'SMOOTH', mult: 1.2 };
  return { label: 'STEADY', mult: 1.0 };
};
EL.tickChecklist = function (story, plane, mission) {
  var list = story.checklist;
  if (!list.length || !plane || !mission) return;
  if (mission.stage === 2 || mission.progress >= mission.need) list[0].done = true;
  var bingoKg = EL.legBurnKg(EL.dist2d(plane.x, plane.z, 0, 0)) + 8 + EL.RESERVE_KG;
  list[1].done = plane.fuel > bingoKg;
  var aglFt = (plane.y - Math.max(EL.groundHeight(plane.x, plane.z), 0)) * 3.281;
  if (plane.gear && aglFt < 600) list[2].done = true;
  list[3].done = story.frontSec > 0 && mission.stage === 2;
};

// One story tick: the clock runs, a spawned fuel leg burns, feel builds.
EL.tickStory = function (story, dt, plane, mission) {
  story.frontSec = Math.max(0, story.frontSec - dt);
  if (story.fuelLeg && plane) {
    var burn = Math.min(story.fuelLeg.kgLeft, story.fuelLeg.rate * dt);
    story.fuelLeg.kgLeft -= burn;
    plane.fuel = Math.max(0, plane.fuel - burn);
    if (story.fuelLeg.kgLeft <= 0) story.fuelLeg = null;
  }
  if (plane && mission) {
    var smooth = !plane.stalled && Math.abs(plane.roll) < 0.28 && Math.abs(plane.vspeed) < 6;
    story.feelChain = smooth ? story.feelChain + dt : Math.max(0, story.feelChain - dt * 2.5);
    EL.tickChecklist(story, plane, mission);
  }
};

// ---- Turnaround: pick exactly 1 of 3 jobs, each pays minutes to the front. ----
EL.turnaroundOptions = function (story, save, profile) {
  var worst = EL.worstPart(story.parts);
  var worstName = worst.toUpperCase();
  var fuelNow = Math.round(story.fuelKg == null ? profile.fuelCap : story.fuelKg);
  var fuelAfter = Math.min(profile.fuelCap, fuelNow + 60);
  var nextRefit = EL.REFITS.filter(function (r) { return !save.owned[r.id]; })
    .sort(function (a, b) { return a.cost - b.cost; })[0];
  return [
    { id: 'refuel', key: '1', label: 'REFUEL +60 kg', minutes: 6,
      detail: fuelNow + ' → ' + fuelAfter + ' kg in the tanks',
      quote: EL.QUOTES.mechanicRefuel },
    { id: 'repair', key: '2', label: 'REPAIR ' + worstName, minutes: 7, part: worst,
      detail: Math.round(story.parts[worst]) + '% → ' +
              Math.min(100, Math.round(story.parts[worst]) + 35) + '% · ' +
              EL.partEffects(story.parts).lines[worst] + ' cured',
      quote: EL.QUOTES.mechanicRepair },
    { id: 'refit', key: '3', label: nextRefit ? 'REFIT: ' + nextRefit.name.toUpperCase() : 'REFIT: ALL FITTED',
      minutes: 5, refit: nextRefit || null,
      detail: nextRefit ? nextRefit.desc + ' · ⛁ ' + nextRefit.cost : 'all 18 refits already fitted',
      quote: EL.QUOTES.mechanicRefit },
  ];
};
EL.applyTurnaround = function (story, save, profile, idx) {
  if (story.turnaroundPicked) return { ok: false, summary: 'One job only — ' + story.turnaroundPicked + ' already picked' };
  var opt = EL.turnaroundOptions(story, save, profile)[idx];
  if (!opt) return { ok: false, summary: 'No such job' };
  if (opt.id === 'refit') {
    if (!opt.refit) return { ok: false, summary: 'All 18 refits already fitted' };
    if (save.credits < opt.refit.cost) return { ok: false, summary: 'Need ⛁ ' + opt.refit.cost + ' for ' + opt.refit.name };
    save.credits -= opt.refit.cost;
    save.owned[opt.refit.id] = true;
  }
  // Every job pays its minutes off the same front clock.
  story.frontSec = Math.max(0, story.frontSec - opt.minutes * 60);
  story.turnaroundPicked = opt.id;
  if (opt.id === 'refuel') {
    var cap = EL.refitProfile(save.owned).fuelCap;
    story.fuelKg = Math.min(cap, (story.fuelKg == null ? cap : story.fuelKg) + 60);
  } else if (opt.id === 'repair') {
    story.parts[opt.part] = Math.min(100, story.parts[opt.part] + 35);
  }
  story.radio = { who: 'MARA · RAMP', text: opt.quote };
  return { ok: true, summary: opt.label + ' — front −' + opt.minutes + ':00, landfall in ' + EL.fmtClock(story.frontSec) };
};
