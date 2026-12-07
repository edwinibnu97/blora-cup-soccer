// Blora Cup boot: canvas, fixed-step loop, screens, and ?shot= staging.
// The game is static files only: no network requests, no accounts, no storage
// beyond a local best-result string.
import { STEP, VIEW, BEST_KEY } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_GOAL, EVENT_SAVE, EVENT_OVER } from './world.js';
import { createRenderer, SCREEN_TITLE, SCREEN_PLAY, SCREEN_PAUSED, SCREEN_OVER } from './render.js';
import { createInput, ACTION_SHOOT, ACTION_PASS, ACTION_CONFIRM, ACTION_PAUSE } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || 7);
const shotName = params.get('shot');
const random = createRandom(seed);
const world = createWorld(random);
const renderer = createRenderer(canvas);
const input = createInput(canvas);
const audio = createAudio();

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

function bestResult() {
  try {
    return window.localStorage.getItem(BEST_KEY);
  } catch (error) {
    return null;
  }
}
function saveBest() {
  try {
    const previous = window.localStorage.getItem(BEST_KEY);
    const line = `Blora ${world.state.score.home} - ${world.state.score.away} Pati`;
    if (!previous || world.state.score.home > Number((previous.match(/Blora (\d+)/) || [])[1] || 0)) {
      window.localStorage.setItem(BEST_KEY, line);
    }
  } catch (error) {
    // Storage is a nicety, never a crash.
  }
}

let screen = SCREEN_TITLE;
let savedBest = false;

function draw() {
  renderer.draw(world.state, screen, bestResult());
}

// World coordinates from a canvas-pixel click (the renderer fits 960x600).
function toWorld(point) {
  const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
  const ox = (canvas.width - VIEW.width * scale) / 2;
  const oy = (canvas.height - VIEW.height * scale) / 2;
  return { x: (point.x - ox) / scale, y: (point.y - oy) / scale };
}

function handleEvents(events) {
  if (events & EVENT_GOAL) {
    audio.cheer();
    audio.whistle(false);
  }
  if (events & EVENT_SAVE) audio.thump();
  if (events & EVENT_OVER) {
    audio.whistle(true);
    screen = SCREEN_OVER;
    if (!savedBest) {
      saveBest();
      savedBest = true;
    }
  }
}

let last = performance.now();
let accumulator = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const elapsed = Math.min(0.1, (now - last) / 1000);
  last = now;
  accumulator += elapsed;

  const actions = input.takeActions();
  const click = input.takeClick();
  if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) screen = SCREEN_PAUSED;
  else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
  if (actions & ACTION_CONFIRM) {
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      world.startMatch();
      audio.whistle(false);
      screen = SCREEN_PLAY;
      savedBest = false;
    } else if (screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
    }
  }
  if (click && screen === SCREEN_TITLE) {
    audio.unlock();
    world.startMatch();
    audio.whistle(false);
    screen = SCREEN_PLAY;
    savedBest = false;
  }

  let steps = 0;
  while (accumulator >= STEP && steps < 5) {
    accumulator -= STEP;
    steps += 1;
    if (screen === SCREEN_PLAY) {
      const move = input.direction();
      const worldClick = click && (actions & ACTION_SHOOT) ? toWorld(click) : null;
      const control = {
        x: move.x, y: move.y, sprint: move.sprint,
        shoot: Boolean(actions & ACTION_SHOOT),
        pass: Boolean(actions & ACTION_PASS),
        click: worldClick,
      };
      const events = world.step(STEP, control, true);
      if (control.shoot || control.pass) audio.thump();
      handleEvents(events);
    } else if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      world.step(STEP, null, false);
    }
  }
  draw();
}

if (shotName) {
  // Screenshot mode: stage the frame deterministically, draw once, signal ready.
  stageShot(world, random, shotName);
  screen = shotName === 'fulltime' ? SCREEN_OVER : shotName === 'kickoff' ? SCREEN_TITLE : SCREEN_PLAY;
  draw();
  window.__shotReady = true;
} else {
  requestAnimationFrame(frame);
}
