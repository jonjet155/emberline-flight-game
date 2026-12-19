// Landing grader: every sortie ends on the home strip, and the touchdown
// is graded S/A/B/C on sink rate, touchdown speed and centreline offset.
'use strict';
window.EL = window.EL || {};

EL.gradeRank = function (g) { return { S: 4, A: 3, B: 2, C: 1 }[g] || 0; };
EL.landingGrade = function (sink, speedKt, centreM) {
  // sink is positive when descending, in m/s.
  var score = 100 - Math.max(0, sink - 1.2) * 16 - Math.max(0, speedKt - 62) * 0.9 - centreM * 1.6;
  if (score >= 88) return 'S';
  if (score >= 72) return 'A';
  if (score >= 52) return 'B';
  return 'C';
};

// The words that land with the grade pop over the rollout.
EL.landingVerdict = function (grade) {
  return { S: 'PERFECT LANDING', A: 'SMOOTH LANDING', B: 'FIRM ARRIVAL', C: 'ROUGH ARRIVAL' }[grade];
};
