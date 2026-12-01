// NOVA DRIFT — input.js
// One job: keyboard + mouse state, exposed as one object the game reads
// every frame. Also accepts scripted input so the screenshot autopilot can
// drive the same controls a human would.

import { VIEW_H, VIEW_W } from './config.js';

export function createInput(canvas) {
  const input = {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    rightDown: false,
    // scripted overrides (set by shots.js); when set, they replace the real input
    script: null,
    pressed: new Set(),

    isDown(code) {
      if (this.script && this.script.keys) return this.script.keys.has(code);
      return this.keys.has(code);
    },
    aimX() {
      return this.script ? this.script.mouseX : this.mouseX;
    },
    aimY() {
      return this.script ? this.script.mouseY : this.mouseY;
    },
    firing() {
      if (this.script) return !!this.script.mouseDown;
      return this.mouseDown;
    },
    moveX() {
      let x = 0;
      if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
      if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
      return x;
    },
    moveY() {
      let y = 0;
      if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
      if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;
      return y;
    },
    consumePress(code) {
      if (this.pressed.has(code)) {
        this.pressed.delete(code);
        return true;
      }
      return false;
    },
  };

  const rectOf = () => canvas.getBoundingClientRect();

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) input.pressed.add(e.code);
    input.keys.add(e.code);
  });
  window.addEventListener('keyup', (e) => input.keys.delete(e.code));
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
    input.rightDown = false;
  });

  canvas.addEventListener('mousemove', (e) => {
    const r = rectOf();
    input.mouseX = ((e.clientX - r.left) / r.width) * VIEW_W;
    input.mouseY = ((e.clientY - r.top) / r.height) * VIEW_H;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) input.mouseDown = true;
    if (e.button === 2) input.rightDown = true;
    const r = rectOf();
    input.mouseX = ((e.clientX - r.left) / r.width) * VIEW_W;
    input.mouseY = ((e.clientY - r.top) / r.height) * VIEW_H;
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouseDown = false;
    if (e.button === 2) input.rightDown = false;
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  return input;
}
