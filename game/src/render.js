// NOVA DRIFT — render.js
// One job: draw everything — starfield, arena, ship, shardlings, bullets,
// gems, particles, and the HUD (score top-centre, wave top-left, lives
// top-right, combo, dash and bombs). No game logic lives here.

import { ARENA, COLORS, VIEW_H, VIEW_W } from './config.js';
import { comboMultiplierFor } from './entities.js';

export function createStars(rng, count = 130) {
  const stars = [];
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rng() * VIEW_W,
      y: rng() * VIEW_H,
      size: rng() * 1.8 + 0.4,
      speed: rng() * 14 + 3,
      tw: rng() * Math.PI * 2,
    });
  }
  return stars;
}

function drawHeart(ctx, x, y, s, color, filled) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s / 10, s / 10);
  ctx.beginPath();
  ctx.moveTo(0, 3);
  ctx.bezierCurveTo(-6, -3, -11, 2, 0, 9);
  ctx.bezierCurveTo(11, 2, 6, -3, 0, 3);
  ctx.closePath();
  if (filled) {
    ctx.fillStyle = color;
    ctx.fill();
    ctx.shadowColor = color;
    ctx.shadowBlur = 8;
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(255, 77, 109, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawShip(ctx, x, y, angle, radius, color, ghost = false) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = ghost ? 0.35 : 1;
  ctx.shadowColor = color;
  ctx.shadowBlur = ghost ? 0 : 14;
  ctx.beginPath();
  ctx.moveTo(radius + 6, 0);
  ctx.lineTo(-radius * 0.7, radius * 0.75);
  ctx.lineTo(-radius * 0.35, 0);
  ctx.lineTo(-radius * 0.7, -radius * 0.75);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.beginPath();
  ctx.moveTo(radius * 0.5, 0);
  ctx.lineTo(-radius * 0.3, radius * 0.35);
  ctx.lineTo(-radius * 0.3, -radius * 0.35);
  ctx.closePath();
  ctx.fillStyle = '#e8fbff';
  ctx.fill();
  ctx.restore();
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const flash = e.flash > 0;
  const color = flash ? '#ffffff' : e.color;
  ctx.shadowColor = e.color;
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  const r = e.radius;
  const spin = e.t * e.spin;

  if (e.kind === 'drifter') {
    // spiky shardling
    ctx.beginPath();
    const spikes = 8;
    for (let i = 0; i < spikes * 2; i++) {
      const a = (i / (spikes * 2)) * Math.PI * 2 + spin * 0.3;
      const rr = i % 2 === 0 ? r : r * 0.55;
      const px = Math.cos(a) * rr;
      const py = Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (e.kind === 'darter') {
    ctx.rotate(e.lungeT > 0 ? Math.atan2(e.vy, e.vx) : spin);
    ctx.beginPath();
    ctx.moveTo(r + 4, 0);
    ctx.lineTo(-r * 0.6, r * 0.55);
    ctx.lineTo(-r * 0.2, 0);
    ctx.lineTo(-r * 0.6, -r * 0.55);
    ctx.closePath();
    ctx.fill();
    if (e.lungeCd < 0.35 && e.lungeT <= 0) {
      // telegraph: the darter flashes white before it lunges
      ctx.globalAlpha = 0.5 + 0.5 * Math.sin(e.t * 30);
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (e.kind === 'splitter') {
    ctx.rotate(spin);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'spitter') {
    ctx.rotate(spin * 0.5);
    ctx.strokeRect(-r * 0.7, -r * 0.7, r * 1.4, r * 1.4);
    ctx.fillRect(-r * 0.45, -r * 0.45, r * 0.9, r * 0.9);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.kind === 'bulwark') {
    ctx.rotate(spin * 0.25);
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.stroke();
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = '#ff4d6d';
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    // health ring
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#7dffb2';
    ctx.beginPath();
    ctx.arc(0, 0, r + 10, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * e.hp) / e.maxHp);
    ctx.stroke();
  }
  ctx.restore();
}

export function render(ctx, world) {
  const time = world.time;
  ctx.save();
  if (world.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }

  // background: deep-space gradient + drifting starfield + faint grid
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, COLORS.bg);
  grad.addColorStop(1, COLORS.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);

  for (const s of world.stars) {
    const y = (s.y + time * s.speed) % VIEW_H;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.5 + s.tw));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe4ff';
    ctx.fillRect(s.x, y, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  for (let x = ARENA.x; x <= ARENA.x + ARENA.w; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, ARENA.y);
    ctx.lineTo(x, ARENA.y + ARENA.h);
    ctx.stroke();
  }
  for (let y = ARENA.y; y <= ARENA.y + ARENA.h; y += 48) {
    ctx.beginPath();
    ctx.moveTo(ARENA.x, y);
    ctx.lineTo(ARENA.x + ARENA.w, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120, 170, 255, 0.28)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // gems
  for (const g of world.gems) {
    const blink = g.t > 4.5 ? (Math.sin(g.t * 18) > 0 ? 1 : 0.25) : 1;
    const hot = g.t < 1.2;
    ctx.save();
    ctx.globalAlpha = blink;
    ctx.translate(g.x, g.y);
    ctx.rotate(g.t * 2);
    ctx.shadowColor = hot ? COLORS.gemHot : COLORS.gem;
    ctx.shadowBlur = hot ? 16 : 8;
    ctx.fillStyle = hot ? COLORS.gemHot : COLORS.gem;
    const s = hot ? 8 : 6.5;
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.7, 0);
    ctx.lineTo(0, s);
    ctx.lineTo(-s * 0.7, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // enemy bullets
  for (const b of world.ebullets) {
    ctx.save();
    ctx.shadowColor = '#ff5d8f';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff8fb0';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius * 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // player bullets
  for (const b of world.bullets) {
    ctx.save();
    ctx.shadowColor = COLORS.bullet;
    ctx.shadowBlur = 8;
    ctx.strokeStyle = COLORS.bullet;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  // enemies
  for (const e of world.enemies) drawEnemy(ctx, e);

  // player (blink while invulnerable; dash afterimages first)
  const p = world.player;
  for (const t of p.trail) {
    ctx.globalAlpha = t.life / 0.22;
    drawShip(ctx, t.x, t.y, p.angle, p.radius, COLORS.player, true);
  }
  ctx.globalAlpha = 1;
  if (world.state === 'playing' || world.state === 'gameover') {
    if (!(p.invuln > 0 && Math.floor(time * 14) % 2 === 0)) {
      drawShip(ctx, p.x, p.y, p.angle, p.radius, COLORS.player);
    }
    // dash cooldown ring under the ship
    if (p.dashCd > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(77, 232, 255, 0.5)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - p.dashCd / 2.4));
      ctx.stroke();
      ctx.restore();
    }
  }

  // particles
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // floating score text
  ctx.textAlign = 'center';
  for (const pp of world.popups) {
    ctx.globalAlpha = Math.max(0, pp.life / 0.9);
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.globalAlpha = 1;

  drawHud(ctx, world);
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'gameover') drawGameOver(ctx, world);
  if (world.waveBannerT > 0 && world.state === 'playing') {
    ctx.save();
    ctx.globalAlpha = Math.min(1, world.waveBannerT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.wave;
    ctx.shadowColor = COLORS.wave;
    ctx.shadowBlur = 18;
    ctx.fillText(`WAVE ${world.wave}`, VIEW_W / 2, VIEW_H / 2 - 40);
    ctx.font = '16px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = COLORS.text;
    ctx.shadowBlur = 0;
    ctx.fillText(world.wave === 1 ? 'Blast the shardlings. Grab the star-gems.' : 'It gets faster. It gets meaner.', VIEW_W / 2, VIEW_H / 2 - 8);
    ctx.restore();
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  // SCORE — top centre
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SCORE', VIEW_W / 2, 26);
  ctx.font = 'bold 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.shadowColor = 'rgba(77, 232, 255, 0.6)';
  ctx.shadowBlur = 10;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 58);
  ctx.shadowBlur = 0;

  // combo meter under the score
  const mult = comboMultiplierFor(world.combo);
  if (world.combo > 1 && world.state === 'playing') {
    const frac = world.comboTimer / 2.5;
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = mult >= 3 ? '#ffd60a' : COLORS.text;
    ctx.fillText(`COMBO x${mult}  ·  ${world.combo} KILLS`, VIEW_W / 2, 80);
    ctx.fillStyle = 'rgba(255, 214, 10, 0.25)';
    ctx.fillRect(VIEW_W / 2 - 60, 86, 120, 4);
    ctx.fillStyle = '#ffd60a';
    ctx.fillRect(VIEW_W / 2 - 60, 86, 120 * frac, 4);
  }

  // WAVE — top left
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('WAVE', 28, 26);
  ctx.font = 'bold 30px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.wave;
  ctx.fillText(String(world.wave), 28, 56);

  // LIVES — top right corner, hearts
  ctx.textAlign = 'right';
  ctx.font = 'bold 13px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('LIVES', VIEW_W - 28, 26);
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, VIEW_W - 36 - i * 30, 48, 13, '#ff4d6d', i < world.lives);
  }
  // nova bombs under the hearts
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('NOVA  [E]', VIEW_W - 28, 78);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(VIEW_W - 36 - i * 22, 92, 6, 0, Math.PI * 2);
    if (i < world.bombs) {
      ctx.fillStyle = '#b388ff';
      ctx.shadowColor = '#b388ff';
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = 'rgba(179, 136, 255, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  // footer hints
  if (world.state === 'playing') {
    ctx.textAlign = 'center';
    ctx.font = '12px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = 'rgba(143, 163, 200, 0.75)';
    ctx.fillText('WASD / ARROWS move   ·   MOUSE aim   ·   SPACE dash   ·   E nova bomb   ·   P pause   ·   M mute', VIEW_W / 2, VIEW_H - 12);
  }
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 7, 15, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 76px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#eaf2ff';
  ctx.shadowColor = '#4de8ff';
  ctx.shadowBlur = 28;
  ctx.fillText('NOVA DRIFT', VIEW_W / 2, 218);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#7dffb2';
  ctx.fillText('BLAST THE SHARDLINGS. HARVEST THE STARS.', VIEW_W / 2, 256);
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('One rule: shoot what flies at you, grab what it drops.', VIEW_W / 2, 300);
  ctx.fillText('Chain kills to raise your combo. Graze a shardling for +15.', VIEW_W / 2, 324);
  ctx.fillText('Dash through danger — dashing kills pay less. Bombs clear the sky.', VIEW_W / 2, 348);
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffd60a';
  const blink = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', VIEW_W / 2, 420);
  ctx.globalAlpha = 1;
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('WASD / arrows move  ·  mouse aims  ·  SPACE dash  ·  E nova bomb', VIEW_W / 2, 452);
  if (world.best > 0) {
    ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#ffd60a';
    ctx.fillText(`BEST  ${String(world.best).padStart(6, '0')}`, VIEW_W / 2, 492);
  }
  ctx.restore();
}

function drawGameOver(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ff4d6d';
  ctx.shadowColor = '#ff4d6d';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', VIEW_W / 2, 210);
  ctx.shadowBlur = 0;
  ctx.font = 'bold 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('THE DRIFT CLAIMS ANOTHER PILOT', VIEW_W / 2, 244);
  ctx.font = 'bold 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 300);
  ctx.font = 'bold 56px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#ffd60a';
  ctx.shadowColor = 'rgba(255, 214, 10, 0.7)';
  ctx.shadowBlur = 16;
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 356);
  ctx.shadowBlur = 0;
  ctx.font = '20px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText(`WAVE ${world.wave}  ·  ${world.kills} SHARDLINGS DOWN  ·  BEST ${String(world.best).padStart(6, '0')}`, VIEW_W / 2, 396);
  if (world.score >= world.best && world.score > 0) {
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#7dffb2';
    ctx.fillText('★ NEW BEST SCORE ★', VIEW_W / 2, 432);
  }
  const blink = 0.65 + 0.35 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.font = 'bold 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = COLORS.text;
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW_W / 2, 486);
  ctx.globalAlpha = 1;
  ctx.restore();
}
