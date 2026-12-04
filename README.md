[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/toirant/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/toirant/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# VOIDLIGHT — Survey of the Kestrel Reach

A complete, original space exploration game for the [make.fun best space exploration game bounty](https://make.fun/bounty/best-space-exploration-game-20261204-1200). It runs offline in a desktop browser from static files — no network, no build step.

## The game

You are the survey pilot of the Kestrel Reach: seven worlds, two stations and three anomalies, ten minutes on the clock. Fly with Newtonian drift — every burn spends fuel — scan worlds to learn what they hold, land to harvest, dock to refuel and repair, scoop free Helium-3 from the ringed gas giant Sable, and chase the anomalies hiding the richest finds. Further worlds pay more, so every route is a decision about fuel and time.

- **Ship on a map of space** — thrust, drift, autopilot (click anywhere to fly there)
- **Planets worth reaching** — Veyla, Tormund, Ilys, Sable, Merrow, Cindral, Ostara, each with its own look, resource and survey value
- **Resource figures** — fuel and hull bars, credits, Helium-3 and data cores in the HUD
- **Log of what was found** — the discovery log records every scan, harvest and anomaly
- **Depth** — fuel, a ten-minute survey window, asteroid hazards, stations that sell fuel and repairs, gas-giant scooping
- **Feel** — engine flame and exhaust, scan rings, discovery chimes (synthesized WebAudio, no files), a live minimap

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Thrust |
| Click | Autopilot to that point (click a world or station to fly to it) |
| E | Scan the nearest world in range |
| F | Harvest a scanned world / dock at a station |
| P | Pause |
| M | Mute |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Layout

- `game/index.html` — the page
- `game/style.css` — page chrome
- `game/src/config.js` — tuning and the worlds of the Reach
- `game/src/random.js` — seeded random source
- `game/src/world.js` — star system generation
- `game/src/ship.js` — ship physics and autopilot
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized sound effects
- `game/src/log.js` — the discovery log
- `game/src/render.js` — canvas drawing, HUD, minimap, screens
- `game/src/shots.js` — deterministic screenshot states (`?shot=survey|discovery|summary`)
- `game/src/main.js` — game rules and state machine
- `main.ts` — the hand-in program
- `serve.ts` — local play server
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
