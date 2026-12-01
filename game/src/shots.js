// The staged scenes behind ?shot=cover|plant|harvest|winter. Each one plays
// the real rules forward from a fresh world — planting, watering, sleeping —
// with a fixed seed, so the same seed always gives the same frame, and the
// frame is what a real game looks like, never a mock-up.
import { CAN_CAPACITY, CROP_ORDER, DAY_SECONDS, STEP } from './config.js';
import {
  SCREEN_PLAY, endDay, harvestPlot, plantSeed, plotCentre, resetWorld,
  shooPest, stepWorld, waterPlot,
} from './world.js';

function waterAll(state) {
  state.can = CAN_CAPACITY;
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].crop) waterPlot(state, i);
  }
  state.can = CAN_CAPACITY;
}

function clearPests(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].pest) shooPest(state, i);
  }
}

function harvestMature(state, replant) {
  for (let i = 0; i < state.plots.length; i += 1) {
    const plot = state.plots[i];
    if (plot.crop && plot.growth >= 1) {
      const crop = plot.crop;
      harvestPlot(state, i);
      if (replant && state.seeds[crop] > 0) plantSeed(state, i, crop);
    }
  }
}

function plantRow(state, row, cropId, count) {
  for (let col = 0; col < count; col += 1) {
    plantSeed(state, row * 6 + col, cropId);
  }
}

/** Run one full in-game day through the real step loop, tending as we go. */
function simulateDay(state) {
  clearPests(state);
  harvestMature(state, true);
  waterAll(state);
  const steps = Math.round(DAY_SECONDS / STEP);
  let day = state.day;
  for (let i = 0; i < steps; i += 1) {
    if (i === Math.floor(steps / 2)) waterAll(state);
    stepWorld(state, STEP);
    // The day rolls over mid-loop: water the new day's beds at once, so a
    // simulated day grows a full day instead of stalling on dry soil.
    if (state.day !== day) {
      day = state.day;
      clearPests(state);
      waterAll(state);
    }
    if (state.screen !== SCREEN_PLAY) break;
  }
  state.timeOfDay = 0.3;
}

function stageGarden(state) {
  state.seeds = { radish: 16, lettuce: 16, tomato: 16, pumpkin: 16 };
  state.coins = 120;
  state.can = CAN_CAPACITY;
}

/** Stand the gardener at the garden's edge, can in hand, facing the beds. */
function placeGardener(state, x, y, face, pose) {
  state.gardener.x = x;
  state.gardener.y = y;
  state.gardener.tx = x;
  state.gardener.ty = y;
  state.gardener.face = face;
  state.gardener.watering = pose === 'water' ? 0.5 : 0;
  state.gardener.planting = pose === 'plant' ? 0.35 : 0;
  state.gardener.harvesting = pose === 'harvest' ? 0.35 : 0;
}

/** A true one-line summary of the staged garden, for the message pill. */
function summaryMessage(state) {
  state.message = `已收获 ${state.stats.harvested} 棵菜 · 已赚 ${state.earned} 金币 · 目标 300`;
  state.messageT = 4;
}

/**
 * Set `state` to the named scene and return the screen to draw over it.
 * Any other name stages the cover.
 */
export function stageShot(name, state) {
  resetWorld(state);
  if (name === 'plant') {
    // Day 1, spring: the first seeds go in, the can is already out.
    plantRow(state, 0, 'radish', 4);
    plantRow(state, 1, 'lettuce', 3);
    plantSeed(state, 12, 'tomato');
    for (const i of [0, 1, 6, 12]) waterPlot(state, i);
    state.timeOfDay = 0.3;
    state.message = '萝卜种下去了，记得浇水！';
    state.messageT = 4;
    placeGardener(state, 470, 468, 1, 'plant');
    return { screen: SCREEN_PLAY, best: 0 };
  }

  if (name === 'harvest') {
    // Summer, day 3: tomatoes ripe on the vine, pumpkins swelling, the
    // basket already heavy.
    stageGarden(state);
    state.seasonIndex = 1;
    state.dayInSeason = 3;
    state.day = 11;
    plantRow(state, 0, 'tomato', 6);
    plantRow(state, 1, 'lettuce', 6);
    plantRow(state, 2, 'pumpkin', 4);
    plantRow(state, 3, 'radish', 6);
    for (let d = 0; d < 4; d += 1) simulateDay(state);
    clearPests(state);
    waterAll(state);
    state.timeOfDay = 0.5;
    summaryMessage(state);
    placeGardener(state, 862, 200, -1, 'harvest');
    return { screen: SCREEN_PLAY, best: 236 };
  }

  if (name === 'winter') {
    // Winter, day 6: snow on the beds, hardy radishes ready, pumpkins
    // taking their slow time in the cold.
    stageGarden(state);
    state.seasonIndex = 3;
    state.dayInSeason = 2;
    state.day = 26;
    plantRow(state, 0, 'radish', 6);
    plantRow(state, 1, 'lettuce', 6);
    plantRow(state, 2, 'pumpkin', 4);
    for (let d = 0; d < 4; d += 1) simulateDay(state);
    clearPests(state);
    waterAll(state);
    state.timeOfDay = 0.42;
    state.message = '冬天长得慢，萝卜倒是耐冻。';
    state.messageT = 4;
    placeGardener(state, 862, 300, -1, 'water');
    return { screen: SCREEN_PLAY, best: 289 };
  }

  // Cover: spring, day 5 — every bed busy, crops at every stage, the
  // gardener mid-water with the can in hand.
  stageGarden(state);
  plantRow(state, 0, 'radish', 6);
  plantRow(state, 1, 'lettuce', 6);
  plantRow(state, 2, 'tomato', 4);
  plantRow(state, 3, 'pumpkin', 3);
  for (let d = 0; d < 4; d += 1) simulateDay(state);
  clearPests(state);
  waterAll(state);
  state.timeOfDay = 0.45;
  summaryMessage(state);
  placeGardener(state, 862, 372, -1, 'water');
  return { screen: SCREEN_PLAY, best: 148 };
}

export { endDay };
