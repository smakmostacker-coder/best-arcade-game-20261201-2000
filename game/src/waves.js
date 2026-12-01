// NOVA DRIFT — waves.js
// One job: the wave director. Each wave is a queue of shardlings built
// from the wave number, spawned on a timer; when the queue is empty and
// the arena is clear, the wave is won and the next one begins harder.

import { spawnEnemyAtEdge } from './entities.js';
import { chance, pick } from './random.js';

const UNLOCK = {
  drifter: 1,
  darter: 2,
  splitter: 3,
  spitter: 4,
  bulwark: 5,
};

export function buildWaveQueue(wave, rng) {
  const queue = [];
  const total = 6 + wave * 3;
  const kinds = Object.keys(UNLOCK).filter((k) => UNLOCK[k] <= wave);
  for (let i = 0; i < total; i++) {
    let kind = pick(rng, kinds);
    // early waves stay mostly drifters so the player learns the ropes
    if (wave <= 2 && chance(rng, 0.55)) kind = 'drifter';
    if (wave === 3 && chance(rng, 0.3)) kind = 'splitter';
    queue.push(kind);
  }
  if (wave >= 5 && wave % 5 === 0) queue.push('bulwark');
  // shuffle, but keep the first spawn a drifter so wave 1 opens gently
  for (let i = queue.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  if (queue[0] !== 'drifter') queue.unshift('drifter');
  return queue;
}

export function startWave(world, wave) {
  world.wave = wave;
  world.waveQueue = buildWaveQueue(wave, world.rng);
  world.spawnTimer = 0.6;
  world.waveState = 'spawning';
  world.waveBannerT = 2.2;
  world.audio.waveStart();
}

export function updateWaves(world, dt) {
  if (world.waveState === 'spawning') {
    world.spawnTimer -= dt;
    const interval = Math.max(0.28, 0.85 - world.wave * 0.05);
    if (world.spawnTimer <= 0 && world.waveQueue.length > 0) {
      const kind = world.waveQueue.shift();
      world.enemies.push(spawnEnemyAtEdge(kind, world.rng, world.wave));
      world.spawnTimer = interval * (kind === 'bulwark' ? 2.2 : 1);
      if (world.waveQueue.length === 0) world.waveState = 'fighting';
    }
  } else if (world.waveState === 'fighting') {
    if (world.enemies.length === 0) {
      // wave cleared: bonus, a bomb back, and the next wave
      const bonus = 50 * world.wave;
      world.addScore(bonus, world.player.x, world.player.y - 40, '#7dffb2', `WAVE ${world.wave} CLEAR +${bonus}`);
      if (world.bombs < 3) world.bombs += 1;
      world.waveState = 'intermission';
      world.intermissionT = 2.4;
      world.audio.waveStart();
    }
  } else if (world.waveState === 'intermission') {
    world.intermissionT -= dt;
    if (world.intermissionT <= 0) startWave(world, world.wave + 1);
  }
}
