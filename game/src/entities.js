// NOVA DRIFT — entities.js
// One job: the things that live in the arena — the drift-ship, the five
// shardling kinds, bullets, gems, particles and floating score text — and
// how each of them moves, fights and dies. Pure state updates; drawing
// lives in render.js.

import { ARENA, COMBO, ENEMY, PLAYER, SCORE } from './config.js';
import { angleTo, chance, clamp, dist, pick, range } from './random.js';

export function createPlayer() {
  return {
    x: ARENA.x + ARENA.w / 2,
    y: ARENA.y + ARENA.h / 2,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    radius: PLAYER.radius,
    fireCd: 0,
    dashTime: 0,
    dashCd: 0,
    dashDirX: 0,
    dashDirY: -1,
    invuln: 0,
    trail: [],
  };
}

export function createEnemy(kind, x, y, rng, wave) {
  const base = ENEMY[kind];
  const speedScale = 1 + (wave - 1) * 0.045;
  const e = {
    kind,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: base.radius,
    hp: base.hp + (kind === 'bulwark' ? Math.floor(wave / 5) : 0),
    maxHp: base.hp + (kind === 'bulwark' ? Math.floor(wave / 5) : 0),
    speed: base.speed * speedScale * range(rng, 0.9, 1.1),
    score: base.score,
    color: base.color,
    t: range(rng, 0, 10),
    fireCd: range(rng, 1.2, 2.4),
    lungeCd: range(rng, 1.0, 2.0),
    lungeT: 0,
    strafeDir: chance(rng, 0.5) ? 1 : -1,
    flash: 0,
    grazed: false,
    spin: range(rng, -1.2, 1.2),
  };
  return e;
}

export function spawnEnemyAtEdge(kind, rng, wave) {
  const side = Math.floor(rng() * 4);
  let x;
  let y;
  if (side === 0) { x = range(rng, ARENA.x + 20, ARENA.x + ARENA.w - 20); y = ARENA.y + 16; }
  else if (side === 1) { x = range(rng, ARENA.x + 20, ARENA.x + ARENA.w - 20); y = ARENA.y + ARENA.h - 16; }
  else if (side === 2) { x = ARENA.x + 16; y = range(rng, ARENA.y + 20, ARENA.y + ARENA.h - 20); }
  else { x = ARENA.x + ARENA.w - 16; y = range(rng, ARENA.y + 20, ARENA.y + ARENA.h - 20); }
  return createEnemy(kind, x, y, rng, wave);
}

export function updatePlayer(p, input, dt, world) {
  const mx = input.moveX();
  const my = input.moveY();
  const len = Math.hypot(mx, my) || 1;
  const nx = mx / len;
  const ny = my / len;

  if (p.dashTime > 0) {
    p.dashTime -= dt;
    p.vx = p.dashDirX * PLAYER.dashSpeed;
    p.vy = p.dashDirY * PLAYER.dashSpeed;
    p.trail.push({ x: p.x, y: p.y, life: 0.22 });
  } else {
    p.vx += nx * PLAYER.accel * dt;
    p.vy += ny * PLAYER.accel * dt;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > PLAYER.maxSpeed) {
      p.vx = (p.vx / sp) * PLAYER.maxSpeed;
      p.vy = (p.vy / sp) * PLAYER.maxSpeed;
    }
    p.vx *= Math.pow(PLAYER.drag, dt * 60);
    p.vy *= Math.pow(PLAYER.drag, dt * 60);
  }

  p.x = clamp(p.x + p.vx * dt, ARENA.x + p.radius, ARENA.x + ARENA.w - p.radius);
  p.y = clamp(p.y + p.vy * dt, ARENA.y + p.radius, ARENA.y + ARENA.h - p.radius);
  p.angle = angleTo(p.x, p.y, input.aimX(), input.aimY());
  if (p.fireCd > 0) p.fireCd -= dt;
  if (p.dashCd > 0) p.dashCd -= dt;
  if (p.invuln > 0) p.invuln -= dt;
  for (const t of p.trail) t.life -= dt;
  p.trail = p.trail.filter((t) => t.life > 0);

  // Dash: Space or Shift, only while moving (or toward aim if standing still).
  if ((input.isDown('Space') || input.isDown('ShiftLeft') || input.isDown('ShiftRight')) && p.dashCd <= 0 && p.dashTime <= 0) {
    const moving = Math.hypot(mx, my) > 0;
    p.dashDirX = moving ? nx : Math.cos(p.angle);
    p.dashDirY = moving ? ny : Math.sin(p.angle);
    p.dashTime = PLAYER.dashTime;
    p.dashCd = PLAYER.dashCooldown;
    p.invuln = Math.max(p.invuln, PLAYER.dashTime + 0.06);
    world.audio.dash();
    world.shake = Math.max(world.shake, 3);
  }

  // Auto-fire toward the mouse; holding the button fires too.
  if (p.fireCd <= 0 && world.state === 'playing') {
    fireBullet(p, world);
    p.fireCd = PLAYER.fireInterval;
  }
}

function fireBullet(p, world) {
  const a = p.angle;
  world.bullets.push({
    x: p.x + Math.cos(a) * (p.radius + 6),
    y: p.y + Math.sin(a) * (p.radius + 6),
    vx: Math.cos(a) * PLAYER.bulletSpeed + p.vx * 0.25,
    vy: Math.sin(a) * PLAYER.bulletSpeed + p.vy * 0.25,
    radius: 4,
    life: 1.1,
  });
  world.audio.shoot();
}

export function updateEnemies(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    e.t += dt;
    if (e.flash > 0) e.flash -= dt;
    const d = dist(e.x, e.y, p.x, p.y);
    const a = angleTo(e.x, e.y, p.x, p.y);

    if (e.kind === 'drifter') {
      e.vx += Math.cos(a) * e.speed * 2.4 * dt;
      e.vy += Math.sin(a) * e.speed * 2.4 * dt;
    } else if (e.kind === 'darter') {
      e.lungeCd -= dt;
      if (e.lungeCd <= 0 && e.lungeT <= 0) {
        e.lungeT = 0.42;
        e.lungeCd = range(world.rng, 1.4, 2.4);
        e.vx = Math.cos(a) * e.speed * 2.6;
        e.vy = Math.sin(a) * e.speed * 2.6;
      }
      if (e.lungeT > 0) {
        e.lungeT -= dt;
      } else {
        // zig-zag strafe while closing in
        const px = Math.cos(a + Math.PI / 2) * e.strafeDir;
        const py = Math.sin(a + Math.PI / 2) * e.strafeDir;
        e.vx += (Math.cos(a) * e.speed * 0.7 + px * e.speed * 1.4) * dt * 2;
        e.vy += (Math.sin(a) * e.speed * 0.7 + py * e.speed * 1.4) * dt * 2;
        if (chance(world.rng, dt * 0.4)) e.strafeDir *= -1;
      }
    } else if (e.kind === 'splitter') {
      e.vx += Math.cos(a) * e.speed * 2.2 * dt;
      e.vy += Math.sin(a) * e.speed * 2.2 * dt;
    } else if (e.kind === 'spitter') {
      // keeps a firing distance of ~250px, strafes sideways
      const want = 250;
      const radial = d > want + 30 ? 1 : d < want - 30 ? -1 : 0;
      const px = Math.cos(a + Math.PI / 2) * e.strafeDir;
      const py = Math.sin(a + Math.PI / 2) * e.strafeDir;
      e.vx += (Math.cos(a) * e.speed * radial + px * e.speed * 0.9) * dt * 2;
      e.vy += (Math.sin(a) * e.speed * radial + py * e.speed * 0.9) * dt * 2;
      if (chance(world.rng, dt * 0.3)) e.strafeDir *= -1;
      e.fireCd -= dt;
      if (e.fireCd <= 0 && d < 520) {
        e.fireCd = range(world.rng, 2.0, 2.8);
        const spread = range(world.rng, -0.12, 0.12);
        world.ebullets.push({
          x: e.x, y: e.y,
          vx: Math.cos(a + spread) * 150,
          vy: Math.sin(a + spread) * 150,
          radius: 6, life: 6,
        });
        world.audio.shoot();
      }
    } else if (e.kind === 'bulwark') {
      e.vx += Math.cos(a) * e.speed * 2.0 * dt;
      e.vy += Math.sin(a) * e.speed * 2.0 * dt;
      e.fireCd -= dt;
      if (e.fireCd <= 0) {
        e.fireCd = 3.0;
        const n = 10;
        for (let i = 0; i < n; i++) {
          const aa = (i / n) * Math.PI * 2 + e.t;
          world.ebullets.push({
            x: e.x, y: e.y,
            vx: Math.cos(aa) * 120, vy: Math.sin(aa) * 120,
            radius: 7, life: 7,
          });
        }
        world.shake = Math.max(world.shake, 5);
        world.audio.explode(true);
      }
    }

    const sp = Math.hypot(e.vx, e.vy);
    const cap = e.kind === 'darter' && e.lungeT > 0 ? e.speed * 2.6 : e.speed;
    if (sp > cap) {
      e.vx = (e.vx / sp) * cap;
      e.vy = (e.vy / sp) * cap;
    }
    e.vx *= Math.pow(0.94, dt * 60);
    e.vy *= Math.pow(0.94, dt * 60);
    e.x = clamp(e.x + e.vx * dt, ARENA.x + e.radius, ARENA.x + ARENA.w - e.radius);
    e.y = clamp(e.y + e.vy * dt, ARENA.y + e.radius, ARENA.y + ARENA.h - e.radius);

    // Graze: a shardling that brushes past without touching pays for nerve.
    if (!e.grazed && d < e.radius + p.radius + 16 && d > e.radius + p.radius) {
      e.grazed = true;
      world.addScore(SCORE.graze, e.x, e.y, '#7dffb2', 'GRAZE +15');
      world.audio.graze();
    }
  }
}

export function updateBullets(world, dt) {
  for (const b of world.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  world.bullets = world.bullets.filter(
    (b) => b.life > 0 && b.x > 0 && b.x < 960 && b.y > 0 && b.y < 640,
  );
  for (const b of world.ebullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.life -= dt;
  }
  world.ebullets = world.ebullets.filter(
    (b) => b.life > 0 && b.x > 0 && b.x < 960 && b.y > 0 && b.y < 640,
  );
}

export function updateGems(world, dt) {
  const p = world.player;
  for (const g of world.gems) {
    g.t += dt;
    const d = dist(g.x, g.y, p.x, p.y);
    if (d < 110) {
      const a = angleTo(g.x, g.y, p.x, p.y);
      const pull = 420 * (1 - d / 130);
      g.vx += Math.cos(a) * pull * dt;
      g.vy += Math.sin(a) * pull * dt;
    }
    g.vx *= Math.pow(0.9, dt * 60);
    g.vy *= Math.pow(0.9, dt * 60);
    g.x = clamp(g.x + g.vx * dt, ARENA.x + 6, ARENA.x + ARENA.w - 6);
    g.y = clamp(g.y + g.vy * dt, ARENA.y + 6, ARENA.y + ARENA.h - 6);
  }
  world.gems = world.gems.filter((g) => g.t < 6);
}

export function updateParticles(world, dt) {
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.92, dt * 60);
    pt.vy *= Math.pow(0.92, dt * 60);
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const pp of world.popups) {
    pp.y -= 34 * dt;
    pp.life -= dt;
  }
  world.popups = world.popups.filter((pp) => pp.life > 0);
}

export function explodeAt(world, x, y, color, count, speed = 260) {
  for (let i = 0; i < count; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = range(world.rng, speed * 0.25, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s,
      life: range(world.rng, 0.3, 0.8),
      maxLife: 0.8,
      size: range(world.rng, 2, 5),
      color: chance(world.rng, 0.4) ? '#ffffff' : color,
    });
  }
}

export function killEnemy(world, e, byDash = false) {
  const mult = world.comboMultiplier();
  const value = byDash ? SCORE.dashKill : Math.round(e.score * mult);
  world.addScore(value, e.x, e.y, '#ffe66d', `+${value}`);
  world.registerKill();
  explodeAt(world, e.x, e.y, e.color, e.kind === 'bulwark' ? 46 : 18, e.kind === 'bulwark' ? 380 : 260);
  world.audio.explode(e.kind === 'bulwark');
  world.shake = Math.max(world.shake, e.kind === 'bulwark' ? 10 : 4);

  // Shardlings drop star-gems: fresh ones pay double if grabbed fast.
  const drops = e.kind === 'bulwark' ? 5 : chance(world.rng, 0.6) ? 1 : 0;
  for (let i = 0; i < drops; i++) {
    const a = world.rng() * Math.PI * 2;
    world.gems.push({
      x: e.x + Math.cos(a) * 10,
      y: e.y + Math.sin(a) * 10,
      vx: Math.cos(a) * range(world.rng, 30, 90),
      vy: Math.sin(a) * range(world.rng, 30, 90),
      t: 0,
    });
  }
  if (e.kind === 'splitter') {
    for (let i = 0; i < 2; i++) {
      const a = world.rng() * Math.PI * 2;
      const child = createEnemy('drifter', e.x + Math.cos(a) * 24, e.y + Math.sin(a) * 24, world.rng, world.wave);
      child.vx = Math.cos(a) * 160;
      child.vy = Math.sin(a) * 160;
      world.enemies.push(child);
    }
  }
}

export function comboMultiplierFor(combo) {
  let tier = 0;
  for (let i = 0; i < COMBO.tiers.length; i++) {
    if (combo >= COMBO.tiers[i]) tier = i;
  }
  return COMBO.multipliers[tier];
}

export { pick };
