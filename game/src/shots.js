// The screenshot scenes behind ?shot=start|play|wave|end. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered
// by a simple autopilot (chase the lowest shard, sidestep any meteor lined up
// above the ship), so the frame is what a short game really looks like and
// the same seed always gives the same frame.
import { FIELD, SHIP, STEP } from './config.js';
import { EVENT_OVER, KIND_METEOR, KIND_SHARD } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 4;
const PLAY_SECONDS = 24;
const WAVE_SECONDS = 46;
const END_LIMIT_SECONDS = 600;
/** How far ahead, in seconds, the autopilot checks for a meteor overhead. */
const HORIZON_PLAY = 1.0;
const HORIZON_END = 0.22;
const SAMPLE = 1 / 30;

/**
 * Would the ship be hit within `horizon` seconds if its centre were at `x`
 * (keeping its current y)? A meteor counts when its box will overlap the
 * ship's box while falling.
 */
function dangerAt(state, x, horizon) {
  const ship = state.ship;
  const half = SHIP.width / 2;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_METEOR) continue;
    const mHalf = item.size / 2;
    if (item.x + mHalf < x - half - 4 || item.x - mHalf > x + half + 4) continue;
    const gap = ship.y - SHIP.height / 2 - (item.y + mHalf);
    if (gap < -SHIP.height) continue; // already past the ship
    const t = Math.max(0, gap) / item.speed;
    if (t <= horizon) return true;
  }
  return false;
}

/**
 * Steer toward the lowest shard that is not under a meteor, sidestepping to
 * the nearest safe column whenever the current one is threatened.
 */
function autopilot(state, horizon) {
  const ship = state.ship;
  let shard = null;
  for (const item of state.items) {
    if (!item.active || item.kind !== KIND_SHARD) continue;
    if (shard === null || item.y > shard.y) shard = item;
  }
  const targetX = shard === null ? FIELD.width / 2 : shard.x;
  // Candidate columns: stay, step left, step right (a ship-width apart).
  const step = SHIP.width * 0.9;
  const options = [ship.x, ship.x - step, ship.x + step]
    .map((x) => Math.max(SHIP.width / 2, Math.min(FIELD.width - SHIP.width / 2, x)));
  const safe = options.filter((x) => !dangerAt(state, x, horizon));
  const pool = safe.length > 0 ? safe : options;
  // Among the safe columns, take the one nearest the shard.
  let best = pool[0];
  for (const x of pool) {
    if (Math.abs(x - targetX) < Math.abs(best - targetX)) best = x;
  }
  let mx = 0;
  if (best > ship.x + 8) mx = 1;
  else if (best < ship.x - 8) mx = -1;
  // Only chase downward when the column below is clear for a moment.
  let my = 0;
  if (shard !== null) {
    if (shard.y > ship.y + 16 && !dangerAt(state, ship.x, horizon * 0.6)) my = 1;
    else if (shard.y < ship.y - 60) my = -1;
  }
  return { x: mx, y: my };
}

/**
 * Set `world` to the named scene (start, play, wave or end; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'wave' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i++) world.step(STEP, { x: 0, y: 0 }, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const seconds = name === 'wave' ? WAVE_SECONDS : name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  const horizon = name === 'end' ? HORIZON_END : HORIZON_PLAY;
  for (let i = 0; i < seconds / STEP; i++) {
    if (world.step(STEP, autopilot(world.state, horizon), false) & EVENT_OVER) break;
  }
  const over = world.state.lives === 0;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
