// NOVA DRIFT — world.js
// One job: the game state machine and the rules that connect the entities —
// scoring, combo, lives, bombs, collisions, pause and restart. Rendering
// lives in render.js, spawning in waves.js, motion in entities.js.

import { ARENA, COMBO, PLAYER, SCORE } from './config.js';
import { comboMultiplierFor, createPlayer, explodeAt, killEnemy, spawnEnemyAtEdge, updateBullets, updateEnemies, updateGems, updateParticles, updatePlayer } from './entities.js';
import { startWave, updateWaves } from './waves.js';
import { createStars } from './render.js';
import { dist } from './random.js';

export function createWorld(rng, audio) {
  const world = {
    rng,
    audio,
    state: 'title',
    paused: false,
    time: 0,
    score: 0,
    best: 0,
    wave: 1,
    lives: PLAYER.startLives,
    bombs: PLAYER.startBombs,
    kills: 0,
    combo: 0,
    comboTimer: 0,
    shake: 0,
    stars: createStars(rng),
    player: createPlayer(),
    enemies: [],
    bullets: [],
    ebullets: [],
    gems: [],
    particles: [],
    popups: [],
    waveQueue: [],
    spawnTimer: 0,
    waveState: 'spawning',
    waveBannerT: 0,
    intermissionT: 0,
    gameOverT: 0,
    newBest: false,
  };
  try {
    const saved = Number(window.localStorage.getItem('nova-drift-best'));
    if (Number.isFinite(saved) && saved > 0) world.best = Math.floor(saved);
  } catch {
    // storage unavailable (hosted page, private mode): best stays in-memory
  }

  world.addScore = function addScore(value, x, y, color, text) {
    world.score += value;
    if (text) {
      // jitter the popup so stacked pickups stay readable
      const jx = (world.rng() - 0.5) * 30;
      const jy = (world.rng() - 0.5) * 12;
      world.popups.push({ x: x + jx, y: y + jy, text, life: 0.9, color });
    }
  };
  world.comboMultiplier = function comboMultiplier() {
    return comboMultiplierFor(world.combo);
  };
  world.registerKill = function registerKill() {
    world.kills += 1;
    world.combo += 1;
    world.comboTimer = COMBO.window;
  };
  world.startGame = function startGame() {
    world.state = 'playing';
    world.score = 0;
    world.lives = PLAYER.startLives;
    world.bombs = PLAYER.startBombs;
    world.kills = 0;
    world.combo = 0;
    world.comboTimer = 0;
    world.enemies = [];
    world.bullets = [];
    world.ebullets = [];
    world.gems = [];
    world.particles = [];
    world.popups = [];
    world.player = createPlayer();
    world.shake = 0;
    startWave(world, 1);
  };
  world.toGameOver = function toGameOver() {
    world.state = 'gameover';
    world.gameOverT = 0;
    world.newBest = world.score > world.best;
    if (world.newBest) {
      world.best = world.score;
      try {
        window.localStorage.setItem('nova-drift-best', String(world.best));
      } catch {
        // best stays in-memory only
      }
    }
    world.audio.gameOver();
    explodeAt(world, world.player.x, world.player.y, '#4de8ff', 60, 420);
  };
  world.fireNova = function fireNova() {
    if (world.state !== 'playing' || world.bombs <= 0) return;
    world.bombs -= 1;
    world.audio.nova();
    world.shake = 14;
    world.ebullets = [];
    for (const e of [...world.enemies]) {
      e.hp -= 3;
      e.flash = 0.25;
      if (e.hp <= 0) killEnemy(world, e);
    }
    world.enemies = world.enemies.filter((e) => e.hp > 0);
    explodeAt(world, world.player.x, world.player.y, '#b388ff', 40, 520);
    world.popups.push({ x: world.player.x, y: world.player.y - 44, text: 'NOVA!', life: 1, color: '#b388ff' });
  };
  world.hurtPlayer = function hurtPlayer() {
    if (world.player.invuln > 0 || world.state !== 'playing') return;
    world.lives -= 1;
    world.combo = 0;
    world.comboTimer = 0;
    world.audio.hurt();
    world.shake = 12;
    explodeAt(world, world.player.x, world.player.y, '#ff4d6d', 26, 340);
    if (world.lives <= 0) {
      world.toGameOver();
    } else {
      world.player.invuln = PLAYER.invulnTime;
      // knock the ship away from the nearest threat
      let nearest = null;
      let nd = Infinity;
      for (const e of world.enemies) {
        const d = dist(e.x, e.y, world.player.x, world.player.y);
        if (d < nd) { nd = d; nearest = e; }
      }
      if (nearest) {
        const a = Math.atan2(world.player.y - nearest.y, world.player.x - nearest.x);
        world.player.vx = Math.cos(a) * 420;
        world.player.vy = Math.sin(a) * 420;
      }
    }
  };
  return world;
}

export function updateWorld(world, input, dt) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 26);
  if (world.waveBannerT > 0) world.waveBannerT -= dt;

  if (world.state === 'title') {
    // title drift: a few shardlings wander the arena behind the title,
    // slow and aimless — they only start hunting once the game starts.
    if (world.enemies.length < 5 && world.rng() < dt * 0.8) {
      const e = spawnEnemyAtEdge('drifter', world.rng, 1);
      e.vx = (world.rng() - 0.5) * 60;
      e.vy = (world.rng() - 0.5) * 60;
      world.enemies.push(e);
    }
    for (const e of world.enemies) {
      e.t += dt;
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      if (e.x < ARENA.x + e.radius || e.x > ARENA.x + ARENA.w - e.radius) e.vx *= -1;
      if (e.y < ARENA.y + e.radius || e.y > ARENA.y + ARENA.h - e.radius) e.vy *= -1;
    }
    updateParticles(world, dt);
    return;
  }

  if (world.state === 'gameover') {
    world.gameOverT += dt;
    updateParticles(world, dt);
    updateEnemies(world, dt);
    return;
  }

  if (world.paused) return;

  // combo decay
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }

  updatePlayer(world.player, input, dt, world);
  updateEnemies(world, dt);
  updateBullets(world, dt);
  updateGems(world, dt);
  updateParticles(world, dt);
  updateWaves(world, dt);

  collideBullets(world);
  collidePlayer(world);
  collectGems(world);
}

function collideBullets(world) {
  const p = world.player;
  for (const b of [...world.bullets]) {
    for (const e of [...world.enemies]) {
      if (dist(b.x, b.y, e.x, e.y) < b.radius + e.radius) {
        b.life = 0;
        e.hp -= 1;
        e.flash = 0.12;
        if (e.hp <= 0) killEnemy(world, e);
        break;
      }
    }
  }
  world.bullets = world.bullets.filter((b) => b.life > 0);
  world.enemies = world.enemies.filter((e) => e.hp > 0);

  // dashing through a shardling shreds it — for fewer points than a shot
  if (p.dashTime > 0) {
    for (const e of [...world.enemies]) {
      if (dist(p.x, p.y, e.x, e.y) < p.radius + e.radius + 4) {
        killEnemy(world, e, true);
      }
    }
    world.enemies = world.enemies.filter((e) => e.hp > 0);
  }
}

function collidePlayer(world) {
  const p = world.player;
  if (p.invuln > 0) return;
  for (const e of world.enemies) {
    if (dist(p.x, p.y, e.x, e.y) < p.radius + e.radius - 2) {
      world.hurtPlayer();
      return;
    }
  }
  for (const b of world.ebullets) {
    if (dist(p.x, p.y, b.x, b.y) < p.radius + b.radius - 2) {
      b.life = 0;
      world.hurtPlayer();
      return;
    }
  }
  world.ebullets = world.ebullets.filter((b) => b.life > 0);
}

function collectGems(world) {
  const p = world.player;
  for (const g of [...world.gems]) {
    if (dist(p.x, p.y, g.x, g.y) < p.radius + 12) {
      g.t = 99; // consumed
      const hot = g.t < 1.2;
      const value = SCORE.gem * (hot ? SCORE.hotGemBonus : 1);
      world.addScore(value, g.x, g.y - 10, '#ffd60a', hot ? `HOT +${value}` : `+${value}`);
      world.audio.pickup(hot);
    }
  }
  world.gems = world.gems.filter((g) => g.t < 6);
}

// The arena bounds, exported for the input layer's mouse mapping.
export { ARENA };
