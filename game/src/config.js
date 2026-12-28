// Sunsprout Valley — every tuning number, crop, season and shop price in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the window,
// so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// A season lasts 7 days; a year is 4 seasons x 7 days = 28 days.
export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { name: 'SPRING', short: 'SPR', sky: '#aee3f5', skyTop: '#7cc8e8', grass: '#7ec850', soil: '#7a5230', leaf: '#5da83c', accent: '#ff8fb3', bonus: 'strawberry' },
  { name: 'SUMMER', short: 'SUM', sky: '#ffe9a8', skyTop: '#ffd34d', grass: '#5fae3e', soil: '#8a5a33', leaf: '#3f8f2e', accent: '#ffcf3d', bonus: 'tomato' },
  { name: 'AUTUMN', short: 'AUT', sky: '#ffd9a0', skyTop: '#f0a35e', grass: '#c98f3d', soil: '#6e4526', leaf: '#c96a1e', accent: '#ff7a2f', bonus: 'pumpkin' },
  { name: 'WINTER', short: 'WIN', sky: '#cdd9ee', skyTop: '#9db4dd', grass: '#dfe9f2', soil: '#5d4632', leaf: '#7d94a8', accent: '#8fd0ff', bonus: 'cabbage' },
];

export const WEATHERS = {
  sunny: { label: 'SUNNY', growth: 1.0 },
  rain: { label: 'RAIN', growth: 1.15 },
  cloudy: { label: 'CLOUDY', growth: 0.95 },
};

// 16 crops. growDays = days from seed to ready at base speed. sell = coins per unit.
// season = the season where it grows 25% faster and sells for 25% more.
export const CROPS = [
  { id: 'tomato', name: 'Tomato', seed: 6, sell: 14, growDays: 3, season: 1, fruit: '#e33f2e', fruit2: '#ff6b4a', leaf: '#2f8f3a', shape: 'round', size: 11 },
  { id: 'carrot', name: 'Carrot', seed: 4, sell: 9, growDays: 2, season: 0, fruit: '#ff7f1f', fruit2: '#ffb347', leaf: '#3fae4a', shape: 'cone', size: 10 },
  { id: 'pumpkin', name: 'Pumpkin', seed: 12, sell: 34, growDays: 5, season: 2, fruit: '#ff7a00', fruit2: '#ffa940', leaf: '#2e7d32', shape: 'round', size: 16 },
  { id: 'corn', name: 'Corn', seed: 8, sell: 18, growDays: 4, season: 1, fruit: '#ffd94d', fruit2: '#fff3a0', leaf: '#4caf50', shape: 'tall', size: 12 },
  { id: 'strawberry', name: 'Strawberry', seed: 7, sell: 16, growDays: 3, season: 0, fruit: '#e81e63', fruit2: '#ff5c8a', leaf: '#388e3c', shape: 'berry', size: 8 },
  { id: 'lettuce', name: 'Lettuce', seed: 3, sell: 7, growDays: 2, season: 0, fruit: '#8ed081', fruit2: '#b5e6a2', leaf: '#5aa844', shape: 'leafy', size: 12 },
  { id: 'potato', name: 'Potato', seed: 5, sell: 12, growDays: 3, season: 3, fruit: '#c89b62', fruit2: '#e0b57e', leaf: '#4a7d3a', shape: 'round', size: 9 },
  { id: 'pepper', name: 'Pepper', seed: 7, sell: 17, growDays: 3, season: 1, fruit: '#d32f2f', fruit2: '#ff5252', leaf: '#2e7d32', shape: 'cone', size: 9 },
  { id: 'eggplant', name: 'Eggplant', seed: 9, sell: 22, growDays: 4, season: 1, fruit: '#6a1b9a', fruit2: '#9c4dcc', leaf: '#33691e', shape: 'oval', size: 11 },
  { id: 'sunflower', name: 'Sunflower', seed: 6, sell: 15, growDays: 3, season: 1, fruit: '#ffca28', fruit2: '#ffee58', leaf: '#558b2f', shape: 'flower', size: 13 },
  { id: 'wheat', name: 'Wheat', seed: 3, sell: 8, growDays: 2, season: 2, fruit: '#e8c468', fruit2: '#f5d67b', leaf: '#c9a227', shape: 'tall', size: 10 },
  { id: 'melon', name: 'Melon', seed: 14, sell: 40, growDays: 6, season: 1, fruit: '#66bb6a', fruit2: '#a5d6a7', leaf: '#2e7d32', shape: 'round', size: 17 },
  { id: 'onion', name: 'Onion', seed: 4, sell: 10, growDays: 2, season: 2, fruit: '#f3e5f5', fruit2: '#ce93d8', leaf: '#7cb342', shape: 'round', size: 8 },
  { id: 'bean', name: 'Bean', seed: 5, sell: 13, growDays: 3, season: 0, fruit: '#7cb342', fruit2: '#aed581', leaf: '#33691e', shape: 'vine', size: 10 },
  { id: 'cabbage', name: 'Cabbage', seed: 5, sell: 12, growDays: 3, season: 3, fruit: '#aed581', fruit2: '#dcedc8', leaf: '#689f38', shape: 'leafy', size: 13 },
  { id: 'blueberry', name: 'Blueberry', seed: 10, sell: 26, growDays: 4, season: 2, fruit: '#3949ab', fruit2: '#7986cb', leaf: '#2e7d32', shape: 'berry', size: 7 },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

// Shop upgrades. One-time purchases that change how the garden behaves.
export const UPGRADES = [
  { id: 'sprinkler', name: 'Sprinkler', cost: 300, desc: 'Waters every plot each morning' },
  { id: 'scarecrow', name: 'Scarecrow', cost: 200, desc: 'No more aphid pests, ever' },
  { id: 'goldcan', name: 'Golden Can', cost: 400, desc: 'Watering can waters 3x3 plots' },
  { id: 'compost', name: 'Compost Bin', cost: 150, desc: '+1 free fertilizer every morning' },
];

export const TOOLS = [
  { id: 'hoe', name: 'Hoe', key: '1', desc: 'Till / clear' },
  { id: 'seed', name: 'Seeds', key: '2', desc: 'Plant seed' },
  { id: 'water', name: 'Water Can', key: '3', desc: 'Water a plot' },
  { id: 'harvest', name: 'Basket', key: '4', desc: 'Harvest ripe' },
  { id: 'fertilizer', name: 'Fertilizer', key: '5', desc: 'Boost 1 stage' },
];

// Garden grid: 8 columns x 4 rows = 32 plots.
export const GRID = { cols: 8, rows: 4, x: 28, y: 78, w: 98, h: 112, gapX: 8, gapY: 10 };

// Right panel geometry.
export const PANEL = { x: 884, y: 72, w: 372, h: 572 };

// Daily mission templates: [kind, target range, reward per unit-ish].
export const MISSION_KINDS = ['harvest', 'earn', 'water', 'plant', 'sell'];

export const PALETTE = {
  hud: '#20301c',
  hudPanel: '#2c4226',
  panel: '#f6ecd7',
  panelEdge: '#c9a86a',
  text: '#fff8e7',
  darkText: '#3a2a18',
  muted: '#b8c4a8',
  gold: '#ffd94d',
  soilDry: '#8a5a33',
  soilMoist: '#5d3a1e',
  title: '#fff3c4',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

export const BEST_KEY = 'sunsprout-valley.best';
export const START_COINS = 120;
