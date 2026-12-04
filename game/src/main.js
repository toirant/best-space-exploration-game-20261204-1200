// VOIDLIGHT — the game itself.
// Owns the state machine (title → playing → paused → over), the survey
// rules (scan, harvest, dock, scoop, anomalies, asteroids, the clock),
// the score, and the camera. Rendering lives in render.js.

import { CONFIG, RANKS } from './config.js';
import { buildWorld, advanceWorld, distance } from './world.js';
import { makeShip, updateShip } from './ship.js';
import { makeInput } from './input.js';
import { makeAudio } from './audio.js';
import { makeLog } from './log.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

export function makeGame(canvas) {
  const ctx = canvas.getContext('2d');
  const input = makeInput(canvas);
  const audio = makeAudio();

  const game = {
    world: buildWorld(),
    ship: null,
    camera: { x: 0, y: 0 },
    phase: 'title', // title | playing | paused | over
    time: 0,
    timeLeft: CONFIG.surveySeconds,
    score: 0,
    credits: 0,
    helium: 0,
    data: 0,
    discoveries: 0,
    surveyedCount: 0,
    anomalyCount: 0,
    log: makeLog(),
    particles: [],
    toast: null,
    toastTime: 0,
    prompt: null,
    endReason: null,
    rank: '',
    scanFlash: 0,
  };

  function reset() {
    game.world = buildWorld();
    // Launch just outside Veyla, the nearest world.
    const veyla = game.world.planets[0];
    game.ship = makeShip(veyla.x + 220, veyla.y + 140);
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    game.timeLeft = CONFIG.surveySeconds;
    game.score = 0;
    game.credits = 0;
    game.helium = 0;
    game.data = 0;
    game.discoveries = 0;
    game.surveyedCount = 0;
    game.anomalyCount = 0;
    game.log = makeLog();
    game.particles = [];
    game.toast = null;
    game.toastTime = 0;
    game.prompt = null;
    game.endReason = null;
    game.rank = '';
    input.clearPresses();
  }

  function showToast(text, seconds) {
    game.toast = text;
    game.toastTime = seconds || 3;
  }

  function discover(text, points) {
    game.discoveries += 1;
    game.score += points;
    game.log.add(text, 'discovery');
    showToast(`✦ ${text}  (+${points})`);
    audio.discover();
  }

  function nearestPlanet(maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const p of game.world.planets) {
      const d = distance(game.ship.x, game.ship.y, p.x, p.y);
      if (d < bestD) { best = p; bestD = d; }
    }
    return best;
  }

  function nearestStation(maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const s of game.world.stations) {
      const d = distance(game.ship.x, game.ship.y, s.x, s.y);
      if (d < bestD) { best = s; bestD = d; }
    }
    return best;
  }

  function scan() {
    const p = nearestPlanet(CONFIG.scanRange + 60);
    if (!p) {
      audio.denied();
      showToast('Nothing in scan range — fly closer to a world.', 2);
      return;
    }
    if (p.scanned) {
      audio.denied();
      showToast(`${p.name} is already charted. Press F to harvest.`, 2);
      return;
    }
    p.scanned = true;
    game.surveyedCount += 1;
    audio.scan();
    discover(`Scanned ${p.name}: ${p.blurb} Holds ${p.resource}.`, CONFIG.scanPoints);
  }

  function harvest() {
    const station = nearestStation(CONFIG.dockRange + 40);
    if (station) { dock(station); return; }
    const p = nearestPlanet(CONFIG.harvestRange + 60);
    if (!p) {
      audio.denied();
      showToast('Nothing to harvest here — dock at a world or a station.', 2);
      return;
    }
    if (!p.scanned) {
      audio.denied();
      showToast(`${p.name} is uncharted — press E to scan it first.`, 2);
      return;
    }
    if (p.harvested) {
      audio.denied();
      showToast(`${p.name} is tapped out.`, 2);
      return;
    }
    if (game.ship.fuel < CONFIG.harvestFuelCost) {
      audio.denied();
      showToast('Not enough fuel to land — refuel at a station.', 2);
      return;
    }
    p.harvested = true;
    game.ship.fuel -= CONFIG.harvestFuelCost;
    const value = p.yield * 12;
    game.credits += value;
    if (p.kind === 'gas') game.helium += p.yield;
    else game.data += 1;
    audio.harvest();
    discover(`Harvested ${p.yield} units of ${p.resource} on ${p.name} (+${value} credits).`, p.points);
  }

  function dock(station) {
    const ship = game.ship;
    const fuelWant = Math.min(CONFIG.fuelBundle, CONFIG.fuelMax - ship.fuel);
    const fuelCost = Math.round(fuelWant * CONFIG.fuelPricePerUnit);
    const hullWant = Math.min(CONFIG.repairBundle, CONFIG.hullMax - ship.hull);
    const hullCost = Math.round(hullWant * CONFIG.repairPricePerUnit);
    const total = fuelCost + hullCost;
    if (fuelWant <= 0 && hullWant <= 0) {
      audio.denied();
      showToast(`${station.name}: tanks full, hull sound. Fly safe.`, 2.5);
      return;
    }
    if (game.credits < total) {
      audio.denied();
      showToast(`${station.name}: ${total} credits needed — you hold ${game.credits}.`, 2.5);
      return;
    }
    game.credits -= total;
    ship.fuel += fuelWant;
    ship.hull += hullWant;
    audio.dock();
    game.log.add(`Docked at ${station.name}: +${Math.round(fuelWant)} fuel, +${Math.round(hullWant)} hull for ${total} credits.`, 'info');
    showToast(`Docked at ${station.name} — refuelled and repaired (−${total} credits).`, 3);
  }

  function checkAnomalies() {
    for (const a of game.world.anomalies) {
      if (a.found) continue;
      if (distance(game.ship.x, game.ship.y, a.x, a.y) < CONFIG.anomalyRange) {
        a.found = true;
        game.anomalyCount += 1;
        game.data += 2;
        discover(`Anomaly found — ${a.name}: ${a.blurb}`, a.points);
      }
    }
  }

  function checkAsteroids(dt) {
    const ship = game.ship;
    if (ship.invulnerable > 0) return;
    for (const a of game.world.asteroids) {
      const d = distance(ship.x, ship.y, a.x, a.y);
      if (d < a.radius + CONFIG.shipRadius - 2) {
        ship.hull -= CONFIG.asteroidDamage;
        ship.invulnerable = 1.2;
        // Bounce away from the rock.
        const nx = (ship.x - a.x) / d;
        const ny = (ship.y - a.y) / d;
        ship.vx = nx * 190 + ship.vx * 0.2;
        ship.vy = ny * 190 + ship.vy * 0.2;
        game.log.add(`Asteroid strike! Hull down to ${Math.max(0, Math.ceil(ship.hull))}.`, 'danger');
        showToast('⚠ Asteroid strike — hull damaged!', 2.5);
        audio.hit();
        if (ship.hull <= 0) endGame('lost');
        return;
      }
    }
  }

  function scoopFuel(dt) {
    const sable = game.world.planets.find((p) => p.kind === 'gas');
    if (!sable) return;
    const d = distance(game.ship.x, game.ship.y, sable.x, sable.y);
    if (d < sable.size + CONFIG.scoopRange && game.ship.fuel < CONFIG.fuelMax) {
      game.ship.fuel = Math.min(CONFIG.fuelMax, game.ship.fuel + CONFIG.scoopRatePerSecond * dt);
      game.prompt = 'Scooping Helium-3 from Sable — fuel rising…';
    }
  }

  function updatePrompt() {
    const ship = game.ship;
    const station = nearestStation(CONFIG.dockRange + 40);
    if (station) {
      game.prompt = `Near ${station.name} — press F to dock, refuel and repair.`;
      return;
    }
    const p = nearestPlanet(CONFIG.harvestRange + 60);
    if (p && p.scanned && !p.harvested) {
      game.prompt = `Over ${p.name} — press F to harvest ${p.resource}.`;
      return;
    }
    const near = nearestPlanet(CONFIG.scanRange + 60);
    if (near && !near.scanned) {
      game.prompt = `Near ${near.name} — press E to scan.`;
      return;
    }
    game.prompt = null;
  }

  function spawnExhaust(dt) {
    const ship = game.ship;
    if (!ship.thrusting) return;
    for (let i = 0; i < 2; i++) {
      const back = ship.heading + Math.PI;
      game.particles.push({
        x: ship.x + Math.cos(back) * 14 + (Math.random() - 0.5) * 8,
        y: ship.y + Math.sin(back) * 14 + (Math.random() - 0.5) * 8,
        vx: Math.cos(back) * 60 + (Math.random() - 0.5) * 30,
        vy: Math.sin(back) * 60 + (Math.random() - 0.5) * 30,
        life: 0.5,
        maxLife: 0.5,
        size: 2 + Math.random() * 2,
        color: Math.random() > 0.5 ? '#ffb347' : '#ff7a3c',
      });
    }
  }

  function endGame(reason) {
    game.endReason = reason;
    game.phase = 'over';
    // Final score: survey points plus a share of the haul.
    game.score += Math.floor(game.credits / 10) + game.data * 5 + game.helium * 3;
    game.rank = RANKS.filter((r) => game.score >= r.min).pop().title;
    game.log.add(reason === 'lost' ? 'Ship lost. Survey ended.' : 'Survey window closed.', 'info');
    audio.engine(false);
    input.clearPresses();
  }

  function update(dt) {
    game.time += dt;
    if (game.toastTime > 0) game.toastTime -= dt;

    if (game.phase === 'title') {
      // The Reach drifts behind the title.
      advanceWorld(game.world, dt);
      if (input.consumePress('Enter') || input.clicked) {
        input.consumeClick();
        audio.unlock();
        audio.click();
        reset();
        game.phase = 'playing';
        game.log.add('Survey launched from Harborlight. Ten minutes on the clock.', 'info');
        showToast('Survey launched — scan Veyla with E, or click a world to fly there.', 4);
      }
      return;
    }

    if (game.phase === 'over') {
      if (input.consumePress('KeyR')) {
        reset();
        game.phase = 'playing';
        game.log.add('Survey launched from Harborlight. Ten minutes on the clock.', 'info');
      }
      if (input.clicked) input.consumeClick();
      return;
    }

    if (game.phase === 'paused') {
      if (input.consumePress('KeyP') || input.consumePress('Escape')) game.phase = 'playing';
      input.consumeClick();
      return;
    }

    // Playing.
    if (input.consumePress('KeyP') || input.consumePress('Escape')) {
      game.phase = 'paused';
      audio.engine(false);
      return;
    }
    if (input.consumePress('KeyM')) {
      const muted = audio.toggleMute();
      showToast(muted ? 'Sound off.' : 'Sound on.', 1.5);
    }
    if (input.consumePress('KeyE')) scan();
    if (input.consumePress('KeyF')) harvest();

    const click = input.consumeClick();
    if (click) {
      audio.unlock();
      audio.click();
      if (click.button === 2) {
        game.ship.autopilot = null;
      } else {
        // Canvas click → world point, through the camera.
        const wx = click.x - CONFIG.viewWidth / 2 + game.camera.x;
        const wy = click.y - CONFIG.viewHeight / 2 + game.camera.y;
        // Snap the target to a nearby world or station when one is close.
        let label = 'waypoint';
        let best = null;
        let bestD = 120;
        for (const p of game.world.planets) {
          const d = distance(wx, wy, p.x, p.y);
          if (d < bestD) { best = p; bestD = d; }
        }
        for (const s of game.world.stations) {
          const d = distance(wx, wy, s.x, s.y);
          if (d < bestD) { best = s; bestD = d; }
        }
        if (best) {
          label = best.name;
          game.ship.autopilot = { x: best.x, y: best.y, label };
        } else {
          game.ship.autopilot = { x: wx, y: wy, label };
        }
        showToast(`Autopilot set — ${label}.`, 1.5);
      }
    }

    advanceWorld(game.world, dt);
    updateShip(game.ship, input, dt);
    spawnExhaust(dt);
    for (const pt of game.particles) {
      pt.life -= dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
    game.particles = game.particles.filter((pt) => pt.life > 0);

    audio.engine(game.ship.thrusting);
    checkAnomalies();
    checkAsteroids(dt);
    scoopFuel(dt);
    updatePrompt();

    // Camera follows the ship.
    const k = Math.min(1, CONFIG.cameraFollow * dt);
    game.camera.x += (game.ship.x - game.camera.x) * k;
    game.camera.y += (game.ship.y - game.camera.y) * k;

    game.timeLeft -= dt;
    if (game.timeLeft <= 0) {
      game.timeLeft = 0;
      endGame('time');
    }
    if (game.ship.fuel <= 0 && Math.hypot(game.ship.vx, game.ship.vy) < 8) {
      // Out of fuel and adrift: the clock still runs; the log says so once.
      if (!game.stranded) {
        game.stranded = true;
        game.log.add('Fuel empty — adrift. The clock keeps running.', 'danger');
        showToast('⚠ Fuel empty — you are adrift.', 3);
      }
    } else {
      game.stranded = false;
    }
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
    frame.last = now;
    update(dt);
    render(ctx, game);
    requestAnimationFrame(frame);
  }

  // A fresh ship for the title backdrop.
  reset();
  game.phase = 'title';
  game.ship = makeShip(900, 300);

  // Deterministic screenshot states (?shot=title|survey|discovery|summary).
  applyShot(game, reset);

  requestAnimationFrame(frame);
  return game;
}

// Bootstrap: the page owns the canvas; main.js owns the game.
const canvas = document.getElementById('game');
canvas.width = CONFIG.viewWidth;
canvas.height = CONFIG.viewHeight;
makeGame(canvas);
