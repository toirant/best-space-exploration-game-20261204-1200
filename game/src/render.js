// VOIDLIGHT — everything the eye sees.
// One canvas, two spaces: the world (star, planets, ship, rocks) drawn
// through the camera, and the interface (panels, log, minimap, toasts)
// drawn in screen space on top of it.

import { CONFIG } from './config.js';
import { formatClock } from './log.js';

const W = CONFIG.viewWidth;
const H = CONFIG.viewHeight;

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(5, 12, 24, 0.74)';
  ctx.strokeStyle = 'rgba(120, 180, 255, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, bg) {
  ctx.fillStyle = bg || 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(0, w * Math.min(1, frac)), h, 4);
  ctx.fill();
}

function text(ctx, str, x, y, size, color, align, weight) {
  ctx.font = `${weight || 600} ${size}px "Segoe UI", system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(str, x, y);
}

function drawStarfield(ctx, world, cam, time) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#04060f');
  g.addColorStop(0.6, '#070b1a');
  g.addColorStop(1, '#0a0f24');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  for (const neb of world.nebulae) {
    const sx = (neb.x - cam.x * 0.12) % (W + 1200) - 600;
    const sy = (neb.y - cam.y * 0.12) % (H + 1200) - 600;
    const rg = ctx.createRadialGradient(sx, sy, 0, sx, sy, neb.radius);
    rg.addColorStop(0, `hsla(${neb.hue}, 70%, 55%, ${neb.alpha})`);
    rg.addColorStop(1, 'hsla(0, 0%, 0%, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sx - neb.radius, sy - neb.radius, neb.radius * 2, neb.radius * 2);
  }

  for (const layer of world.stars) {
    for (const s of layer.points) {
      const sx = (((s.x - cam.x * layer.parallax) % 3200) + 3200) % 3200 - 1600 + W / 2;
      const sy = (((s.y - cam.y * layer.parallax) % 3200) + 3200) % 3200 - 1600 + H / 2;
      if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
      const tw = 0.55 + 0.45 * Math.sin(time * 1.7 + s.twinkle);
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#dfeaff';
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

function drawPlanet(ctx, p, time, showTags) {
  ctx.save();
  ctx.translate(p.x, p.y);

  // Orbit path is drawn by the caller; here is the world itself.
  if (p.ring) {
    ctx.save();
    ctx.rotate(-0.42);
    ctx.strokeStyle = p.kind === 'gas' ? 'rgba(216,179,106,0.55)' : 'rgba(168,216,232,0.45)';
    ctx.lineWidth = p.kind === 'gas' ? 7 : 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.size * 1.7, p.size * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  const grad = ctx.createRadialGradient(-p.size * 0.35, -p.size * 0.35, p.size * 0.1, 0, 0, p.size);
  grad.addColorStop(0, p.color);
  grad.addColorStop(1, p.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, p.size, 0, Math.PI * 2);
  ctx.fill();

  // Surface marks: craters, seas, storms.
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (const m of p.marks) {
    ctx.beginPath();
    ctx.arc(Math.cos(m.a) * m.d, Math.sin(m.a) * m.d, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (p.kind === 'gas') {
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.ellipse(0, i * p.size * 0.28, p.size * 0.96, p.size * 0.14, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  if (p.kind === 'ocean') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.size * 0.55, time * 0.1, time * 0.1 + 4.2);
    ctx.stroke();
  }

  // Name tag, always readable — hidden on the title screen so it never
  // collides with the title text.
  if (showTags) {
    ctx.fillStyle = 'rgba(230, 240, 255, 0.92)';
    ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(p.name.toUpperCase(), 0, p.size + 10);
    if (p.scanned && !p.harvested) {
      ctx.fillStyle = '#ffd166';
      ctx.fillText(`◆ ${p.resource} — press F to harvest`, 0, p.size + 28);
    } else if (p.harvested) {
      ctx.fillStyle = 'rgba(160, 190, 220, 0.75)';
      ctx.fillText('✓ SURVEYED', 0, p.size + 28);
    }
  }
  ctx.restore();
}

function drawStation(ctx, s) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(s.spin);
  ctx.strokeStyle = '#9fd8ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-34, 0);
  ctx.lineTo(34, 0);
  ctx.stroke();
  ctx.fillStyle = '#cfe9ff';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(230, 240, 255, 0.92)';
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(s.name.toUpperCase(), s.x, s.y + 42);
  ctx.fillStyle = '#9fd8ff';
  ctx.fillText('DOCK — press F', s.x, s.y + 60);
}

function drawAnomaly(ctx, a, time) {
  const pulse = 0.6 + 0.4 * Math.sin(a.pulse);
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.strokeStyle = `rgba(255, 209, 102, ${0.35 + 0.45 * pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 16 + 6 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 30 + 10 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(0, 0, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffd166';
  ctx.font = '600 13px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('? ANOMALY', a.x, a.y + 42);
}

function drawShip(ctx, ship) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.heading + Math.PI / 2);
  if (ship.invulnerable > 0 && Math.floor(ship.invulnerable * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Engine flame.
  if (ship.flame > 0.05) {
    const len = 20 + 14 * ship.flame;
    const fg = ctx.createLinearGradient(0, 10, 0, 10 + len);
    fg.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
    fg.addColorStop(0.5, 'rgba(255, 140, 60, 0.8)');
    fg.addColorStop(1, 'rgba(255, 80, 40, 0)');
    ctx.fillStyle = fg;
    ctx.beginPath();
    ctx.moveTo(-6, 10);
    ctx.lineTo(0, 10 + len);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a dart with swept wings and a cockpit.
  ctx.fillStyle = '#e8eef7';
  ctx.strokeStyle = '#7fa8d8';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(11, 10);
  ctx.lineTo(5, 7);
  ctx.lineTo(0, 11);
  ctx.lineTo(-5, 7);
  ctx.lineTo(-11, 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#57c8ff';
  ctx.beginPath();
  ctx.arc(0, -6, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMinimap(ctx, game) {
  const size = 150;
  const x = W - size - 16;
  const y = H - size - 16;
  panel(ctx, x, y, size, size);
  text(ctx, 'KESTREL REACH', x + 8, y + 7, 10, '#9fb8d8', 'left', 700);
  const scale = (size - 24) / (CONFIG.systemRadius * 2);
  const toMap = (wx, wy) => [x + size / 2 + wx * scale, y + size / 2 + 14 + wy * scale];
  ctx.fillStyle = '#ffd166';
  const [sx, sy] = toMap(0, 0);
  ctx.beginPath();
  ctx.arc(sx, sy, 3, 0, Math.PI * 2);
  ctx.fill();
  for (const p of game.world.planets) {
    const [px, py] = toMap(p.x, p.y);
    ctx.fillStyle = p.harvested ? '#7fae8a' : p.scanned ? '#ffd166' : p.color;
    ctx.beginPath();
    ctx.arc(px, py, p.scanned ? 3.4 : 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of game.world.stations) {
    const [px, py] = toMap(s.x, s.y);
    ctx.fillStyle = '#9fd8ff';
    ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
  }
  for (const a of game.world.anomalies) {
    if (a.found) continue;
    const [px, py] = toMap(a.x, a.y);
    ctx.fillStyle = '#ffd166';
    ctx.fillText('?', px, py - 8);
  }
  const [hx, hy] = toMap(game.ship.x, game.ship.y);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#57c8ff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(hx, hy, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
}

function drawHud(ctx, game) {
  const ship = game.ship;
  // Top-left: mission clock and score.
  panel(ctx, 16, 14, 250, 74);
  text(ctx, 'VOIDLIGHT — KESTREL REACH', 28, 22, 12, '#9fb8d8', 'left', 700);
  text(ctx, `SURVEY ${formatClock(game.timeLeft)}`, 28, 42, 22, game.timeLeft < 60 ? '#ff7a6e' : '#ffffff', 'left', 800);
  text(ctx, `SCORE ${game.score}  ·  ${game.discoveries} discoveries`, 28, 68, 12, '#cfe0f5', 'left', 600);

  // Top-right: the resource figure.
  panel(ctx, W - 266, 14, 250, 96);
  text(ctx, 'SHIP RESOURCES', W - 254, 22, 11, '#9fb8d8', 'left', 700);
  text(ctx, `FUEL ${Math.ceil(ship.fuel)}`, W - 254, 40, 13, ship.fuel < 20 ? '#ff7a6e' : '#ffffff', 'left', 700);
  bar(ctx, W - 176, 42, 150, 10, ship.fuel / CONFIG.fuelMax, ship.fuel < 20 ? '#ff7a6e' : '#57c8ff');
  text(ctx, `HULL ${Math.ceil(ship.hull)}`, W - 254, 58, 13, ship.hull < 30 ? '#ff7a6e' : '#ffffff', 'left', 700);
  bar(ctx, W - 176, 60, 150, 10, ship.hull / CONFIG.hullMax, ship.hull < 30 ? '#ff7a6e' : '#7ddb8a');
  text(ctx, `◈ ${game.credits} credits   ◆ ${game.helium} He-3   ▣ ${game.data} data`, W - 254, 78, 13, '#ffd166', 'left', 700);

  // Right: the discovery log.
  const lx = W - 266;
  const ly = 122;
  panel(ctx, lx, ly, 250, 196);
  text(ctx, 'DISCOVERY LOG', lx + 12, ly + 10, 11, '#9fb8d8', 'left', 700);
  const recent = game.log.recent(4);
  if (recent.length === 0) {
    text(ctx, 'Nothing found yet.', lx + 12, ly + 34, 12, 'rgba(207, 224, 245, 0.6)', 'left', 400);
    text(ctx, 'Fly to a world and press E', lx + 12, ly + 54, 12, 'rgba(207, 224, 245, 0.6)', 'left', 400);
    text(ctx, 'to scan it.', lx + 12, ly + 72, 12, 'rgba(207, 224, 245, 0.6)', 'left', 400);
  } else {
    // Lay entries out line by line and clip at the panel edge, so a long
    // entry never prints over the one beneath it.
    ctx.save();
    ctx.beginPath();
    ctx.rect(lx + 2, ly + 2, 246, 192);
    ctx.clip();
    let y = ly + 34;
    const bottom = ly + 190;
    for (const e of recent) {
      const color = e.kind === 'discovery' ? '#ffd166' : e.kind === 'danger' ? '#ff7a6e' : '#cfe0f5';
      const lines = wrapLines(ctx, e.text, 226, 12).slice(0, 2);
      for (const line of lines) {
        if (y > bottom) break;
        text(ctx, line, lx + 12, y, 12, color, 'left', 600);
        y += 15;
      }
      y += 5;
      if (y > bottom) break;
    }
    ctx.restore();
  }

  // Bottom-left: controls.
  text(ctx, 'WASD / arrows — thrust    ·    Click — autopilot    ·    E — scan    ·    F — harvest / dock    ·    P — pause    ·    M — mute', 16, H - 26, 12, 'rgba(207, 224, 245, 0.75)', 'left', 500);

  // Toasts, centre-top.
  if (game.toast && game.toastTime > 0) {
    ctx.globalAlpha = Math.min(1, game.toastTime);
    panel(ctx, W / 2 - 260, 108, 520, 40);
    text(ctx, game.toast, W / 2, 120, 15, '#ffd166', 'center', 700);
    ctx.globalAlpha = 1;
  }

  // Context prompt above the ship's neighbourhood.
  if (game.prompt) {
    const px = W / 2;
    const py = H - 190;
    panel(ctx, px - 210, py, 420, 34);
    text(ctx, game.prompt, px, py + 9, 14, '#ffffff', 'center', 700);
  }

  drawMinimap(ctx, game);
}

// Splits a string into lines that fit maxWidth at the given size.
function wrapLines(ctx, str, maxWidth, size) {
  ctx.font = `600 ${size}px "Segoe UI", system-ui, sans-serif`;
  const words = str.split(' ');
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawTitle(ctx, game) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.55)';
  ctx.fillRect(0, 0, W, H);
  text(ctx, 'V O I D L I G H T', W / 2, 168, 64, '#ffffff', 'center', 800);
  text(ctx, 'SURVEY OF THE KESTREL REACH', W / 2, 248, 20, '#9fd8ff', 'center', 700);
  text(ctx, 'Seven worlds. One ship. Ten minutes of fuel and nerve.', W / 2, 292, 16, '#cfe0f5', 'center', 500);
  panel(ctx, W / 2 - 330, 350, 660, 190);
  text(ctx, 'HOW TO FLY', W / 2 - 306, 366, 13, '#9fb8d8', 'left', 700);
  const lines = [
    'WASD or arrow keys — burn your engines (fuel is finite).',
    'Click anywhere — the autopilot flies you there.',
    'E near a world — scan it and learn what it holds.',
    'F near a scanned world — land and harvest its resource.',
    'F at a station — buy fuel and repairs with credits.',
    'Sable, the ringed giant, lets you scoop free fuel — fly close.',
    'Anomalies (?) hide the richest finds. Asteroids hurt.',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2 - 306, 392 + i * 22, 14, '#e8eef7', 'left', 500));
  const blink = 0.6 + 0.4 * Math.sin(game.time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'PRESS ENTER OR CLICK TO LAUNCH', W / 2, 590, 20, '#ffd166', 'center', 800);
  ctx.globalAlpha = 1;
  text(ctx, 'Survey window: 10:00  ·  Further worlds pay more  ·  The log remembers every find', W / 2, 640, 13, 'rgba(207, 224, 245, 0.7)', 'center', 500);
}

function drawEnd(ctx, game) {
  ctx.fillStyle = 'rgba(3, 6, 14, 0.66)';
  ctx.fillRect(0, 0, W, H);
  const title = game.endReason === 'lost' ? 'SHIP LOST' : 'SURVEY COMPLETE';
  const sub = game.endReason === 'lost'
    ? 'The Kestrel Reach keeps its secrets — this time.'
    : 'The window closed. Here is what the Reach gave up.';
  text(ctx, title, W / 2, 130, 52, '#ffffff', 'center', 800);
  text(ctx, sub, W / 2, 200, 16, '#cfe0f5', 'center', 500);
  panel(ctx, W / 2 - 300, 250, 600, 300);
  text(ctx, `FINAL SCORE  ${game.score}`, W / 2, 272, 26, '#ffd166', 'center', 800);
  text(ctx, game.rank, W / 2, 310, 18, '#9fd8ff', 'center', 700);
  const rows = [
    ['Worlds surveyed', `${game.surveyedCount} of 7`],
    ['Anomalies found', `${game.anomalyCount} of 3`],
    ['Credits earned', `${game.credits}`],
    ['Helium-3 scooped', `${game.helium}`],
    ['Data cores', `${game.data}`],
    ['Log entries', `${game.log.entries.length}`],
  ];
  rows.forEach((r, i) => {
    const y = 352 + i * 28;
    text(ctx, r[0], W / 2 - 270, y, 14, '#cfe0f5', 'left', 500);
    text(ctx, r[1], W / 2 + 270, y, 14, '#ffffff', 'right', 700);
  });
  const blink = 0.6 + 0.4 * Math.sin(game.time * 3);
  ctx.globalAlpha = blink;
  text(ctx, 'PRESS R TO FLY AGAIN', W / 2, 590, 18, '#ffd166', 'center', 800);
  ctx.globalAlpha = 1;
}

export function render(ctx, game) {
  const world = game.world;
  const ship = game.ship;
  const cam = game.camera;

  drawStarfield(ctx, world, cam, game.time);

  // World space.
  ctx.save();
  ctx.translate(W / 2 - cam.x, H / 2 - cam.y);

  // Orbit paths.
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.16)';
  ctx.lineWidth = 1;
  for (const p of world.planets) {
    ctx.beginPath();
    ctx.arc(0, 0, p.orbit, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Reach boundary.
  ctx.strokeStyle = 'rgba(255, 209, 102, 0.12)';
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(0, 0, CONFIG.systemRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // The star.
  const sg = ctx.createRadialGradient(0, 0, 0, 0, 0, world.starRadius * 2.4);
  sg.addColorStop(0, 'rgba(255, 220, 140, 0.9)');
  sg.addColorStop(0.35, 'rgba(255, 170, 80, 0.35)');
  sg.addColorStop(1, 'rgba(255, 140, 40, 0)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.arc(0, 0, world.starRadius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  const core = ctx.createRadialGradient(-30, -30, 10, 0, 0, world.starRadius);
  core.addColorStop(0, '#fff3c4');
  core.addColorStop(1, '#ff9a3c');
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(0, 0, world.starRadius, 0, Math.PI * 2);
  ctx.fill();

  // Asteroids.
  ctx.fillStyle = '#8a8fa0';
  for (const a of world.asteroids) {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.spin);
    ctx.beginPath();
    for (let i = 0; i < a.verts.length; i++) {
      const ang = (i / a.verts.length) * Math.PI * 2;
      const r = a.radius * a.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  for (const p of world.planets) drawPlanet(ctx, p, game.time, game.phase !== 'title');
  for (const s of world.stations) drawStation(ctx, s);
  for (const a of world.anomalies) if (!a.found) drawAnomaly(ctx, a, game.time);

  // Scan range ring around the ship.
  if (game.phase === 'playing') {
    ctx.strokeStyle = 'rgba(87, 200, 255, 0.18)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ship.x, ship.y, CONFIG.scanRange, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Autopilot line and marker.
  if (ship.autopilot) {
    ctx.strokeStyle = 'rgba(87, 200, 255, 0.5)';
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.autopilot.x, ship.autopilot.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#57c8ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ship.autopilot.x, ship.autopilot.y, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(ship.autopilot.x - 16, ship.autopilot.y);
    ctx.lineTo(ship.autopilot.x + 16, ship.autopilot.y);
    ctx.moveTo(ship.autopilot.x, ship.autopilot.y - 16);
    ctx.lineTo(ship.autopilot.x, ship.autopilot.y + 16);
    ctx.stroke();
  }

  // Exhaust particles.
  for (const pt of game.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawShip(ctx, ship);
  ctx.restore();

  // Interface.
  if (game.phase === 'title') drawTitle(ctx, game);
  else if (game.phase === 'over') { drawHud(ctx, game); drawEnd(ctx, game); }
  else {
    drawHud(ctx, game);
    if (game.phase === 'paused') {
      ctx.fillStyle = 'rgba(3, 6, 14, 0.5)';
      ctx.fillRect(0, 0, W, H);
      text(ctx, 'PAUSED', W / 2, H / 2 - 30, 44, '#ffffff', 'center', 800);
      text(ctx, 'Press P to resume', W / 2, H / 2 + 30, 16, '#cfe0f5', 'center', 500);
    }
  }
}
