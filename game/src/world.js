// The garden's rules: plots, crops, water, soil, pests, days and seasons,
// and the coins they turn into. No drawing here, no input here — just state
// and the steps that change it, so the screenshot stager can drive the same
// rules the player plays.
import {
  CAN_CAPACITY, COLS, CROPS, CROP_ORDER, DAY_SECONDS, DAYS_PER_SEASON,
  GARDEN_X, GARDEN_Y, GOAL_COINS, MAX_PESTS, PEST_CHANCE_PER_DAY,
  PLOT_GAP, PLOT_H, PLOT_W, ROWS, SEASONS, SEASONS_PER_YEAR,
  START_COINS, START_SEEDS, STEP,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_YEAREND = 'yearend';

export const EVENT_NONE = 0;
export const EVENT_YEAR_END = 1;

/** Canvas centre of plot `index`, for the gardener, the renderer and shots. */
export function plotCentre(index) {
  const col = index % COLS;
  const row = Math.floor(index / COLS);
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP) + PLOT_W / 2,
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP) + PLOT_H / 2,
  };
}

export function plotAt(x, y) {
  const col = Math.floor((x - GARDEN_X) / (PLOT_W + PLOT_GAP));
  const row = Math.floor((y - GARDEN_Y) / (PLOT_H + PLOT_GAP));
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return -1;
  const px = GARDEN_X + col * (PLOT_W + PLOT_GAP);
  const py = GARDEN_Y + row * (PLOT_H + PLOT_GAP);
  if (x < px || x > px + PLOT_W || y < py || y > py + PLOT_H) return -1;
  return row * COLS + col;
}

export function seasonOf(state) {
  return SEASONS[state.seasonIndex];
}

export function seasonFactor(state, cropId) {
  const season = seasonOf(state);
  return season.growth * (CROPS[cropId].seasons.includes(season.id) ? 1 : 0.85);
}

/** Sale price of one crop now: +50% when the season loves it. */
export function salePrice(state, cropId) {
  const crop = CROPS[cropId];
  const bonus = crop.seasons.includes(seasonOf(state).id);
  return bonus ? Math.round(crop.sell * 1.5) : crop.sell;
}

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i += 1) {
    plots.push({
      crop: null, growth: 0, moisture: 0.25, fertility: 1, pest: false,
      pestDays: 0, withered: false, plantedDay: 0,
    });
  }
  return {
    random,
    screen: SCREEN_TITLE,
    day: 1,
    seasonIndex: 0,
    dayInSeason: 1,
    year: 1,
    timeOfDay: 0.12,
    coins: START_COINS,
    earned: 0,
    seeds: { ...START_SEEDS },
    harvested: { radish: 0, lettuce: 0, tomato: 0, pumpkin: 0 },
    can: CAN_CAPACITY,
    plots,
    gardener: { x: 560, y: 560, tx: 560, ty: 560, face: 1, watering: 0, planting: 0, harvesting: 0 },
    particles: [],
    floats: [],
    message: '',
    messageT: 0,
    best: 0,
    stats: { planted: 0, watered: 0, harvested: 0, pestsShooed: 0 },
    clouds: Array.from({ length: 5 }, (_, i) => ({
      x: random.range(0, 1280), y: 78 + i * 14, speed: random.range(4, 10),
    })),
    flowers: Array.from({ length: 26 }, () => ({
      x: random.range(880, 1260), y: random.range(360, 640),
      color: random.pick(['#f6a6c1', '#ffd166', '#ffffff', '#c084fc']),
    })),
    won: false,
  };
}

export function resetWorld(state) {
  const fresh = createWorld(state.random);
  fresh.best = state.best;
  Object.keys(fresh).forEach((key) => { state[key] = fresh[key]; });
  state.screen = SCREEN_PLAY;
}

function say(state, text) {
  state.message = text;
  state.messageT = 4;
}

function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x, y,
      vx: state.random.range(-46, 46), vy: state.random.range(-90, -20),
      life: state.random.range(0.4, 0.9), max: 0.9, color,
      size: state.random.range(2, 4.5),
    });
  }
}

function floatText(state, x, y, text, color) {
  state.floats.push({ x, y, text, color, life: 1.4, max: 1.4 });
}

/** Plant the selected seed on an empty plot. Returns 'ok' or a reason code. */
export function plantSeed(state, index, cropId) {
  const plot = state.plots[index];
  if (!plot || plot.crop) return 'occupied';
  if (plot.withered) return 'withered';
  if (!state.seeds[cropId] || state.seeds[cropId] <= 0) return 'no-seed';
  state.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.growth = 0;
  plot.moisture = Math.max(plot.moisture, 0.4);
  plot.pest = false;
  plot.pestDays = 0;
  plot.plantedDay = state.day;
  state.stats.planted += 1;
  const c = plotCentre(index);
  state.gardener.planting = 0.35;
  burst(state, c.x, c.y - 6, '#8a5a2b', 8);
  say(state, `${CROPS[cropId].name}种下去了，记得浇水！`);
  return 'ok';
}

/** Water one plot from the can. Returns 'ok' or a reason code. */
export function waterPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return 'none';
  if (state.can <= 0) return 'empty-can';
  if (!plot.crop && !plot.withered) return 'bare';
  state.can -= 1;
  plot.moisture = 1;
  if (plot.withered) {
    plot.withered = false;
    plot.crop = null;
    plot.growth = 0;
    say(state, '枯苗清掉了，这块地又能种了。');
  }
  state.stats.watered += 1;
  state.gardener.watering = 0.5;
  const c = plotCentre(index);
  burst(state, c.x, c.y - 10, '#6ec1e8', 12);
  return 'ok';
}

/** Harvest a mature crop: coins at once, tally in the harvest basket. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.crop || plot.growth < 1) return 'not-ready';
  const cropId = plot.crop;
  const price = salePrice(state, cropId);
  state.coins += price;
  state.earned += price;
  state.harvested[cropId] += 1;
  state.stats.harvested += 1;
  plot.crop = null;
  plot.growth = 0;
  plot.moisture = Math.max(0.1, plot.moisture - 0.2);
  plot.fertility = Math.max(0.35, plot.fertility - 0.15);
  state.gardener.harvesting = 0.35;
  const c = plotCentre(index);
  burst(state, c.x, c.y - 14, CROPS[cropId].fruit, 12);
  floatText(state, c.x, c.y - 34, `+${price} 🪙`, '#b8860b');
  say(state, `收获${CROPS[cropId].name}！卖了 ${price} 金币${CROPS[cropId].seasons.includes(seasonOf(state).id) ? '（当季 +50%）' : ''}。`);
  return 'ok';
}

/** Shoo the aphids off one plot before they eat the crop. */
export function shooPest(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.pest) return 'none';
  plot.pest = false;
  plot.pestDays = 0;
  state.stats.pestsShooed += 1;
  const c = plotCentre(index);
  burst(state, c.x, c.y - 16, '#666666', 8);
  say(state, '蚜虫赶跑了，菜保住了！');
  return 'ok';
}

/** Buy one seed of a crop from the shop. Returns 'ok' or a reason code. */
export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.cost) return 'poor';
  state.coins -= crop.cost;
  state.seeds[cropId] += 1;
  say(state, `买了 1 颗${crop.name}种子（${crop.cost} 金币）。`);
  return 'ok';
}

/** Refill the can at the pond. */
export function refillCan(state) {
  if (state.can >= CAN_CAPACITY) return 'full';
  state.can = CAN_CAPACITY;
  burst(state, 1070, 220, '#6ec1e8', 14);
  say(state, '水壶在池塘边装满了。');
  return 'ok';
}

/** Clear a withered crop so the plot can be planted again. */
export function clearWithered(state, index) {
  const plot = state.plots[index];
  if (!plot || !plot.withered) return 'none';
  plot.withered = false;
  plot.crop = null;
  plot.growth = 0;
  return 'ok';
}

function spawnPests(state) {
  let pests = state.plots.filter((p) => p.pest).length;
  for (const plot of state.plots) {
    if (pests >= MAX_PESTS) break;
    if (plot.crop && plot.growth > 0.15 && plot.growth < 1 && !plot.pest
      && state.random.next() < PEST_CHANCE_PER_DAY) {
      plot.pest = true;
      plot.pestDays = 0;
      pests += 1;
    }
  }
}

function agePests(state) {
  for (const plot of state.plots) {
    if (!plot.pest) continue;
    plot.pestDays += 1;
    if (plot.pestDays >= 1) {
      plot.pest = false;
      plot.pestDays = 0;
      plot.growth = Math.max(0, plot.growth - 0.35);
      if (plot.growth <= 0.05) {
        plot.withered = true;
        plot.crop = null;
        plot.growth = 0;
      }
    }
  }
}

/** Sleep: close the day, roll pests, move the calendar. Returns EVENT flags. */
export function endDay(state) {
  agePests(state);
  for (const plot of state.plots) {
    plot.moisture *= 0.55;
    if (!plot.crop && plot.fertility < 1) plot.fertility = Math.min(1, plot.fertility + 0.08);
  }
  state.day += 1;
  state.dayInSeason += 1;
  state.timeOfDay = 0.12;
  if (state.dayInSeason > DAYS_PER_SEASON) {
    state.dayInSeason = 1;
    state.seasonIndex += 1;
    if (state.seasonIndex >= SEASONS_PER_YEAR) {
      state.seasonIndex = 0;
      state.year += 1;
      state.won = state.earned >= GOAL_COINS;
      state.screen = SCREEN_YEAREND;
      if (state.earned > state.best) state.best = state.earned;
      return EVENT_YEAR_END;
    }
    say(state, `${seasonOf(state).name}天来了：${CROP_ORDER.filter((c) => CROPS[c].seasons.includes(seasonOf(state).id)).map((c) => CROPS[c].name).join('、')}正当季，卖价 +50%。`);
  } else {
    say(state, `第 ${state.day} 天，${seasonOf(state).name}天第 ${state.dayInSeason} 天。`);
  }
  spawnPests(state);
  return EVENT_NONE;
}

/** One fixed step of the living garden: time, growth, moisture, the gardener. */
export function stepWorld(state, dt) {
  state.timeOfDay += dt / DAY_SECONDS;
  if (state.timeOfDay >= 1) {
    state.timeOfDay = 0;
    endDay(state);
  }
  if (state.messageT > 0) state.messageT -= dt;

  const season = seasonOf(state);
  for (const plot of state.plots) {
    if (plot.crop && plot.growth < 1 && !plot.withered) {
      if (plot.moisture > 0.05) {
        const rate = (1 / CROPS[plot.crop].days) / DAY_SECONDS
          * season.growth * (0.6 + 0.4 * plot.fertility);
        plot.growth = Math.min(1, plot.growth + rate * dt);
      }
      plot.moisture = Math.max(0, plot.moisture - dt / 45);
    }
  }

  const g = state.gardener;
  const dx = g.tx - g.x;
  const dy = g.ty - g.y;
  const dist = Math.hypot(dx, dy);
  if (dist > 2) {
    const speed = 260 * dt;
    const move = Math.min(dist, speed);
    g.x += (dx / dist) * move;
    g.y += (dy / dist) * move;
    if (Math.abs(dx) > 4) g.face = dx > 0 ? 1 : -1;
  }
  if (g.watering > 0) g.watering -= dt;
  if (g.planting > 0) g.planting -= dt;
  if (g.harvesting > 0) g.harvesting -= dt;

  for (const p of state.particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) {
    f.life -= dt;
    f.y -= 26 * dt;
  }
  state.floats = state.floats.filter((f) => f.life > 0);

  for (const cloud of state.clouds) {
    cloud.x += cloud.speed * dt;
    if (cloud.x > 1340) cloud.x = -120;
  }
}

export { STEP };
