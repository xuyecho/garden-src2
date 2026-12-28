// Sunsprout Valley — boot and the game loop: fixed-step simulation, canvas
// scaling, input wiring, and the deterministic ?shot= scenes used for the
// screenshots (frozen clock, so the same URL always renders the same frame).

import { FIELD, STEP } from './config.js';
import { createWorld, tick } from './world.js';
import { render } from './render.js';
import { handleClick, handleHover, handleKey, toLogical } from './input.js';
import { playSfx, unlockAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') || '7', 10);
const seed = Number.isFinite(seedParam) ? seedParam : 7;
const shotName = params.get('shot');
const shotMode = shotName !== null;

const world = createWorld(seed);
let shotScreen = 'play';
if (shotMode) {
  const staged = stageShot(shotName, world);
  shotScreen = staged.screen;
  world.screen = staged.screen;
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = FIELD.width * dpr;
  canvas.height = FIELD.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function announce() {
  if (!statusEl) return;
  const ready = world.plots.filter((p) => p.crop && p.growth >= 1).length;
  statusEl.textContent = `Sunsprout Valley, day ${world.day} of 28, ${world.coins} coins, ${ready} crops ready to harvest.`;
}

window.addEventListener('resize', resize);
resize();

canvas.addEventListener('pointermove', (e) => {
  const p = toLogical(canvas, e.clientX, e.clientY);
  handleHover(world, p.x, p.y);
});

canvas.addEventListener('pointerdown', (e) => {
  unlockAudio();
  const p = toLogical(canvas, e.clientX, e.clientY);
  const sfx = handleClick(world, p.x, p.y);
  if (sfx) playSfx(sfx);
  if (world.screen === 'over' && world.over) {
    // Restart after the season ends: a fresh world, same seed family.
    const fresh = createWorld(seed + world.day);
    Object.assign(world, fresh);
    world.screen = 'play';
  }
  announce();
});

window.addEventListener('keydown', (e) => {
  if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
  unlockAudio();
  const sfx = handleKey(world, e.key);
  if (sfx === 'restart') {
    const fresh = createWorld(seed + world.day);
    Object.assign(world, fresh);
    world.screen = 'play';
  } else if (sfx) {
    playSfx(sfx);
  }
  announce();
});

// Expose the world for playtests and debugging (read-only from the console).
window.__garden = world;

const SHOT_NOW = 1234;
let last = performance.now();
let acc = 0;

function frame(now) {
  if (shotMode) {
    // Frozen frame: no simulation, no clock drift — the screenshot is stable.
    render(ctx, world, SHOT_NOW);
    return;
  }
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  while (acc >= STEP) {
    tick(world, STEP);
    acc -= STEP;
  }
  render(ctx, world, now);
  requestAnimationFrame(frame);
}

if (shotMode) {
  render(ctx, world, SHOT_NOW);
} else {
  announce();
  requestAnimationFrame(frame);
}
