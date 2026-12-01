// NOVA DRIFT — shots.js
// One job: the screenshot modes (?shot=title|play|boss|end&seed=N).
// Each mode drives the real game with scripted input and a seeded RNG,
// then freezes the frame so a headless browser can capture a genuine
// render of the game's own code. Nothing here edits the game for the
// screenshots — it only plays it.

import { createEnemy, spawnEnemyAtEdge } from './entities.js';
import { startWave } from './waves.js';
import { updateWorld } from './world.js';
import { ARENA } from './config.js';

const MODES = {
  // title screen, starfield + wandering shardlings, frozen after 2.5s
  title: { ticks: 150, setup: null },
  // mid-game: wave 3, autopilot fighting, frozen after 9s of play
  play: { ticks: 540, setup: 'play3' },
  // boss wave: wave 5 with a bulwark, autopilot, frozen after 9s
  boss: { ticks: 540, setup: 'play5' },
  // game over: one life left, a darter on top of the ship, frozen at the end screen
  end: { ticks: 300, setup: 'doom' },
};

export function parseShotMode() {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot');
  if (!shot || !MODES[shot]) return null;
  const seed = Number(q.get('seed') || '1') || 1;
  return { mode: shot, seed, ticks: MODES[shot].ticks, setup: MODES[shot].setup };
}

export function setupShot(world, input, mode) {
  if (mode.setup === 'play3' || mode.setup === 'play5') {
    world.startGame();
    const wave = mode.setup === 'play5' ? 5 : 3;
    world.enemies = [];
    startWave(world, wave);
    world.score = wave === 5 ? 2600 : 900;
    world.kills = wave === 5 ? 41 : 18;
    world.combo = wave === 5 ? 9 : 6;
    world.comboTimer = 2.0;
    input.script = makeAutopilot(world, input);
    if (mode.setup === 'play5') {
      // the bulwark is the boss shot's subject: put it in frame from the start
      const boss = createEnemy('bulwark', 700, 190, world.rng, 5);
      boss.fireCd = 1.2;
      world.enemies.push(boss);
    }
  } else if (mode.setup === 'doom') {
    world.startGame();
    world.enemies = [];
    startWave(world, 4);
    world.score = 2400;
    world.kills = 37;
    world.lives = 1;
    // the killer dives from above: the ship's auto-fire points right, so
    // nothing shoots it down, and it lunges almost at once. It cannot miss.
    const killer = createEnemy('darter', world.player.x, world.player.y - 170, world.rng, 4);
    killer.hp = 99;
    killer.maxHp = 99;
    killer.lungeCd = 0.3;
    world.enemies.push(killer);
    world.enemies.push(spawnEnemyAtEdge('drifter', world.rng, 4));
    input.script = { keys: new Set(), mouseX: world.player.x, mouseY: world.player.y, mouseDown: false };
  }
  // title mode needs no setup: the title screen is the opening state.
}

// Autopilot: flies toward the nearest gem, else kites away from the
// nearest shardling while aiming at it. Good enough to survive a few
// seconds and fill the frame with bullets, gems and explosions.
function makeAutopilot(world, input) {
  const script = { keys: new Set(), mouseX: 0, mouseY: 0, mouseDown: true };
  script.update = () => {
    const p = world.player;
    const keys = new Set();
    // aim at the nearest enemy
    let target = null;
    let td = Infinity;
    for (const e of world.enemies) {
      const d = Math.hypot(e.x - p.x, e.y - p.y);
      if (d < td) { td = d; target = e; }
    }
    if (target) {
      script.mouseX = target.x;
      script.mouseY = target.y;
    } else {
      script.mouseX = p.x + 100;
      script.mouseY = p.y - 100;
    }
    // move: chase a gem if one is close, else keep distance from the threat
    let mx = 0;
    let my = 0;
    let gem = null;
    let gd = 130;
    for (const g of world.gems) {
      const d = Math.hypot(g.x - p.x, g.y - p.y);
      if (d < gd) { gd = d; gem = g; }
    }
    if (gem) {
      mx = gem.x > p.x ? 1 : -1;
      my = gem.y > p.y ? 1 : -1;
    } else if (target && td < 150) {
      mx = p.x > target.x ? 1 : -1;
      my = p.y > target.y ? 1 : -1;
      if (p.dashCd <= 0 && world.rng() < 0.02) keys.add('Space');
    } else if (target) {
      // strafe in an orbit around the target
      const a = Math.atan2(p.y - target.y, p.x - target.x) + Math.PI / 2;
      mx = Math.cos(a) > 0 ? 1 : -1;
      my = Math.sin(a) > 0 ? 1 : -1;
    } else {
      mx = p.x < ARENA.x + ARENA.w / 2 ? 1 : -1;
    }
    if (mx > 0) keys.add('KeyD');
    if (mx < 0) keys.add('KeyA');
    if (my > 0) keys.add('KeyS');
    if (my < 0) keys.add('KeyW');
    script.keys = keys;
  };
  return script;
}

// Steps the whole scene synchronously at load, then freezes it: a
// headless screenshot fires in real time, so a live autopilot would only
// ever get ~1.5s of play. Stepping here makes the frozen frame exact and
// repeatable for a given seed, and the render loop just draws it.
export function runShotSync(world, input, shot) {
  setupShot(world, input, shot);
  const STEP = 1 / 60;
  for (let i = 0; i < shot.ticks; i++) {
    if (input.script && input.script.update) input.script.update();
    updateWorld(world, input, STEP);
    if (world.state === 'gameover' && shot.mode === 'end') {
      // let the death explosion settle for half a second, then freeze
      for (let j = 0; j < 30; j++) updateWorld(world, input, STEP);
      break;
    }
  }
  world.frozen = true;
}
