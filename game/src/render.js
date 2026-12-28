// Sunsprout Valley — everything the player sees: sky and weather, the 32 beds
// with crops at five growth stages, the gardener with the watering can, the
// season calendar, the seed shop, daily missions and the night scene.
// Reads world.js state only; it never changes the rules.

import { CROPS, CROP_BY_ID, DAYS_PER_SEASON, FIELD, FONT, GRID, PALETTE, PANEL, SEASONS, TOOLS, UPGRADES } from './config.js';
import { dayInSeason, finalScore, growthStage, harvestCount, isReady, missionLabel, plotRect, seasonIndex, seasonOf, sellPrice } from './world.js';
import { endDayRect, nightRect, seedRowRect, sellRect, toolButtonRect, upgradeRowRect } from './input.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, s, x, y, size, color, align, weight) {
  ctx.fillStyle = color;
  ctx.font = `${weight || 600} ${size}px ${FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function skyColors(world) {
  const s = seasonOf(world);
  if (world.night) return { top: '#0d1530', bottom: '#1d2b52', grass: '#2c4630' };
  return { top: s.skyTop, bottom: s.sky, grass: s.grass };
}

function drawSky(ctx, world, now) {
  const { top, bottom } = skyColors(world);
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, top);
  g.addColorStop(0.6, bottom);
  g.addColorStop(1, '#e8d9a8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Sun or moon riding across the sky with the day clock.
  const sx = 120 + world.dayClock * 1040;
  const sy = world.night ? 90 : 96 - Math.sin(world.dayClock * Math.PI) * 30;
  if (world.night) {
    ctx.fillStyle = '#f4f1de';
    circle(ctx, sx, sy, 30);
    ctx.fillStyle = '#d9d4b8';
    circle(ctx, sx - 10, sy - 6, 7);
    circle(ctx, sx + 8, sy + 10, 5);
    // Stars.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 60; i += 1) {
      const px = (i * 197.3) % 1280;
      const py = ((i * 89.7) % 300) + 20;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(now / 700 + i));
      ctx.globalAlpha = tw;
      ctx.fillRect(px, py, 2, 2);
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = '#fff3b0';
    circle(ctx, sx, sy, 34);
    ctx.fillStyle = '#ffe066';
    circle(ctx, sx, sy, 26);
  }
  // Clouds drift slowly.
  ctx.fillStyle = world.night ? 'rgba(120,130,170,0.5)' : 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i += 1) {
    const cx = ((i * 340 + now / 60) % 1500) - 120;
    const cy = 56 + i * 34;
    circle(ctx, cx, cy, 22);
    circle(ctx, cx + 24, cy + 4, 18);
    circle(ctx, cx + 48, cy, 20);
  }
  // Rain streaks.
  if (world.weather === 'rain' && !world.night) {
    ctx.strokeStyle = 'rgba(120,160,255,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 40; i += 1) {
      const rx = (i * 173 + now / 8) % 1280;
      const ry = (i * 97 + now / 3) % 720;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 22);
      ctx.stroke();
    }
  }
}

function drawFruit(ctx, crop, x, y, size, stage) {
  const s = size * (0.55 + stage * 0.15);
  ctx.fillStyle = crop.fruit;
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 1;
  if (crop.shape === 'cone') {
    ctx.beginPath();
    ctx.moveTo(x - s * 0.6, y - s * 0.4);
    ctx.lineTo(x + s * 0.6, y - s * 0.4);
    ctx.lineTo(x, y + s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (crop.shape === 'tall') {
    ctx.fillRect(x - s * 0.25, y - s, s * 0.5, s * 2);
    ctx.fillStyle = crop.fruit2;
    ctx.fillRect(x - s * 0.25, y - s * 0.4, s * 0.5, s * 0.5);
  } else if (crop.shape === 'berry') {
    for (const [dx, dy] of [[-0.5, 0], [0.5, -0.1], [0, 0.5], [-0.1, -0.5]]) {
      ctx.fillStyle = dx === 0 && dy === 0.5 ? crop.fruit2 : crop.fruit;
      circle(ctx, x + dx * s, y + dy * s, s * 0.42);
    }
  } else if (crop.shape === 'leafy') {
    ctx.fillStyle = crop.fruit;
    circle(ctx, x, y, s * 0.9);
    ctx.fillStyle = crop.fruit2;
    circle(ctx, x - s * 0.3, y - s * 0.3, s * 0.45);
    circle(ctx, x + s * 0.3, y + s * 0.2, s * 0.4);
  } else if (crop.shape === 'flower') {
    ctx.fillStyle = crop.fruit;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      circle(ctx, x + Math.cos(a) * s * 0.8, y + Math.sin(a) * s * 0.8, s * 0.42);
    }
    ctx.fillStyle = '#7a4a12';
    circle(ctx, x, y, s * 0.55);
  } else if (crop.shape === 'vine') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + s);
    ctx.quadraticCurveTo(x - s * 0.7, y, x + s * 0.2, y - s);
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    circle(ctx, x - s * 0.3, y - s * 0.2, s * 0.4);
    circle(ctx, x + s * 0.3, y + s * 0.3, s * 0.4);
  } else {
    // round / oval
    ctx.beginPath();
    ctx.ellipse(x, y, s, s * (crop.shape === 'oval' ? 1.25 : 0.95), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = crop.fruit2;
    circle(ctx, x - s * 0.3, y - s * 0.3, s * 0.28);
  }
}

function drawCrop(ctx, crop, stage, x, y, now, index) {
  const soilY = y + 34;
  if (stage === 0) {
    ctx.fillStyle = '#5d3a1e';
    circle(ctx, x - 12, soilY, 3);
    circle(ctx, x + 2, soilY + 4, 3);
    circle(ctx, x + 14, soilY - 2, 3);
    return;
  }
  const sway = Math.sin(now / 600 + index) * 2;
  const h = 14 + stage * 11;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3 + stage;
  ctx.beginPath();
  ctx.moveTo(x, soilY);
  ctx.quadraticCurveTo(x + sway, soilY - h * 0.6, x + sway * 1.5, soilY - h);
  ctx.stroke();
  // Leaves.
  ctx.fillStyle = crop.leaf;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(x + side * (8 + stage * 2) + sway * 0.5, soilY - h * 0.45, 9 + stage * 2, 4.5 + stage, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage === 1) return;
  // A second, smaller stem for a bushier look from stage 2 on.
  if (stage >= 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x, soilY);
    ctx.quadraticCurveTo(x - 10 - sway, soilY - h * 0.5, x - 14 - sway, soilY - h * 0.75);
    ctx.stroke();
  }
  if (stage >= 2) drawFruit(ctx, crop, x + sway, soilY - h - 6, crop.size, stage);
  if (stage >= 3) drawFruit(ctx, crop, x - 14 + sway, soilY - h * 0.55, crop.size * 0.8, stage);
  if (stage >= 4) {
    drawFruit(ctx, crop, x + 14 - sway, soilY - h * 0.5, crop.size * 0.85, stage);
    // Ripe sparkle.
    const tw = 0.5 + 0.5 * Math.sin(now / 250 + index * 2);
    ctx.fillStyle = `rgba(255,240,150,${0.5 + tw * 0.5})`;
    const sx = x + 18;
    const sy = soilY - h - 18;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 6);
    ctx.lineTo(sx + 2, sy - 2);
    ctx.lineTo(sx + 6, sy);
    ctx.lineTo(sx + 2, sy + 2);
    ctx.lineTo(sx, sy + 6);
    ctx.lineTo(sx - 2, sy + 2);
    ctx.lineTo(sx - 6, sy);
    ctx.lineTo(sx - 2, sy - 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPlot(ctx, world, index, now) {
  const plot = world.plots[index];
  const r = plotRect(index);
  const ready = isReady(plot);
  // Soil bed.
  ctx.fillStyle = ready ? '#6b4423' : plot.water === 2 ? '#4e2f16' : plot.water === 1 ? '#6b4423' : '#8a5a33';
  rr(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  for (let i = 1; i <= 3; i += 1) {
    ctx.fillRect(r.x + 8, r.y + (i * r.h) / 4 - 1, r.w - 16, 2);
  }
  if (ready) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 3;
    rr(ctx, r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3, 9);
    ctx.stroke();
  }
  if (world.hover === index) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2.5;
    rr(ctx, r.x + 1, r.y + 1, r.w - 2, r.h - 2, 9);
    ctx.stroke();
  }
  if (plot.crop) {
    const crop = CROP_BY_ID[plot.crop];
    const stage = growthStage(plot);
    drawCrop(ctx, crop, stage, r.x + r.w / 2, r.y + 8, now, index);
    // Growth bar under the bed.
    const bw = r.w - 20;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rr(ctx, r.x + 10, r.y + r.h - 14, bw, 7, 3);
    ctx.fill();
    ctx.fillStyle = ready ? '#ffd94d' : '#8ed081';
    rr(ctx, r.x + 10, r.y + r.h - 14, Math.max(6, bw * plot.growth), 7, 3);
    ctx.fill();
    // Crop name label; ripe crops get a gold READY tag at the top corner.
    text(ctx, crop.name, r.x + r.w / 2, r.y + r.h - 24, 11, ready ? '#ffe98a' : '#fff', 'center', 700);
    if (ready && !plot.pest) text(ctx, 'READY', r.x + r.w - 6, r.y + 12, 9, '#ffd94d', 'right', 800);
    if (plot.water === 2) {
      ctx.fillStyle = '#6db7ff';
      circle(ctx, r.x + 12, r.y + 12, 3);
      circle(ctx, r.x + 22, r.y + 9, 2.5);
      circle(ctx, r.x + 17, r.y + 18, 2);
    }
    if (plot.fertilized) {
      ctx.fillStyle = '#ffd94d';
      text(ctx, '+FERT', r.x + r.w - 8, r.y + 14, 9, '#ffd94d', 'right', 800);
    }
    if (plot.pest) {
      // Aphids on the leaves + a warning bubble.
      ctx.fillStyle = '#2b1a08';
      circle(ctx, r.x + r.w / 2 - 8, r.y + 26, 4);
      circle(ctx, r.x + r.w / 2 + 6, r.y + 20, 4);
      circle(ctx, r.x + r.w / 2 + 14, r.y + 30, 3.5);
      ctx.fillStyle = '#ff5c5c';
      circle(ctx, r.x + r.w - 14, r.y + 14, 11);
      text(ctx, '!', r.x + r.w - 14, r.y + 15, 14, '#fff', 'center', 800);
    }
  } else if (plot.tilled) {
    text(ctx, 'tilled', r.x + r.w / 2, r.y + r.h / 2, 11, 'rgba(255,255,255,0.55)', 'center', 600);
  }
}

function drawGardener(ctx, world, now) {
  const g = world.gardener;
  const bob = Math.abs(Math.sin(now / 300)) * 2;
  const x = g.x;
  const y = g.y - bob;
  const face = g.face;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, g.y + 16, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs + overalls.
  ctx.fillStyle = '#3f6fb5';
  ctx.fillRect(x - 9, y - 2, 8, 16);
  ctx.fillRect(x + 1, y - 2, 8, 16);
  ctx.fillStyle = '#2f8f3a';
  rr(ctx, x - 12, y - 26, 24, 26, 6);
  ctx.fill();
  // Arm + tool in hand.
  const armX = x + face * 12;
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + face * 6, y - 20);
  ctx.lineTo(armX + face * 8, y - 10);
  ctx.stroke();
  if (world.tool === 'water' || g.watering > 0) {
    // The watering can, held out in front.
    const cx = armX + face * 16;
    const cy = y - 12;
    ctx.fillStyle = '#4a90d9';
    rr(ctx, cx - 10, cy - 8, 20, 14, 4);
    ctx.fill();
    ctx.strokeStyle = '#2f6db0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx + face * 10, cy - 2);
    ctx.lineTo(cx + face * 22, cy + 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 10, cy - 4);
    ctx.arc(cx - 14, cy, 6, Math.PI * 0.5, Math.PI * 1.5, face < 0);
    ctx.stroke();
    if (g.watering > 0) {
      ctx.fillStyle = '#7cc4ff';
      for (let i = 0; i < 6; i += 1) {
        const dx = face * (24 + i * 4);
        const dy = 10 + i * 7 + Math.sin(now / 90 + i) * 2;
        circle(ctx, cx + dx, cy + dy, 2.5);
      }
    }
  } else if (world.tool === 'hoe') {
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(armX, y - 12);
    ctx.lineTo(armX + face * 14, y + 8);
    ctx.stroke();
  } else if (world.tool === 'harvest') {
    ctx.fillStyle = '#b5793a';
    rr(ctx, armX + face * 6 - 8, y - 6, 18, 12, 3);
    ctx.fill();
  } else if (world.tool === 'seed') {
    ctx.fillStyle = '#d9b380';
    rr(ctx, armX + face * 6 - 7, y - 8, 15, 11, 3);
    ctx.fill();
    ctx.fillStyle = '#5d3a1e';
    circle(ctx, armX + face * 6 - 2, y - 3, 2);
    circle(ctx, armX + face * 6 + 4, y - 1, 2);
  }
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  circle(ctx, x, y - 34, 11);
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.ellipse(x, y - 42, 17, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 9, y - 52, 18, 9);
  ctx.fillStyle = '#c9a227';
  ctx.fillRect(x - 9, y - 45, 18, 3);
}

function drawHud(ctx, world) {
  ctx.fillStyle = PALETTE.hud;
  ctx.fillRect(0, 0, FIELD.width, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 62, FIELD.width, 2);
  // Coins.
  ctx.fillStyle = '#ffd94d';
  circle(ctx, 44, 32, 12);
  text(ctx, 'c', 44, 33, 14, '#7a4a12', 'center', 800);
  text(ctx, `${world.coins.toLocaleString('en-US')}c`, 62, 32, 20, '#fff8e7', 'left', 800);
  // Level + XP bar.
  text(ctx, `LV ${world.level}`, 178, 24, 14, '#b8e986', 'left', 800);
  ctx.fillStyle = 'rgba(255,255,255,0.2)';
  rr(ctx, 178, 36, 90, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#8ed081';
  rr(ctx, 178, 36, Math.max(6, 90 * (world.xp / (world.level * 60))), 8, 4);
  ctx.fill();
  // Season calendar: 4 chips + day counter.
  const calX = 300;
  text(ctx, 'SEASON', calX, 14, 10, '#b8c4a8', 'left', 700);
  for (let i = 0; i < 4; i += 1) {
    const s = SEASONS[i];
    const x = calX + i * 66;
    const active = seasonIndex(world) === i;
    ctx.fillStyle = active ? s.accent : 'rgba(255,255,255,0.14)';
    rr(ctx, x, 22, 58, 30, 7);
    ctx.fill();
    text(ctx, s.short, x + 29, 33, 12, active ? '#20301c' : '#dfe8d0', 'center', 800);
    text(ctx, active ? `D${dayInSeason(world)}` : '', x + 29, 45, 10, '#20301c', 'center', 700);
  }
  text(ctx, `DAY ${world.day}/28`, calX + 272, 37, 15, '#fff8e7', 'left', 800);
  // Weather.
  const wx = 682;
  ctx.fillStyle = world.weather === 'rain' ? '#7cc4ff' : world.weather === 'cloudy' ? '#cfd8dc' : '#ffe066';
  circle(ctx, wx, 32, 11);
  text(ctx, world.weather.toUpperCase(), wx + 18, 32, 13, '#fff8e7', 'left', 700);
  // Basket.
  const bc = harvestCount(world);
  const bv = Object.entries(world.harvest).reduce((sum, [id, n]) => sum + sellPrice(world, CROP_BY_ID[id]) * n, 0);
  text(ctx, `BASKET ${bc}  (${bv}c)`, 800, 32, 14, '#ffe98a', 'left', 800);
  // Fertilizer stock.
  text(ctx, `FERT x${world.fertilizer}`, 950, 32, 13, '#d7ccc8', 'left', 700);
  // Night + End Day buttons.
  const nr = nightRect();
  ctx.fillStyle = world.night ? '#3d5a80' : 'rgba(255,255,255,0.16)';
  rr(ctx, nr.x, nr.y, nr.w, nr.h, 8);
  ctx.fill();
  text(ctx, world.night ? 'DAY (N)' : 'NIGHT (N)', nr.x + nr.w / 2, nr.y + 18, 12, '#fff', 'center', 700);
  const er = endDayRect();
  ctx.fillStyle = '#ffb703';
  rr(ctx, er.x, er.y, er.w, er.h, 8);
  ctx.fill();
  text(ctx, 'END DAY', er.x + er.w / 2, er.y + 18, 13, '#20301c', 'center', 800);
}

function drawPanel(ctx, world) {
  ctx.fillStyle = PALETTE.panel;
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 12);
  ctx.stroke();
  text(ctx, 'SEED SHOP — click a row to buy 1 seed', PANEL.x + 12, PANEL.y + 18, 12, PALETTE.darkText, 'left', 800);
  for (let i = 0; i < CROPS.length; i += 1) {
    const c = CROPS[i];
    const r = seedRowRect(i);
    const selected = world.selectedSeed === c.id;
    const owned = world.seeds[c.id] || 0;
    const inSeason = c.season === seasonIndex(world);
    if (selected) {
      ctx.fillStyle = '#ffe9a8';
      rr(ctx, r.x, r.y, r.w, r.h, 5);
      ctx.fill();
    }
    ctx.fillStyle = c.fruit;
    circle(ctx, r.x + 10, r.y + r.h / 2, 6);
    text(ctx, c.name + (inSeason ? ' *' : ''), r.x + 22, r.y + r.h / 2, 12, PALETTE.darkText, 'left', selected ? 800 : 600);
    text(ctx, `${c.growDays}d`, r.x + 150, r.y + r.h / 2, 11, '#7a6a55', 'left', 600);
    text(ctx, `sell ${sellPrice(world, c)}c`, r.x + 195, r.y + r.h / 2, 11, '#7a6a55', 'left', 600);
    text(ctx, `${c.seed}c`, r.x + 268, r.y + r.h / 2, 12, '#8a5a33', 'left', 800);
    text(ctx, `x${owned}`, r.x + r.w - 10, r.y + r.h / 2, 12, owned > 0 ? '#2f8f3a' : '#b0a090', 'right', 800);
  }
  text(ctx, '* in season: grows +25% faster, sells +25% more', PANEL.x + 12, PANEL.y + 356, 10, '#7a6a55', 'left', 600);
  text(ctx, 'UPGRADES', PANEL.x + 12, PANEL.y + 372, 12, PALETTE.darkText, 'left', 800);
  for (let i = 0; i < UPGRADES.length; i += 1) {
    const u = UPGRADES[i];
    const r = upgradeRowRect(i);
    const owned = !!world.upgrades[u.id];
    if (owned) {
      ctx.fillStyle = '#dff0d8';
      rr(ctx, r.x, r.y, r.w, r.h, 4);
      ctx.fill();
    }
    text(ctx, `${owned ? 'OWNED ' : ''}${u.name} — ${u.desc}`, r.x + 4, r.y + r.h / 2, 11, owned ? '#2f8f3a' : PALETTE.darkText, 'left', owned ? 800 : 600);
    text(ctx, owned ? '' : `${u.cost}c`, r.x + r.w - 6, r.y + r.h / 2, 11, '#8a5a33', 'right', 800);
  }
  // Basket contents.
  const items = Object.entries(world.harvest).filter(([, n]) => n > 0);
  const basketText = items.length === 0
    ? 'Basket empty — harvest ripe crops (gold border)'
    : items.map(([id, n]) => `${CROP_BY_ID[id].name} x${n}`).join('  ');
  text(ctx, basketText, PANEL.x + 12, PANEL.y + 470, 12, PALETTE.darkText, 'left', 600);
  const sr = sellRect();
  const canSell = harvestCount(world) > 0;
  ctx.fillStyle = canSell ? '#2f8f3a' : '#b0a090';
  rr(ctx, sr.x, sr.y, sr.w, sr.h, 8);
  ctx.fill();
  text(ctx, 'SELL ALL', sr.x + sr.w / 2, sr.y + 17, 13, '#fff', 'center', 800);
  text(ctx, '1-5 tools · Q/W cycle seed · Space end day · M mute', PANEL.x + 12, PANEL.y + 552, 10, '#7a6a55', 'left', 600);
}

function drawMissions(ctx, world) {
  const strip = { x: 28, y: 570, w: 840, h: 80 };
  text(ctx, 'DAILY MISSIONS', strip.x, strip.y - 4, 11, '#fff8e7', 'left', 800);
  const cw = (strip.w - 16) / 3;
  for (let i = 0; i < 3; i += 1) {
    const m = world.missions[i];
    const x = strip.x + i * (cw + 8);
    ctx.fillStyle = m.done ? '#2f8f3a' : 'rgba(20,30,16,0.55)';
    rr(ctx, x, strip.y + 10, cw, 62, 9);
    ctx.fill();
    ctx.strokeStyle = m.done ? '#8ed081' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    rr(ctx, x, strip.y + 10, cw, 62, 9);
    ctx.stroke();
    text(ctx, m.done ? `DONE +${m.reward}c` : missionLabel(m), x + 10, strip.y + 28, 12, m.done ? '#d7ffd7' : '#fff8e7', 'left', 700);
    const frac = Math.min(1, m.progress / m.target);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    rr(ctx, x + 10, strip.y + 48, cw - 20, 8, 4);
    ctx.fill();
    ctx.fillStyle = m.done ? '#ffd94d' : '#8ed081';
    rr(ctx, x + 10, strip.y + 48, Math.max(6, (cw - 20) * frac), 8, 4);
    ctx.fill();
    text(ctx, `${Math.min(m.progress, m.target)}/${m.target}`, x + cw - 10, strip.y + 28, 11, '#dfe8d0', 'right', 600);
  }
}

function drawToolbar(ctx, world) {
  for (let i = 0; i < TOOLS.length; i += 1) {
    const t = TOOLS[i];
    const r = toolButtonRect(i);
    const active = world.tool === t.id;
    ctx.fillStyle = active ? '#ffd94d' : 'rgba(20,30,16,0.6)';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = active ? '#fff3c4' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    text(ctx, `${t.key} ${t.name}`, r.x + r.w / 2, r.y + 18, 13, active ? '#20301c' : '#fff8e7', 'center', 800);
    text(ctx, t.desc, r.x + r.w / 2, r.y + 36, 9.5, active ? '#4a3a1a' : '#cfd8c0', 'center', 600);
  }
  // Selected seed chip + hint, right of the toolbar.
  const sel = CROP_BY_ID[world.selectedSeed];
  text(ctx, `Planting: ${sel.name}  (seeds x${world.seeds[world.selectedSeed] || 0})`, 640, 682, 13, '#fff8e7', 'left', 700);
  if (world.messageT > 0 && world.message) {
    ctx.fillStyle = 'rgba(20,30,16,0.75)';
    const mw = ctx.measureText(world.message).width + 28;
    rr(ctx, 640 - mw / 2, 620, mw, 30, 8);
    ctx.fill();
    text(ctx, world.message, 640, 635, 13, '#fff8e7', 'center', 700);
  }
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    circle(ctx, p.x, p.y, p.size);
  }
  ctx.globalAlpha = 1;
  for (const f of world.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.4);
    text(ctx, f.text, f.x, f.y, 15, f.color, 'center', 800);
  }
  ctx.globalAlpha = 1;
}

function drawNight(ctx, world, now) {
  if (!world.night) return;
  const g = world.gardener;
  const grad = ctx.createRadialGradient(g.x, g.y - 20, 30, g.x, g.y - 20, 460);
  grad.addColorStop(0, 'rgba(8,12,32,0.05)');
  grad.addColorStop(0.5, 'rgba(8,12,32,0.42)');
  grad.addColorStop(1, 'rgba(8,12,32,0.62)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 64, FIELD.width, 656);
  // Fireflies.
  for (const f of world.fireflies) {
    if (f.caught) continue;
    const glow = 0.55 + 0.45 * Math.sin(now / 240 + f.p * 3);
    ctx.fillStyle = `rgba(255,233,138,${glow})`;
    circle(ctx, f.x, f.y, 3.5);
    ctx.fillStyle = `rgba(255,233,138,${glow * 0.25})`;
    circle(ctx, f.x, f.y, 9);
  }
  // Pill behind the hint so it stays readable over the beds.
  ctx.font = `700 13px ${FONT}`;
  const hw = ctx.measureText('NIGHT — click a firefly for +5c').width + 24;
  ctx.fillStyle = 'rgba(10,16,36,0.55)';
  rr(ctx, 640 - hw / 2, 64, hw, 26, 8);
  ctx.fill();
  text(ctx, 'NIGHT — click a firefly for +5c', 640, 78, 13, '#ffe98a', 'center', 700);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(16,26,12,0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'SUNSPROUT VALLEY', 640, 170, 64, PALETTE.title, 'center', 900);
  text(ctx, '16 crops · 4 seasons · shop & upgrades · daily missions · pests · night fireflies', 640, 218, 17, '#e8f5d8', 'center', 600);
  const feats = [
    'Plant 16 crops on 32 beds — each ripens on its own schedule',
    'Water soil, chase the season bonus: in-season crops grow +25% faster',
    'Sell the harvest, buy seeds & upgrades: sprinkler, scarecrow, golden can',
    'Finish 3 daily missions, shoo aphids, catch fireflies after dark',
  ];
  feats.forEach((f, i) => {
    text(ctx, `•  ${f}`, 640, 268 + i * 30, 15, '#fff8e7', 'center', 600);
  });
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER OR CLICK TO START', 640, 430, 22, '#ffd94d', 'center', 800);
  ctx.globalAlpha = 1;
  if (world.best > 0) text(ctx, `BEST SCORE ${world.best}`, 640, 470, 15, '#dfe8d0', 'center', 700);
  text(ctx, 'Mouse + keys 1-5 · Q/W cycle seed · Space end day · N night', 640, 520, 13, '#b8c4a8', 'center', 600);
}

function drawOver(ctx, world) {
  ctx.fillStyle = 'rgba(16,26,12,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  text(ctx, 'HARVEST SEASON COMPLETE!', 640, 220, 44, PALETTE.title, 'center', 900);
  text(ctx, `Final score ${finalScore(world)}`, 640, 280, 26, '#ffd94d', 'center', 800);
  text(ctx, `28 days · ${world.stats.harvested} crops harvested · ${world.stats.sold} sold · ${world.stats.earned} coins earned · Level ${world.level}`, 640, 330, 16, '#fff8e7', 'center', 600);
  text(ctx, 'PRESS ENTER TO PLAY AGAIN', 640, 400, 20, '#ffd94d', 'center', 800);
}

/** Draw one frame. `now` is a millisecond clock; shot mode passes a fixed value. */
export function render(ctx, world, now) {
  drawSky(ctx, world, now);
  for (let i = 0; i < world.plots.length; i += 1) drawPlot(ctx, world, i, now);
  drawGardener(ctx, world, now);
  drawParticles(ctx, world);
  drawNight(ctx, world, now);
  drawHud(ctx, world);
  drawPanel(ctx, world);
  drawMissions(ctx, world);
  drawToolbar(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.screen === 'over') drawOver(ctx, world);
}
