// Keyboard and pointer input. Held keys give a steering direction; one-shot
// presses (start or restart, pause) are queued as bit flags and taken once by
// the loop, so a press between two frames is never lost and never counted twice.
// Dragging with the mouse steers the ship toward the pointer.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const UP = new Set(['ArrowUp', 'KeyW']);
const DOWN = new Set(['ArrowDown', 'KeyS']);
const CONFIRM = new Set(['Space', 'Enter']);
const PAUSE = new Set(['KeyP', 'Escape']);

export function createInput(target) {
  let left = false;
  let right = false;
  let up = false;
  let down = false;
  let actions = 0;
  let pointer = null;

  function onKey(code, isDown) {
    if (LEFT.has(code)) left = isDown;
    else if (RIGHT.has(code)) right = isDown;
    else if (UP.has(code)) up = isDown;
    else if (DOWN.has(code)) down = isDown;
    if (isDown) {
      if (CONFIRM.has(code)) actions |= ACTION_CONFIRM;
      else if (PAUSE.has(code)) actions |= ACTION_PAUSE;
    }
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if ([...LEFT, ...RIGHT, ...UP, ...DOWN, ...CONFIRM, ...PAUSE].some((set) => set.has(event.code))) {
      event.preventDefault();
    }
    onKey(event.code, true);
  });
  window.addEventListener('keyup', (event) => onKey(event.code, false));
  window.addEventListener('blur', () => {
    left = right = up = down = false;
    pointer = null;
  });

  target.addEventListener('pointerdown', (event) => {
    pointer = { x: event.clientX, y: event.clientY };
    actions |= ACTION_CONFIRM;
  });
  target.addEventListener('pointermove', (event) => {
    if (pointer) pointer = { x: event.clientX, y: event.clientY };
  });
  target.addEventListener('pointerup', () => {
    pointer = null;
  });

  return {
    // Steering: pointer drag wins when active, else the held keys.
    move(canvas) {
      if (pointer) {
        const rect = canvas.getBoundingClientRect();
        const px = ((pointer.x - rect.left) / rect.width) * 1280;
        const py = ((pointer.y - rect.top) / rect.height) * 720;
        return { pointer: { x: px, y: py } };
      }
      return {
        x: (right ? 1 : 0) - (left ? 1 : 0),
        y: (down ? 1 : 0) - (up ? 1 : 0),
      };
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
