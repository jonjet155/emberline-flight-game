// The Ashen Coast heightfield shared by every renderer (the projector
// lives in chase-camera.js). World units are metres: x east, y up,
// z south, sea level y=0.
'use strict';
window.EL = window.EL || {};

// Deterministic hash noise so the coast looks the same on every load.
EL.hash2 = function (x, z) {
  var s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
EL.smoothNoise = function (x, z) {
  var xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  var u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  var a = EL.hash2(xi, zi), b = EL.hash2(xi + 1, zi), c = EL.hash2(xi, zi + 1), d = EL.hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

// Ground height: each island is a smooth dome; the volcano gets a crater,
// the canyon gets walls with a carved pass, the glacier a broad shelf.
EL.groundHeight = function (x, z) {
  var h = -14;
  for (var i = 0; i < EL.ISLANDS.length; i++) {
    var isle = EL.ISLANDS[i];
    var dx = x - isle.x, dz = z - isle.z;
    var d = Math.sqrt(dx * dx + dz * dz) / isle.r;
    if (d > 1.6) continue;
    var dome = Math.max(0, 1 - d * d);
    var peak = isle.h * Math.pow(dome, 1.35);
    if (isle.kind === 'volcano') {
      peak = isle.h * Math.pow(Math.max(0, 1 - d), 1.15);
      var crater = Math.exp(-Math.pow(d / 0.16, 2)) * 150;
      peak -= crater;
      peak += EL.smoothNoise(x / 130, z / 130) * 46 * dome;
    } else if (isle.kind === 'canyon') {
      var pass = Math.exp(-Math.pow(dx / 190, 2)); // the flyable slot runs north-south
      peak = isle.h * Math.pow(dome, 0.8) * (1 - pass * 0.82);
      peak += EL.smoothNoise(x / 90, z / 90) * 60 * dome;
    } else if (isle.kind === 'glacier') {
      peak = isle.h * Math.pow(dome, 0.65) + EL.smoothNoise(x / 210, z / 210) * 34 * dome;
    } else {
      peak += EL.smoothNoise(x / 150, z / 150) * isle.h * 0.34 * dome;
      peak += EL.smoothNoise(x / 42, z / 42) * 7 * dome;
    }
    h = Math.max(h, peak - 9);
  }
  // Flatten the home strip plateau so Ember Cay has somewhere to land.
  var rx = Math.abs(x), rz = Math.abs(z);
  if (rx < 260 && rz < 620) {
    var flat = Math.max(0, 1 - Math.max(rx / 260, rz / 620));
    h = h * (1 - flat * flat) + EL.RUNWAY.y * flat * flat;
  }
  return h;
};

// Home runway: heading 360 (north), threshold at z=+420, far end z=-420.
EL.RUNWAY = { x: 0, y: 26, zNear: 420, zFar: -420, halfWidth: 26 };
EL.onRunway = function (x, z) {
  return Math.abs(x - EL.RUNWAY.x) < EL.RUNWAY.halfWidth + 14 && z < EL.RUNWAY.zNear + 60 && z > EL.RUNWAY.zFar - 60;
};

// Forward unit vector for a heading (0 = north = -z, clockwise from above).
EL.forwardVec = function (heading) {
  return { x: Math.sin(heading), z: -Math.cos(heading) };
};
EL.dist2d = function (ax, az, bx, bz) {
  var dx = ax - bx, dz = az - bz;
  return Math.sqrt(dx * dx + dz * dz);
};
EL.clamp = function (v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); };
EL.lerp = function (a, b, t) { return a + (b - a) * t; };
EL.wrapAngle = function (a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
};
