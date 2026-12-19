// Crash investigator: reads every arrival and rules on it — a landing, a
// survivable ditching, or a crash — then prices the damage and names the
// cause when a sortie is lost.
'use strict';
window.EL = window.EL || {};

// Classify a ground contact. Gentle + gear + runway = landing; slow and
// flat on the sea = ditching; anything else is a crash.
EL.arrivalOutcome = function (plane, ground, sink) {
  var overStrip = EL.onRunway(plane.x, plane.z) && ground > 4;
  if (plane.gear && overStrip && sink < 5.2 && plane.speed * EL.KT < 105) return 'landed';
  if (ground <= 0.5 && plane.speed < 30 && sink < 3) return 'ditched';
  return 'crashed';
};

// Hull damage from a hard arrival: sink and excess speed hurt, gear-up
// hurts more, hull refits (resist < 1) soften the bill.
EL.crashDamage = function (sink, speedKt, gear, resist) {
  return (sink * 4.2 + Math.max(0, speedKt - 70) * 0.35 + (gear ? 0 : 14)) * resist;
};

// The cause line the WHAT HAPPENED debrief reports for a lost sortie.
EL.LOSS_REASONS = {
  hull: 'The hull gave out',
  ditched: 'Ditched in the sea',
  fuel: 'Out of fuel',
};
