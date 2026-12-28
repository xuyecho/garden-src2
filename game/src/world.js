// Sunsprout Valley — the garden itself: plots, water and soil, days and seasons,
// shop and upgrades, daily missions, pests, fireflies, coins and XP.
// No drawing here; render.js reads this state and draws it.

import { CROPS, CROP_BY_ID, DAYS_PER_SEASON, GRID, MISSION_KINDS, SEASONS, START_COINS, UPGRADES, WEATHERS } from './config.js';
import { mulberry32, randInt, randPick, shuffle } from './random.js';

export const PLOT_COUNT = GRID.cols * GRID.rows;

function emptyPlot() {
  return { crop: null, growth: 0, water: 0, fertilized: false, pest: false, tilled: false };
}

function freshMissions(rng, day) {
  const kinds = shuffle(rng, MISSION_KINDS).slice(0, 3);
  return kinds.map((kind, i) => {
    const crop = randPick(rng, CROPS);
    if (kind === 'harvest') return { id: `d${day}m${i}`, kind, crop: crop.id, target: randInt(rng, 3, 6), progress: 0, done: false, reward: 40 + randInt(rng, 0, 4) * 10 };
    if (kind === 'earn') return { id: `d${day}m${i}`, kind, crop: null, target: randInt(rng, 8, 15) * 10, progress: 0, done: false, reward: 50 };
    if (kind === 'water') return { id: `d${day}m${i}`, kind, crop: null, target: randInt(rng, 6, 12), progress: 0, done: false, reward: 35 };
    if (kind === 'plant') return { id: `d${day}m${i}`, kind, crop: crop.id, target: randInt(rng, 3, 5), progress: 0, done: false, reward: 35 };
    return { id: `d${day}m${i}`, kind: 'sell', crop: null, target: randInt(rng, 4, 8), progress: 0, done: false, reward: 45 };
  });
}

export function missionLabel(m) {
  if (m.kind === 'harvest') return `Harvest ${m.target} ${CROP_BY_ID[m.crop].name}`;
  if (m.kind === 'earn') return `Earn ${m.target} coins today`;
  if (m.kind === 'water') return `Water ${m.target} plots`;
  if (m.kind === 'plant') return `Plant ${m.target} ${CROP_BY_ID[m.crop].name}`;
  return `Sell ${m.target} crops`;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const world = {
    seed,
    rng,
    screen: 'title',
    day: 1,
    coins: START_COINS,
    xp: 0,
    level: 1,
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    seeds: { tomato: 5, carrot: 5, lettuce: 3, strawberry: 2 },
    harvest: {},
    tool: 'seed',
    selectedSeed: 'tomato',
    missions: freshMissions(rng, 1),
    weather: 'sunny',
    night: false,
    dayClock: 0.25,
    upgrades: {},
    fertilizer: 1,
    particles: [],
    floats: [],
    fireflies: [],
    gardener: { x: 430, y: 620, tx: 430, ty: 620, face: 1, watering: 0 },
    hover: -1,
    message: '',
    messageT: 0,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 },
    best: 0,
    over: false,
    muted: false,
    time: 0,
  };
  for (let i = 0; i < 12; i += 1) {
    world.fireflies.push({ x: 60 + rng() * 760, y: 120 + rng() * 420, p: rng() * 6.28, s: 0.4 + rng() * 0.7, caught: false });
  }
  return world;
}

export function seasonIndex(world) {
  return Math.floor((world.day - 1) / DAYS_PER_SEASON) % 4;
}

export function seasonOf(world) {
  return SEASONS[seasonIndex(world)];
}

export function dayInSeason(world) {
  return ((world.day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonBonus(world, crop) {
  return crop.season === seasonIndex(world) ? 1.25 : 1;
}

export function sellPrice(world, crop) {
  return Math.round(crop.sell * seasonBonus(world, crop));
}

export function plotAt(world, col, row) {
  if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return -1;
  return row * GRID.cols + col;
}

export function plotRect(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return { x: GRID.x + col * (GRID.w + GRID.gapX), y: GRID.y + row * (GRID.h + GRID.gapY), w: GRID.w, h: GRID.h };
}

export function plotAtPoint(world, x, y) {
  for (let i = 0; i < PLOT_COUNT; i += 1) {
    const r = plotRect(i);
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

export function growthStage(plot) {
  if (!plot.crop) return -1;
  return Math.min(4, Math.floor(plot.growth * 5));
}

export function isReady(plot) {
  return plot.crop !== null && plot.growth >= 1;
}

function addFloat(world, x, y, text, color) {
  world.floats.push({ x, y, text, color: color || '#fff', t: 0 });
  if (world.floats.length > 24) world.floats.shift();
}

function burst(world, x, y, color, n) {
  for (let i = 0; i < (n || 10); i += 1) {
    const a = world.rng() * Math.PI * 2;
    const sp = 30 + world.rng() * 90;
    world.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40, t: 0, life: 0.6 + world.rng() * 0.5, color, size: 2 + world.rng() * 3 });
  }
  if (world.particles.length > 300) world.particles.splice(0, world.particles.length - 300);
}

function missionProgress(world, kind, crop, amount) {
  for (const m of world.missions) {
    if (m.done || m.kind !== kind) continue;
    if (crop && m.crop && m.crop !== crop) continue;
    m.progress += amount;
    if (m.progress >= m.target) {
      m.progress = m.target;
      m.done = true;
      world.coins += m.reward;
      world.stats.earned += m.reward;
      addFloat(world, 640, 90, `MISSION DONE +${m.reward}c`, '#ffd94d');
    }
  }
}

function gainXp(world, amount) {
  world.xp += amount;
  const need = world.level * 60;
  if (world.xp >= need) {
    world.xp -= need;
    world.level += 1;
    world.coins += 25 * world.level;
    addFloat(world, 640, 120, `LEVEL ${world.level}! +${25 * world.level}c`, '#ffd94d');
  }
}

export function setMessage(world, text) {
  world.message = text;
  world.messageT = 3;
}

/** Apply the current tool to a plot. Returns a sound key ('plant'|'water'|'harvest'|'hoe'|'error'|null). */
export function applyTool(world, index) {
  const plot = world.plots[index];
  const r = plotRect(index);
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  if (world.tool === 'hoe') {
    if (plot.crop) {
      plot.crop = null; plot.growth = 0; plot.pest = false; plot.fertilized = false;
      setMessage(world, 'Plot cleared');
      return 'hoe';
    }
    plot.tilled = !plot.tilled;
    setMessage(world, plot.tilled ? 'Soil tilled — ready to plant' : 'Soil untilled');
    return 'hoe';
  }
  if (world.tool === 'seed') {
    if (plot.crop) { setMessage(world, 'Already planted here'); return 'error'; }
    const id = world.selectedSeed;
    if ((world.seeds[id] || 0) <= 0) { setMessage(world, `No ${CROP_BY_ID[id].name} seeds — buy some in the shop`); return 'error'; }
    world.seeds[id] -= 1;
    plot.crop = id; plot.growth = 0; plot.fertilized = false; plot.pest = false; plot.tilled = true;
    world.stats.planted += 1;
    missionProgress(world, 'plant', id, 1);
    gainXp(world, 4);
    burst(world, cx, cy, '#8ed081', 8);
    world.gardener.tx = cx; world.gardener.ty = r.y + r.h + 6;
    return 'plant';
  }
  if (world.tool === 'water') {
    const targets = world.upgrades.goldcan
      ? neighbours(index)
      : [index];
    let watered = 0;
    for (const ti of targets) {
      const p = world.plots[ti];
      if (p.water < 2) { p.water = 2; watered += 1; }
      const tr = plotRect(ti);
      burst(world, tr.x + tr.w / 2, tr.y + 30, '#6db7ff', 6);
    }
    if (watered === 0) { setMessage(world, 'Already soaked'); return 'error'; }
    world.stats.watered += watered;
    missionProgress(world, 'water', null, watered);
    gainXp(world, 2 * watered);
    world.gardener.tx = cx; world.gardener.ty = r.y + r.h + 6;
    world.gardener.watering = 0.6;
    return 'water';
  }
  if (world.tool === 'harvest') {
    if (!isReady(plot)) { setMessage(world, plot.crop ? 'Not ripe yet — wait for tomorrow' : 'Nothing to harvest here'); return 'error'; }
    const crop = CROP_BY_ID[plot.crop];
    const price = sellPrice(world, crop);
    world.harvest[plot.crop] = (world.harvest[plot.crop] || 0) + 1;
    world.stats.harvested += 1;
    missionProgress(world, 'harvest', plot.crop, 1);
    gainXp(world, 6);
    burst(world, cx, cy - 10, crop.fruit, 14);
    addFloat(world, cx, cy - 24, `+1 ${crop.name}`, crop.fruit2);
    plot.crop = null; plot.growth = 0; plot.pest = false; plot.fertilized = false; plot.water = Math.max(0, plot.water - 1);
    world.gardener.tx = cx; world.gardener.ty = r.y + r.h + 6;
    return 'harvest';
  }
  if (world.tool === 'fertilizer') {
    if (!plot.crop) { setMessage(world, 'Plant something first'); return 'error'; }
    if (world.fertilizer <= 0) { setMessage(world, 'Out of fertilizer — buy the Compost Bin'); return 'error'; }
    if (isReady(plot)) { setMessage(world, 'Already ripe'); return 'error'; }
    world.fertilizer -= 1;
    plot.growth = Math.min(1, plot.growth + 0.25);
    plot.fertilized = true;
    burst(world, cx, cy, '#ffd94d', 12);
    gainXp(world, 3);
    return 'fertilizer';
  }
  return null;
}

function neighbours(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      const i = plotAt({} , col + dc, row + dr);
      if (i >= 0) out.push(i);
    }
  }
  return out;
}

/** Click a pest to shoo it; returns true when a pest was on that plot. */
export function shooPest(world, index) {
  const plot = world.plots[index];
  if (plot.pest) {
    plot.pest = false;
    world.coins += 3;
    const r = plotRect(index);
    addFloat(world, r.x + r.w / 2, r.y + 20, '+3c pest shooed', '#ffd94d');
    burst(world, r.x + r.w / 2, r.y + 30, '#c9a86a', 8);
    return true;
  }
  return false;
}

/** Click a firefly at night for a small coin bonus. */
export function catchFirefly(world, x, y) {
  if (!world.night) return false;
  for (const f of world.fireflies) {
    if (f.caught) continue;
    const dx = f.x - x;
    const dy = f.y - y;
    if (dx * dx + dy * dy < 28 * 28) {
      f.caught = true;
      world.coins += 5;
      addFloat(world, f.x, f.y - 10, '+5c firefly!', '#ffe98a');
      burst(world, f.x, f.y, '#ffe98a', 10);
      return true;
    }
  }
  return false;
}

/** Buy one seed of a crop. Returns true when bought. */
export function buySeed(world, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (world.coins < crop.seed) { setMessage(world, `Need ${crop.seed}c for ${crop.name} seeds`); return false; }
  world.coins -= crop.seed;
  world.seeds[cropId] = (world.seeds[cropId] || 0) + 1;
  world.selectedSeed = cropId;
  return true;
}

/** Buy an upgrade once. Returns true when bought. */
export function buyUpgrade(world, id) {
  const up = UPGRADES.find((u) => u.id === id);
  if (!up || world.upgrades[id]) return false;
  if (world.coins < up.cost) { setMessage(world, `Need ${up.cost}c for ${up.name}`); return false; }
  world.coins -= up.cost;
  world.upgrades[id] = true;
  setMessage(world, `${up.name} bought! ${up.desc}`);
  return true;
}

/** Sell everything in the harvest basket. Returns coins earned. */
export function sellAll(world) {
  let earned = 0;
  let count = 0;
  for (const [id, n] of Object.entries(world.harvest)) {
    if (n <= 0) continue;
    earned += sellPrice(world, CROP_BY_ID[id]) * n;
    count += n;
    world.harvest[id] = 0;
  }
  if (count === 0) { setMessage(world, 'Basket is empty — harvest something first'); return 0; }
  world.coins += earned;
  world.stats.earned += earned;
  world.stats.sold += count;
  missionProgress(world, 'earn', null, earned);
  missionProgress(world, 'sell', null, count);
  gainXp(world, 3 * count);
  addFloat(world, 640, 150, `SOLD ${count} crops +${earned}c`, '#ffd94d');
  return earned;
}

function rollWeather(rng) {
  const v = rng();
  if (v < 0.55) return 'sunny';
  if (v < 0.8) return 'cloudy';
  return 'rain';
}

/** End the day: crops grow, soil dries, rain waters, pests may arrive, new missions. */
export function endDay(world) {
  const season = seasonOf(world);
  const weather = world.weather;
  for (const plot of world.plots) {
    if (!plot.crop) continue;
    if (plot.pest) continue;
    const crop = CROP_BY_ID[plot.crop];
    let rate = 1 / crop.growDays;
    rate *= WEATHERS[weather].growth;
    if (plot.water > 0) rate *= 1.5;
    if (plot.fertilized) rate *= 1.25;
    if (crop.season === seasonIndex(world)) rate *= 1.25;
    plot.growth = Math.min(1, plot.growth + rate);
    plot.water = Math.max(0, plot.water - 1);
    plot.fertilized = false;
  }
  if (weather === 'rain') {
    for (const plot of world.plots) if (plot.crop) plot.water = 2;
  }
  if (world.upgrades.sprinkler) {
    for (const plot of world.plots) if (plot.crop) plot.water = 2;
  }
  if (world.upgrades.compost) world.fertilizer += 1;
  // Pests: 1-2 plots, unless the scarecrow stands guard.
  if (!world.upgrades.scarecrow) {
    const planted = world.plots.map((p, i) => (p.crop ? i : -1)).filter((i) => i >= 0);
    const n = planted.length > 0 ? randInt(world.rng, 0, 2) : 0;
    for (let k = 0; k < n; k += 1) {
      const pick = planted[Math.floor(world.rng() * planted.length)];
      world.plots[pick].pest = true;
    }
  }
  world.day += 1;
  world.weather = rollWeather(world.rng);
  world.missions = freshMissions(world.rng, world.day);
  world.dayClock = 0.25;
  world.night = false;
  for (const f of world.fireflies) f.caught = false;
  if (world.day > 28) {
    world.over = true;
    world.screen = 'over';
    const score = world.coins + world.stats.harvested * 10 + world.level * 50;
    world.best = Math.max(world.best, score);
  }
  return world.over;
}

/** Advance ambient animation: particles, floats, fireflies, gardener walk. */
export function tick(world, dt) {
  world.time += dt;
  world.dayClock = Math.min(1, world.dayClock + dt / 90);
  if (world.dayClock >= 0.85 && !world.night) world.night = true;
  for (const p of world.particles) {
    p.t += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
  }
  world.particles = world.particles.filter((p) => p.t < p.life);
  for (const f of world.floats) {
    f.t += dt;
    f.y -= 26 * dt;
  }
  world.floats = world.floats.filter((f) => f.t < 1.4);
  for (const f of world.fireflies) {
    f.p += dt * f.s;
    f.x += Math.cos(f.p) * 14 * dt;
    f.y += Math.sin(f.p * 1.3) * 10 * dt;
  }
  const g = world.gardener;
  const dx = g.tx - g.x;
  const dy = g.ty - g.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 4) {
    const sp = Math.min(dist, 260 * dt);
    g.x += (dx / dist) * sp;
    g.y += (dy / dist) * sp;
    g.face = dx < -2 ? -1 : dx > 2 ? 1 : g.face;
  }
  if (g.watering > 0) g.watering = Math.max(0, g.watering - dt);
  if (world.messageT > 0) world.messageT = Math.max(0, world.messageT - dt);
}

export function harvestCount(world) {
  return Object.values(world.harvest).reduce((a, b) => a + b, 0);
}

export function seedCount(world) {
  return Object.values(world.seeds).reduce((a, b) => a + b, 0);
}

export function finalScore(world) {
  return world.coins + world.stats.harvested * 10 + world.level * 50 + world.stats.sold * 5;
}
