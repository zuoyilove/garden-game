// Tuning and layout for Four-Season Garden (四季菜园): every number the rules
// and the renderer share lives here, so a balance change is one edit.
export const VIEW = { width: 1280, height: 720 };

export const DAY_SECONDS = 75; // one in-game day, in real seconds
export const DAYS_PER_SEASON = 8;
export const SEASONS_PER_YEAR = 4;
export const GOAL_COINS = 300; // coins banked by the end of year 1 to win
export const START_COINS = 30;
export const CAN_CAPACITY = 24; // watering-can charges; one full garden per fill, refill at the pond
export const PEST_CHANCE_PER_DAY = 0.1; // per growing crop, rolled at dawn
export const MAX_PESTS = 3;

// The four crops: each pays off on its own schedule, and each season rewards
// two of them with a +50% sale price, so "what to plant now" is a real choice.
export const CROP_ORDER = ['radish', 'lettuce', 'tomato', 'pumpkin'];
export const CROPS = {
  radish: {
    name: '萝卜', latin: 'Radish', days: 2, cost: 3, sell: 9,
    leaf: '#3f9e4d', fruit: '#e05252', seasons: ['spring', 'winter'],
    blurb: '两天就熟，春冬都爱',
  },
  lettuce: {
    name: '生菜', latin: 'Lettuce', days: 3, cost: 5, sell: 15,
    leaf: '#57b25e', fruit: '#8fce6e', seasons: ['spring', 'summer'],
    blurb: '三天成团，爽脆多汁',
  },
  tomato: {
    name: '番茄', latin: 'Tomato', days: 4, cost: 8, sell: 26,
    leaf: '#2f7d3a', fruit: '#e23b2e', seasons: ['summer', 'autumn'],
    blurb: '藤上挂果，夏秋正红',
  },
  pumpkin: {
    name: '南瓜', latin: 'Pumpkin', days: 6, cost: 12, sell: 45,
    leaf: '#2e7d32', fruit: '#ef8f1f', seasons: ['autumn'],
    blurb: '六天一颗金瓜，秋天最值',
  },
};
export const START_SEEDS = { radish: 6, lettuce: 4, tomato: 3, pumpkin: 2 };

export const SEASONS = [
  {
    id: 'spring', name: '春', english: 'Spring', sky: ['#bfe3f2', '#eaf7e2'],
    ground: '#7fb069', growth: 1.0, icon: '🌸',
  },
  {
    id: 'summer', name: '夏', english: 'Summer', sky: ['#8ecfeb', '#dff3c0'],
    ground: '#5da24a', growth: 1.15, icon: '☀️',
  },
  {
    id: 'autumn', name: '秋', english: 'Autumn', sky: ['#f2d3a0', '#f7e8c8'],
    ground: '#a9803e', growth: 0.9, icon: '🍂',
  },
  {
    id: 'winter', name: '冬', english: 'Winter', sky: ['#c3d4e6', '#eef3f8'],
    ground: '#9db3a4', growth: 0.5, icon: '❄️',
  },
];

// The garden: 4 beds x 6 plots. The hero of the screen, so it gets the middle.
export const COLS = 6;
export const ROWS = 4;
export const PLOT_W = 86;
export const PLOT_H = 64;
export const PLOT_GAP = 8;
export const GARDEN_X = 268;
export const GARDEN_Y = 132;

// Panels, in canvas pixels. input.js hit-tests these same rectangles.
export const TOP_BAR = { x: 0, y: 0, w: 1280, h: 64 };
export const SHOP = { x: 16, y: 84, w: 232, h: 460 };
export const SEED_CARD_H = 82;
/** Seed card `i` (0..3) in the shop panel; the can row sits below the cards. */
export function seedCardRect(i) {
  return {
    x: SHOP.x + 10,
    y: SHOP.y + 42 + i * (SEED_CARD_H + 8),
    w: SHOP.w - 20,
    h: SEED_CARD_H,
  };
}
export function canRowRect() {
  return { x: SHOP.x + 10, y: SHOP.y + 42 + 4 * (SEED_CARD_H + 8), w: SHOP.w - 20, h: 44 };
}
export const POND = { x: 920, y: 150, w: 300, h: 150 };
export const SCARECROW = { x: 1090, y: 340, w: 90, h: 150 };
export const BOTTOM_BAR = { x: 0, y: 656, w: 1280, h: 64 };
export const END_DAY_BUTTON = { x: 1140, y: 12, w: 124, h: 40 };

export const BEST_KEY = 'four-season-garden-best';
export const STEP = 1 / 60;
