// Chase camera: the software-3D projector plus where it sits each frame —
// low three-quarter chase behind the aircraft, or in the cockpit seat.
'use strict';
window.EL = window.EL || {};

// Camera: position + heading/pitch/roll. project() returns screen coords
// plus depth, or null when the point is behind the near plane.
EL.makeCamera = function (w, h) {
  return {
    x: 0, y: 300, z: 900, heading: 0, pitch: 0, roll: 0, w: w, h: h,
    focal: h * 1.05,
    project: function (px, py, pz) {
      var dx = px - this.x, dy = py - this.y, dz = pz - this.z;
      var sh = Math.sin(-this.heading), ch = Math.cos(-this.heading);
      // Rotate into camera space: forward is -z after the heading rotation.
      var cx = dx * ch - dz * sh;
      var cz = dx * sh + dz * ch;
      var sp = Math.sin(this.pitch), cp = Math.cos(this.pitch);
      var cy = dy * cp - cz * sp;
      var fwd = -(dy * sp + cz * cp);
      if (fwd < 6) return null;
      var sr = Math.sin(this.roll), cr = Math.cos(this.roll);
      var rx = cx * cr - cy * sr, ry = cx * sr + cy * cr;
      return {
        x: this.w / 2 + (rx / fwd) * this.focal,
        y: this.h / 2 - (ry / fwd) * this.focal,
        depth: fwd, scale: this.focal / fwd,
      };
    },
  };
};

// Place the camera for this frame: cockpit seat (full pitch/roll of the
// airframe), or the chase position (damped pitch/roll, so the horizon
// stays readable while the aircraft banks in front of it).
EL.flightCamera = function (plane, cockpit, w, h) {
  var cam = EL.makeCamera(w, h);
  var fwd = EL.forwardVec(plane.heading);
  if (cockpit) {
    cam.x = plane.x + fwd.x * 3; cam.y = plane.y + 2.4; cam.z = plane.z + fwd.z * 3;
    cam.heading = plane.heading; cam.pitch = plane.pitch * 0.9; cam.roll = plane.roll * 0.85;
  } else {
    // Low three-quarter chase: behind, below and off the left shoulder so
    // the horizon, sea and the next ring stay in frame past the aircraft.
    var right = { x: Math.cos(plane.heading), z: Math.sin(plane.heading) };
    cam.x = plane.x - fwd.x * 54 - right.x * 16;
    cam.y = plane.y + 4.2;
    cam.z = plane.z - fwd.z * 54 - right.z * 16;
    cam.heading = plane.heading - 0.03; cam.pitch = plane.pitch * 0.55 - 0.035; cam.roll = plane.roll * 0.34;
  }
  return cam;
};
