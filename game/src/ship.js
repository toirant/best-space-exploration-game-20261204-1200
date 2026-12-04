// VOIDLIGHT — the survey ship.
// Newtonian drift: thrust accelerates, nothing stops you but drag, and
// every burn spends fuel. The autopilot steers toward a clicked point.

import { CONFIG } from './config.js';

export function makeShip(x, y) {
  return {
    x,
    y,
    vx: 0,
    vy: 0,
    heading: -Math.PI / 2, // nose points "up" at launch
    fuel: CONFIG.fuelMax,
    hull: CONFIG.hullMax,
    thrusting: false,
    autopilot: null, // { x, y, label } or null
    flame: 0, // 0..1, smoothed for the render
    invulnerable: 0, // seconds of grace after a hit
  };
}

// Steer the nose toward a point, returning the turn applied this frame.
function turnToward(ship, tx, ty, dt) {
  const want = Math.atan2(ty - ship.y, tx - ship.x);
  let diff = want - ship.heading;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const turn = Math.max(-3.4 * dt, Math.min(3.4 * dt, diff));
  ship.heading += turn;
  return Math.abs(diff);
}

export function updateShip(ship, input, dt) {
  const cfg = CONFIG;
  let wantThrust = false;
  let ax = 0;
  let ay = 0;

  // Keyboard thrust: WASD or arrows, in screen directions.
  if (input.up) { ay -= 1; wantThrust = true; }
  if (input.down) { ay += 1; wantThrust = true; }
  if (input.left) { ax -= 1; wantThrust = true; }
  if (input.right) { ax += 1; wantThrust = true; }

  // Autopilot: steer toward the clicked point and burn until close.
  if (ship.autopilot && !wantThrust) {
    const dx = ship.autopilot.x - ship.x;
    const dy = ship.autopilot.y - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 46) {
      ship.autopilot = null; // arrived
    } else {
      const misalign = turnToward(ship, ship.autopilot.x, ship.autopilot.y, dt);
      if (misalign < 0.6 && ship.fuel > 0) {
        ax = Math.cos(ship.heading);
        ay = Math.sin(ship.heading);
        wantThrust = true;
      }
    }
  }

  // Keyboard thrust also turns the nose toward the burn.
  if (wantThrust && (ax !== 0 || ay !== 0)) {
    const len = Math.hypot(ax, ay);
    ax /= len;
    ay /= len;
    if (!ship.autopilot) ship.heading = Math.atan2(ay, ax);
  }

  if (wantThrust && ship.fuel > 0) {
    ship.vx += ax * cfg.shipThrust * dt;
    ship.vy += ay * cfg.shipThrust * dt;
    ship.fuel = Math.max(0, ship.fuel - cfg.thrustFuelPerSecond * dt);
    ship.thrusting = true;
  } else {
    ship.thrusting = false;
  }

  // Cap speed, then drag, then move.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > cfg.shipMaxSpeed) {
    ship.vx = (ship.vx / speed) * cfg.shipMaxSpeed;
    ship.vy = (ship.vy / speed) * cfg.shipMaxSpeed;
  }
  const keep = Math.pow(1 - cfg.shipDrag, dt);
  ship.vx *= keep;
  ship.vy *= keep;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;

  // Soft edge of the Reach: the dark pushes back.
  const r = Math.hypot(ship.x, ship.y);
  if (r > CONFIG.systemRadius) {
    const push = (r - CONFIG.systemRadius) * 0.9 * dt;
    ship.x -= (ship.x / r) * push;
    ship.y -= (ship.y / r) * push;
    ship.vx *= 0.98;
    ship.vy *= 0.98;
  }

  ship.flame += ((ship.thrusting ? 1 : 0) - ship.flame) * Math.min(1, dt * 10);
  if (ship.invulnerable > 0) ship.invulnerable -= dt;
}
