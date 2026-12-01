// Every pixel of Four-Season Garden: the sky, the beds, the crops at each
// stage, the gardener with the watering can in hand, and the HUD — seed and
// harvest inventories, the season calendar, the coins. Nothing here changes
// the rules; it only paints the state world.js keeps.
import {
  BOTTOM_BAR, CAN_CAPACITY, COLS, CROPS, CROP_ORDER, DAYS_PER_SEASON,
  END_DAY_BUTTON, GARDEN_X, GARDEN_Y, GOAL_COINS, POND, PLOT_GAP, PLOT_H,
  PLOT_W, ROWS, SCARECROW, SHOP, TOP_BAR, VIEW, canRowRect,
  seedCardRect,
} from './config.js';
import { plotCentre, seasonOf as worldSeasonOf, salePrice as worldSalePrice } from './world.js';

const FONT = '"Noto Sans CJK SC", "Noto Sans", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function lerpColor(a, b, t) {
  const pa = [parseInt(a.slice(1, 3), 16), parseInt(a.slice(3, 5), 16), parseInt(a.slice(5, 7), 16)];
  const pb = [parseInt(b.slice(1, 3), 16), parseInt(b.slice(3, 5), 16), parseInt(b.slice(5, 7), 16)];
  const mix = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

/** One crop plant at growth `g` (0..1), centred at (x, y) on its plot. */
function drawCrop(ctx, cropId, g, x, y, now, mature) {
  const crop = CROPS[cropId];
  const bob = mature ? Math.sin(now * 2.4 + x) * 1.5 : 0;
  const cy = y + bob;
  ctx.save();
  if (g < 0.15) {
    // Sown seed: a little mound and two dots.
    ctx.fillStyle = '#6b4423';
    ellipse(ctx, x, y + 8, 13, 5);
    ctx.fillStyle = '#3d2b12';
    ellipse(ctx, x - 4, y + 5, 2.5, 2.5);
    ellipse(ctx, x + 4, y + 5, 2.5, 2.5);
  } else if (g < 0.45) {
    // Sprout: stem and two young leaves.
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.lineTo(x, y - 6);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(x - 7, y - 2, 7, 4, -0.6, 0, Math.PI * 2);
    ctx.ellipse(x + 7, y - 2, 7, 4, 0.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (g < 0.85) {
    // Growing: crop-specific leaves, still fruitless.
    drawLeaves(ctx, cropId, x, cy, 0.75);
  } else {
    // Near-mature and mature: full plant, fruits showing.
    drawLeaves(ctx, cropId, x, cy, 1);
    drawFruit(ctx, cropId, x, cy, mature);
  }
  ctx.restore();
}

function drawLeaves(ctx, cropId, x, y, scale) {
  const crop = CROPS[cropId];
  ctx.fillStyle = crop.leaf;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 3;
  if (cropId === 'lettuce') {
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * 11 * scale, y + 2 + Math.sin(a) * 6 * scale, 9 * scale, 5 * scale, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#a8d97a';
    ellipse(ctx, x, y - 2, 8 * scale, 6 * scale);
  } else if (cropId === 'pumpkin') {
    ctx.beginPath();
    ctx.ellipse(x - 12 * scale, y + 2, 12 * scale, 6 * scale, -0.4, 0, Math.PI * 2);
    ctx.ellipse(x + 12 * scale, y + 2, 12 * scale, 6 * scale, 0.4, 0, Math.PI * 2);
    ctx.ellipse(x, y - 4, 10 * scale, 6 * scale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    ellipse(ctx, x + 8 * scale, y - 8 * scale, 4, 4);
  } else if (cropId === 'tomato') {
    ctx.beginPath();
    ctx.moveTo(x, y + 10);
    ctx.quadraticCurveTo(x - 4, y - 8, x - 2, y - 16);
    ctx.moveTo(x, y + 10);
    ctx.quadraticCurveTo(x + 5, y - 6, x + 3, y - 14);
    ctx.stroke();
    ctx.fillStyle = crop.leaf;
    ctx.beginPath();
    ctx.ellipse(x - 9, y - 6, 8, 4, -0.7, 0, Math.PI * 2);
    ctx.ellipse(x + 9, y - 4, 8, 4, 0.7, 0, Math.PI * 2);
    ctx.ellipse(x, y - 12, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Radish: a fan of leaves over the root.
    ctx.beginPath();
    ctx.ellipse(x - 8, y - 6, 7, 4, -0.8, 0, Math.PI * 2);
    ctx.ellipse(x + 8, y - 6, 7, 4, 0.8, 0, Math.PI * 2);
    ctx.ellipse(x, y - 10, 7, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFruit(ctx, cropId, x, y, mature) {
  const crop = CROPS[cropId];
  ctx.fillStyle = crop.fruit;
  if (cropId === 'radish') {
    ellipse(ctx, x - 6, y + 8, 6.5, 7.5);
    ellipse(ctx, x + 6, y + 8, 6.5, 7.5);
    ellipse(ctx, x, y + 11, 7, 8);
    ctx.fillStyle = '#ffb3b3';
    ellipse(ctx, x - 6, y + 5, 2, 2);
    ellipse(ctx, x + 6, y + 5, 2, 2);
  } else if (cropId === 'lettuce') {
    ctx.fillStyle = '#8fce6e';
    ellipse(ctx, x, y - 2, 10, 8);
    ctx.fillStyle = '#c4e79a';
    ellipse(ctx, x, y - 4, 6, 5);
  } else if (cropId === 'tomato') {
    ellipse(ctx, x - 7, y - 2, 5, 5);
    ellipse(ctx, x + 7, y - 6, 5, 5);
    ellipse(ctx, x, y - 12, 5.5, 5.5);
    ctx.fillStyle = '#ff8a7a';
    ellipse(ctx, x - 8, y - 4, 1.8, 1.8);
    ellipse(ctx, x + 6, y - 8, 1.8, 1.8);
  } else {
    // Pumpkin: one big golden fruit, stripes and a stem.
    ctx.strokeStyle = '#d97b0e';
    ctx.lineWidth = 2;
    ellipse(ctx, x, y + 4, 15, 12);
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 6);
    ctx.quadraticCurveTo(x - 5, y + 12, x - 6, y + 14);
    ctx.moveTo(x + 6, y - 6);
    ctx.quadraticCurveTo(x + 5, y + 12, x + 6, y + 14);
    ctx.stroke();
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y - 7);
    ctx.quadraticCurveTo(x + 2, y - 12, x + 6, y - 13);
    ctx.stroke();
  }
  if (mature) {
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y + 2, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawPest(ctx, x, y, now) {
  const wiggle = Math.sin(now * 6 + x) * 2;
  ctx.fillStyle = '#3a2b20';
  ellipse(ctx, x + wiggle, y - 14, 6, 4.5);
  ctx.strokeStyle = '#3a2b20';
  ctx.lineWidth = 1.5;
  for (let i = -1; i <= 1; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + wiggle - 4, y - 14 + i * 3);
    ctx.lineTo(x + wiggle - 9, y - 17 + i * 3);
    ctx.moveTo(x + wiggle + 4, y - 14 + i * 3);
    ctx.lineTo(x + wiggle + 9, y - 17 + i * 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#d43d2a';
  ctx.font = `900 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('!', x + wiggle, y - 24);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function drawSky(state, now) {
    const s = worldSeasonOf(state);
    const t = state.timeOfDay;
    const grad = ctx.createLinearGradient(0, 0, 0, 420);
    const top = lerpColor(s.sky[0], '#f7b267', Math.max(0, (t - 0.72) * 2.4));
    const bottom = lerpColor(s.sky[1], '#ffd9a0', Math.max(0, (t - 0.72) * 2.4));
    grad.addColorStop(0, top);
    grad.addColorStop(1, bottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, 430);
    // Sun rides an arc across the day.
    const sunX = 120 + t * 1040;
    const sunY = 150 - Math.sin(t * Math.PI) * 90;
    ctx.fillStyle = '#ffd94d';
    ellipse(ctx, sunX, sunY, 30, 30);
    ctx.fillStyle = 'rgba(255, 217, 77, 0.25)';
    ellipse(ctx, sunX, sunY, 44, 44);
    // Clouds drift on the seeded wind.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const cloud of state.clouds) {
      ellipse(ctx, cloud.x, cloud.y, 34, 13);
      ellipse(ctx, cloud.x + 26, cloud.y + 4, 24, 10);
      ellipse(ctx, cloud.x - 26, cloud.y + 5, 22, 9);
    }
    // Winter snow, autumn leaves: same sky, different weather.
    if (s.id === 'winter') {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 42; i += 1) {
        const fx = (i * 97 + now * 12) % 1280;
        const fy = (i * 173 + now * 34) % 420;
        ctx.fillRect(fx, fy, 3, 3);
      }
    } else if (s.id === 'autumn') {
      ctx.fillStyle = 'rgba(230, 126, 34, 0.75)';
      for (let i = 0; i < 16; i += 1) {
        const fx = (i * 173 + now * 18) % 1280;
        const fy = (i * 89 + now * 26) % 400;
        ctx.save();
        ctx.translate(fx, fy);
        ctx.rotate(Math.sin(now + i) * 0.6);
        ctx.fillRect(-3, -2, 7, 4);
        ctx.restore();
      }
    } else if (s.id === 'spring') {
      ctx.fillStyle = 'rgba(246, 166, 193, 0.8)';
      for (let i = 0; i < 12; i += 1) {
        const fx = (i * 211 + now * 10) % 1280;
        const fy = (i * 67 + now * 16) % 380;
        ellipse(ctx, fx, fy, 3, 2.4);
      }
    }
    // Rolling hills and the fence behind the garden.
    ctx.fillStyle = lerpColor('#6da34f', '#8a7a5a', s.id === 'autumn' ? 0.5 : 0);
    ctx.beginPath();
    ctx.moveTo(0, 420);
    ctx.quadraticCurveTo(320, 360, 640, 410);
    ctx.quadraticCurveTo(960, 452, 1280, 400);
    ctx.lineTo(1280, 470);
    ctx.lineTo(0, 470);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#7a5230';
    for (let x = 30; x < 1280; x += 90) {
      ctx.fillRect(x, 396, 8, 34);
    }
    ctx.fillRect(0, 402, 1280, 5);
    ctx.fillRect(0, 420, 1280, 5);
  }

  function drawGarden(state, now) {
    // Grass under everything.
    const s = worldSeasonOf(state);
    ctx.fillStyle = s.ground;
    ctx.fillRect(0, 430, VIEW.width, 226);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i < 40; i += 1) {
      const gx = (i * 197) % 1280;
      const gy = 450 + ((i * 89) % 190);
      ellipse(ctx, gx, gy, 16, 4);
    }
    // The path the gardener walks.
    ctx.fillStyle = '#d9c49a';
    roundRect(ctx, 250, 440, 620, 56, 18);
    ctx.fill();
    ctx.fillStyle = '#c9b183';
    for (let x = 270; x < 850; x += 44) ellipse(ctx, x, 468, 12, 5);

    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < COLS; col += 1) {
        const index = row * COLS + col;
        const plot = state.plots[index];
        const px = GARDEN_X + col * (PLOT_W + PLOT_GAP);
        const py = GARDEN_Y + row * (PLOT_H + PLOT_GAP);
        // Wooden bed frame.
        ctx.fillStyle = '#8a5a2b';
        roundRect(ctx, px - 4, py - 4, PLOT_W + 8, PLOT_H + 8, 9);
        ctx.fill();
        // Soil: darker when wet, paler when the fertility is spent.
        const wet = plot.moisture;
        const soil = lerpColor('#a9803e', '#5d3d1e', wet);
        const pale = lerpColor(soil, '#c9a86a', (1 - plot.fertility) * 0.55);
        ctx.fillStyle = pale;
        roundRect(ctx, px, py, PLOT_W, PLOT_H, 7);
        ctx.fill();
        // Furrows.
        ctx.strokeStyle = 'rgba(0,0,0,0.14)';
        ctx.lineWidth = 2;
        for (let f = 1; f <= 3; f += 1) {
          ctx.beginPath();
          ctx.moveTo(px + 8, py + (PLOT_H / 4) * f);
          ctx.lineTo(px + PLOT_W - 8, py + (PLOT_H / 4) * f);
          ctx.stroke();
        }
        const cx = px + PLOT_W / 2;
        const cy = py + PLOT_H / 2 + 4;
        if (plot.withered) {
          ctx.strokeStyle = '#7a5a2a';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx - 8, cy + 10);
          ctx.quadraticCurveTo(cx - 12, cy - 6, cx - 4, cy - 10);
          ctx.moveTo(cx + 8, cy + 10);
          ctx.quadraticCurveTo(cx + 12, cy - 4, cx + 4, cy - 12);
          ctx.stroke();
          ctx.fillStyle = '#8a6d3b';
          ctx.font = `700 11px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText('枯了 · 点水壶清理', cx, py + PLOT_H - 6);
        } else if (plot.crop) {
          const mature = plot.growth >= 1;
          drawCrop(ctx, plot.crop, plot.growth, cx, cy, now, mature);
          if (plot.pest) drawPest(ctx, cx, cy, now);
          // Growth meter under the plant.
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          roundRect(ctx, px + 14, py + PLOT_H - 9, PLOT_W - 28, 5, 2.5);
          ctx.fill();
          ctx.fillStyle = mature ? '#ffd94d' : '#8fce6e';
          roundRect(ctx, px + 14, py + PLOT_H - 9, (PLOT_W - 28) * plot.growth, 5, 2.5);
          ctx.fill();
          if (mature) {
            ctx.fillStyle = '#fff8d6';
            ctx.font = `900 12px ${FONT}`;
            ctx.textAlign = 'center';
            ctx.fillText('可收获！', cx, py + 13);
          }
        } else {
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.font = `700 12px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText('空地', cx, cy + 4);
        }
        // Moisture drops when the plot is thirsty.
        if (plot.crop && plot.moisture < 0.35 && plot.growth < 1) {
          ctx.fillStyle = '#2b6cb0';
          ctx.font = `900 13px ${FONT}`;
          ctx.textAlign = 'right';
          ctx.fillText('💧', px + PLOT_W - 4, py + 16);
        }
      }
    }
  }

  function drawPond(state, now) {
    const shimmer = Math.sin(now * 1.6) * 3;
    ctx.fillStyle = '#7ec8e3';
    ellipse(ctx, POND.x + POND.w / 2, POND.y + POND.h / 2, POND.w / 2, POND.h / 2);
    ctx.fillStyle = '#a5dcf0';
    ellipse(ctx, POND.x + POND.w / 2 - 40 + shimmer, POND.y + POND.h / 2 - 14, 70, 14);
    ctx.fillStyle = '#5aa9cf';
    ellipse(ctx, POND.x + POND.w / 2 + 50, POND.y + POND.h / 2 + 18, 46, 10);
    ctx.strokeStyle = '#4a7d8c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(POND.x + POND.w / 2, POND.y + POND.h / 2, POND.w / 2, POND.h / 2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#1d4e5f';
    ctx.font = `700 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('池塘 · 点这里装满水壶', POND.x + POND.w / 2, POND.y + POND.h + 20);
    // A frog on the rim, because every garden pond has one.
    ctx.fillStyle = '#4c9a4c';
    ellipse(ctx, POND.x + 52, POND.y + 18, 11, 9);
    ctx.fillStyle = '#ffffff';
    ellipse(ctx, POND.x + 48, POND.y + 10, 3, 3);
    ellipse(ctx, POND.x + 57, POND.y + 10, 3, 3);
  }

  function drawScarecrow(state, now) {
    const sway = Math.sin(now * 1.2) * 0.04;
    ctx.save();
    ctx.translate(SCARECROW.x + 45, SCARECROW.y + 75);
    ctx.rotate(sway);
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(0, -60);
    ctx.lineTo(0, 70);
    ctx.moveTo(-42, -20);
    ctx.lineTo(42, -20);
    ctx.stroke();
    // Straw hat and head.
    ctx.fillStyle = '#e8c15a';
    ellipse(ctx, 0, -58, 26, 8);
    ellipse(ctx, 0, -66, 13, 10);
    ctx.fillStyle = '#f2d8a7';
    ellipse(ctx, 0, -46, 11, 11);
    ctx.fillStyle = '#333333';
    ellipse(ctx, -4, -48, 1.8, 1.8);
    ellipse(ctx, 4, -48, 1.8, 1.8);
    // Patchwork shirt.
    ctx.fillStyle = '#5b8dd9';
    ctx.fillRect(-34, -38, 68, 52);
    ctx.fillStyle = '#e05252';
    ctx.fillRect(-34, -38, 20, 18);
    ctx.fillRect(14, -6, 20, 20);
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(-30, 14, 60, 46);
    ctx.restore();
    ctx.fillStyle = '#1d4e5f';
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('稻草人阿土', SCARECROW.x + 45, SCARECROW.y + SCARECROW.h + 14);
  }

  function drawGardener(state, now) {
    const g = state.gardener;
    const walking = Math.hypot(g.tx - g.x, g.ty - g.y) > 2;
    const step = walking ? Math.sin(now * 12) * 4 : 0;
    ctx.save();
    ctx.translate(g.x, g.y);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ellipse(ctx, 0, 22, 20, 6);
    // Legs.
    ctx.strokeStyle = '#4a3728';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-6, 8);
    ctx.lineTo(-6 + step, 22);
    ctx.moveTo(6, 8);
    ctx.lineTo(6 - step, 22);
    ctx.stroke();
    // Body: green overalls.
    ctx.fillStyle = '#3f7d44';
    roundRect(ctx, -13, -12, 26, 22, 8);
    ctx.fill();
    ctx.fillStyle = '#f6e7c9';
    ctx.fillRect(-13, -12, 26, 7);
    // Head and straw hat.
    ctx.fillStyle = '#f2c89b';
    ellipse(ctx, 0, -20, 11, 10);
    ctx.fillStyle = '#e8c15a';
    ellipse(ctx, 0, -26, 17, 5);
    ellipse(ctx, 0, -29, 9, 6);
    ctx.fillStyle = '#c0392b';
    ctx.fillRect(-9, -30, 18, 3);
    // The watering can, always in hand: blue, spout forward.
    const dir = g.face;
    const tilt = g.watering > 0 ? -0.5 : -0.12;
    ctx.save();
    ctx.translate(dir * 14, -4);
    ctx.rotate(dir * tilt);
    ctx.fillStyle = '#3d85c6';
    roundRect(ctx, -9, -8, 18, 14, 4);
    ctx.fill();
    ctx.fillStyle = '#2b6cb0';
    ctx.fillRect(dir > 0 ? 8 : -16, -4, 9, 4);
    ctx.fillStyle = '#6ec1e8';
    ctx.fillRect(-3, -12, 6, 5);
    ctx.restore();
    // Watering droplets while the can is tipped.
    if (g.watering > 0) {
      ctx.fillStyle = 'rgba(110,193,232,0.9)';
      for (let i = 0; i < 5; i += 1) {
        const dx = dir * (24 + i * 7);
        const dy = 4 + ((now * 90 + i * 17) % 26);
        ellipse(ctx, dx, dy, 2.4, 3.4);
      }
    }
    ctx.restore();
  }

  function drawTopBar(state, ui) {
    ctx.fillStyle = 'rgba(30, 46, 32, 0.88)';
    roundRect(ctx, TOP_BAR.x + 6, TOP_BAR.y + 6, TOP_BAR.w - 12, TOP_BAR.h - 6, 12);
    ctx.fill();
    ctx.fillStyle = '#fdf6d8';
    ctx.font = `900 24px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('🌻 四季菜园', 22, 40);
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = '#cfe8b8';
    ctx.fillText('Four-Season Garden', 22, 56);
    // Coins and goal.
    ctx.fillStyle = '#ffd94d';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText(`🪙 ${state.coins}`, 250, 36);
    ctx.fillStyle = '#fdf6d8';
    ctx.font = `700 13px ${FONT}`;
    ctx.fillText(`目标 ${GOAL_COINS} · 已赚 ${state.earned}`, 250, 54);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(ctx, 380, 46, 130, 8, 4);
    ctx.fill();
    ctx.fillStyle = '#ffd94d';
    roundRect(ctx, 380, 46, Math.min(130, (130 * state.earned) / GOAL_COINS), 8, 4);
    ctx.fill();
    // The season calendar: season, year, and the 8 days of the season.
    const s = worldSeasonOf(state);
    const calX = 560;
    ctx.fillStyle = '#fdf6d8';
    ctx.font = `900 20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${s.icon} ${s.name}天 · 第 ${state.year} 年`, calX, 30);
    ctx.font = `700 13px ${FONT}`;
    ctx.fillStyle = '#cfe8b8';
    ctx.fillText(`${s.english} · Day ${state.dayInSeason}/${DAYS_PER_SEASON}`, calX, 50);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dx = calX + 210 + d * 26;
      ctx.fillStyle = d < state.dayInSeason - 1 ? '#8fce6e' : d === state.dayInSeason - 1 ? '#ffd94d' : 'rgba(255,255,255,0.3)';
      ellipse(ctx, dx, 24, 9, 9);
      if (d === state.dayInSeason - 1) {
        ctx.strokeStyle = '#fff8d6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx, 24, 12, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    // Day clock: a small sun arc.
    const t = state.timeOfDay;
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(calX + 210 + 8 * 26 + 34, 26, 16, Math.PI, 0);
    ctx.stroke();
    const ang = Math.PI + t * Math.PI;
    ctx.fillStyle = '#ffd94d';
    ellipse(ctx, calX + 210 + 8 * 26 + 34 + Math.cos(ang) * 16, 26 + Math.sin(ang) * 16, 5, 5);
    // Sound + End Day.
    ctx.fillStyle = ui.muted ? '#888888' : '#fdf6d8';
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(ui.muted ? '🔇' : '🔊', 1085, 36);
    ctx.fillStyle = '#e8a33d';
    roundRect(ctx, END_DAY_BUTTON.x, END_DAY_BUTTON.y, END_DAY_BUTTON.w, END_DAY_BUTTON.h, 10);
    ctx.fill();
    ctx.fillStyle = '#3a2405';
    ctx.font = `900 16px ${FONT}`;
    ctx.fillText('🌙 结束今天 (E)', END_DAY_BUTTON.x + END_DAY_BUTTON.w / 2, END_DAY_BUTTON.y + 26);
  }

  function drawShop(state, ui) {
    ctx.fillStyle = 'rgba(30, 46, 32, 0.88)';
    roundRect(ctx, SHOP.x, SHOP.y, SHOP.w, SHOP.h, 14);
    ctx.fill();
    ctx.fillStyle = '#fdf6d8';
    ctx.font = `900 17px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('🌱 种子商店', SHOP.x + 14, SHOP.y + 26);
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = '#cfe8b8';
    ctx.fillText('点卡片选种 · 再点购买', SHOP.x + 14, SHOP.y + 42 - 6);
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      const cropId = CROP_ORDER[i];
      const crop = CROPS[cropId];
      const r = seedCardRect(i);
      const selected = ui.selected === cropId;
      const afford = state.coins >= crop.cost;
      ctx.fillStyle = selected ? '#fdf6d8' : 'rgba(255,255,255,0.1)';
      roundRect(ctx, r.x, r.y, r.w, r.h, 10);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = '#ffd94d';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x, r.y, r.w, r.h, 10);
        ctx.stroke();
      }
      drawCrop(ctx, cropId, 1, r.x + 34, r.y + 42, 0, false);
      const inSeason = crop.seasons.includes(worldSeasonOf(state).id);
      ctx.fillStyle = selected ? '#1e2e20' : '#fdf6d8';
      ctx.font = `900 16px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${crop.name} ${crop.latin}`, r.x + 62, r.y + 26);
      ctx.font = `700 12px ${FONT}`;
      ctx.fillStyle = selected ? '#4a6b3a' : '#cfe8b8';
      ctx.fillText(crop.blurb, r.x + 62, r.y + 44);
      ctx.fillStyle = afford ? (selected ? '#b8860b' : '#ffd94d') : '#e05252';
      ctx.font = `900 13px ${FONT}`;
      ctx.fillText(`买 ${crop.cost}🪙 · 卖 ${worldSalePrice(state, cropId)}🪙 · ${crop.days}天`, r.x + 62, r.y + 64);
      ctx.fillStyle = selected ? '#1e2e20' : '#fdf6d8';
      ctx.font = `900 20px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`${inSeason ? '★ ' : ''}×${state.seeds[cropId]}`, r.x + r.w - 12, r.y + 32);
      ctx.font = `700 11px ${FONT}`;
      ctx.fillStyle = selected ? '#4a6b3a' : '#cfe8b8';
      ctx.fillText(`[${i + 1}]`, r.x + r.w - 12, r.y + 52);
    }
    // The watering can row.
    const canR = canRowRect();
    const canSelected = ui.selected === 'can';
    ctx.fillStyle = canSelected ? '#fdf6d8' : 'rgba(255,255,255,0.1)';
    roundRect(ctx, canR.x, canR.y, canR.w, canR.h, 10);
    ctx.fill();
    if (canSelected) {
      ctx.strokeStyle = '#6ec1e8';
      ctx.lineWidth = 3;
      roundRect(ctx, canR.x, canR.y, canR.w, canR.h, 10);
      ctx.stroke();
    }
    ctx.fillStyle = '#3d85c6';
    roundRect(ctx, canR.x + 12, canR.y + 12, 26, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#6ec1e8';
    ctx.fillRect(canR.x + 38, canR.y + 16, 12, 5);
    ctx.fillStyle = canSelected ? '#1e2e20' : '#fdf6d8';
    ctx.font = `900 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('水壶 [5/C]', canR.x + 58, canR.y + 28);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    roundRect(ctx, canR.x + 130, canR.y + 15, 66, 12, 6);
    ctx.fill();
    ctx.fillStyle = '#6ec1e8';
    roundRect(ctx, canR.x + 130, canR.y + 15, (66 * state.can) / CAN_CAPACITY, 12, 6);
    ctx.fill();
    ctx.fillStyle = canSelected ? '#1e2e20' : '#fdf6d8';
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${state.can}/${CAN_CAPACITY}`, canR.x + canR.w - 10, canR.y + 28);
  }

  function drawBottomBar(state) {
    ctx.fillStyle = 'rgba(30, 46, 32, 0.88)';
    roundRect(ctx, BOTTOM_BAR.x + 6, BOTTOM_BAR.y + 4, BOTTOM_BAR.w - 12, BOTTOM_BAR.h - 8, 12);
    ctx.fill();
    // Harvest inventory.
    ctx.fillStyle = '#fdf6d8';
    ctx.font = `900 15px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('🧺 收获篮', 22, BOTTOM_BAR.y + 28);
    let hx = 130;
    for (const cropId of CROP_ORDER) {
      const crop = CROPS[cropId];
      drawCrop(ctx, cropId, 1, hx + 12, BOTTOM_BAR.y + 34, 0, false);
      ctx.fillStyle = '#fdf6d8';
      ctx.font = `900 14px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.fillText(`${crop.name} ×${state.harvested[cropId]}`, hx + 28, BOTTOM_BAR.y + 30);
      ctx.font = `700 11px ${FONT}`;
      ctx.fillStyle = '#cfe8b8';
      ctx.fillText(`卖 ${worldSalePrice(state, cropId)}🪙`, hx + 28, BOTTOM_BAR.y + 48);
      hx += 128;
    }
    // The two hint lines stay put; the message floats as a pill above them.
    ctx.fillStyle = '#cfe8b8';
    ctx.font = `700 12px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText('WASD/方向键走路 · 点地块种/浇/收 · Space 操作脚下 · P 暂停', 1258, BOTTOM_BAR.y + 30);
    ctx.fillText('蚜虫来了要点掉！枯苗用水壶清理 · 池塘装水', 1258, BOTTOM_BAR.y + 50);
  }

  function drawMessage(state) {
    if (state.messageT <= 0 || !state.message) return;
    ctx.font = `700 15px ${FONT}`;
    const w = ctx.measureText(state.message).width + 36;
    const x = (VIEW.width - w) / 2;
    const y = BOTTOM_BAR.y - 42;
    ctx.fillStyle = 'rgba(30, 46, 32, 0.92)';
    roundRect(ctx, x, y, w, 32, 16);
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 1.5;
    roundRect(ctx, x, y, w, 32, 16);
    ctx.stroke();
    ctx.fillStyle = '#fff8d6';
    ctx.textAlign = 'center';
    ctx.fillText(state.message, VIEW.width / 2, y + 21);
  }

  function drawTitle(state, ui) {
    ctx.fillStyle = 'rgba(20, 32, 22, 0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fdf6d8';
    ctx.font = `900 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('🌻 四季菜园', 640, 250);
    ctx.font = `700 22px ${FONT}`;
    ctx.fillStyle = '#cfe8b8';
    ctx.fillText('Four-Season Garden — 种下种子，浇水，等它长大，再卖个好价钱', 640, 292);
    ctx.fillStyle = '#ffd94d';
    ctx.font = `900 20px ${FONT}`;
    ctx.fillText('一年 32 天 · 赚满 300 金币就是丰收年', 640, 330);
    ctx.fillStyle = '#fdf6d8';
    ctx.font = `700 17px ${FONT}`;
    ctx.fillText('WASD / 方向键走路 · 鼠标点地块种菜浇水收获 · 1-4 选种子 · 5/C 拿水壶 · E 结束今天', 640, 392);
    ctx.fillText('萝卜 2 天 · 生菜 3 天 · 番茄 4 天 · 南瓜 6 天 —— 当季的菜卖价 +50%', 640, 420);
    if (ui.best > 0) {
      ctx.fillStyle = '#ffd94d';
      ctx.font = `900 18px ${FONT}`;
      ctx.fillText(`最好成绩：已赚 ${ui.best} 金币`, 640, 458);
    }
    const blink = Math.sin(ui.now * 3) > -0.2;
    if (blink) {
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 24px ${FONT}`;
      ctx.fillText('按 空格 或 点击 开始', 640, 516);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 32, 22, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#fdf6d8';
    ctx.font = `900 44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('⏸ 歇一会儿', 640, 330);
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('按 P 或点一下继续侍弄菜园', 640, 372);
  }

  function drawYearEnd(state, ui) {
    ctx.fillStyle = 'rgba(20, 32, 22, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffd94d';
    ctx.font = `900 52px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.won ? '🎉 丰收年！' : '🌾 一年过去了', 640, 260);
    ctx.fillStyle = '#fdf6d8';
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(`这一年你赚了 ${state.earned} 金币（目标 ${GOAL_COINS}），收获 ${state.stats.harvested} 棵菜`, 640, 312);
    ctx.fillText(`种下 ${state.stats.planted} 棵 · 浇水 ${state.stats.watered} 次 · 赶跑蚜虫 ${state.stats.pestsShooed} 次`, 640, 346);
    if (ui.best > 0) {
      ctx.fillStyle = '#cfe8b8';
      ctx.font = `700 18px ${FONT}`;
      ctx.fillText(`最好成绩：${ui.best} 金币`, 640, 384);
    }
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 22px ${FONT}`;
    ctx.fillText('按 R 再种一年', 640, 440);
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.max);
      ctx.fillStyle = p.color;
      ellipse(ctx, p.x, p.y, p.size, p.size);
    }
    ctx.globalAlpha = 1;
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.fillStyle = f.color;
      ctx.font = `900 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  return {
    draw(state, ui) {
      const now = ui.now || 0;
      drawSky(state, now);
      drawGarden(state, now);
      drawPond(state, now);
      drawScarecrow(state, now);
      // Wildflowers by the fence.
      for (const f of state.flowers) {
        ctx.fillStyle = f.color;
        ellipse(ctx, f.x, f.y, 4, 4);
        ctx.fillStyle = '#3f7d44';
        ctx.fillRect(f.x - 1, f.y + 3, 2, 7);
      }
      drawGardener(state, now);
      drawParticles(state);
      drawTopBar(state, ui);
      drawShop(state, ui);
      drawBottomBar(state);
      drawMessage(state);
      if (ui.screen === 'title') drawTitle(state, ui);
      else if (ui.screen === 'paused') drawPaused();
      else if (ui.screen === 'yearend') drawYearEnd(state, ui);
    },
  };
}
