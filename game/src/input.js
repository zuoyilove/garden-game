// Keyboard and mouse: both can play the whole game. Clicking a plot acts on
// it at once (and the gardener strolls over); WASD/arrows walk the gardener
// and Space acts on the plot underfoot. Number keys pick a seed, 5 or C the
// watering can; E ends the day, P pauses, M mutes, R restarts at year end.
import {
  canRowRect, CROP_ORDER, END_DAY_BUTTON, POND, seedCardRect, VIEW,
} from './config.js';
import { plotAt } from './world.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_END_DAY = 4;
export const ACTION_MUTE = 8;
export const ACTION_RESTART = 16;

function inRect(x, y, r) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

export function createInput(canvas, hooks) {
  const keys = new Set();
  let actions = 0;
  let mouse = { x: 0, y: 0, down: false };
  let clickedPlot = -1;
  let clickedSeed = -1; // crop id or 'can'
  let clickedPond = false;
  let clickedEndDay = false;

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  function onKeyDown(event) {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) event.preventDefault();
    if (event.repeat) return;
    keys.add(key);
    if (key === ' ' || key === 'enter') actions |= ACTION_CONFIRM;
    if (key === 'p' || key === 'escape') actions |= ACTION_PAUSE;
    if (key === 'e') actions |= ACTION_END_DAY;
    if (key === 'm') actions |= ACTION_MUTE;
    if (key === 'r') actions |= ACTION_RESTART;
    const seedIndex = CROP_ORDER.indexOf(key) >= 0 ? CROP_ORDER.indexOf(key) : -1;
    if (key >= '1' && key <= '4') hooks.selectSeed(CROP_ORDER[Number(key) - 1]);
    if (key === '5' || key === 'c') hooks.selectSeed('can');
    if (seedIndex >= 0) hooks.selectSeed(CROP_ORDER[seedIndex]);
    hooks.audio.unlock();
  }

  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }

  function onPointerDown(event) {
    const p = toCanvas(event);
    mouse = { x: p.x, y: p.y, down: true };
    hooks.audio.unlock();
    if (inRect(p.x, p.y, END_DAY_BUTTON)) { clickedEndDay = true; return; }
    for (let i = 0; i < CROP_ORDER.length; i += 1) {
      if (inRect(p.x, p.y, seedCardRect(i))) { clickedSeed = CROP_ORDER[i]; return; }
    }
    if (inRect(p.x, p.y, canRowRect())) { clickedSeed = 'can'; return; }
    if (inRect(p.x, p.y, POND)) { clickedPond = true; return; }
    const plot = plotAt(p.x, p.y);
    if (plot >= 0) clickedPlot = plot;
  }

  function onPointerUp() {
    mouse.down = false;
  }

  function onBlur() {
    keys.clear();
    mouse.down = false;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('blur', onBlur);

  return {
    /** Held movement direction, -1/0/1 on each axis, from keys. */
    direction() {
      let x = 0;
      let y = 0;
      if (keys.has('a') || keys.has('arrowleft')) x -= 1;
      if (keys.has('d') || keys.has('arrowright')) x += 1;
      if (keys.has('w') || keys.has('arrowup')) y -= 1;
      if (keys.has('s') || keys.has('arrowdown')) y += 1;
      return { x, y };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClicks() {
      const taken = {
        plot: clickedPlot, seed: clickedSeed, pond: clickedPond, endDay: clickedEndDay,
      };
      clickedPlot = -1;
      clickedSeed = -1;
      clickedPond = false;
      clickedEndDay = false;
      return taken;
    },
    mouse() {
      return mouse;
    },
  };
}
