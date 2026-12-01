// The world: a courier ship catching star shards and dodging meteors over a
// starfield. Pure simulation, no drawing: step() advances it one fixed step
// and reports what happened as event bits, so the renderer and the sound can
// stay out of the rules.
import { COMBO_MAX, FIELD, LIVES, METEOR, POOL_SIZE, SHARD, SHIELD, SHIP, WAVE } from './config.js';

export const EVENT_CATCH = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_SHIELD = 8;
export const EVENT_WAVE = 16;

export const KIND_SHARD = 0;
export const KIND_METEOR = 1;
export const KIND_SHIELD = 2;

export function createWorld(random) {
  const state = {
    ship: { x: SHIP.startX, y: SHIP.startY, shield: false, invulnerable: 0 },
    items: [],
    score: 0,
    combo: 0,
    bestCombo: 0,
    lives: LIVES,
    wave: 1,
    time: 0,
    caught: 0,
    missed: 0,
    hits: 0,
    shields: 0,
  };
  for (let i = 0; i < POOL_SIZE; i++) {
    state.items.push({ active: false, kind: KIND_SHARD, x: 0, y: 0, size: 0, speed: 0, spin: 0, angle: 0 });
  }
  let shardTimer = 0.4;
  let meteorTimer = 1.2;
  let shieldTimer = SHIELD.spawnEvery;
  let waveTimer = 0;

  function spawn(kind) {
    for (let i = 0; i < state.items.length; i++) {
      const item = state.items[i];
      if (item.active) continue;
      const wave = Math.min(state.wave, WAVE.max);
      item.active = true;
      item.kind = kind;
      if (kind === KIND_SHARD) {
        item.x = random.range(30, FIELD.width - 30);
        item.y = -20;
        item.size = SHARD.radius;
        item.speed = SHARD.baseSpeed + SHARD.speedPerWave * (wave - 1) + random.range(-25, 25);
      } else if (kind === KIND_METEOR) {
        item.x = random.range(40, FIELD.width - 40);
        item.y = -40;
        item.size = random.range(METEOR.minSize, METEOR.maxSize);
        item.speed = METEOR.baseSpeed + METEOR.speedPerWave * (wave - 1) + random.range(-30, 30);
      } else {
        item.x = random.range(40, FIELD.width - 40);
        item.y = -20;
        item.size = SHIELD.radius;
        item.speed = SHIELD.speed;
      }
      item.spin = random.range(-2.4, 2.4);
      item.angle = random.range(0, Math.PI * 2);
      return;
    }
  }

  function reset() {
    state.ship.x = SHIP.startX;
    state.ship.y = SHIP.startY;
    state.ship.shield = false;
    state.ship.invulnerable = 0;
    for (const item of state.items) item.active = false;
    state.score = 0;
    state.combo = 0;
    state.bestCombo = 0;
    state.lives = LIVES;
    state.wave = 1;
    state.time = 0;
    state.caught = 0;
    state.missed = 0;
    state.hits = 0;
    state.shields = 0;
    shardTimer = 0.4;
    meteorTimer = 1.2;
    shieldTimer = SHIELD.spawnEvery;
    waveTimer = 0;
  }

  // Move the ship and the sky one step. `move` is {x, y} in -1..1. In attract
  // mode (the title screen) the ship drifts on its own and nothing can hurt it.
  // Returns event bits.
  function step(dt, move, attract) {
    let events = 0;
    state.time += dt;
    const ship = state.ship;
    if (ship.invulnerable > 0) ship.invulnerable -= dt;

    // Waves: every WAVE.seconds the sky gets faster and busier.
    waveTimer += dt;
    if (waveTimer >= WAVE.seconds) {
      waveTimer -= WAVE.seconds;
      state.wave = Math.min(state.wave + 1, WAVE.max);
      events |= EVENT_WAVE;
    }
    const wave = Math.min(state.wave, WAVE.max);

    if (attract) {
      ship.x = FIELD.width / 2 + Math.sin(state.time * 0.7) * 220;
      ship.y = SHIP.startY + Math.sin(state.time * 1.3) * 24;
    } else {
      ship.x += move.x * SHIP.speed * dt;
      ship.y += move.y * SHIP.speed * dt;
      ship.x = Math.max(SHIP.width / 2, Math.min(FIELD.width - SHIP.width / 2, ship.x));
      ship.y = Math.max(120, Math.min(FIELD.height - SHIP.height / 2 - 8, ship.y));
    }

    // Spawning, faster as the waves rise.
    shardTimer -= dt;
    if (shardTimer <= 0) {
      spawn(KIND_SHARD);
      const interval = Math.max(
        SHARD.minInterval,
        SHARD.spawnInterval * Math.pow(SHARD.intervalScale, wave - 1),
      );
      shardTimer = interval * random.range(0.75, 1.25);
    }
    meteorTimer -= dt;
    if (meteorTimer <= 0) {
      spawn(KIND_METEOR);
      const interval = Math.max(
        METEOR.minInterval,
        METEOR.spawnInterval * Math.pow(METEOR.intervalScale, wave - 1),
      );
      meteorTimer = interval * random.range(0.8, 1.2);
    }
    shieldTimer -= dt;
    if (shieldTimer <= 0) {
      spawn(KIND_SHIELD);
      shieldTimer = SHIELD.spawnEvery;
    }

    // Falling things, catches, hits and the ground.
    for (const item of state.items) {
      if (!item.active) continue;
      item.y += item.speed * dt;
      item.angle += item.spin * dt;
      const half = item.kind === KIND_METEOR ? item.size / 2 : item.size;
      const groundY = FIELD.height - 4;
      if (item.y - half > groundY) {
        item.active = false;
        if (item.kind === KIND_SHARD && !attract) {
          state.combo = 0;
          state.missed += 1;
        }
        continue;
      }
      // Overlap with the ship's box (a circle-vs-box test, good enough to feel fair).
      const left = ship.x - SHIP.width / 2;
      const right = ship.x + SHIP.width / 2;
      const top = ship.y - SHIP.height / 2;
      const bottom = ship.y + SHIP.height / 2;
      const cx = Math.max(left, Math.min(item.x, right));
      const cy = Math.max(top, Math.min(item.y, bottom));
      const dx = item.x - cx;
      const dy = item.y - cy;
      if (dx * dx + dy * dy > half * half) continue;
      item.active = false;
      if (attract) continue;
      if (item.kind === KIND_SHARD) {
        state.combo = Math.min(state.combo + 1, COMBO_MAX);
        state.bestCombo = Math.max(state.bestCombo, state.combo);
        state.score += SHARD.points * state.combo;
        state.caught += 1;
        events |= EVENT_CATCH;
      } else if (item.kind === KIND_SHIELD) {
        ship.shield = true;
        state.shields += 1;
        events |= EVENT_SHIELD;
      } else if (ship.invulnerable <= 0) {
        state.hits += 1;
        state.combo = 0;
        if (ship.shield) {
          ship.shield = false;
          ship.invulnerable = SHIP.invulnerable;
          events |= EVENT_HIT;
        } else {
          state.lives -= 1;
          ship.invulnerable = SHIP.invulnerable;
          events |= EVENT_HIT;
          if (state.lives <= 0) events |= EVENT_OVER;
        }
      }
    }
    return events;
  }

  return { state, reset, step };
}
