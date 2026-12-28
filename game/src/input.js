// Sunsprout Valley — mouse and keyboard: tools, seed shopping, plot clicks,
// night toggle, end-of-day. Pure input mapping; world.js owns the rules.

import { CROPS, PANEL, TOOLS } from './config.js';
import { applyTool, buySeed, buyUpgrade, catchFirefly, endDay, plotAtPoint, sellAll, shooPest } from './world.js';

/** Convert a client event to logical 1280x720 coordinates. */
export function toLogical(canvas, clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((clientX - rect.left) / rect.width) * 1280,
    y: ((clientY - rect.top) / rect.height) * 720,
  };
}

// Toolbar buttons (bottom strip) — computed here so render.js and input.js agree.
export function toolButtonRect(i) {
  return { x: 28 + i * 118, y: 656, w: 108, h: 52 };
}

export function endDayRect() {
  return { x: 1148, y: 10, w: 108, h: 36 };
}

export function nightRect() {
  return { x: 1028, y: 10, w: 108, h: 36 };
}

export function sellRect() {
  return { x: PANEL.x + 8, y: 560, w: 120, h: 34 };
}

function inside(r, x, y) {
  return x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;
}

/** Seed shop rows in the right panel: one row per crop. */
export function seedRowRect(i) {
  return { x: PANEL.x + 8, y: 104 + i * 20, w: PANEL.w - 16, h: 19 };
}

/** Upgrade rows in the right panel, under the seed list. */
export function upgradeRowRect(i) {
  return { x: PANEL.x + 8, y: 450 + i * 18, w: PANEL.w - 16, h: 17 };
}

function pointInRect(r, x, y) {
  return inside(r, x, y);
}

/**
 * Handle a click at logical (x, y). Returns a sound key when the click did
 * something audible, or null. `sfx` is called by main.js with the key.
 */
export function handleClick(world, x, y) {
  if (world.screen === 'title') {
    world.screen = 'play';
    return 'start';
  }
  if (world.screen === 'over') {
    return null;
  }
  // Top bar buttons.
  if (pointInRect(endDayRect(), x, y)) {
    const over = endDay(world);
    return over ? 'over' : 'day';
  }
  if (pointInRect(nightRect(), x, y)) {
    world.night = !world.night;
    return 'click';
  }
  // Sell-all button.
  if (pointInRect(sellRect(), x, y)) {
    const earned = sellAll(world);
    return earned > 0 ? 'coin' : 'error';
  }
  // Seed shop rows: click buys one seed and selects it.
  for (let i = 0; i < CROPS.length; i += 1) {
    if (pointInRect(seedRowRect(i), x, y)) {
      const ok = buySeed(world, CROPS[i].id);
      return ok ? 'coin' : 'error';
    }
  }
  // Upgrade rows.
  const ups = ['sprinkler', 'scarecrow', 'goldcan', 'compost'];
  for (let i = 0; i < ups.length; i += 1) {
    if (pointInRect(upgradeRowRect(i), x, y)) {
      const ok = buyUpgrade(world, ups[i]);
      return ok ? 'coin' : 'error';
    }
  }
  // Toolbar: pick a tool.
  for (let i = 0; i < TOOLS.length; i += 1) {
    if (pointInRect(toolButtonRect(i), x, y)) {
      world.tool = TOOLS[i].id;
      return 'click';
    }
  }
  // Fireflies at night.
  if (world.night && catchFirefly(world, x, y)) return 'coin';
  // Garden plots.
  const index = plotAtPoint(world, x, y);
  if (index >= 0) {
    const plot = world.plots[index];
    if (plot.pest && world.tool !== 'hoe') {
      if (shooPest(world, index)) return 'coin';
    }
    return applyTool(world, index);
  }
  return null;
}

export function handleHover(world, x, y) {
  world.hover = plotAtPoint(world, x, y);
}

/** Keyboard shortcuts. Returns a sound key or null. */
export function handleKey(world, key) {
  if (world.screen === 'title' && (key === 'Enter' || key === ' ')) {
    world.screen = 'play';
    return 'start';
  }
  if (world.screen === 'over' && key === 'Enter') {
    return 'restart';
  }
  if (world.screen !== 'play') return null;
  const tool = TOOLS.find((t) => t.key === key);
  if (tool) {
    world.tool = tool.id;
    return 'click';
  }
  if (key === 'q' || key === 'Q' || key === 'w' || key === 'W') {
    const ids = CROPS.map((c) => c.id);
    let i = ids.indexOf(world.selectedSeed);
    i = key === 'q' || key === 'Q' ? (i + ids.length - 1) % ids.length : (i + 1) % ids.length;
    world.selectedSeed = ids[i];
    return 'click';
  }
  if (key === 'n' || key === 'N') {
    world.night = !world.night;
    return 'click';
  }
  if (key === ' ') {
    const over = endDay(world);
    return over ? 'over' : 'day';
  }
  if (key === 'm' || key === 'M') {
    world.muted = !world.muted;
    return null;
  }
  return null;
}
