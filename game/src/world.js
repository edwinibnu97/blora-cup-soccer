// Blora Cup world: players, ball, goals, stamina, clock and crowd mood.
// One fixed step (1/60 s) advances everything; the renderer only paints.
import {
  PITCH, GOAL_MOUTH, GOAL_DEPTH, HOME, AWAY, TEAM_SIZE, PLAYER_RADIUS,
  PLAYER_SPEED, SPRINT_SPEED, SPRINT_DRAIN, STAMINA_REGEN, STAMINA_MIN_SPRINT,
  BALL_RADIUS, BALL_FRICTION, PASS_SPEED, SHOOT_SPEED, SHOT_RISE, GRAVITY,
  CELEBRATION_STEPS, SHAKE_MAX, COLORS, MATCH_SECONDS, STEP,
} from './config.js';

export const EVENT_GOAL = 1;
export const EVENT_SAVE = 2;
export const EVENT_OVER = 4;

const NUMBERS = [1, 4, 5, 8, 9];

function formationSpots(team) {
  const { x, y, width, height } = PITCH;
  const cy = y + height / 2;
  const dir = team.attack;
  const gx = dir === 1 ? x + 34 : x + width - 34;
  const spots = [
    { x: gx, y: cy, role: 'keeper' },
    { x: x + width / 2 - dir * (width / 2 - 190), y: cy - 120, role: 'defender' },
    { x: x + width / 2 - dir * (width / 2 - 190), y: cy + 120, role: 'defender' },
    { x: x + width / 2 - dir * 90, y: cy, role: 'midfield' },
    { x: x + width / 2 + dir * 130, y: cy - 40, role: 'striker' },
  ];
  return spots;
}

function makePlayer(team, index, spot) {
  return {
    team, index, num: NUMBERS[index], role: spot.role,
    x: spot.x, y: spot.y, vx: 0, vy: 0,
    face: team.attack, stamina: 100, sprinting: false,
    shotId: -1, diveY: (GOAL_MOUTH.top + GOAL_MOUTH.bottom) / 2,
  };
}

export function createWorld(random) {
  const state = {
    players: [],
    ball: { x: 0, y: 0, z: 0, vz: 0, vx: 0, vy: 0, owner: -1, lastTouch: 0 },
    score: { home: 0, away: 0 },
    clock: MATCH_SECONDS,
    phase: 'title', // title | play | celebrate | fulltime
    celebrate: 0,
    scorer: null, // 'home' | 'away' | null
    winner: null,
    excitement: 0.25,
    shake: 0,
    flash: 0,
    particles: [],
    trail: [],
    kickoffTeam: 'home',
    time: 0,
    shotId: 0, // increments on every shot, so each keeper commits one dive per shot
  };

  function resetPositions(kickoffTeam) {
    state.players = [];
    for (const team of [HOME, AWAY]) {
      const spots = formationSpots(team);
      for (let i = 0; i < TEAM_SIZE; i += 1) {
        state.players.push(makePlayer(team === HOME ? 'home' : 'away', i, spots[i]));
      }
    }
    // Kickoff law: the strikers start well back from the centre spot, so the
    // kicking team has a moment to build instead of a free run at goal.
    const centreX = PITCH.x + PITCH.width / 2;
    for (const p of state.players) {
      if (p.role === 'striker') {
        p.x += (p.x < centreX ? -70 : 70);
      }
    }
    state.ball.x = PITCH.x + PITCH.width / 2;
    state.ball.y = PITCH.y + PITCH.height / 2;
    state.ball.z = 0;
    state.ball.vz = 0;
    state.ball.vx = 0;
    state.ball.vy = 0;
    const kicker = state.players.find((p) => p.team === kickoffTeam && p.role === 'midfield');
    state.ball.owner = state.players.indexOf(kicker);
    state.ball.lastTouch = state.ball.owner;
    state.trail = [];
  }

  function reset() {
    state.score.home = 0;
    state.score.away = 0;
    state.clock = MATCH_SECONDS;
    state.phase = 'title';
    state.celebrate = 0;
    state.scorer = null;
    state.winner = null;
    state.excitement = 0.25;
    state.shake = 0;
    state.flash = 0;
    state.particles = [];
    state.kickoffTeam = 'home';
    state.time = 0;
    resetPositions('home');
  }

  function teamOf(player) {
    return player.team === 'home' ? HOME : AWAY;
  }

  function goalCentre(team) {
    const { x, width } = PITCH;
    const gx = team.attack === 1 ? x + width : x;
    return { x: gx, y: (GOAL_MOUTH.top + GOAL_MOUTH.bottom) / 2 };
  }

  function nearestToBall(team, excludeOwner) {
    let best = null;
    let bestD = Infinity;
    for (const p of state.players) {
      if (p.team !== team) continue;
      if (excludeOwner && state.players.indexOf(p) === state.ball.owner) continue;
      const dx = p.x - state.ball.x;
      const dy = p.y - state.ball.y;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  function passTarget(owner) {
    const mates = state.players.filter((p) => p.team === owner.team && p !== owner);
    let best = null;
    let bestScore = -Infinity;
    const goal = goalCentre(teamOf(owner));
    for (const mate of mates) {
      const forward = (mate.x - owner.x) * teamOf(owner).attack;
      let nearestFoe = Infinity;
      for (const foe of state.players) {
        if (foe.team === owner.team) continue;
        const dx = foe.x - mate.x;
        const dy = foe.y - mate.y;
        nearestFoe = Math.min(nearestFoe, dx * dx + dy * dy);
      }
      const score = forward * 2 + Math.sqrt(nearestFoe) - Math.abs(mate.y - goal.y) * 0.1;
      if (score > bestScore) {
        bestScore = score;
        best = mate;
      }
    }
    return best;
  }

  function kickDust(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        kind: 'dust', x, y,
        vx: random.range(-0.6, 0.6), vy: random.range(-0.9, -0.1),
        life: random.range(14, 26), max: 26, size: random.range(3, 6),
        color: '#ffffff',
      });
    }
  }

  function burstConfetti(x, y, count) {
    for (let i = 0; i < count; i += 1) {
      state.particles.push({
        kind: 'confetti', x: x + random.range(-30, 30), y: y + random.range(-20, 20),
        vx: random.range(-1.4, 1.4), vy: random.range(0.4, 2.2),
        life: random.range(50, 110), max: 110, size: random.range(4, 8),
        color: random.pick(COLORS.confetti), rot: random.range(0, 6.28), vr: random.range(-0.2, 0.2),
      });
    }
  }

  function passBall(owner) {
    const target = passTarget(owner);
    if (!target) return false;
    const dx = target.x - state.ball.x;
    const dy = target.y - state.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    const lead = 14;
    state.ball.vx = ((dx / d) * PASS_SPEED) + (target.vx * 0.4);
    state.ball.vy = ((dy / d) * PASS_SPEED) + (target.vy * 0.4);
    state.ball.vz = 0;
    state.ball.owner = -1;
    state.ball.lastTouch = state.players.indexOf(owner);
    state.ball.passTo = state.players.indexOf(target);
    kickDust(state.ball.x, state.ball.y, 4);
    return true;
  }

  function shootBall(owner, aim) {
    // Aim at the goal this team attacks.
    const foeGoal = goalCentre(teamOf(owner));
    const tx = aim ? aim.x : foeGoal.x + (random.range(-14, 14));
    // Aim at the corners: a shot down the middle is a keeper's catch.
    const ty = aim ? aim.y : foeGoal.y + random.range(-45, 45);
    const dx = tx - state.ball.x;
    const dy = ty - state.ball.y;
    const d = Math.hypot(dx, dy) || 1;
    state.ball.vx = (dx / d) * SHOOT_SPEED;
    state.ball.vy = (dy / d) * SHOOT_SPEED;
    state.ball.vz = SHOT_RISE;
    state.ball.owner = -1;
    state.ball.lastTouch = state.players.indexOf(owner);
    state.ball.passTo = -1;
    state.shotId += 1;
    state.shake = Math.max(state.shake, 3);
    kickDust(state.ball.x, state.ball.y, 7);
  }

  // What the autopilot (and the away AI) wants the controlled player to do.
  function autopilotControl(player) {
    // Dribble and shoot at the goal this team attacks.
    const goal = goalCentre(teamOf(player));
    const dx = state.ball.x - player.x;
    const dy = state.ball.y - player.y;
    const dist = Math.hypot(dx, dy);
    const control = { x: 0, y: 0, sprint: false, shoot: false, pass: false, click: null };
    if (state.ball.owner === state.players.indexOf(player)) {
      const gd = Math.hypot(goal.x - player.x, goal.y - player.y);
      let foeNear = Infinity;
      let foeX = 0;
      let foeY = 0;
      for (const foe of state.players) {
        if (foe.team === player.team) continue;
        const d = Math.hypot(foe.x - player.x, foe.y - player.y);
        if (d < foeNear) {
          foeNear = d;
          foeX = foe.x;
          foeY = foe.y;
        }
      }
      if (gd < 170) {
        control.shoot = true;
      } else if (foeNear < 50) {
        control.pass = true;
      } else {
        // Dribble at the goal, steering away from the nearest defender.
        const gx = (goal.x - player.x) / (gd || 1);
        const gy = (goal.y - player.y) / (gd || 1);
        const ex = (player.x - foeX) / (foeNear || 1);
        const ey = (player.y - foeY) / (foeNear || 1);
        control.x = gx * 0.8 + ex * 0.35;
        control.y = gy * 0.8 + ey * 0.35;
        const len = Math.hypot(control.x, control.y) || 1;
        control.x /= len;
        control.y /= len;
        control.sprint = player.stamina > 30;
      }
    } else {
      control.x = dx / (dist || 1);
      control.y = dy / (dist || 1);
      control.sprint = dist > 120 && player.stamina > 30;
    }
    return control;
  }

  function movePlayer(player, control, dt) {
    const wantSprint = control.sprint && player.stamina > STAMINA_MIN_SPRINT;
    player.sprinting = wantSprint && (control.x !== 0 || control.y !== 0);
    if (player.sprinting) player.stamina = Math.max(0, player.stamina - SPRINT_DRAIN * dt * 60 * STEP * 60 / 60);
    else player.stamina = Math.min(100, player.stamina + STAMINA_REGEN * dt * 60 * STEP * 60 / 60);
    const tired = 0.8 + 0.2 * (player.stamina / 100);
    const speed = (player.sprinting ? SPRINT_SPEED : PLAYER_SPEED) * tired;
    player.vx = control.x * speed;
    player.vy = control.y * speed;
    player.x += player.vx;
    player.y += player.vy;
    if (control.x !== 0) player.face = control.x > 0 ? 1 : -1;
    // Stay on the pitch; the keeper stays near the goal.
    const m = PLAYER_RADIUS + 2;
    player.x = Math.max(PITCH.x + m, Math.min(PITCH.x + PITCH.width - m, player.x));
    player.y = Math.max(PITCH.y + m, Math.min(PITCH.y + PITCH.height - m, player.y));
    if (player.role === 'keeper') {
      const gx = teamOf(player).attack === 1 ? PITCH.x + 44 : PITCH.x + PITCH.width - 44;
      player.x = Math.max(gx - 26, Math.min(gx + 26, player.x));
    }
  }

  function aiControl(player) {
    const dx = state.ball.x - player.x;
    const dy = state.ball.y - player.y;
    const dist = Math.hypot(dx, dy);
    const control = { x: 0, y: 0, sprint: false, shoot: false, pass: false, click: null };
    if (player.role === 'keeper') {
      const speed = Math.hypot(state.ball.vx, state.ball.vy);
      const towardMe = (teamOf(player).attack === 1 && state.ball.vx < -2)
        || (teamOf(player).attack === -1 && state.ball.vx > 2);
      let targetY;
      if (towardMe && speed > 6.5) {
        // A shot: the keeper commits to ONE dive and can guess wrong.
        // He picks his spot when the shot is struck and cannot change it.
        if (player.shotId !== state.shotId) {
          player.shotId = state.shotId;
          player.diveY = Math.max(
            GOAL_MOUTH.top + 8,
            Math.min(GOAL_MOUTH.bottom - 8, state.ball.y + random.range(-20, 20)),
          );
        }
        targetY = player.diveY;
        control.sprint = true;
      } else {
        // No shot: track the ball when it is close, hold the centre otherwise.
        const ballNear = Math.abs(state.ball.x - (teamOf(player).attack === 1 ? PITCH.x : PITCH.x + PITCH.width)) < 320;
        targetY = ballNear
          ? Math.max(GOAL_MOUTH.top + 12, Math.min(GOAL_MOUTH.bottom - 12, state.ball.y))
          : (GOAL_MOUTH.top + GOAL_MOUTH.bottom) / 2;
        control.sprint = Math.abs(targetY - player.y) > 60;
      }
      const gx = teamOf(player).attack === 1 ? PITCH.x + 44 : PITCH.x + PITCH.width - 44;
      control.x = (gx - player.x) / 40;
      control.y = (targetY - player.y) / 40;
      return control;
    }
    const closest = nearestToBall(player.team, false);
    if (closest === player) {
      // Press the ball: chase it, and take it when close.
      control.x = dx / (dist || 1);
      control.y = dy / (dist || 1);
      control.sprint = dist > 90;
    } else {
      // Hold a goal-side shape that drifts with the ball.
      const spot = formationSpots(teamOf(player))[player.index];
      const shiftX = (state.ball.x - (PITCH.x + PITCH.width / 2)) * 0.28;
      const tx = spot.x + shiftX;
      const ty = spot.y + (state.ball.y - (PITCH.y + PITCH.height / 2)) * 0.2;
      const ddx = tx - player.x;
      const ddy = ty - player.y;
      const dd = Math.hypot(ddx, ddy);
      if (dd > 6) {
        control.x = ddx / dd;
        control.y = ddy / dd;
      }
    }
    return control;
  }

  function ownerActions(owner, control) {
    if (control.shoot) {
      shootBall(owner, control.click);
      return EVENT_SAVE * 0; // no event
    }
    if (control.pass) {
      passBall(owner);
    }
    return 0;
  }

  function step(dt, human, humanIsHome) {
    state.time += dt;
    let events = 0;

    // Particles and mood always age, even on the title screen.
    for (let i = state.particles.length - 1; i >= 0; i -= 1) {
      const p = state.particles[i];
      p.life -= 1;
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'confetti') {
        p.vy += 0.03;
        p.vx *= 0.995;
        p.rot += p.vr;
      } else {
        p.vy -= 0.02;
      }
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    state.excitement += (0.22 - state.excitement) * 0.004;
    state.shake *= 0.86;
    if (state.shake < 0.2) state.shake = 0;
    state.flash *= 0.9;
    if (state.flash < 0.02) state.flash = 0;

    if (state.phase === 'celebrate') {
      state.celebrate -= 1;
      if (state.celebrate % 12 === 0) {
        burstConfetti(
          PITCH.x + PITCH.width / 2 + (state.scorer === 'home' ? 200 : -200),
          PITCH.y + 120, 12,
        );
      }
      if (state.celebrate <= 0) {
        resetPositions(state.scorer === 'home' ? 'away' : 'home');
        state.phase = 'play';
      }
      return events;
    }
    if (state.phase === 'fulltime') return events;

    // Title screen: the ball sits at centre while both teams shuffle into shape.
    if (state.phase === 'title') {
      for (const p of state.players) {
        const spot = formationSpots(teamOf(p))[p.index];
        p.x += (spot.x - p.x) * 0.02;
        p.y += (spot.y - p.y) * 0.02 + Math.sin(state.time * 2 + p.index) * 0.15;
      }
      return events;
    }

    // Play: the clock runs, players move, the ball flies.
    state.clock -= dt;
    if (state.clock <= 0) {
      state.clock = 0;
      state.phase = 'fulltime';
      state.winner = state.score.home === state.score.away
        ? 'draw'
        : state.score.home > state.score.away ? 'home' : 'away';
      state.excitement = 1;
      burstConfetti(PITCH.x + PITCH.width / 2, PITCH.y + 100, 60);
      return EVENT_OVER;
    }

    const controlledIndex = humanIsHome === false ? -1 : nearestToBall('home', false)
      ? state.players.indexOf(nearestToBall('home', false)) : -1;
    for (let i = 0; i < state.players.length; i += 1) {
      const p = state.players[i];
      let control;
      if (human && i === controlledIndex) control = human;
      else if (state.ball.owner === i) control = autopilotControl(p);
      else control = aiControl(p);
      movePlayer(p, control, dt);
      if (state.ball.owner === i && human && i === controlledIndex) ownerActions(p, human);
      else if (state.ball.owner === i) {
        // The AI owner dribbles, passes under pressure and shoots in range.
        const c = autopilotControl(p);
        if (c.shoot) shootBall(p, null);
        else if (c.pass) passBall(p);
      }
    }

    // The ball carrier dribbles: the ball rides at their feet.
    if (state.ball.owner >= 0) {
      const owner = state.players[state.ball.owner];
      const ox = owner.x + owner.face * (PLAYER_RADIUS + BALL_RADIUS - 2);
      const oy = owner.y + 6;
      state.ball.x = ox;
      state.ball.y = oy;
      state.ball.z = 0;
      state.ball.vx = owner.vx * 0.8;
      state.ball.vy = owner.vy * 0.8;
      // A tackler right on the carrier can pop the ball loose, but it is a
      // duel, not a magnet: the ball squirts forward, so the attack can live on.
      for (const foe of state.players) {
        if (foe.team === owner.team) continue;
        const d = Math.hypot(foe.x - state.ball.x, foe.y - state.ball.y);
        if (d < PLAYER_RADIUS + BALL_RADIUS - 4 && random.next() < 0.07) {
          state.ball.owner = -1;
          const dx = state.ball.x - foe.x;
          const dy = state.ball.y - foe.y;
          const len = Math.hypot(dx, dy) || 1;
          const attack = teamOf(owner).attack;
          state.ball.vx = (dx / len) * 3.5 + attack * 1.5 + random.range(-0.8, 0.8);
          state.ball.vy = (dy / len) * 3.5 + random.range(-0.8, 0.8);
          kickDust(state.ball.x, state.ball.y, 3);
          break;
        }
      }
    } else {
      // A loose ball: friction, rise and fall, walls, and anyone can win it.
      state.ball.x += state.ball.vx;
      state.ball.y += state.ball.vy;
      state.ball.z += state.ball.vz;
      state.ball.vz -= GRAVITY;
      if (state.ball.z < 0) {
        state.ball.z = 0;
        state.ball.vz = 0;
      }
      state.ball.vx *= BALL_FRICTION;
      state.ball.vy *= BALL_FRICTION;
      // Trail: the ball reads at speed.
      state.trail.push({ x: state.ball.x, y: state.ball.y, z: state.ball.z });
      if (state.trail.length > 10) state.trail.shift();

      const speed = Math.hypot(state.ball.vx, state.ball.vy);
      // Top and bottom walls bounce; the goal lines bounce outside the mouth.
      if (state.ball.y < PITCH.y + BALL_RADIUS) {
        state.ball.y = PITCH.y + BALL_RADIUS;
        state.ball.vy = Math.abs(state.ball.vy) * 0.7;
      }
      if (state.ball.y > PITCH.y + PITCH.height - BALL_RADIUS) {
        state.ball.y = PITCH.y + PITCH.height - BALL_RADIUS;
        state.ball.vy = -Math.abs(state.ball.vy) * 0.7;
      }
      const inMouth = state.ball.y > GOAL_MOUTH.top && state.ball.y < GOAL_MOUTH.bottom;
      if (state.ball.x < PITCH.x - GOAL_DEPTH) {
        // Crossed the left line.
        if (inMouth && state.ball.z < 14) return goalScored('away');
        state.ball.x = PITCH.x - GOAL_DEPTH;
        state.ball.vx = Math.abs(state.ball.vx) * 0.6;
      }
      if (state.ball.x > PITCH.x + PITCH.width + GOAL_DEPTH) {
        if (inMouth && state.ball.z < 14) return goalScored('home');
        state.ball.x = PITCH.x + PITCH.width + GOAL_DEPTH;
        state.ball.vx = -Math.abs(state.ball.vx) * 0.6;
      }
      if (state.ball.x < PITCH.x + BALL_RADIUS && !inMouth) {
        state.ball.x = PITCH.x + BALL_RADIUS;
        state.ball.vx = Math.abs(state.ball.vx) * 0.7;
      }
      if (state.ball.x > PITCH.x + PITCH.width - BALL_RADIUS && !inMouth) {
        state.ball.x = PITCH.x + PITCH.width - BALL_RADIUS;
        state.ball.vx = -Math.abs(state.ball.vx) * 0.7;
      }

      // Who wins a loose ball: the pass target first, then anyone close and slow enough.
      if (speed < 6) {
        let taker = null;
        if (state.ball.passTo >= 0) {
          const target = state.players[state.ball.passTo];
          if (Math.hypot(target.x - state.ball.x, target.y - state.ball.y) < 20) taker = target;
        }
        if (!taker) {
          // A scramble is won by the nearest player, not by array order.
          let bestD = Infinity;
          for (const p of state.players) {
            const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
            if (d < PLAYER_RADIUS + BALL_RADIUS + 2 && d < bestD) {
              bestD = d;
              taker = p;
            }
          }
        }
        if (taker) {
          state.ball.owner = state.players.indexOf(taker);
          state.ball.passTo = -1;
          state.ball.vx = 0;
          state.ball.vy = 0;
          state.ball.vz = 0;
          state.ball.z = 0;
        }
      }
      // The keeper saves: a fast ball near the keeper is parried upfield,
      // away from the goal he defends, hard enough to clear the area.
      for (const p of state.players) {
        if (p.role !== 'keeper') continue;
        const d = Math.hypot(p.x - state.ball.x, p.y - state.ball.y);
        if (d < PLAYER_RADIUS + BALL_RADIUS + 8 && speed > 4) {
          state.ball.vx = teamOf(p).attack * random.range(7, 9);
          state.ball.vy = random.range(-3, 3);
          state.ball.vz = 1.5;
          state.shake = Math.max(state.shake, 4);
          kickDust(state.ball.x, state.ball.y, 5);
          events |= EVENT_SAVE;
          break;
        }
      }
    }
    return events;
  }

  function goalScored(team) {
    if (team === 'home') state.score.home += 1;
    else state.score.away += 1;
    state.scorer = team;
    state.phase = 'celebrate';
    state.celebrate = CELEBRATION_STEPS;
    state.excitement = 1;
    state.shake = SHAKE_MAX;
    state.flash = 0.55;
    const gx = team === 'home'
      ? PITCH.x + PITCH.width - 40
      : PITCH.x + 40;
    burstConfetti(gx, (GOAL_MOUTH.top + GOAL_MOUTH.bottom) / 2, 70);
    burstConfetti(PITCH.x + PITCH.width / 2, PITCH.y + 110, 40);
    return EVENT_GOAL;
  }

  function startMatch() {
    reset();
    state.phase = 'play';
  }

  reset();
  return { state, reset, resetPositions, startMatch, step, autopilotControl, goalCentre };
}
