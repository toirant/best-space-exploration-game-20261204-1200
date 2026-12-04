// VOIDLIGHT — the Kestrel Reach itself.
// Builds the star system once from a fixed seed: planets on their orbits,
// two stations, three anomalies, two asteroid belts and the starfield.

import { CONFIG, PLANETS, STATIONS, ANOMALIES } from './config.js';
import { makeRandom } from './random.js';

export const WORLD_SEED = 20261204;

export function buildWorld() {
  const rng = makeRandom(WORLD_SEED);
  const cx = 0;
  const cy = 0;

  const planets = PLANETS.map((def, i) => {
    const angle = rng.range(0, Math.PI * 2);
    const orbitSpeed = 0.02 + (0.05 * (7 - i)) / 7;
    return {
      ...def,
      x: cx + Math.cos(angle) * def.orbit,
      y: cy + Math.sin(angle) * def.orbit,
      angle,
      orbitSpeed,
      scanned: false,
      harvested: false,
      // Craters and patches give each world a face of its own.
      marks: Array.from({ length: 9 }, () => ({
        a: rng.range(0, Math.PI * 2),
        d: rng.range(0, def.size * 0.62),
        r: rng.range(def.size * 0.08, def.size * 0.22),
      })),
      ring: def.kind === 'gas' || def.kind === 'ice',
    };
  });

  const stations = STATIONS.map((def) => ({
    ...def,
    x: cx + Math.cos(def.angle) * def.orbit,
    y: cy + Math.sin(def.angle) * def.orbit,
    spin: rng.range(0, Math.PI * 2),
  }));

  const anomalies = ANOMALIES.map((def) => ({
    ...def,
    x: cx + Math.cos(def.angle) * def.orbit,
    y: cy + Math.sin(def.angle) * def.orbit,
    found: false,
    pulse: rng.range(0, Math.PI * 2),
  }));

  // Two belts: one inside Sable's orbit, one beyond it.
  const belts = [
    { inner: 1520, outer: 1700 },
    { inner: 3050, outer: 3260 },
  ];
  const asteroids = [];
  for (const belt of belts) {
    for (let i = 0; i < CONFIG.asteroidsPerBelt; i++) {
      const a = rng.range(0, Math.PI * 2);
      const r = rng.range(belt.inner, belt.outer);
      asteroids.push({
        x: cx + Math.cos(a) * r,
        y: cy + Math.sin(a) * r,
        radius: rng.range(6, 18),
        angle: a,
        orbitRadius: r,
        speed: rng.range(0.008, 0.02) * (rng.next() > 0.5 ? 1 : -1),
        spin: rng.range(0, Math.PI * 2),
        spinSpeed: rng.range(-0.6, 0.6),
        verts: Array.from({ length: 8 }, () => rng.range(0.7, 1.25)),
      });
    }
  }

  // Three parallax star layers, fixed in the sky.
  const stars = [0.25, 0.5, 0.85].map((parallax, layer) => ({
    parallax,
    points: Array.from({ length: 260 + layer * 160 }, () => ({
      x: rng.range(-1600, 1600),
      y: rng.range(-1600, 1600),
      r: rng.range(0.6, 1.6 + layer * 0.7),
      twinkle: rng.range(0, Math.PI * 2),
    })),
  }));

  // Soft nebula blobs for colour in the deep field.
  const nebulae = Array.from({ length: 7 }, (_, i) => ({
    x: rng.range(-3200, 3200),
    y: rng.range(-3200, 3200),
    radius: rng.range(420, 900),
    hue: [265, 200, 320, 20, 160, 285, 230][i],
    alpha: rng.range(0.05, 0.1),
  }));

  return { cx, cy, starRadius: 150, planets, stations, anomalies, asteroids, stars, nebulae };
}

// Planets drift slowly along their orbits; asteroids creep around the star.
export function advanceWorld(world, dt) {
  for (const p of world.planets) {
    p.angle += p.orbitSpeed * dt * 0.02;
    p.x = Math.cos(p.angle) * p.orbit;
    p.y = Math.sin(p.angle) * p.orbit;
  }
  for (const a of world.asteroids) {
    a.angle += a.speed * dt;
    a.x = Math.cos(a.angle) * a.orbitRadius;
    a.y = Math.sin(a.angle) * a.orbitRadius;
    a.spin += a.spinSpeed * dt;
  }
  for (const s of world.stations) s.spin += dt * 0.4;
  for (const a of world.anomalies) a.pulse += dt * 2;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}
