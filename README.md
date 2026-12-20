# EMBERLINE — Ten Sorties over the Ashen Coast

[![make.fun](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/jonjet155/emberline-flight-game/rank.svg)](https://make.fun/c/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/jonjet155/emberline-flight-game/reward.svg)](https://make.fun/c/best-flight-game-20261219-1200)

You are the mail, rescue and fire pilot of the Ashen Coast — a volcanic
archipelago where every island depends on one cream-and-ember seaplane.
Fly the work, earn credits, refit the plane, and bring her home every time:
every sortie ends with a graded landing (touchdown speed, sink rate and
centreline decide your S/A/B/C grade).

## What's inside

- **10 sorties × 2 stages = 20 stages**, each with a different job:
  1. training ring-run, 2. cargo drop to an island clinic, 3. sea-scoop
  firefighting, 4. sea rescue winching, 5. canyon slalom, 6. storm
  intercept in gusting wind, 7. night-mail circuit and runway-light
  landing, 8. formation escort, 9. glacier crosswind, 10. volcano escape.
  Stage 2 of every sortie is the flight home and the graded landing.
- **18 refits** in the hangar — 3 tiers × 6 categories (engine, wing, fuel
  tank, hull, avionics, scoop/cargo) bought with credits. Every tier changes
  real flight numbers: thrust, stall speed, turn rate, fuel capacity, damage
  resistance, HUD extras (sink tape, bearing needle, radar minimap) and
  scoop rate.
- **20 feats** with live progress, a campaign map of the whole archipelago
  (locked / cleared / best grade per node), a debrief after every stage
  (time, fuel, hull, accuracy, credits, grade), and progress saved in
  `localStorage`.
- **Storm-front divert decision**: a front closes the next sortie's field
  on the campaign map — no direct flight. Divert around it via the
  nearest reef lagoon (the fuel planner shows route km, fuel needed vs
  tank, and the margin; a negative margin cannot fly until a bigger
  tank is fitted, and the home→lagoon leg is burned before you start),
  or push through the front for +9 m/s of gusting wind and +30% reward.
- **Flight model**: throttle, pitch/roll with banked turns, stall with nose
  drop, wind and gusts, fuel burn, gear and flap drag, hull damage from hard
  arrivals, chase and cockpit cameras (C), pause, restart, synthesized
  WebAudio engine/wind/chimes (starts on first input, M mutes).
- **Software-3D canvas world, no libraries**: painter's-algorithm
  heightfield islands, smoking volcano with lava crater, sparkling sea,
  beaches, pine forests, a striped runway with edge lights and hangar,
  glowing objective rings, clouds, gradient skies for day/dawn/dusk/night/
  storm, a detailed vector seaplane, and a cockpit with six live gauges and
  an artificial horizon. HUD: compass tape, speed and altitude tapes,
  throttle/fuel/hull bars, minimap, objective marker with distance, stage
  banners — all sized to read at thumbnail scale.

## Controls

| Keys | Action |
| --- | --- |
| W/S or ↑/↓ | Pitch (climb / descend) |
| A/D or ←/→ | Bank left / right (or hold mouse and move) |
| Shift / Ctrl | Throttle up / down |
| Space | Mission action: drop crate · scoop/drop water · winch |
| F | Flaps (up · half · full) |
| G | Landing gear |
| C | Chase ⇄ cockpit camera |
| H | Hangar (from the map) |
| D / P (map) | Divert via the reef lagoon / push through the front, when a front closes the field |
| P / Esc | Pause and help (in flight) |
| R | Restart sortie |
| M | Mute |

## Run it

Static files, no build step, fully offline. Serve the `game/` folder with
any static server and open `index.html`:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

Screenshot staging for the hand-in renders real scenes from the game code:
`?shot=cover`, `?shot=cockpit`, `?shot=map`, `?shot=hangar`.

Hand-in: `node main.ts` copies `game/` and `screenshots/` to
`MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json` via the
vendored `vendor/makefun-game.ts`.

## Layout

One job per file under `game/src/`: `campaign-data.js` (10 sorties, 20
stages), `refits.js` (18), `feats.js` (20), `save-game.js`,
`synth-audio.js`, `input-controls.js`, `flight-physics.js`,
`terrain-world.js` (heightfield + projector), `mission-logic.js`,
`render-sky.js`, `render-terrain.js`, `render-aircraft.js`, `render-hud.js`,
`screen-campaign-map.js`, `screen-hangar.js`, `screen-debrief.js`,
`game-main.js`.

MIT licensed. An original game: names, coast, art and sounds are its own.
