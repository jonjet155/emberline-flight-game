// Fuel planner: how much the tanks hold (hangar tank refits scale the
// 100-unit base tank) and how fast the engine drinks it. Burn scales with
// throttle; an empty tank means a glide home.
'use strict';
window.EL = window.EL || {};

// Capacity for a tank-refit multiplier (1 = base tank, 2.4 = Ferry Bladder).
EL.fuelCapacity = function (tankMultiplier) {
  return Math.round(100 * tankMultiplier);
};

// One step of fuel burn, clamped at empty.
EL.burnFuel = function (plane, dt) {
  plane.fuel = Math.max(0, plane.fuel - dt * (0.16 + plane.throttle * 0.85));
};

EL.tankDry = function (plane) { return plane.fuel <= 0; };
