// The renderer: paints the world on a canvas scaled from the fixed 1280x720
// field to the window. Four screens: title, play, paused and game over.
import { FIELD, FONT, LIVES, PALETTE, SHIP } from './config.js';
import { KIND_METEOR, KIND_SHARD, KIND_SHIELD } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;

// A fixed starfield, drawn from a seed so the sky never flickers.
function makeStars(seed) {
  let a = seed >>> 0;
  const rnd = () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < 130; i++) {
    stars.push({ x: rnd() * FIELD.width, y: rnd() * FIELD.height, r: 0.6 + rnd() * 1.8, tw: rnd() * Math.PI * 2 });
  }
  return stars;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const stars = makeStars(20261201);

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(canvas.clientWidth * dpr);
    canvas.height = Math.floor(canvas.clientHeight * dpr);
  }
  resize();
  window.addEventListener('resize', resize);

  function drawBackground(time) {
    const w = canvas.width;
    const h = canvas.height;
    const sx = w / FIELD.width;
    const sy = h / FIELD.height;
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, PALETTE.spaceTop);
    grad.addColorStop(1, PALETTE.spaceBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
    // Two soft nebulae.
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = PALETTE.nebula1;
    ctx.beginPath();
    ctx.ellipse(w * 0.22, h * 0.3, w * 0.2, h * 0.16, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.nebula2;
    ctx.beginPath();
    ctx.ellipse(w * 0.82, h * 0.62, w * 0.18, h * 0.2, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Twinkling stars.
    for (const s of stars) {
      const a = 0.45 + 0.4 * Math.sin(time * 1.7 + s.tw);
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.star;
      ctx.beginPath();
      ctx.arc(s.x * sx, s.y * sy, s.r * Math.min(sx, sy), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawShip(state, time) {
    const ship = state.ship;
    const w = canvas.width;
    const h = canvas.height;
    const sx = w / FIELD.width;
    const sy = h / FIELD.height;
    const x = ship.x * sx;
    const y = ship.y * sy;
    const sw = SHIP.width * sx;
    const sh = SHIP.height * sy;
    // Blink while invulnerable.
    if (ship.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) return;
    ctx.save();
    ctx.translate(x, y);
    // Engine flame.
    const flick = 0.75 + 0.25 * Math.sin(time * 31);
    ctx.fillStyle = PALETTE.flame;
    ctx.beginPath();
    ctx.moveTo(-sw * 0.16, sh * 0.32);
    ctx.lineTo(0, sh * (0.32 + 0.5 * flick));
    ctx.lineTo(sw * 0.16, sh * 0.32);
    ctx.closePath();
    ctx.fill();
    // Hull: a courier dart.
    ctx.fillStyle = PALETTE.shipBody;
    ctx.beginPath();
    ctx.moveTo(0, -sh * 0.5);
    ctx.lineTo(sw * 0.42, sh * 0.28);
    ctx.lineTo(sw * 0.2, sh * 0.42);
    ctx.lineTo(-sw * 0.2, sh * 0.42);
    ctx.lineTo(-sw * 0.42, sh * 0.28);
    ctx.closePath();
    ctx.fill();
    // Trim stripe and cockpit.
    ctx.fillStyle = PALETTE.shipTrim;
    ctx.fillRect(-sw * 0.42, sh * 0.08, sw * 0.84, sh * 0.1);
    ctx.fillStyle = PALETTE.shipGlass;
    ctx.beginPath();
    ctx.ellipse(0, -sh * 0.12, sw * 0.13, sh * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shield ring.
    if (ship.shield) {
      ctx.strokeStyle = PALETTE.shield;
      ctx.lineWidth = Math.max(2, 3 * sx);
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(sw, sh) * 0.72, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawStar4(x, y, r, rot, fill, core) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.22, -r * 0.22, r, 0);
    ctx.quadraticCurveTo(r * 0.22, r * 0.22, 0, r);
    ctx.quadraticCurveTo(-r * 0.22, r * 0.22, -r, 0);
    ctx.quadraticCurveTo(-r * 0.22, -r * 0.22, 0, -r);
    ctx.fill();
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawItems(state) {
    const w = canvas.width;
    const h = canvas.height;
    const sx = w / FIELD.width;
    const sy = h / FIELD.height;
    const s = Math.min(sx, sy);
    for (const item of state.items) {
      if (!item.active) continue;
      const x = item.x * sx;
      const y = item.y * sy;
      if (item.kind === KIND_SHARD) {
        drawStar4(x, y, item.size * s * 1.15, item.angle, PALETTE.shard, PALETTE.shardCore);
      } else if (item.kind === KIND_SHIELD) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(item.angle * 0.4);
        ctx.strokeStyle = PALETTE.shield;
        ctx.lineWidth = Math.max(2, 3 * s);
        const r = item.size * s;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const px = Math.cos(a) * r;
          const py = Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = PALETTE.shield;
        ctx.font = `bold ${Math.round(15 * s)}px ${FONT}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('S', 0, 1);
        ctx.restore();
      } else {
        // Meteor: a tumbling craggy rock with a hot rim.
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(item.angle);
        const r = (item.size / 2) * s;
        ctx.fillStyle = PALETTE.meteor;
        ctx.beginPath();
        const bumps = 9;
        for (let i = 0; i <= bumps; i++) {
          const a = (i / bumps) * Math.PI * 2;
          const rr = r * (0.82 + 0.18 * Math.sin(i * 2.7 + item.size));
          const px = Math.cos(a) * rr;
          const py = Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = PALETTE.meteorHot;
        ctx.lineWidth = Math.max(1.5, 2 * s);
        ctx.stroke();
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.beginPath();
        ctx.arc(-r * 0.3, -r * 0.2, r * 0.28, 0, Math.PI * 2);
        ctx.arc(r * 0.35, r * 0.3, r * 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  function text(str, x, y, size, color, align = 'center', weight = '600') {
    const s = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    ctx.fillStyle = color;
    ctx.font = `${weight} ${Math.round(size * s)}px ${FONT}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(str, x, y);
  }

  function drawHud(state) {
    const w = canvas.width;
    const h = canvas.height;
    const s = Math.min(w / FIELD.width, h / FIELD.height);
    // Top bar.
    ctx.fillStyle = 'rgba(10, 8, 32, 0.55)';
    ctx.fillRect(0, 0, w, 58 * s);
    text(`WAVE ${state.wave}`, 28 * s, 30 * s, 26, PALETTE.text, 'left', '700');
    text(`SCORE ${state.score}`, w / 2, 30 * s, 30, PALETTE.text, 'center', '800');
    // Lives as hearts, top right.
    for (let i = 0; i < LIVES; i++) {
      const x = w - (28 + i * 34) * s;
      const y = 30 * s;
      const r = 11 * s;
      ctx.fillStyle = i < state.lives ? PALETTE.shipTrim : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.moveTo(x, y + r * 0.7);
      ctx.bezierCurveTo(x - r * 1.2, y - r * 0.2, x - r * 0.6, y - r, x, y - r * 0.25);
      ctx.bezierCurveTo(x + r * 0.6, y - r, x + r * 1.2, y - r * 0.2, x, y + r * 0.7);
      ctx.fill();
    }
    // Combo meter under the score.
    if (state.combo > 1) {
      text(`COMBO x${state.combo}`, w / 2, 78 * s, 20, PALETTE.shard, 'center', '800');
    }
    // Shield note.
    if (state.ship.shield) {
      text('SHIELD UP', 28 * s, 78 * s, 18, PALETTE.shield, 'left', '700');
    }
  }

  function panel(title, lines, hint) {
    const w = canvas.width;
    const h = canvas.height;
    const s = Math.min(w / FIELD.width, h / FIELD.height);
    ctx.fillStyle = 'rgba(8, 6, 26, 0.62)';
    ctx.fillRect(0, 0, w, h);
    const pw = 640 * s;
    const ph = (150 + lines.length * 44) * s;
    const px = (w - pw) / 2;
    const py = (h - ph) / 2;
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(px, py, pw, ph, 18 * s);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 209, 102, 0.5)';
    ctx.lineWidth = Math.max(1.5, 2 * s);
    ctx.stroke();
    text(title, w / 2, py + 52 * s, 40, PALETTE.shipBody, 'center', '800');
    lines.forEach((line, i) => {
      text(line, w / 2, py + (112 + i * 44) * s, 22, PALETTE.text, 'center', '500');
    });
    if (hint) text(hint, w / 2, py + ph - 34 * s, 19, PALETTE.muted, 'center', '600');
  }

  function draw(state, screen, best) {
    const time = state.time;
    drawBackground(time);
    if (screen === SCREEN_TITLE) {
      drawShip(state, time);
      drawItems(state);
      text('COMET COURIER', canvas.width / 2, canvas.height * 0.3, 64, PALETTE.shipBody, 'center', '800');
      text('Catch the star shards. Dodge the meteors. Keep the combo alive.', canvas.width / 2, canvas.height * 0.3 + 56, 24, PALETTE.text, 'center', '500');
      text('Move with Arrow keys or WASD — or drag with the mouse.', canvas.width / 2, canvas.height * 0.3 + 92, 20, PALETTE.muted, 'center', '500');
      text('Space to start  •  P to pause', canvas.width / 2, canvas.height * 0.3 + 124, 20, PALETTE.muted, 'center', '600');
      if (best > 0) text(`Best score: ${best}`, canvas.width / 2, canvas.height * 0.3 + 168, 22, PALETTE.shard, 'center', '700');
      return;
    }
    drawItems(state);
    drawShip(state, time);
    drawHud(state);
    if (screen === SCREEN_PAUSED) {
      panel('PAUSED', ['Take a breath, courier. The sky will wait.'], 'Press P or Space to keep flying');
    } else if (screen === SCREEN_OVER) {
      panel('RUN OVER', [
        `Final score: ${state.score}`,
        `Best combo: x${state.bestCombo}  •  Shards caught: ${state.caught}`,
        `Waves cleared: ${state.wave - 1}  •  Best score: ${best}`,
      ], 'Press Space to fly again');
    }
  }

  return { draw };
}
