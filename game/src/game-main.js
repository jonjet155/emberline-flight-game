// EMBERLINE main loop: screen state machine (map / hangar / flight /
// debrief / pause), sortie spawning, event banners, and the deterministic
// ?shot= staging used for the hand-in screenshots (real rendered scenes).
'use strict';
window.EL = window.EL || {};

(function () {
  var canvas = document.getElementById('game');
  var ctx = canvas.getContext('2d');
  var W = canvas.width, H = canvas.height;
  EL.input.init(canvas);

  var params = new URLSearchParams(window.location.search);
  var shot = params.get('shot');
  var save = EL.loadSave();
  var screen = 'map';           // map | hangar | fly | debrief | pause
  var selectedSortie = Math.min(save.unlocked, 10);
  var hangarSel = 0;
  var mapNodes = [], mapButtons = [], hangarCards = [];
  var plane = null, mission = null, profile = EL.refitProfile(save.owned);
  var cockpit = false, banner = null, debrief = null, debriefNext = null;
  var stageTime = 0, sortieHullStart = 100, spray = [];
  var clock = 0, lastTs = 0;

  function showBanner(text, sub, seconds) {
    banner = { text: text, sub: sub || '', until: clock + (seconds || 3.4) };
  }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function spawnForSortie(sortie, stage) {
    profile = EL.refitProfile(save.owned);
    plane = EL.newPlane(profile);
    var isle = EL.ISLANDS[sortie.island];
    if (stage === 2) {
      plane.x = 0; plane.y = 300; plane.z = 1750; plane.heading = 0;
      plane.gear = true; plane.flap = 1; plane.speed = 40; plane.throttle = 0.5;
    } else if (sortie.type === 'escort') {
      plane.x = isle.x - 1150; plane.y = 330; plane.z = isle.z + 130;
      plane.heading = Math.PI / 2; plane.speed = 48;
    } else if (sortie.type === 'escape') {
      plane.x = isle.x - 760; plane.y = 640; plane.z = isle.z - 900;
      plane.heading = 2.6; plane.speed = 58; plane.throttle = 0.9;
    } else {
      plane.x = isle.x - 250; plane.y = Math.max(EL.groundHeight(isle.x, isle.z), 0) + 330;
      plane.z = isle.z + 1500; plane.heading = Math.atan2(isle.x - plane.x, -(isle.z - plane.z));
      plane.speed = 54;
    }
    sortieHullStart = plane.hull;
    stageTime = 0;
  }

  // mode: 'divert' | 'push' when a storm front closes the field, else
  // null for a direct flight. A closed field refuses a direct start,
  // and a divert refuses when the fuel planner margin is negative.
  function startSortie(n, mode) {
    var sortie = EL.SORTIES[n - 1];
    profile = EL.refitProfile(save.owned);
    var plan = EL.divertPlan(save, sortie, profile);
    if (plan && mode !== 'divert' && mode !== 'push') return false;
    if (plan && mode === 'divert' && !plan.enough) return false;
    mission = EL.buildMission(sortie);
    mission.cratesLeft = profile.crates;
    mission.route = plan ? mode : null;
    mission.windBonus = plan && mode === 'push' ? plan.pushWind : 0;
    mission.rewardMult = plan && mode === 'push' ? plan.pushRewardMult : 1;
    spawnForSortie(sortie, 1);
    mission.cratesLeft = profile.crates;
    cockpit = false;
    screen = 'fly';
    if (plan && mode === 'divert') {
      // Start over the reef lagoon with the home->lagoon leg burned off,
      // headed for the closed field: the planner numbers are the flight.
      var dest = plan.closed;
      plane.x = plan.alternate.x; plane.z = plan.alternate.z + 650;
      plane.y = 330; plane.speed = 54;
      plane.heading = Math.atan2(dest.x - plane.x, -(dest.z - plane.z));
      plane.fuel = profile.fuelCap - plan.legFuel;
      showBanner('DIVERT VIA ' + plan.alternate.name.toUpperCase(),
        plan.closed.name + ' field closed · fuel margin +' + plan.margin + ' · Stage 1 — ' + sortie.goal, 4.5);
    } else if (plan && mode === 'push') {
      showBanner('PUSHING THE FRONT · ' + sortie.name.toUpperCase(),
        'Gusts +' + plan.pushWind + ' m/s · reward +30% · Stage 1 — ' + sortie.goal, 4.5);
    } else {
      showBanner('SORTIE ' + n + ' · ' + sortie.name.toUpperCase(), 'Stage 1 — ' + sortie.goal, 4);
    }
    EL.audio.chime([659, 880], 0.1);
    return true;
  }

  function finishStage1() {
    save.stats.stages++;
    if (mission.sortie.type === 'cargo') save.stats.drops++;
    if (mission.sortie.type === 'scoop') save.stats.fires += 2;
    if (mission.sortie.type === 'rescue') save.stats.rescues++;
    EL.storeSave(save);
    EL.audio.fanfare();
    debrief = {
      title: 'STAGE 1 COMPLETE', grade: null,
      lines: [
        ['Objective', mission.sortie.goal],
        ['Time', fmtTime(stageTime)],
        ['Accuracy', Math.round(Math.min(100, mission.accuracy / Math.max(1, mission.need))) + '%'],
        ['Fuel remaining', Math.round(plane.fuel) + ' / ' + profile.fuelCap],
        ['Hull', Math.round(plane.hull) + '%'],
      ],
      credits: 0, note: 'Enter — Stage 2: fly home and land (gear G, flaps F)',
    };
    debriefNext = function () {
      mission.stage = 2; stageTime = 0; screen = 'fly';
      showBanner('STAGE 2 · RETURN & LAND', 'Home strip ahead — graded on speed, sink & centreline', 4);
    };
    screen = 'debrief';
  }

  function finishSortie(landing) {
    var sortie = mission.sortie;
    var grade = EL.landingGrade(landing.sink, plane.speed * EL.KT, landing.centre);
    var firstClear = !save.grades[sortie.n];
    if (!save.grades[sortie.n] || EL.gradeRank(grade) > EL.gradeRank(save.grades[sortie.n])) {
      save.grades[sortie.n] = grade;
    }
    if (firstClear) {
      save.stats.sorties++;
      save.stats['sortie' + sortie.n] = 1;
      if (plane.hull >= 99) save.stats.cleanSorties++;
    }
    save.unlocked = Math.max(save.unlocked, Math.min(10, sortie.n + 1));
    save.stats.stages++;
    if (grade === 'S') save.stats.sLandings++;
    var mult = { S: 1.6, A: 1.3, B: 1.1, C: 0.9 }[grade];
    var earned = Math.round((sortie.reward * mult + Math.min(100, mission.accuracy / Math.max(1, mission.need)) * 1.2)
      * (mission.rewardMult || 1));
    save.credits += earned; save.stats.creditsEarned += earned;
    EL.storeSave(save);
    EL.audio.fanfare();
    var lines = [
      ['Touchdown speed', Math.round(plane.speed * EL.KT) + ' kt'],
      ['Sink rate', landing.sink.toFixed(1) + ' m/s'],
      ['Centreline', landing.centre.toFixed(1) + ' m off'],
      ['Stage time', fmtTime(stageTime)],
      ['Fuel remaining', Math.round(plane.fuel) + ' / ' + profile.fuelCap],
      ['Hull', Math.round(plane.hull) + '%'],
    ];
    if (mission.route === 'divert') lines.push(['Route', 'Diverted around the front']);
    if (mission.route === 'push') lines.push(['Route', 'Pushed through the front (+30%)']);
    debrief = {
      title: 'SORTIE ' + sortie.n + ' COMPLETE', grade: grade,
      lines: lines,
      credits: earned,
      note: sortie.n < 10 ? 'Enter — campaign map (sortie ' + (sortie.n + 1) + ' unlocked)' : 'Enter — the whole Ashen Coast is yours, pilot!',
    };
    debriefNext = function () { screen = 'map'; selectedSortie = Math.min(10, sortie.n + 1); };
    screen = 'debrief';
  }

  function failSortie(reason) {
    EL.audio.thud();
    debrief = {
      title: 'SORTIE LOST', grade: null,
      lines: [['What happened', reason], ['Hull', Math.round(plane.hull) + '%'], ['Stage time', fmtTime(stageTime)]],
      credits: 0, note: 'Enter — retry this stage · Q — campaign map',
    };
    var stage = mission.stage, n = mission.sortie.n;
    debriefNext = function () {
      if (stage === 1) startSortie(n);
      else { spawnForSortie(mission.sortie, 2); mission.stage = 2; screen = 'fly'; }
    };
    screen = 'debrief';
  }

  function handleEvents(events) {
    events.forEach(function (ev) {
      if (ev === 'ring') {
        save.stats.rings++; EL.audio.ring();
        showBanner('RING ' + mission.ringIdx + ' / ' + mission.rings.length, '', 1.6);
      } else if (ev === 'formation') {
        save.stats.formationSec = Math.max(save.stats.formationSec, Math.floor(mission.progress));
      } else if (ev === 'drop') showBanner('CRATE AWAY', 'Parachute open…', 1.8);
      else if (ev === 'miss') { showBanner('MISSED', 'Line up and try again', 2.2); EL.audio.thud(); }
      else if (ev === 'scooped') showBanner('SCOOP FULL', 'Now douse a fire front — SPACE', 2.2);
      else if (ev === 'douse') { showBanner('WATER AWAY', '', 1.6); spawnSpray(); }
      else if (ev === 'stage1') finishStage1();
    });
  }
  function spawnSpray() {
    for (var i = 0; i < 40; i++) {
      spray.push({ x: plane.x + (Math.random() - 0.5) * 30, y: plane.y - 6, z: plane.z + (Math.random() - 0.5) * 30,
                   vy: -14 - Math.random() * 10, life: 1.6 });
    }
  }

  function stepFlight(dt) {
    stageTime += dt;
    var inp = EL.input;
    var pitchIn = inp.axis(['s', 'arrowdown'], ['w', 'arrowup'], -inp.mouseY);
    var rollIn = inp.axis(['a', 'arrowleft'], ['d', 'arrowright'], inp.mouseX);
    var throttleDelta = (inp.down('shift') ? 0.55 : 0) - (inp.down('control') ? 0.55 : 0);
    var sortie = mission.sortie;
    var env = { wind: sortie.wind + (mission.windBonus || 0), windDir: 1.1 + sortie.n * 0.35, time: clock };
    var contact = EL.stepPlane(plane, profile, { pitch: pitchIn, roll: rollIn, throttleDelta: throttleDelta }, env, dt);
    var events = [];
    EL.stepMission(mission, plane, profile, inp.down(' '), inp.taps.indexOf(' ') >= 0, dt, events);
    handleEvents(events);
    if (mission.sortie.type === 'scoop' && inp.down(' ') && plane.y < 26) spawnSpray();
    spray = spray.filter(function (p) { p.y += p.vy * dt; p.life -= dt; return p.life > 0; });
    if (contact && contact.crashed) {
      EL.audio.thud();
      showBanner('HARD IMPACT', 'Hull ' + Math.round(plane.hull) + '% — climb away!', 2.4);
      if (plane.hull <= 0) failSortie('The hull gave out');
    } else if (contact && contact.ditched) {
      failSortie('Ditched in the sea');
    } else if (contact && contact.landed && mission.stage === 2 && plane.speed * EL.KT < 102) {
      finishSortie(contact);
    } else if (contact && contact.landed && mission.stage === 1) {
      showBanner('TOUCHDOWN', 'Stage 1 objective still open — throttle up and go', 2.4);
    }
    if (plane.fuel <= 0 && plane.y < Math.max(EL.groundHeight(plane.x, plane.z), 0) + 8 && !plane.onGround) {
      failSortie('Out of fuel');
    }
    EL.audio.update(plane.throttle, plane.speed * EL.KT, true);
  }

  function handleTaps(taps) {
    taps.forEach(function (k) {
      if (screen === 'map') {
        if (k === 'arrowright') selectedSortie = Math.min(10, selectedSortie + 1);
        if (k === 'arrowleft' || k === 'a') selectedSortie = Math.max(1, selectedSortie - 1);
        // A front-closed field has no direct flight: D diverts (fuel
        // permitting), P pushes. Enter only flies an open field.
        var selPlan = EL.divertPlan(save, EL.SORTIES[selectedSortie - 1], EL.refitProfile(save.owned));
        if (k === 'd' && selPlan) startSortie(selectedSortie, 'divert');
        if (k === 'p' && selPlan) startSortie(selectedSortie, 'push');
        if (k === 'enter' && selectedSortie <= save.unlocked) startSortie(selectedSortie);
        if (k === 'h') screen = 'hangar';
      } else if (screen === 'hangar') {
        if (k === 'escape' || k === 'h') screen = 'map';
        if (k === 'arrowright') hangarSel = Math.min(17, hangarSel + 1);
        if (k === 'arrowleft') hangarSel = Math.max(0, hangarSel - 1);
        if (k === 'enter') buyRefit(EL.REFITS[hangarSel].id);
      } else if (screen === 'fly') {
        if (k === 'f') { plane.flap = (plane.flap + 1) % 3; showBanner('FLAPS ' + ['UP', 'HALF', 'FULL'][plane.flap], '', 1.2); }
        if (k === 'g') { plane.gear = !plane.gear; showBanner('GEAR ' + (plane.gear ? 'DOWN' : 'UP'), '', 1.2); }
        if (k === 'c') cockpit = !cockpit;
        if (k === 'p' || k === 'escape') screen = 'pause';
        if (k === 'r') startSortie(mission.sortie.n);
      } else if (screen === 'pause') {
        if (k === 'p' || k === 'escape') screen = 'fly';
        if (k === 'q') screen = 'map';
      } else if (screen === 'debrief') {
        if (k === 'enter' && debriefNext) { var next = debriefNext; debriefNext = null; next(); }
        if (k === 'q') screen = 'map';
      }
      if (k === 'm') EL.audio.toggleMute();
    });
    var click = EL.input.takeClick();
    if (click && screen === 'map') {
      var hitButton = false;
      mapButtons.forEach(function (btn) {
        if (click.x >= btn.x && click.x <= btn.x + btn.w && click.y >= btn.y && click.y <= btn.y + btn.h) {
          hitButton = true;
          startSortie(selectedSortie, btn.mode);
        }
      });
      if (!hitButton) mapNodes.forEach(function (node) {
        if (EL.dist2d(click.x, click.y, node.x, node.y) < node.r + 8) {
          // Second click flies an open field; a closed field only
          // selects, its DIVERT / PUSH buttons make the call.
          if (selectedSortie === node.sortie && node.sortie <= save.unlocked) startSortie(node.sortie);
          selectedSortie = node.sortie;
        }
      });
    } else if (click && screen === 'hangar') {
      hangarCards.forEach(function (card, i) {
        if (click.x >= card.x && click.x <= card.x + card.w && click.y >= card.y && click.y <= card.y + card.h) {
          hangarSel = i; buyRefit(card.id);
        }
      });
    }
  }

  function buyRefit(id) {
    var r = EL.REFITS.filter(function (x) { return x.id === id; })[0];
    if (!r || save.owned[id]) return;
    if (save.credits < r.cost) { EL.audio.thud(); return; }
    save.credits -= r.cost; save.owned[id] = true;
    profile = EL.refitProfile(save.owned);
    EL.storeSave(save);
    EL.audio.chime([784, 1046], 0.09);
  }

  function makeFlightCamera() {
    var cam = EL.makeCamera(W, H);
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
  }

  function drawFlight() {
    var sortie = mission.sortie;
    var palette = EL.PALETTES[sortie.time] || EL.PALETTES.day;
    var cam = makeFlightCamera();
    EL.drawSky(ctx, cam, palette, sortie.time, clock);
    EL.drawTerrain(ctx, cam, palette, clock);
    EL.drawMissionObjects(ctx, cam, mission, clock);
    if (mission.formation) {
      var fm = mission.formation;
      EL.drawTrafficPlane(ctx, cam, fm.x, fm.y, fm.z, fm.heading, 0.1, clock);
      var side = EL.forwardVec(fm.heading + Math.PI / 2);
      EL.drawTrafficPlane(ctx, cam, fm.x + side.x * 95, fm.y + 6, fm.z + side.z * 95, fm.heading, -0.08, clock);
    }
    spray.forEach(function (p) {
      var q = cam.project(p.x, p.y, p.z);
      if (!q || q.depth < 40) return;
      ctx.fillStyle = 'rgba(190,230,250,0.75)';
      ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.5, 700 / q.depth), 0, 7); ctx.fill();
    });
    if (cockpit) EL.drawCockpit(ctx, W, H, plane, profile, clock);
    else EL.drawChasePlane(ctx, W * 0.405, H * 0.665, Math.min(W, H) * 0.215, plane, clock);
    EL.drawHud(ctx, cam, plane, profile, mission, save, banner, clock, cockpit);
  }

  // Deterministic screenshot staging: real scenes, fixed clock, seeded save.
  function stageShot(name) {
    document.body.classList.add('shot');
    clock = 12.5;
    save = EL.freshSave();
    save.credits = 3250; save.unlocked = 7;
    save.grades = { 1: 'S', 2: 'A', 3: 'B', 4: 'A', 5: 'B', 6: 'A' };
    save.owned = { eng1: true, eng2: true, wng1: true, ful1: true, hul1: true, avi1: true, avi2: true, scp1: true };
    save.stats = { stages: 12, rings: 41, drops: 2, fires: 2, rescues: 1, formationSec: 45,
                   sLandings: 2, sorties: 6, creditsEarned: 4200, refitsOwned: 8, cleanSorties: 1,
                   sortie5: 1, sortie6: 1 };
    profile = EL.refitProfile(save.owned);
    if (name === 'cover') {
      mission = EL.buildMission(EL.SORTIES[0]);
      plane = EL.newPlane(profile);
      plane.x = -1150; plane.y = 262; plane.z = -520; plane.heading = 2.05;
      plane.roll = 0.52; plane.pitch = 0.06; plane.speed = 56; plane.throttle = 0.72;
      plane.fuel = 118; plane.hull = 96;
      // Ring 1 sits ahead, right and above the banked aircraft so the whole
      // glowing gate reads clear of the airframe; ring 2 gives depth beyond.
      mission.rings[0] = { x: -801, y: 314, z: -260, heading: 2.05, r: 48 };
      mission.rings[1] = { x: -339, y: 282, z: 195, heading: 2.05, r: 44 };
      save.credits = 2450;
      screen = 'fly';
      showBanner('SORTIE 1 · FIRST RINGS', 'Thread the glowing rings over the Ashen Coast', 999);
    } else if (name === 'cockpit') {
      mission = EL.buildMission(EL.SORTIES[6]);
      mission.stage = 2; mission.ringIdx = 5; mission.progress = 5;
      plane = EL.newPlane(profile);
      plane.x = 6; plane.y = 138; plane.z = 1280; plane.heading = 0.012;
      plane.pitch = -0.055; plane.roll = 0.03; plane.speed = 35; plane.throttle = 0.46;
      plane.gear = true; plane.flap = 1; plane.fuel = 64; plane.hull = 88;
      plane.vspeed = -2.4;
      cockpit = true; screen = 'fly';
      showBanner('SORTIE 7 · VESPER NIGHT MAIL', 'Stage 2 — night landing on the runway lights', 999);
    } else if (name === 'map') {
      // Frontier sortie 7: the front closes Vesper Isle field, the
      // divert route and fuel margin are the decision on show.
      selectedSortie = 7; screen = 'map';
    } else if (name === 'hangar') {
      hangarSel = 2; screen = 'hangar';
    }
  }
  if (shot) stageShot(shot);

  function frame(ts) {
    var dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
    lastTs = ts;
    if (!shot) clock += dt;
    var taps = EL.input.drainTaps();
    if (!shot) handleTaps(taps);
    if (screen === 'fly' && !shot) stepFlight(dt);
    if (screen !== 'fly') EL.audio.update(0, 0, false);

    ctx.textBaseline = 'middle';
    if (screen === 'map') {
      var mapUi = EL.drawCampaignMap(ctx, W, H, save, selectedSortie, clock);
      mapNodes = mapUi.nodes; mapButtons = mapUi.buttons;
    }
    else if (screen === 'hangar') hangarCards = EL.drawHangar(ctx, W, H, save, hangarSel, clock);
    else {
      drawFlight();
      if (screen === 'debrief' && debrief) EL.drawDebrief(ctx, W, H, debrief);
      if (screen === 'pause') EL.drawPause(ctx, W, H, EL.audio.muted);
    }
    window.requestAnimationFrame(frame);
  }
  window.requestAnimationFrame(frame);
})();
