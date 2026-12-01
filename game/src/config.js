// NOVA DRIFT — config.js
// One job: every tunable number of the game, in one place. Nothing here
// reads the network, the DOM, or any other module.

export const VIEW_W = 960;
export const VIEW_H = 640;

export const ARENA = { x: 24, y: 84, w: VIEW_W - 48, h: VIEW_H - 108 };

export const PLAYER = {
  radius: 14,
  accel: 2600,
  maxSpeed: 320,
  drag: 0.86,
  fireInterval: 0.14,
  bulletSpeed: 640,
  dashSpeed: 920,
  dashTime: 0.16,
  dashCooldown: 2.4,
  invulnTime: 2.0,
  startLives: 3,
  startBombs: 3,
  maxBombs: 3,
};

export const COMBO = {
  window: 2.5,
  // combo kills needed to reach each multiplier tier
  tiers: [0, 4, 8, 14, 22],
  multipliers: [1, 2, 3, 4, 5],
};

export const SCORE = {
  drifter: 10,
  darter: 15,
  splitter: 20,
  spitter: 25,
  bulwark: 150,
  gem: 10,
  hotGemBonus: 2,
  graze: 15,
  waveClear: 50,
  dashKill: 5,
};

export const ENEMY = {
  drifter: { radius: 15, hp: 1, speed: 78, score: SCORE.drifter, color: '#ff4d6d' },
  darter: { radius: 12, hp: 1, speed: 150, score: SCORE.darter, color: '#ff9f1c' },
  splitter: { radius: 20, hp: 2, speed: 55, score: SCORE.splitter, color: '#b388ff' },
  spitter: { radius: 17, hp: 2, speed: 62, score: SCORE.spitter, color: '#ff5d8f' },
  bulwark: { radius: 44, hp: 16, speed: 34, score: SCORE.bulwark, color: '#f8f9fa' },
};

export const COLORS = {
  bg: '#070b16',
  bg2: '#0d1526',
  grid: 'rgba(90, 140, 255, 0.07)',
  player: '#4de8ff',
  playerCore: '#e8fbff',
  bullet: '#ffe66d',
  gem: '#ffd60a',
  gemHot: '#ffea70',
  text: '#eaf2ff',
  dim: '#8fa3c8',
  danger: '#ff4d6d',
  wave: '#7dffb2',
  panel: 'rgba(8, 14, 28, 0.82)',
  panelEdge: 'rgba(120, 170, 255, 0.35)',
};

export const SHOT_MODES = ['title', 'play', 'boss', 'end'];
