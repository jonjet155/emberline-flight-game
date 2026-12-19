// Keyboard + mouse input. Keys are tracked as held state; one-shot actions
// (flap, gear, camera, pause...) are queued as taps the main loop drains.
'use strict';
window.EL = window.EL || {};

EL.input = {
  held: {}, taps: [], mouseX: 0, mouseY: 0, mouseSteer: false, clicked: null,
  init: function (canvas) {
    var self = this;
    window.addEventListener('keydown', function (e) {
      var k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].indexOf(k) >= 0) e.preventDefault();
      if (!e.repeat) self.taps.push(k);
      self.held[k] = true;
      EL.audio.start();
    });
    window.addEventListener('keyup', function (e) { self.held[e.key.toLowerCase()] = false; });
    canvas.addEventListener('mousemove', function (e) {
      var r = canvas.getBoundingClientRect();
      self.mouseX = ((e.clientX - r.left) / r.width) * 2 - 1;
      self.mouseY = ((e.clientY - r.top) / r.height) * 2 - 1;
    });
    canvas.addEventListener('mousedown', function (e) {
      EL.audio.start();
      var r = canvas.getBoundingClientRect();
      self.clicked = {
        x: (e.clientX - r.left) / r.width * canvas.width,
        y: (e.clientY - r.top) / r.height * canvas.height,
      };
      self.mouseSteer = true;
    });
    window.addEventListener('mouseup', function () { self.mouseSteer = false; });
  },
  down: function () {
    for (var i = 0; i < arguments.length; i++) if (this.held[arguments[i]]) return true;
    return false;
  },
  // Axis in [-1, 1]: keyboard first, mouse position while the button is held.
  axis: function (negKeys, posKeys, mouseVal) {
    var v = (this.down.apply(this, posKeys) ? 1 : 0) - (this.down.apply(this, negKeys) ? 1 : 0);
    if (v === 0 && this.mouseSteer && Math.abs(mouseVal) > 0.12) v = Math.max(-1, Math.min(1, mouseVal * 1.4));
    return v;
  },
  drainTaps: function () { var t = this.taps; this.taps = []; return t; },
  takeClick: function () { var c = this.clicked; this.clicked = null; return c; },
};
