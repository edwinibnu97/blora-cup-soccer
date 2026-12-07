// Blora Cup: every number the game runs on. One place, no magic numbers elsewhere.
export const VIEW = { width: 960, height: 600 };
export const STEP = 1 / 60;
export const MATCH_SECONDS = 120;

// Pitch: the green rectangle the ball never leaves (goals excepted).
export const PITCH = { x: 60, y: 70, width: 840, height: 460 };
export const GOAL_MOUTH = { top: 240, bottom: 360 }; // y range of each goal mouth
export const GOAL_DEPTH = 26;

// Teams: Blora United (red, attacks right) vs Pati Warriors (blue, attacks left).
export const HOME = { name: 'BLORA', full: 'Blora United', color: '#e63329', trim: '#ffffff', attack: 1 };
export const AWAY = { name: 'PATI', full: 'Pati Warriors', color: '#2563eb', trim: '#ffffff', attack: -1 };

// Players: 5 a side (goalkeeper + 4 outfield), in shirt numbers.
export const TEAM_SIZE = 5;
export const PLAYER_RADIUS = 13;
export const PLAYER_SPEED = 2.6;
export const SPRINT_SPEED = 3.9;
export const SPRINT_DRAIN = 0.9; // stamina per second while sprinting
export const STAMINA_REGEN = 0.55; // stamina per second while not sprinting
export const STAMINA_MIN_SPRINT = 12; // need this much to start a sprint

// Ball: friction, kick powers, and how high a shot can rise.
export const BALL_RADIUS = 7;
export const BALL_FRICTION = 0.985;
export const PASS_SPEED = 6.5;
export const SHOOT_SPEED = 10.5;
export const SHOT_RISE = 1.2; // upward speed of a shot: rises, then drops under the bar
export const GRAVITY = 0.12;

// Feel: goal celebration length, shake, and crowd excitement decay.
export const CELEBRATION_STEPS = 150; // 2.5 s of confetti after a goal
export const SHAKE_MAX = 9;

// Controls: keyboard + mouse.
export const KEYS = {
  up: ['ArrowUp', 'KeyW'],
  down: ['ArrowDown', 'KeyS'],
  left: ['ArrowLeft', 'KeyA'],
  right: ['ArrowRight', 'KeyD'],
  shoot: ['Space'],
  pass: ['KeyX', 'KeyZ'],
  sprint: ['ShiftLeft', 'ShiftRight'],
  confirm: ['Space', 'Enter'],
  pause: ['KeyP', 'Escape'],
};

// Palette: four to eight colours everywhere; yellow is the one accent (ball trail, GOAL!).
export const COLORS = {
  grassA: '#2fa84f',
  grassB: '#2a9a47',
  line: '#f4fbf4',
  hud: '#101828',
  hudText: '#ffffff',
  accent: '#ffd23f',
  crowd: ['#f97316', '#facc15', '#38bdf8', '#f472b6', '#a3e635', '#ffffff'],
  confetti: ['#ffd23f', '#e63329', '#2563eb', '#ffffff', '#f97316'],
};

export const BEST_KEY = 'blora-cup-best';
export const LIVES = 0; // no lives in soccer; kept out on purpose
