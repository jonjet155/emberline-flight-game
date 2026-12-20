// Logic harness for the EMBERLINE story systems: front clock, per-part
// damage in the physics, priced decisions (bingo / go-around / divert vs
// push), turnaround pick-1-of-3, feel tiers. Run: node tests/story-systems.test.mjs
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert';

const sandbox = { console };
sandbox.window = sandbox; // browser-style: window is the global object
sandbox.EL = {};
vm.createContext(sandbox);
for (const f of ['campaign-data', 'refits', 'terrain-world', 'story-systems', 'flight-physics']) {
  vm.runInContext(readFileSync(new URL(`../game/src/${f}.js`, import.meta.url), 'utf8'), sandbox, { filename: f });
}
const EL = sandbox.window.EL;
let passed = 0;
const check = (name, fn) => { fn(); passed++; console.log('ok -', name); };

check('front clock formats mm:ss and phases follow it', () => {
  assert.equal(EL.fmtClock(19 * 60 + 44), '19:44');
  assert.equal(EL.fmtClock(408), '06:48');
  assert.equal(EL.frontPhase({ frontSec: 1184 }).id, 'rain');
  assert.equal(EL.frontPhase({ frontSec: 408 }).id, 'landfall');
  assert.ok(EL.frontPhase({ frontSec: 408 }).gust > EL.frontPhase({ frontSec: 1184 }).gust);
});

check('map divert plan: Vesper via Lantern Reef margin is +27 kg', () => {
  const story = EL.newStory(null);
  story.frontSec = 16 * 60 + 20; story.fuelKg = 118;
  const plan = EL.divertPlan(story, EL.ISLANDS[7]); // Vesper Isle
  assert.equal(plan.legKg, 71);
  assert.equal(plan.marginKg, 27);
  assert.equal(plan.fieldClosed, true);
});

check('divert spawns a fuel leg that burns in flight and costs 4:00 front', () => {
  const story = EL.newStory(null);
  story.frontSec = 980; story.fuelKg = 118;
  const plan = EL.divertPlan(story, EL.ISLANDS[7]);
  const res = EL.applyMapChoice(story, 'divert', plan);
  assert.equal(res.ok, true);
  assert.equal(story.frontSec, 980 - 240);
  assert.equal(story.fuelLeg.kgLeft, 71);
  const plane = EL.newPlane(EL.refitProfile({}));
  plane.fuel = 118;
  EL.tickStory(story, 60, plane, null);
  assert.ok(plane.fuel < 118 && story.fuelLeg.kgLeft < 71, 'leg burns fuel over time');
  assert.equal(story.frontSec, 980 - 240 - 60, 'clock ticks in real time');
});

check('divert is refused on negative margin; push pays gust + reward', () => {
  const story = EL.newStory(null);
  story.frontSec = 980; story.fuelKg = 80; // 80 - 71 - 20 = -11
  const plan = EL.divertPlan(story, EL.ISLANDS[7]);
  assert.equal(plan.marginKg, -11);
  assert.equal(EL.applyMapChoice(story, 'divert', plan).ok, false);
  assert.equal(story.fuelLeg, null);
  const res = EL.applyMapChoice(story, 'push', plan);
  assert.equal(res.ok, true);
  assert.equal(story.gustBonus, 9);
  assert.equal(story.rewardMult, 1.3);
});

check('per-part damage: float pulls left, engine loses thrust, float <45 no water', () => {
  const fx = EL.partEffects({ float: 62, engine: 76, hull: 88, gear: 64 });
  assert.ok(fx.pull < 0, 'pulls left');
  assert.equal(fx.lines.float, 'pulls left');
  assert.equal(fx.thrustDownPct, 11);
  assert.equal(fx.lines.engine, 'thrust down 11%');
  assert.equal(fx.waterOk, true);
  assert.equal(EL.partEffects({ float: 40, engine: 100, hull: 100, gear: 100 }).waterOk, false);
  assert.ok(Math.abs(fx.gearSinkLimit - 4.26) < 0.01);
});

check('physics feels the damage: heading drifts left, thrust is weaker', () => {
  const profile = EL.refitProfile({});
  const env = { wind: 0, windDir: 0, time: 0 };
  const input = { pitch: 0, roll: 0, throttleDelta: 0 };
  const hurt = EL.newPlane(profile);
  hurt.parts = { float: 62, engine: 76, hull: 88, gear: 64 };
  hurt.y = 600; hurt.speed = 50; hurt.throttle = 0.8;
  const clean = EL.newPlane(profile);
  clean.y = 600; clean.speed = 50; clean.throttle = 0.8;
  for (let i = 0; i < 60; i++) { EL.stepPlane(hurt, profile, input, env, 1 / 60); EL.stepPlane(clean, profile, input, env, 1 / 60); }
  assert.ok(hurt.heading < clean.heading - 0.005, `pull left: ${hurt.heading} vs ${clean.heading}`);
  assert.ok(hurt.speed < clean.speed, 'thrust down means slower');
});

check('bingo decision prices both calls; press on pays front + gust', () => {
  const story = EL.newStory(null);
  story.frontSec = 900;
  const plane = EL.newPlane(EL.refitProfile({}));
  plane.x = -2000; plane.z = -1500; plane.fuel = 70;
  story.decision = EL.bingoDecision(story, plane);
  assert.match(story.decision.options[0].price, /kg/);
  assert.match(story.decision.options[1].detail, /gust \+9/);
  const res = EL.applyFlightDecision(story, plane, { stage: 1 }, 1);
  assert.equal(res.ok, true);
  assert.equal(story.frontSec, 900 - 120);
  assert.equal(story.rewardMult, 1.3);
  assert.equal(story.decision, null);
});

check('bingo straight-in forfeits stage 1 and heads home', () => {
  const story = EL.newStory(null);
  const plane = EL.newPlane(EL.refitProfile({}));
  plane.fuel = 60;
  const mission = { stage: 1 };
  story.decision = EL.bingoDecision(story, plane);
  EL.applyFlightDecision(story, plane, mission, 0);
  assert.equal(mission.stage, 2);
  assert.equal(story.route, 'direct');
});

check('go-around costs 14 kg and 1:15 of front; land-now commits', () => {
  const story = EL.newStory(null);
  story.frontSec = 1184;
  const plane = EL.newPlane(EL.refitProfile({}));
  plane.fuel = 64; plane.vspeed = -2.4; plane.gear = true;
  plane.parts = { float: 62, engine: 76, hull: 88, gear: 64 };
  story.decision = EL.goAroundDecision(story, plane);
  assert.match(story.decision.options[1].detail, /sink −472 fpm · gear 64%/);
  EL.applyFlightDecision(story, plane, { stage: 2 }, 0);
  assert.equal(plane.fuel, 50);
  assert.equal(story.frontSec, 1184 - 75);
  assert.equal(plane.gear, false);
  story.decision = EL.goAroundDecision(story, plane);
  EL.applyFlightDecision(story, plane, { stage: 2 }, 1);
  assert.equal(story.landCommit, true);
});

check('turnaround pick-1-of-3: minutes leave the same clock, second pick refused', () => {
  const story = EL.newStory(null);
  story.frontSec = 13 * 60 + 52; story.fuelKg = 58;
  story.parts = { float: 62, engine: 76, hull: 88, gear: 64 };
  const save = { credits: 3250, owned: { eng1: true, eng2: true, wng1: true, ful1: true, hul1: true, avi1: true, avi2: true, scp1: true } };
  const profile = EL.refitProfile(save.owned);
  const opts = EL.turnaroundOptions(story, save, profile);
  assert.deepEqual(opts.map(o => o.minutes), [6, 7, 5]);
  assert.match(opts[1].label, /REPAIR FLOAT/);
  assert.match(opts[2].label, /REFIT: WING TANKS/);
  const res = EL.applyTurnaround(story, save, profile, 0); // refuel
  assert.equal(res.ok, true);
  assert.equal(story.fuelKg, 118);
  assert.equal(story.frontSec, 832 - 360);
  assert.equal(EL.applyTurnaround(story, save, profile, 1).ok, false, 'one job only');
  assert.equal(story.parts.float, 62, 'repair did not happen');
});

check('turnaround repair and refit apply their effects', () => {
  const save = { credits: 3250, owned: { ful1: true } };
  const profile = EL.refitProfile(save.owned);
  const s1 = EL.newStory(null);
  s1.parts = { float: 62, engine: 76, hull: 88, gear: 64 }; s1.fuelKg = 58;
  EL.applyTurnaround(s1, save, profile, 1);
  assert.equal(s1.parts.float, 97);
  const s2 = EL.newStory(null);
  s2.fuelKg = 58;
  const before = save.credits;
  const res = EL.applyTurnaround(s2, save, profile, 2);
  assert.equal(res.ok, true);
  assert.ok(save.credits < before, 'refit costs credits');
});

check('feel tiers and checklist tick from real state', () => {
  assert.deepEqual(EL.feelTier(2), { label: 'STEADY', mult: 1.0 });
  assert.deepEqual(EL.feelTier(6), { label: 'SMOOTH', mult: 1.2 });
  assert.deepEqual(EL.feelTier(14), { label: 'ON RAILS', mult: 1.5 });
  const story = EL.newStory(null);
  story.checklist = EL.buildChecklist(EL.SORTIES[0]);
  const plane = EL.newPlane(EL.refitProfile({}));
  plane.x = 0; plane.z = 400; plane.y = 120; plane.gear = true; plane.fuel = 120;
  EL.tickChecklist(story, plane, { stage: 2, progress: 5, need: 5 });
  assert.equal(story.checklist[0].done, true);
  assert.equal(story.checklist[2].done, true, 'gear down low ticks the goal');
});

console.log(`\n${passed} checks passed`);
