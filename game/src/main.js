// Boot and the one loop: input is read every frame, the world advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between four screens: title, play, paused and year end.
//
// ?seed=N fixes the garden's random draws. ?shot=cover|plant|harvest|winter
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import {
  SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, SCREEN_YEAREND,
  buySeed, createWorld, endDay, harvestPlot, plantSeed,
  plotCentre, refillCan, resetWorld, shooPest, stepWorld,
  waterPlot,
} from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** The gardener walks this far to act on the plot underfoot. */
const REACH = 130;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
let selected = 'radish';

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

/** Act on one plot with the selected tool; returns the sound to play. */
function actOnPlot(index, silent) {
  const plot = world.plots[index];
  if (!plot) return null;
  if (plot.pest) return shooPest(world, index) === 'ok' ? 'shoo' : null;
  if (plot.withered) {
    const done = waterPlot(world, index);
    return done === 'ok' ? 'water' : null;
  }
  if (plot.crop && plot.growth >= 1) {
    const done = harvestPlot(world, index);
    if (done === 'ok') {
      if (!silent) audio.play('harvest');
      return 'harvest';
    }
    return null;
  }
  if (selected === 'can') {
    const done = waterPlot(world, index);
    if (done === 'ok') return 'water';
    if (done === 'empty-can') {
      world.message = '水壶空了，去池塘装水！';
      world.messageT = 3;
      return 'error';
    }
    return null;
  }
  const done = plantSeed(world, index, selected);
  if (done === 'ok') return 'plant';
  if (done === 'no-seed') {
    world.message = `没有${selected === 'radish' ? '萝卜' : selected === 'lettuce' ? '生菜' : selected === 'tomato' ? '番茄' : '南瓜'}种子了，点商店卡片买！`;
    world.messageT = 3;
    return 'error';
  }
  return null;
}

/** The plot nearest the gardener, when it is close enough to work. */
function plotUnderGardener() {
  let bestIndex = -1;
  let bestDist = REACH;
  for (let i = 0; i < world.plots.length; i += 1) {
    const c = plotCentre(i);
    const d = Math.hypot(c.x - world.gardener.x, c.y - world.gardener.y - 20);
    if (d < bestDist) {
      bestDist = d;
      bestIndex = i;
    }
  }
  return bestIndex;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, {
      screen: scene.screen, selected, best: scene.best, muted: audio.isMuted(), now: 3.2,
    });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, {
    audio,
    selectSeed(tool) {
      selected = tool;
    },
  });
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    resetWorld(world);
    world.best = best;
    accumulator = 0;
    screen = SCREEN_PLAY;
    announce('Playing. Plant seeds, water them, harvest when ripe.');
  }

  function endGame() {
    screen = SCREEN_YEAREND;
    if (world.earned > best) {
      best = world.earned;
      saveBest(best);
    }
    announce(`Year over. Earned ${world.earned} coins. Best ${best}.`);
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (screen === SCREEN_TITLE || screen === SCREEN_YEAREND) {
      if (actions & ACTION_CONFIRM) startGame();
      else if (actions & ACTION_RESTART) startGame();
      return;
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (actions & ACTION_END_DAY) {
      audio.play('dawn');
      if (endDay(world) === 1) endGame();
      return;
    }
    if (actions & ACTION_CONFIRM) {
      const index = plotUnderGardener();
      if (index >= 0) {
        const sound = actOnPlot(index);
        if (sound) audio.play(sound);
      }
    }
  }

  function handleClicks() {
    const clicks = input.takeClicks();
    if (screen === SCREEN_TITLE || screen === SCREEN_YEAREND) {
      if (clicks.plot >= 0 || clicks.pond) startGame();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    if (clicks.endDay) {
      audio.play('dawn');
      if (endDay(world) === 1) endGame();
      return;
    }
    if (clicks.seed) {
      // First click selects; clicking the selected card again buys one seed.
      if (clicks.seed === selected && clicks.seed !== 'can') {
        const bought = buySeed(world, clicks.seed);
        audio.play(bought === 'ok' ? 'coin' : 'error');
      } else {
        selected = clicks.seed;
        audio.unlock();
      }
      return;
    }
    if (clicks.pond) {
      const done = refillCan(world);
      if (done === 'ok') audio.play('water');
      else audio.play('error');
      return;
    }
    if (clicks.plot >= 0) {
      const c = plotCentre(clicks.plot);
      world.gardener.tx = c.x - 70;
      world.gardener.ty = c.y + 66;
      world.gardener.face = c.x - 70 >= world.gardener.x ? 1 : -1;
      const sound = actOnPlot(clicks.plot);
      if (sound) audio.play(sound);
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const dir = input.direction();
    if (dir.x !== 0 || dir.y !== 0) {
      const g = world.gardener;
      g.tx = Math.max(280, Math.min(1240, g.x + dir.x * 260 * STEP));
      g.ty = Math.max(440, Math.min(640, g.y + dir.y * 260 * STEP));
    }
    stepWorld(world, STEP);
    // A day can roll over into the year's end on its own; notice it here.
    if (world.screen === SCREEN_YEAREND && screen === SCREEN_PLAY) endGame();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleClicks();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, {
      screen, selected, best, muted: audio.isMuted(), now: now / 1000,
    });
  }

  // Leaving the tab pauses a running game rather than letting a day run out unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Four-Season Garden. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
