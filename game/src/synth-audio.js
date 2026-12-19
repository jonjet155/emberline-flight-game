// All sound is synthesised with WebAudio: engine hum, wind rush, and UI
// chimes. The context is created on the first user gesture, never before.
'use strict';
window.EL = window.EL || {};

EL.audio = {
  ctx: null, engine: null, engineGain: null, wind: null, windGain: null, muted: false,
  start: function () {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var c = this.ctx = new AC();
    // Engine: two detuned saws through a low-pass, pitch follows throttle.
    this.engineGain = c.createGain(); this.engineGain.gain.value = 0;
    var filt = c.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
    this.engine = [c.createOscillator(), c.createOscillator()];
    this.engine[0].type = 'sawtooth'; this.engine[1].type = 'square';
    this.engine.forEach(function (o) { o.connect(filt); o.start(); });
    filt.connect(this.engineGain); this.engineGain.connect(c.destination);
    // Wind: looped filtered noise, loudness follows airspeed.
    var len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    var src = c.createBufferSource(); src.buffer = buf; src.loop = true;
    var bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 900; bp.Q.value = 0.6;
    this.windGain = c.createGain(); this.windGain.gain.value = 0;
    src.connect(bp); bp.connect(this.windGain); this.windGain.connect(c.destination); src.start();
  },
  update: function (throttle, speedKt, flying) {
    if (!this.ctx || this.muted) return;
    var t = this.ctx.currentTime, rpm = 55 + throttle * 95;
    this.engine[0].frequency.setTargetAtTime(rpm, t, 0.08);
    this.engine[1].frequency.setTargetAtTime(rpm * 0.5 + 2, t, 0.08);
    this.engineGain.gain.setTargetAtTime(flying ? 0.028 + throttle * 0.05 : 0, t, 0.1);
    this.windGain.gain.setTargetAtTime(flying ? Math.min(0.09, speedKt / 1600) : 0, t, 0.15);
  },
  chime: function (notes, step) {
    if (!this.ctx || this.muted) return;
    var c = this.ctx, t0 = c.currentTime;
    notes.forEach(function (f, i) {
      var o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t0 + i * (step || 0.11));
      g.gain.exponentialRampToValueAtTime(0.12, t0 + i * (step || 0.11) + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * (step || 0.11) + 0.45);
      o.connect(g); g.connect(c.destination);
      o.start(t0 + i * (step || 0.11)); o.stop(t0 + i * (step || 0.11) + 0.5);
    });
  },
  thud: function () { this.chime([72, 54], 0.07); },
  ring: function () { this.chime([880, 1318], 0.09); },
  fanfare: function () { this.chime([523, 659, 784, 1046], 0.13); },
  toggleMute: function () {
    this.muted = !this.muted;
    if (this.ctx && this.muted) {
      this.engineGain.gain.value = 0; this.windGain.gain.value = 0;
    }
    return this.muted;
  },
};
