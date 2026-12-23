// Mittens Night-Shift GP configuration.
// All tuning lives here so gameplay, rendering and AI share one source of truth.

export const W = 1280;
export const H = 720;

export const TAU = Math.PI * 2;
export const DEG = Math.PI / 180;

export const TRACK = {
  cx: 640,
  cy: 360,
  rx: 470,
  ry: 255,
  roadWidth: 150,
  lanes: [-38, -13, 13, 38],
};

export const RACE = {
  totalLaps: 3,
  countdownMs: 2600,
  finishPauseMs: 500,
};

export const KART = {
  accel: 210,
  brake: 280,
  maxSpeed: 320,
  reverseMax: 90,
  friction: 78,
  turnRate: 2.35,
  minTurnFactor: 0.35,
  radius: 16,
};

export const AI = {
  baseSpeed: 285,
  skill: [0.94, 0.9, 0.86],
  lookAhead: 120,
  steerGain: 2.1,
  wobble: 0.018,
};

export const COLORS = {
  road: '#5b5f73',
  roadDark: '#464a5d',
  curbA: '#ff6fb1',
  curbB: '#ffe07a',
  grass1: '#2a7a5b',
  grass2: '#236a50',
  wall: '#f6f1e6',
  shadow: 'rgba(0,0,0,0.22)',
  text: '#fff7e6',
  accent: '#ffd36f',
  pink: '#ff7ab6',
  cyan: '#6de7ff',
  mint: '#8ef0c2',
};

export const RACERS = [
  { id: 'p1', name: 'Mittens', color: '#ff7ab6', accent: '#ffe0ef', isPlayer: true },
  { id: 'ai1', name: 'Boba', color: '#6dd6ff', accent: '#dcf6ff', isPlayer: false },
  { id: 'ai2', name: 'Nori', color: '#8ef0a8', accent: '#e6ffe9', isPlayer: false },
  { id: 'ai3', name: 'Drip', color: '#ffc86a', accent: '#fff2d2', isPlayer: false },
];

export const ITEM_TYPES = {
  BOOST: 'onigiri',
  TURBO: 'coffee',
  SHIELD: 'umbrella',
  SLOW: 'basket',
};

export const ITEM_INFO = {
  [ITEM_TYPES.BOOST]: { label: 'Onigiri Boost', color: '#fff1c9', icon: '🍙' },
  [ITEM_TYPES.TURBO]: { label: 'Hot Coffee Turbo', color: '#c68a5a', icon: '☕' },
  [ITEM_TYPES.SHIELD]: { label: 'Umbrella Shield', color: '#8fe7ff', icon: '☂️' },
  [ITEM_TYPES.SLOW]: { label: 'Basket Slow', color: '#b7ff8a', icon: '🧺' },
};
