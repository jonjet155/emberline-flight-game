// EMBERLINE campaign data: ten sorties over the Ashen Coast, two stages each.
// Stage 1 is the sortie's own job; stage 2 is always the flight home and a
// graded landing (touchdown speed, sink rate and centreline decide S/A/B/C).
'use strict';
window.EL = window.EL || {};

// Island anchors in world metres (x east, z south). The home strip sits on
// Ember Cay at the origin; every other island hosts one sortie's work.
EL.ISLANDS = [
  { name: 'Ember Cay',      x: 0,     z: 0,     r: 620,  h: 46,  kind: 'home' },
  { name: 'Gull Shoal',     x: -1500, z: -1700, r: 520,  h: 70,  kind: 'green' },
  { name: 'Palmrest',       x: 1900,  z: -1400, r: 560,  h: 84,  kind: 'green' },
  { name: 'Cinderwood',     x: 2600,  z: 900,   r: 720,  h: 150, kind: 'forest' },
  { name: 'Lantern Reef',   x: -2600, z: 600,   r: 430,  h: 40,  kind: 'reef' },
  { name: 'Slate Canyon',   x: -900,  z: 2900,  r: 900,  h: 300, kind: 'canyon' },
  { name: 'Stormspike',     x: 3400,  z: -2600, r: 520,  h: 210, kind: 'rock' },
  { name: 'Vesper Isle',    x: -3400, z: -2600, r: 640,  h: 96,  kind: 'green' },
  { name: 'Convoy Reach',   x: 800,   z: -3400, r: 480,  h: 58,  kind: 'reef' },
  { name: 'Frostbite Shelf',x: -2400, z: -4300, r: 980,  h: 190, kind: 'glacier' },
  { name: 'Mount Ashen',    x: 1500,  z: 3300,  r: 1150, h: 640, kind: 'volcano' },
];

// type drives mission-logic.js; target is where stage 1 happens; wind is m/s.
EL.SORTIES = [
  { n: 1,  name: 'First Rings',       type: 'rings',   island: 1,  time: 'day',   wind: 2,
    brief: 'Training ring-run over Gull Shoal. Thread all five glowing rings, then come home and land.',
    goal: 'Fly through 5 rings', reward: 220 },
  { n: 2,  name: 'Palmrest Post',     type: 'cargo',   island: 2,  time: 'day',   wind: 3,
    brief: 'The Palmrest clinic is out of serum. Carry the crate over the marked drop zone and release it with SPACE.',
    goal: 'Drop the crate in the zone', reward: 300 },
  { n: 3,  name: 'Cinderwood Fire',   type: 'scoop',   island: 3,  time: 'dusk',  wind: 4,
    brief: 'Fire is eating the Cinderwood pines. Skim the sea and scoop with SPACE, then douse both fire fronts.',
    goal: 'Scoop water, douse 2 fires', reward: 420 },
  { n: 4,  name: 'Lantern Rescue',    type: 'rescue',  island: 4,  time: 'day',   wind: 5,
    brief: 'A fishing crew is in the water off Lantern Reef. Slow down low over the beacon and hold SPACE to winch.',
    goal: 'Winch the crew aboard', reward: 460 },
  { n: 5,  name: 'Slate Slalom',      type: 'rings',   island: 5,  time: 'day',   wind: 4,
    brief: 'The canyon post only trusts pilots who can thread Slate Canyon. Six low rings between the walls.',
    goal: 'Thread 6 canyon rings', reward: 520 },
  { n: 6,  name: 'Storm Intercept',   type: 'rings',   island: 6,  time: 'storm', wind: 16,
    brief: 'A squall is building over Stormspike. Punch through the gust front and read all five weather rings.',
    goal: 'Read 5 storm rings', reward: 640 },
  { n: 7,  name: 'Vesper Night Mail', type: 'rings',   island: 7,  time: 'night', wind: 3,
    brief: 'Night mail for Vesper Isle. Fly the lit circuit, then bring her home to the runway lights.',
    goal: 'Fly the 5 lit rings', reward: 700 },
  { n: 8,  name: 'Convoy Escort',     type: 'escort',  island: 8,  time: 'day',   wind: 6,
    brief: 'Two mail planes are crossing Convoy Reach. Form up close on their wing and stay with them.',
    goal: 'Hold formation 45 s', reward: 780 },
  { n: 9,  name: 'Frostbite Crosswind', type: 'rings', island: 9,  time: 'dawn',  wind: 13,
    brief: 'Medicine for the Frostbite Shelf station. Five rings in a hard crosswind over the ice.',
    goal: 'Fly 5 glacier rings', reward: 880 },
  { n: 10, name: 'Ashen Escape',      type: 'escape',  island: 10, time: 'dusk',  wind: 9,
    brief: 'Mount Ashen is erupting and the survey team is trapped on the rim road. Race the escape rings out of the ash.',
    goal: 'Escape through 6 rings', reward: 1200 },
];

// Stage descriptors shown on the map and in the debrief: 20 stages in all.
EL.STAGES = [];
EL.SORTIES.forEach(function (s) {
  EL.STAGES.push({ sortie: s.n, stage: 1, name: s.name + ' — ' + s.goal });
  EL.STAGES.push({ sortie: s.n, stage: 2, name: s.name + ' — Return & graded landing' });
});

EL.gradeRank = function (g) { return { S: 4, A: 3, B: 2, C: 1 }[g] || 0; };
EL.landingGrade = function (sink, speedKt, centreM) {
  // sink is positive when descending, in m/s.
  var score = 100 - Math.max(0, sink - 1.2) * 16 - Math.max(0, speedKt - 62) * 0.9 - centreM * 1.6;
  if (score >= 88) return 'S';
  if (score >= 72) return 'A';
  if (score >= 52) return 'B';
  return 'C';
};
