// Arcade-but-honest flight model: throttle, pitch/roll/yaw, stall and
// gear/flap drag. Wind comes from storm-fronts.js, fuel burn from
// fuel-planner.js, and every arrival is ruled on by crash-investigator.js.
'use strict';
window.EL = window.EL || {};

EL.KT = 1.94384; // m/s -> knots

EL.newPlane = function (profile) {
  return {
    x: 0, y: 320, z: 1500, heading: 0, pitch: 0, roll: 0,
    speed: 52, throttle: 0.62, fuel: profile.fuelCap, hull: 100,
    gear: false, flap: 0, vspeed: 0, stalled: false, onGround: false,
    windX: 0, windZ: 0, gust: 0,
  };
};

// One physics step. input: {pitch, roll, throttleDelta}; env: {wind, windDir, time}
EL.stepPlane = function (p, profile, input, env, dt) {
  var stallMs = (profile.stallKt - p.flap * 7) / EL.KT;
  p.throttle = EL.clamp(p.throttle + input.throttleDelta * dt, 0, 1);

  // Attitude: roll banks the turn, pitch trades speed for height.
  var rollTarget = input.roll * 1.05;
  p.roll = EL.lerp(p.roll, rollTarget, Math.min(1, dt * 3.2));
  p.pitch = EL.clamp(p.pitch + input.pitch * dt * 0.85, -0.62, 0.55);
  if (input.pitch === 0) p.pitch = EL.lerp(p.pitch, 0, dt * 0.35);
  p.stalled = p.speed < stallMs && !p.onGround;
  if (p.stalled) p.pitch = EL.lerp(p.pitch, -0.38, dt * 1.6); // nose drops
  var turnRate = Math.tan(EL.clamp(p.roll, -1.1, 1.1)) * 9.81 / Math.max(18, p.speed) * profile.turn;
  p.heading = EL.wrapAngle(p.heading + turnRate * dt);

  // Energy: engine thrust vs drag (gear and flap cost speed) vs gravity.
  var thrust = p.throttle * 26 * profile.thrust;
  var drag = 0.0038 * p.speed * p.speed + (p.gear ? 2.6 : 0) + p.flap * 3.4;
  var accel = thrust - drag - Math.sin(p.pitch) * 9.81;
  p.speed = EL.clamp(p.speed + accel * dt, 0, 118);
  if (EL.tankDry(p)) { p.throttle = 0; }

  // Wind and gusts from the storm front the sortie is flown in.
  var wind = EL.windAt(env, p.x);
  p.gust = wind.gust; p.windX = wind.windX; p.windZ = wind.windZ;

  var fwd = EL.forwardVec(p.heading);
  var climb = Math.sin(p.pitch) * p.speed;
  if (p.stalled) climb -= (stallMs - p.speed) * 0.85; // mush downward
  p.vspeed = climb;
  p.x += (fwd.x * p.speed * Math.cos(p.pitch) + p.windX) * dt;
  p.z += (fwd.z * p.speed * Math.cos(p.pitch) + p.windZ) * dt;
  p.y += climb * dt;

  EL.burnFuel(p, dt);

  // Ground contact: the crash investigator rules on the arrival.
  var ground = Math.max(EL.groundHeight(p.x, p.z), 0);
  var floorY = ground + 2.2;
  p.onGround = false;
  if (p.y <= floorY) {
    var sink = -p.vspeed;
    var outcome = EL.arrivalOutcome(p, ground, sink);
    if (outcome === 'landed') {
      p.y = floorY; p.onGround = true; p.pitch = EL.lerp(p.pitch, 0, dt * 6);
      p.speed = Math.max(0, p.speed - dt * (4 + p.throttle * -6));
      if (p.throttle > 0.55) p.speed += dt * 9; // touch-and-go power
      p.vspeed = 0;
      return { landed: true, sink: sink, centre: Math.abs(p.x - EL.RUNWAY.x) };
    }
    if (outcome === 'ditched') {
      // A slow ditching on the sea: survivable, sortie over.
      p.y = floorY; p.onGround = true; p.speed = Math.max(0, p.speed - dt * 12);
      return { ditched: true, sink: sink };
    }
    var hit = EL.crashDamage(sink, p.speed * EL.KT, p.gear, profile.resist);
    p.hull = Math.max(0, p.hull - hit);
    p.y = floorY + 6; p.pitch = Math.abs(p.pitch) * 0.4 + 0.12;
    p.speed *= 0.72;
    return { crashed: true, damage: hit, sink: sink };
  }
  if (p.y > 1500) p.y = 1500;
  return null;
};
