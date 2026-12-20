// Stage objectives for all ten sortie types, the graded return landing
// that closes every sortie, and the storm-front divert decision: a front
// closes the frontier sortie's field, so the pilot either diverts via a
// reef lagoon (longer route, fuel-checked) or pushes through the front
// (gusting wind, +30% reward). The renderer reads mission.markers.
'use strict';
window.EL = window.EL || {};

// Build the stage-1 objective set for a sortie around its island.
EL.buildMission = function (sortie) {
  var isle = EL.ISLANDS[sortie.island];
  var m = {
    sortie: sortie, stage: 1, done: false, progress: 0, need: 1,
    rings: [], ringIdx: 0, markers: [], message: sortie.goal,
    cargo: null, cratesLeft: 0, scoopFill: 0, fires: [], beacon: null,
    formation: null, accuracy: 0, actionCooldown: 0, elapsed: 0,
  };
  var ring = function (x, y, z, heading) { m.rings.push({ x: x, y: y, z: z, heading: heading, r: 34 }); };
  var i, a;
  if (sortie.type === 'rings' || sortie.type === 'escape') {
    var count = sortie.n === 5 || sortie.n === 10 ? 6 : 5;
    for (i = 0; i < count; i++) {
      a = (i / count) * Math.PI * 2 + sortie.n;
      var rad = sortie.n === 5 ? 120 : isle.r * (0.55 + 0.1 * (i % 2));
      var rx = sortie.n === 5 ? isle.x + Math.sin(i * 1.7) * 90 : isle.x + Math.cos(a) * rad;
      var rz = sortie.n === 5 ? isle.z - 620 + i * 250 : isle.z + Math.sin(a) * rad;
      var ry = Math.max(EL.groundHeight(rx, rz), 0) + (sortie.n === 10 ? 190 - i * 12 : 120 + (i % 3) * 45);
      ring(rx, ry, rz, a + Math.PI / 2);
    }
    if (sortie.n === 10) { // escape line runs from the rim down to the sea
      m.rings = [];
      for (i = 0; i < 6; i++) ring(isle.x - 500 + i * 190, 560 - i * 72, isle.z - 650 + i * 330, 2.6);
    }
    m.need = m.rings.length;
  } else if (sortie.type === 'cargo') {
    m.markers.push({ x: isle.x, y: Math.max(EL.groundHeight(isle.x, isle.z), 0) + 4, z: isle.z, kind: 'drop', label: 'DROP ZONE' });
    m.need = 1;
  } else if (sortie.type === 'scoop') {
    for (i = 0; i < 2; i++) {
      var fx = isle.x + (i ? 260 : -240), fz = isle.z + (i ? -180 : 220);
      m.fires.push({ x: fx, y: Math.max(EL.groundHeight(fx, fz), 0), z: fz, out: false });
      m.markers.push({ x: fx, y: Math.max(EL.groundHeight(fx, fz), 0) + 30, z: fz, kind: 'fire', label: 'FIRE FRONT' });
    }
    m.need = 2;
  } else if (sortie.type === 'rescue') {
    m.beacon = { x: isle.x + 520, y: 0, z: isle.z - 380 };
    m.markers.push({ x: m.beacon.x, y: 26, z: m.beacon.z, kind: 'beacon', label: 'RESCUE BEACON' });
    m.need = 6; // seconds of winching
  } else if (sortie.type === 'escort') {
    m.formation = { x: isle.x - 900, y: 330, z: isle.z, heading: Math.PI / 2, speed: 46 };
    m.need = 45; // seconds in formation
  }
  return m;
};

// The active objective point the HUD marker points at.
EL.missionTarget = function (m, plane) {
  if (m.stage === 2) return { x: EL.RUNWAY.x, y: EL.RUNWAY.y + 30, z: 120, label: 'HOME STRIP — LAND' };
  var s = m.sortie;
  if ((s.type === 'rings' || s.type === 'escape') && m.rings[m.ringIdx]) {
    var r = m.rings[m.ringIdx];
    return { x: r.x, y: r.y, z: r.z, label: 'RING ' + (m.ringIdx + 1) + '/' + m.rings.length };
  }
  if (s.type === 'cargo') { var d = m.markers[0]; return { x: d.x, y: d.y + 60, z: d.z, label: 'DROP ZONE — SPACE' }; }
  if (s.type === 'scoop') {
    if (m.scoopFill < 0.95) return { x: plane.x, y: 20, z: plane.z - 600, label: 'SKIM SEA + SPACE TO SCOOP' };
    var f = m.fires.filter(function (x) { return !x.out; })[0];
    if (f) return { x: f.x, y: f.y + 70, z: f.z, label: 'DOUSE THE FIRE — SPACE' };
  }
  if (s.type === 'rescue') return { x: m.beacon.x, y: 40, z: m.beacon.z, label: 'LOW + SLOW, HOLD SPACE' };
  if (s.type === 'escort' && m.formation) return { x: m.formation.x, y: m.formation.y, z: m.formation.z, label: 'FORM UP ON THEIR WING' };
  return { x: 0, y: 200, z: 0, label: s.goal };
};

// Advance the mission one step. events collects strings for banners/feats.
EL.stepMission = function (m, plane, profile, actionHeld, actionTapped, dt, events) {
  m.elapsed += dt;
  m.actionCooldown = Math.max(0, m.actionCooldown - dt);
  var s = m.sortie;
  if (m.stage === 2 || m.done) return;
  if (s.type === 'rings' || s.type === 'escape') {
    var r = m.rings[m.ringIdx];
    if (r) {
      var d = Math.sqrt(Math.pow(plane.x - r.x, 2) + Math.pow(plane.y - r.y, 2) + Math.pow(plane.z - r.z, 2));
      if (d < r.r + 14) {
        m.ringIdx++; m.progress = m.ringIdx; events.push('ring');
        m.accuracy += Math.max(0, 100 - d * 1.6);
        if (m.ringIdx >= m.rings.length) { m.done = true; events.push('stage1'); }
      }
    }
  } else if (s.type === 'cargo') {
    if (actionTapped && m.cratesLeft > 0 && !m.cargo) {
      m.cratesLeft--;
      var f = EL.forwardVec(plane.heading);
      m.cargo = { x: plane.x, y: plane.y - 4, z: plane.z, vx: f.x * plane.speed, vz: f.z * plane.speed, vy: plane.vspeed };
      events.push('drop');
    }
    if (m.cargo) {
      var c = m.cargo;
      c.vy -= 9.81 * dt; c.x += c.vx * dt; c.z += c.vz * dt; c.y += c.vy * dt;
      c.vx *= (1 - dt * 0.55); c.vz *= (1 - dt * 0.55); // parachute drag
      var ground = Math.max(EL.groundHeight(c.x, c.z), 0);
      if (c.y <= ground + 2) {
        var dz = m.markers[0], miss = EL.dist2d(c.x, c.z, dz.x, dz.z);
        m.accuracy = Math.max(0, 100 - miss * 0.55);
        if (miss < 130) { m.progress = 1; m.done = true; events.push('stage1'); }
        else { events.push('miss'); m.cargo = null; if (m.cratesLeft <= 0) m.cratesLeft = 1; }
      }
    }
  } else if (s.type === 'scoop') {
    var overSea = EL.groundHeight(plane.x, plane.z) < 1;
    if (actionHeld && overSea && plane.y < 26 && plane.speed * EL.KT > 45) {
      m.scoopFill = Math.min(1, m.scoopFill + dt * 0.34 * profile.scoopRate);
      if (m.scoopFill >= 1) events.push('scooped');
    }
    if (actionTapped && m.scoopFill > 0.5) {
      var fire = m.fires.filter(function (x) { return !x.out; })
        .sort(function (a, b) { return EL.dist2d(plane.x, plane.z, a.x, a.z) - EL.dist2d(plane.x, plane.z, b.x, b.z); })[0];
      m.scoopFill = 0; events.push('douse');
      if (fire && EL.dist2d(plane.x, plane.z, fire.x, fire.z) < 300) {
        fire.out = true; m.progress++; m.accuracy += 50;
        if (m.progress >= m.need) { m.done = true; events.push('stage1'); }
      } else events.push('miss');
    }
  } else if (s.type === 'rescue') {
    var near = EL.dist2d(plane.x, plane.z, m.beacon.x, m.beacon.z) < 150;
    if (actionHeld && near && plane.y < 90 && plane.speed * EL.KT < 78) {
      m.progress += dt; m.accuracy = Math.min(100, m.progress / m.need * 100);
      if (m.progress >= m.need) { m.done = true; events.push('stage1'); }
    }
  } else if (s.type === 'escort') {
    var fm = m.formation, fv = EL.forwardVec(fm.heading);
    fm.x += fv.x * fm.speed * dt; fm.z += fv.z * fm.speed * dt;
    fm.heading += Math.sin(m.elapsed * 0.11) * 0.05 * dt;
    var gap = Math.sqrt(Math.pow(plane.x - fm.x, 2) + Math.pow(plane.y - fm.y, 2) + Math.pow(plane.z - fm.z, 2));
    if (gap < 170) {
      m.progress += dt; events.push('formation');
      m.accuracy = Math.min(100, m.progress / m.need * 100);
      if (m.progress >= m.need) { m.done = true; events.push('stage1'); }
    }
  }
};

// --- Storm-front divert decision -------------------------------------------
// A front sits over the frontier sortie's field (the next uncleared sortie):
// that field is CLOSED, so a direct flight cannot be selected. The pilot
// chooses on the campaign map:
//   DIVERT — skirt the front via the nearest reef lagoon. The route is
//     longer, so the fuel planner checks the whole triangle (home ->
//     lagoon -> field -> home) against the tank the refits give; if the
//     margin is negative the divert cannot be flown until a bigger tank
//     is fitted. In flight the plane starts over the lagoon with the
//     home->lagoon leg's fuel already burned.
//   PUSH — punch through the front: +9 m/s of gusting wind for the whole
//     sortie, +30% reward on completion.
// Clearing the sortie moves the front to the next field; replays of
// cleared sorties fly direct with no front.

// Economical cruise burn from flight-physics.js: 0.16 + 0.85*throttle
// per second; at throttle 0.5 and ~53 m/s that is ~11 fuel per km.
EL.FUEL_PER_KM = 11;
EL.PUSH_WIND = 9;          // extra gusting wind when pushing the front
EL.PUSH_REWARD_MULT = 1.3; // reward bonus for pushing

// The front closing this sortie's field, or null when the field is open.
// The divert alternate is the nearest reef lagoon (seaplane water) that
// is not the closed field itself.
EL.frontFor = function (save, sortie) {
  if (!sortie || sortie.n !== save.unlocked || save.grades[sortie.n]) return null;
  var dest = EL.ISLANDS[sortie.island], alt = null, best = Infinity;
  EL.ISLANDS.forEach(function (isle) {
    if (isle.kind !== 'reef' || isle === dest) return;
    var d = EL.dist2d(isle.x, isle.z, dest.x, dest.z);
    if (d < best) { best = d; alt = isle; }
  });
  return { closed: dest, alternate: alt };
};

// Full fuel plan for the divert triangle, or null when no front applies.
// margin >= 0 means the tank (with owned fuel refits) covers the divert.
EL.divertPlan = function (save, sortie, profile) {
  var front = EL.frontFor(save, sortie);
  if (!front) return null;
  var dest = front.closed, alt = front.alternate;
  var homeToAlt = EL.dist2d(0, 0, alt.x, alt.z) / 1000;
  var altToDest = EL.dist2d(alt.x, alt.z, dest.x, dest.z) / 1000;
  var destToHome = EL.dist2d(dest.x, dest.z, 0, 0) / 1000;
  var divertKm = homeToAlt + altToDest + destToHome;
  var fuelNeed = Math.round(divertKm * EL.FUEL_PER_KM);
  return {
    closed: dest, alternate: alt,
    directKm: destToHome * 2, divertKm: divertKm,
    homeToAltKm: homeToAlt, altToDestKm: altToDest,
    legFuel: Math.round(homeToAlt * EL.FUEL_PER_KM),
    fuelNeed: fuelNeed, fuelCap: profile.fuelCap,
    margin: profile.fuelCap - fuelNeed,
    enough: profile.fuelCap >= fuelNeed,
    pushWind: EL.PUSH_WIND, pushRewardMult: EL.PUSH_REWARD_MULT,
  };
};
