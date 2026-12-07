// Keyboard + mouse: movement, shoot, pass, sprint, confirm and pause.
// The mouse also aims: clicking the pitch shoots toward that spot.
import { KEYS } from './config.js';

export const ACTION_SHOOT = 1;
export const ACTION_PASS = 2;
export const ACTION_CONFIRM = 4;
export const ACTION_PAUSE = 8;

function keyMatches(code, list) {
  return list.indexOf(code) !== -1;
}

export function createInput(canvas) {
  const held = new Set();
  let queued = 0;
  let click = null;

  function onKeyDown(event) {
    if (keyMatches(event.code, KEYS.up) || keyMatches(event.code, KEYS.down)
      || keyMatches(event.code, KEYS.left) || keyMatches(event.code, KEYS.right)
      || keyMatches(event.code, KEYS.shoot)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    held.add(event.code);
    if (keyMatches(event.code, KEYS.shoot)) queued |= ACTION_SHOOT;
    if (keyMatches(event.code, KEYS.pass)) queued |= ACTION_PASS;
    if (keyMatches(event.code, KEYS.confirm)) queued |= ACTION_CONFIRM;
    if (keyMatches(event.code, KEYS.pause)) queued |= ACTION_PAUSE;
  }
  function onKeyUp(event) {
    held.delete(event.code);
  }
  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    queued |= ACTION_SHOOT;
  }
  function onBlur() {
    held.clear();
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('blur', onBlur);

  // Movement direction this frame, normalised; sprint while a shift key is held.
  function direction() {
    let x = 0;
    let y = 0;
    for (const code of held) {
      if (keyMatches(code, KEYS.left)) x -= 1;
      if (keyMatches(code, KEYS.right)) x += 1;
      if (keyMatches(code, KEYS.up)) y -= 1;
      if (keyMatches(code, KEYS.down)) y += 1;
    }
    if (x !== 0 && y !== 0) {
      x *= Math.SQRT1_2;
      y *= Math.SQRT1_2;
    }
    const sprint = KEYS.sprint.some((code) => held.has(code));
    return { x, y, sprint };
  }

  function takeActions() {
    const actions = queued;
    queued = 0;
    return actions;
  }

  // The last mouse click in canvas pixels, if the player just clicked.
  function takeClick() {
    const point = click;
    click = null;
    return point;
  }

  return { direction, takeActions, takeClick };
}
