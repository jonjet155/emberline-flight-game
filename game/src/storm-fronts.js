// Storm fronts: the wind the aircraft actually flies through — a steady
// flow plus a slow gust wave, stronger in the storm and crosswind sorties
// (sortie wind is m/s; the gust front is what shoves the plane off line).
'use strict';
window.EL = window.EL || {};

// env: {wind, windDir, time}; x is the plane's east position, so the gust
// wave is spatial as well as temporal — flying east rides through it.
EL.windAt = function (env, x) {
  var gust = Math.sin(env.time * 0.7 + x * 0.001) * env.wind * 0.45
           + Math.sin(env.time * 2.3) * env.wind * 0.18;
  var windNow = env.wind + gust;
  return {
    gust: gust,
    windX: Math.sin(env.windDir) * windNow,
    windZ: -Math.cos(env.windDir) * windNow,
  };
};
