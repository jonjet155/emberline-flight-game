// Arcade-but-honest flight model: throttle, pitch/roll/yaw, stall, wind and
// gusts, fuel burn, gear/flap drag, and damage from hard arrivals.
'use strict';
window.EL = window.EL || {};

EL.KT = 1.94384; // m/s -> knots

EL.newPlane = function (profile) {
  return {
    x: 0, y: 320, z: 1500, heading: 0, pitch: 0, roll: 0,
    speed: 52, throttle: 0.62, fuel: profile.fuelCap, hull: 100,
    // Per-part condition % (story-systems.js): float, engine, hull, gear.
    parts: { float: 100, engine: 100, hull: 100, gear: 100 },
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
  // Per-part damage is felt, not just shown: a bent float pulls the nose
  // left, a hurt engine makes less thrust, bent gear drags.
  var fx = EL.partEffects(p.parts);
  p.heading = EL.wrapAngle(p.heading + turnRate * dt + (p.onGround ? 0 : fx.pull * dt));

  // Energy: engine thrust vs drag (gear and flap cost speed) vs gravity.
  var thrust = p.throttle * 26 * profile.thrust * fx.thrustFactor;
  var drag = 0.0038 * p.speed * p.speed + (p.gear ? 2.6 : 0) + p.flap * 3.4
           + fx.gearDrag * (p.gear ? 1 : 0.3);
  var accel = thrust - drag - Math.sin(p.pitch) * 9.81;
  p.speed = EL.clamp(p.speed + accel * dt, 0, 118);
  if (p.fuel <= 0) { p.throttle = 0; }

  // Wind: steady flow plus a slow gust wave, stronger in storm sorties.
  p.gust = Math.sin(env.time * 0.7 + p.x * 0.001) * env.wind * 0.45
         + Math.sin(env.time * 2.3) * env.wind * 0.18;
  var windNow = env.wind + p.gust;
  p.windX = Math.sin(env.windDir) * windNow;
  p.windZ = -Math.cos(env.windDir) * windNow;

  var fwd = EL.forwardVec(p.heading);
  var climb = Math.sin(p.pitch) * p.speed;
  if (p.stalled) climb -= (stallMs - p.speed) * 0.85; // mush downward
  p.vspeed = climb;
  p.x += (fwd.x * p.speed * Math.cos(p.pitch) + p.windX) * dt;
  p.z += (fwd.z * p.speed * Math.cos(p.pitch) + p.windZ) * dt;
  p.y += climb * dt;

  // Fuel burn scales with throttle; an empty tank means a glide home.
  p.fuel = Math.max(0, p.fuel - dt * (0.16 + p.throttle * 0.85));

  // Ground contact: gentle + gear + runway = landing; anything else hurts.
  var ground = Math.max(EL.groundHeight(p.x, p.z), 0);
  var floorY = ground + 2.2;
  p.onGround = false;
  if (p.y <= floorY) {
    var sink = -p.vspeed;
    var overStrip = EL.onRunway(p.x, p.z) && ground > 4;
    // Bent gear takes less sink before the arrival turns into damage.
    if (p.gear && overStrip && sink < fx.gearSinkLimit && p.speed * EL.KT < 105) {
      p.y = floorY; p.onGround = true; p.pitch = EL.lerp(p.pitch, 0, dt * 6);
      p.speed = Math.max(0, p.speed - dt * (4 + p.throttle * -6));
      if (p.throttle > 0.55) p.speed += dt * 9; // touch-and-go power
      p.vspeed = 0;
      return { landed: true, sink: sink, centre: Math.abs(p.x - EL.RUNWAY.x) };
    }
    if (ground <= 0.5 && p.speed < 30 && sink < 3 && fx.waterOk) {
      // A slow ditching on the sea: survivable, sortie over. A float under
      // 45% cannot take the water at all — that arrival is a crash instead.
      p.y = floorY; p.onGround = true; p.speed = Math.max(0, p.speed - dt * 12);
      return { ditched: true, sink: sink };
    }
    var hit = (sink * 4.2 + Math.max(0, p.speed * EL.KT - 70) * 0.35 + (p.gear ? 0 : 14)) * profile.resist;
    EL.damageParts(p, hit, ground <= 0.5);
    p.y = floorY + 6; p.pitch = Math.abs(p.pitch) * 0.4 + 0.12;
    p.speed *= 0.72;
    return { crashed: true, damage: hit, sink: sink };
  }
  if (p.y > 1500) p.y = 1500;
  return null;
};
