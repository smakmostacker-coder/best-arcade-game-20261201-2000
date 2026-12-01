// NOVA DRIFT — main.js
// One job: boot the game — canvas, input, audio, the world — and run the
// fixed-timestep loop. Keyboard shortcuts (Enter/R to start or restart,
// P pause, M mute, E nova) and the click handlers live here; the rules
// live in world.js and the drawing in render.js.

import { VIEW_H, VIEW_W } from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, updateWorld } from './world.js';
import { render } from './render.js';
import { parseShotMode, runShotSync } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = VIEW_W * dpr;
  canvas.height = VIEW_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // letterbox the 960x640 view into the window so aim and art never stretch
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  const w = Math.floor(VIEW_W * scale);
  const h = Math.floor(VIEW_H * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - h) / 2)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || String((Date.now() % 2147483647) + 1)) || 1;
const rng = makeRng(seed);
const audio = createAudio();
const input = createInput(canvas);
const world = createWorld(rng, audio);
const shot = parseShotMode();
if (shot) runShotSync(world, input, shot);

function announce(text) {
  statusEl.textContent = text;
}

function startOrRestart() {
  audio.unlock();
  if (world.state === 'title' || world.state === 'gameover') {
    world.startGame();
    announce(`Wave 1. Score 0. Three lives.`);
  }
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'Enter') startOrRestart();
  if (e.code === 'KeyR' && world.state === 'gameover') startOrRestart();
  if (e.code === 'KeyP' && world.state === 'playing') {
    world.paused = !world.paused;
    announce(world.paused ? 'Paused.' : 'Resumed.');
  }
  if (e.code === 'KeyM') {
    const muted = audio.toggleMute();
    announce(muted ? 'Sound off.' : 'Sound on.');
  }
  if (e.code === 'KeyE' && world.state === 'playing') {
    world.fireNova();
  }
});
canvas.addEventListener('mousedown', (e) => {
  audio.unlock();
  if (e.button === 2) {
    world.fireNova();
    return;
  }
  if (world.state === 'title' || world.state === 'gameover') startOrRestart();
});

const STEP = 1 / 60;
let last = performance.now();
let acc = 0;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.25) dt = 0.25;
  acc += dt;

  while (acc >= STEP) {
    acc -= STEP;
    if (!world.frozen) updateWorld(world, input, STEP);
  }
  render(ctx, world);
}

requestAnimationFrame(frame);
