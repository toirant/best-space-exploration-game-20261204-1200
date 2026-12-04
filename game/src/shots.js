// VOIDLIGHT — deterministic screenshot states.
// ?shot=title | survey | discovery | summary stages the game exactly as
// the screenshots need it, without touching how a real player plays:
// no query, no staging. Screenshots are renders of the real game code.

export function applyShot(game, reset) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot || shot === 'title') return; // the title screen is the default

  const planet = (key) => game.world.planets.find((p) => p.key === key);

  function seedEarlySurvey() {
    reset();
    game.phase = 'playing';
    // Two worlds already charted, one harvested: the log has something to say.
    const veyla = planet('veyla');
    const tormund = planet('tormund');
    veyla.scanned = true;
    veyla.harvested = true;
    tormund.scanned = true;
    game.surveyedCount = 2;
    game.credits = 48;
    game.score = 20 + 30 + 10 + 10; // scans, harvest and points as the game awards them
    game.discoveries = 3;
    game.data = 1;
    game.log.add('Survey launched from Harborlight. Ten minutes on the clock.', 'info');
    game.log.add('Scanned Veyla: Rust-red highlands, old impact scars. Holds Iron Ore.', 'discovery');
    game.log.add('Harvested 3 units of Iron Ore on Veyla (+36 credits).', 'discovery');
    game.log.add('Scanned Tormund: Dune seas that never settle. Holds Silicate Dust.', 'discovery');
  }

  if (shot === 'survey') {
    seedEarlySurvey();
    // Mid-flight toward Ilys, the blue ocean world, autopilot engaged.
    const ilys = planet('ilys');
    game.ship.x = ilys.x - 420;
    game.ship.y = ilys.y + 260;
    game.ship.vx = 120;
    game.ship.vy = -60;
    game.ship.heading = Math.atan2(-60, 120);
    game.ship.fuel = 71;
    game.ship.autopilot = { x: ilys.x, y: ilys.y, label: 'Ilys' };
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    game.timeLeft = 392; // 06:32 on the clock
    game.toast = 'Autopilot set — Ilys.';
    game.toastTime = 30; // staged shots keep the toast bright
    return;
  }

  if (shot === 'discovery') {
    seedEarlySurvey();
    // Right beside Sable, the ringed giant, the moment its scan lands.
    const sable = planet('sable');
    sable.scanned = true;
    game.surveyedCount = 3;
    game.score += 10;
    game.discoveries += 1;
    game.log.add('Scanned Sable: A banded giant. Scoop fuel from its skirts. Holds Helium-3.', 'discovery');
    game.ship.x = sable.x + 190;
    game.ship.y = sable.y + 150;
    game.ship.vx = 40;
    game.ship.vy = -20;
    game.ship.heading = Math.atan2(-20, 40);
    game.ship.fuel = 58;
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    game.timeLeft = 318; // 05:18 on the clock
    game.toast = '✦ Scanned Sable: A banded giant. Scoop fuel from its skirts. Holds Helium-3.  (+10)';
    game.toastTime = 30; // staged shots keep the toast bright
    game.prompt = 'Over Sable — press F to harvest Helium-3.';
    return;
  }

  if (shot === 'summary') {
    seedEarlySurvey();
    // A finished survey: five worlds, two anomalies, a full log.
    const ilys = planet('ilys');
    const sable = planet('sable');
    const ostara = planet('ostara');
    for (const p of [ilys, sable, ostara]) p.scanned = true;
    sable.harvested = true;
    game.surveyedCount = 5;
    game.anomalyCount = 2;
    game.discoveries = 8;
    game.ship.fuel = 34;
    game.credits = 186;
    game.helium = 6;
    game.data = 4;
    game.score = 412;
    game.rank = 'Master of the Reach';
    game.log.add('Scanned Ilys: One ocean, no land, endless weather. Holds Brine Crystals.', 'discovery');
    game.log.add('Anomaly found — Derelict SS Halcyon: Her logs end mid-sentence. Her hold is full.', 'discovery');
    game.log.add('Harvested 6 units of Helium-3 on Sable (+72 credits).', 'discovery');
    game.log.add('Scanned Ostara: A green world singing in radio static. Holds Spore Samples.', 'discovery');
    game.log.add('Anomaly found — Whisper Signal: Something out there is counting, slowly.', 'discovery');
    game.log.add('Survey window closed.', 'info');
    game.timeLeft = 0;
    game.endReason = 'time';
    game.phase = 'over';
    game.ship.x = ostara.x + 200;
    game.ship.y = ostara.y + 120;
    game.camera.x = game.ship.x;
    game.camera.y = game.ship.y;
    return;
  }
}
