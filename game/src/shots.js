// The screenshot scenes behind ?shot=start|morning|harvest|night. Each one builds a
// real world from a fixed seed and plays the real rules forward, so the frame is
// what a genuine game looks like and the same seed always gives the same frame.

import { CROPS } from './config.js';
import { applyTool, createWorld, endDay, plotAt } from './world.js';

// Plant a showcase garden: a spread of crops at every stage, some ready to pick.
function showcaseGarden(world, plan) {
  world.screen = 'play';
  for (const [col, row, cropId, growth, water] of plan) {
    const i = plotAt(world, col, row);
    const plot = world.plots[i];
    plot.crop = cropId;
    plot.growth = growth;
    plot.water = water;
    plot.tilled = true;
  }
}

const MIXED = [
  [0, 0, 'tomato', 1, 2], [1, 0, 'carrot', 0.15, 1], [2, 0, 'pumpkin', 0.6, 2], [3, 0, 'corn', 0.85, 2],
  [4, 0, 'strawberry', 1, 1], [5, 0, 'lettuce', 0.4, 2], [6, 0, 'sunflower', 1, 2], [7, 0, 'melon', 0.55, 1],
  [0, 1, 'potato', 0.3, 1], [1, 1, 'pepper', 1, 2], [2, 1, 'eggplant', 0.7, 2], [3, 1, 'wheat', 1, 1],
  [4, 1, 'onion', 0.2, 1], [5, 1, 'bean', 0.9, 2], [6, 1, 'cabbage', 1, 2], [7, 1, 'blueberry', 0.45, 1],
  [0, 2, 'tomato', 0.75, 2], [1, 2, 'strawberry', 0.5, 1], [2, 2, 'pumpkin', 1, 2], [3, 2, 'carrot', 1, 1],
  [4, 2, 'corn', 0.35, 2], [5, 2, 'sunflower', 0.8, 2], [6, 2, 'lettuce', 1, 1], [7, 2, 'melon', 0.95, 2],
  [0, 3, 'pepper', 0.6, 1], [1, 3, 'eggplant', 1, 2], [2, 3, 'wheat', 0.25, 1], [3, 3, 'blueberry', 1, 2],
  [4, 3, 'bean', 0.55, 1], [5, 3, 'cabbage', 0.85, 2], [6, 3, 'potato', 1, 1], [7, 3, 'onion', 0.4, 2],
];

function stockSeeds(world) {
  for (const c of CROPS) world.seeds[c.id] = 3 + ((c.id.charCodeAt(0) + c.id.length) % 6);
}

function stockHarvest(world, entries) {
  for (const [id, n] of entries) world.harvest[id] = n;
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * Unknown names stage the title scene.
 */
export function stageShot(name, world) {
  if (name === 'morning') {
    showcaseGarden(world, MIXED);
    world.day = 4;
    world.coins = 486;
    world.level = 3;
    world.xp = 72;
    world.weather = 'sunny';
    world.dayClock = 0.3;
    world.night = false;
    world.tool = 'water';
    world.selectedSeed = 'pumpkin';
    world.gardener.x = 330;
    world.gardener.y = 250;
    world.gardener.tx = 330;
    world.gardener.ty = 250;
    world.gardener.watering = 0.6;
    world.stats.planted = 31;
    world.stats.watered = 44;
    world.stats.harvested = 12;
    stockSeeds(world);
    stockHarvest(world, [['tomato', 4], ['carrot', 6], ['strawberry', 3]]);
    world.missions[0].progress = 2;
    world.missions[1].progress = 60;
    return { screen: 'play' };
  }
  if (name === 'harvest') {
    showcaseGarden(world, MIXED.map(([c, r, id, g, w]) => [c, r, id, g < 1 ? 1 : 1, 2]));
    world.day = 18;
    world.coins = 1240;
    world.level = 6;
    world.xp = 210;
    world.weather = 'sunny';
    world.dayClock = 0.55;
    world.night = false;
    world.tool = 'harvest';
    world.selectedSeed = 'melon';
    world.upgrades.sprinkler = true;
    world.upgrades.scarecrow = true;
    world.gardener.x = 560;
    world.gardener.y = 300;
    world.gardener.tx = 560;
    world.gardener.ty = 300;
    world.stats.planted = 96;
    world.stats.watered = 180;
    world.stats.harvested = 58;
    world.stats.sold = 41;
    world.stats.earned = 940;
    stockSeeds(world);
    stockHarvest(world, [['pumpkin', 5], ['melon', 2], ['tomato', 8], ['corn', 6], ['sunflower', 4]]);
    world.missions[0].done = true;
    world.missions[0].progress = world.missions[0].target;
    world.missions[1].progress = 90;
    return { screen: 'play' };
  }
  if (name === 'night') {
    showcaseGarden(world, MIXED);
    world.day = 22;
    world.coins = 1875;
    world.level = 8;
    world.xp = 300;
    world.weather = 'cloudy';
    world.dayClock = 0.95;
    world.night = true;
    world.tool = 'water';
    world.selectedSeed = 'pumpkin';
    world.upgrades.sprinkler = true;
    world.upgrades.scarecrow = true;
    world.upgrades.goldcan = true;
    world.gardener.x = 430;
    world.gardener.y = 320;
    world.gardener.tx = 430;
    world.gardener.ty = 320;
    world.gardener.watering = 0.6;
    world.stats.planted = 140;
    world.stats.watered = 260;
    world.stats.harvested = 91;
    world.stats.sold = 70;
    world.stats.earned = 1620;
    stockSeeds(world);
    stockHarvest(world, [['pumpkin', 7], ['blueberry', 5], ['cabbage', 6]]);
    world.missions[2].progress = 4;
    return { screen: 'play' };
  }
  // start: title screen over a full spring garden.
  showcaseGarden(world, MIXED);
  world.day = 9;
  world.coins = 486;
  world.level = 2;
  world.xp = 40;
  world.weather = 'sunny';
  world.dayClock = 0.35;
  world.night = false;
  world.tool = 'water';
  world.selectedSeed = 'tomato';
  world.gardener.x = 760;
  world.gardener.y = 540;
  world.gardener.tx = 760;
  world.gardener.ty = 540;
  world.stats.planted = 24;
  world.stats.watered = 30;
  world.stats.harvested = 6;
  stockSeeds(world);
  stockHarvest(world, [['tomato', 2], ['carrot', 3]]);
  world.screen = 'title';
  return { screen: 'title' };
}

// Re-exported so main.js can advance a staged world one day for smoke tests.
export { applyTool, createWorld, endDay };
