// Every tuning number and colour for Comet Courier in one place. The playfield
// is a fixed 1280x720 logical area; the renderer scales it to the window, so no
// rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const SHIP = {
  width: 64,
  height: 42,
  speed: 540,
  startX: 608,
  startY: 600,
  invulnerable: 1.2,
};

export const LIVES = 3;

/** A star shard: caught for points. Falling speed grows with the wave. */
export const SHARD = {
  radius: 12,
  baseSpeed: 210,
  speedPerWave: 20,
  spawnInterval: 0.85,
  intervalScale: 0.94,
  minInterval: 0.34,
  points: 10,
};

/** A meteor: costs a life (or the shield) on contact. */
export const METEOR = {
  minSize: 34,
  maxSize: 62,
  baseSpeed: 265,
  speedPerWave: 24,
  spawnInterval: 1.45,
  intervalScale: 0.93,
  minInterval: 0.55,
};

/** A shield cell: one free hit. Rare, slow, worth chasing. */
export const SHIELD = {
  radius: 14,
  speed: 175,
  spawnEvery: 24,
};

/** Seconds of play per wave; speed and spawn rates stop growing there. */
export const WAVE = { seconds: 20, max: 12 };

/** Combo multiplier caps at x5; a shard that hits the ground resets it. */
export const COMBO_MAX = 5;

/** How many falling things can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 72;

export const PALETTE = {
  spaceTop: '#0a0e24',
  spaceBottom: '#1a1440',
  nebula1: '#2c1e5e',
  nebula2: '#14324a',
  star: '#ffffff',
  shipBody: '#ffd166',
  shipTrim: '#ef476f',
  shipGlass: '#8ecae6',
  flame: '#ff9f1c',
  shard: '#ffd60a',
  shardCore: '#fff3b0',
  meteor: '#8d99ae',
  meteorHot: '#ef476f',
  shield: '#4cc9f0',
  panel: '#171233',
  text: '#f4f1de',
  muted: '#9b93c9',
  danger: '#ef476f',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'comet-courier.best';
