// Blora Cup renderer: every pixel the judge sees. One canvas, world coordinates
// 960x600 scaled to fit, crowd around the pitch, TV-style score bug on top.
import {
  VIEW, PITCH, GOAL_MOUTH, GOAL_DEPTH, HOME, AWAY, PLAYER_RADIUS,
  BALL_RADIUS, COLORS,
} from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CROWD_DOTS = [];
for (let i = 0; i < 260; i += 1) {
  CROWD_DOTS.push({
    side: i % 4,
    t: (i * 0.6180339887) % 1,
    u: (i * 0.3183098861) % 1,
    color: COLORS.crowd[i % COLORS.crowd.length],
    phase: (i * 0.771) % 6.28,
  });
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const cw = canvas.width;
    const ch = canvas.height;
    const scale = Math.min(cw / VIEW.width, ch / VIEW.height);
    const ox = (cw - VIEW.width * scale) / 2;
    const oy = (ch - VIEW.height * scale) / 2;
    return { scale, ox, oy };
  }

  function drawCrowd(state) {
    const jump = state.excitement;
    for (const dot of CROWD_DOTS) {
      let x = 0;
      let y = 0;
      if (dot.side === 0) { // top strip, under the HUD
        x = 20 + dot.t * (VIEW.width - 40);
        y = 50 + dot.u * 12;
      } else if (dot.side === 1) { // bottom strip
        x = 20 + dot.t * (VIEW.width - 40);
        y = 546 + dot.u * 44;
      } else if (dot.side === 2) { // left strip
        x = 8 + dot.u * 40;
        y = 80 + dot.t * (VIEW.height - 160);
      } else { // right strip
        x = VIEW.width - 48 + dot.u * 40;
        y = 80 + dot.t * (VIEW.height - 160);
      }
      const bounce = Math.abs(Math.sin(state.time * 6 + dot.phase)) * jump * 7;
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(x, y - bounce, 3.1, 0, 6.2832);
      ctx.fill();
    }
  }

  function drawPitch() {
    const { x, y, width, height } = PITCH;
    // Mown stripes.
    for (let i = 0; i < 12; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? COLORS.grassA : COLORS.grassB;
      ctx.fillRect(x + (i * width) / 12, y, width / 12, height);
    }
    // Ad boards between the stands and the grass.
    ctx.fillStyle = '#101828';
    ctx.fillRect(x, y - 8, width, 8);
    ctx.fillRect(x, y + height, width, 8);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 7px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('★ BLORA CUP ★ MAKE.FUN ★ BLORA CUP ★ MAKE.FUN ★', x + width / 2, y - 4);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('BLORA UNITED  •  PATI WARRIORS  •  BLORA CUP', x + width / 2, y + height + 4);
    // Markings.
    ctx.strokeStyle = COLORS.line;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, width, height);
    ctx.beginPath();
    ctx.moveTo(x + width / 2, y);
    ctx.lineTo(x + width / 2, y + height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height / 2, 62, 0, 6.2832);
    ctx.stroke();
    ctx.fillStyle = COLORS.line;
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height / 2, 4, 0, 6.2832);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const side of [0, 1]) {
      const bx = side === 0 ? x : x + width;
      const dir = side === 0 ? 1 : -1;
      ctx.strokeRect(Math.min(bx, bx + dir * 110), y + 90, 110, height - 180);
      ctx.strokeRect(Math.min(bx, bx + dir * 44), y + 150, 44, height - 300);
      ctx.beginPath();
      ctx.arc(bx + dir * 78, y + height / 2, 3, 0, 6.2832);
      ctx.fill();
    }
    // Corner arcs: a quarter circle inside each corner.
    const corners = [
      [x, y, 0], [x + width, y, Math.PI / 2],
      [x, y + height, -Math.PI / 2], [x + width, y + height, Math.PI],
    ];
    for (const [cx, cy, start] of corners) {
      ctx.beginPath();
      ctx.arc(cx, cy, 12, start, start + Math.PI / 2);
      ctx.stroke();
    }
  }

  function drawGoal(side) {
    const { x, y, width } = PITCH;
    const gx = side === 0 ? x : x + width;
    const depth = side === 0 ? -GOAL_DEPTH : GOAL_DEPTH;
    // Net: white mesh behind the mouth.
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(Math.min(gx, gx + depth), GOAL_MOUTH.top, GOAL_DEPTH, GOAL_MOUTH.bottom - GOAL_MOUTH.top);
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i += 1) {
      const lx = gx + (depth * i) / 4;
      ctx.beginPath();
      ctx.moveTo(lx, GOAL_MOUTH.top);
      ctx.lineTo(lx, GOAL_MOUTH.bottom);
      ctx.stroke();
    }
    for (let i = 1; i < 5; i += 1) {
      const ly = GOAL_MOUTH.top + ((GOAL_MOUTH.bottom - GOAL_MOUTH.top) * i) / 5;
      ctx.beginPath();
      ctx.moveTo(Math.min(gx, gx + depth), ly);
      ctx.lineTo(Math.max(gx, gx + depth), ly);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(gx - 3, GOAL_MOUTH.top - 3, 6, GOAL_MOUTH.bottom - GOAL_MOUTH.top + 6);
    ctx.fillRect(Math.min(gx, gx + depth) - 3, GOAL_MOUTH.top - 3, GOAL_DEPTH + 6, 6);
    ctx.fillRect(Math.min(gx, gx + depth) - 3, GOAL_MOUTH.bottom - 3, GOAL_DEPTH + 6, 6);
  }

  function drawPlayer(player, controlled) {
    const team = player.team === 'home' ? HOME : AWAY;
    const keeper = player.role === 'keeper';
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.ellipse(player.x, player.y + PLAYER_RADIUS - 2, PLAYER_RADIUS * 0.9, 4.5, 0, 0, 6.2832);
    ctx.fill();
    // Controlled player: accent ring and a bouncing arrow above.
    if (controlled) {
      ctx.strokeStyle = COLORS.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS + 6, 0, 6.2832);
      ctx.stroke();
      const bob = Math.sin(Date.now() / 180) * 3;
      ctx.fillStyle = COLORS.accent;
      ctx.beginPath();
      ctx.moveTo(player.x, player.y - PLAYER_RADIUS - 14 + bob);
      ctx.lineTo(player.x - 7, player.y - PLAYER_RADIUS - 24 + bob);
      ctx.lineTo(player.x + 7, player.y - PLAYER_RADIUS - 24 + bob);
      ctx.closePath();
      ctx.fill();
    }
    // Kit: circle, white trim, shirt number.
    ctx.fillStyle = keeper ? '#f8fafc' : team.color;
    ctx.strokeStyle = team.trim;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(player.x, player.y, PLAYER_RADIUS, 0, 6.2832);
    ctx.fill();
    ctx.stroke();
    if (keeper) {
      ctx.fillStyle = team.color;
      ctx.beginPath();
      ctx.arc(player.x, player.y, PLAYER_RADIUS - 5, 0, 6.2832);
      ctx.fill();
    }
    ctx.fillStyle = keeper ? '#ffffff' : '#ffffff';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.num), player.x, player.y + 0.5);
    // Stamina bar under the controlled player.
    if (controlled) {
      const w = 36;
      const ratio = player.stamina / 100;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(player.x - w / 2, player.y + PLAYER_RADIUS + 6, w, 5);
      ctx.fillStyle = ratio > 0.35 ? '#4ade80' : '#f87171';
      ctx.fillRect(player.x - w / 2, player.y + PLAYER_RADIUS + 6, w * ratio, 5);
    }
  }

  function drawBall(state) {
    const ball = state.ball;
    // Trail: the ball reads at speed.
    for (let i = 0; i < state.trail.length; i += 1) {
      const t = state.trail[i];
      const alpha = (i / state.trail.length) * 0.35;
      ctx.fillStyle = `rgba(255,210,63,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(t.x, t.y - (t.z || 0), BALL_RADIUS * (0.4 + 0.6 * (i / state.trail.length)), 0, 6.2832);
      ctx.fill();
    }
    // Shadow on the grass (shrinks as the ball rises).
    const lift = ball.z || 0;
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 4, Math.max(3, BALL_RADIUS * (1 - lift / 90)), 3.5, 0, 0, 6.2832);
    ctx.fill();
    // The ball itself, bigger as it rises, with a spinning pentagon.
    const r = BALL_RADIUS * (1 + lift / 110);
    const spin = state.time * 9;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#101828';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y - lift, r, 0, 6.2832);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#101828';
    ctx.beginPath();
    ctx.arc(ball.x + Math.cos(spin) * r * 0.35, ball.y - lift + Math.sin(spin) * r * 0.35, r * 0.32, 0, 6.2832);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(ball.x - Math.cos(spin + 2) * r * 0.5, ball.y - lift - Math.sin(spin + 2) * r * 0.5, r * 0.2, 0, 6.2832);
    ctx.fill();
  }

  function drawParticles(state) {
    for (const p of state.particles) {
      const alpha = Math.max(0, p.life / p.max);
      if (p.kind === 'confetti') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        ctx.restore();
      } else {
        ctx.globalAlpha = alpha * 0.5;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * alpha, 0, 6.2832);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function clockText(seconds) {
    const s = Math.max(0, Math.ceil(seconds));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }

  function drawHud(state) {
    // TV score bug: one bar, score and clock grouped like a broadcast.
    ctx.fillStyle = COLORS.hud;
    ctx.fillRect(0, 0, VIEW.width, 46);
    ctx.fillStyle = HOME.color;
    ctx.fillRect(330, 6, 86, 34);
    ctx.fillStyle = AWAY.color;
    ctx.fillRect(544, 6, 86, 34);
    ctx.fillStyle = COLORS.hudText;
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(HOME.name, 373, 24);
    ctx.fillText(AWAY.name, 587, 24);
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(`${state.score.home}  -  ${state.score.away}`, 480, 21);
    // Clock sits under the score, small but legible.
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillStyle = COLORS.accent;
    ctx.fillText(clockText(state.clock), 480, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('★ BLORA CUP', 14, 24);
    ctx.textAlign = 'right';
    const hint = state.phase === 'play' ? 'SPACE shoot · X pass · SHIFT sprint' : 'BLORA UTD vs PATI WRS';
    ctx.fillText(hint, VIEW.width - 14, 24);
    ctx.textAlign = 'center';
  }

  function banner(text, sub, color) {
    ctx.save();
    ctx.translate(VIEW.width / 2, 250);
    const pulse = 1 + Math.sin(Date.now() / 130) * 0.04;
    ctx.scale(pulse, pulse);
    ctx.fillStyle = 'rgba(16,24,40,0.82)';
    ctx.fillRect(-230, -52, 460, 104);
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.strokeRect(-230, -52, 460, 104);
    ctx.fillStyle = color;
    ctx.font = 'bold 52px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, -10);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.fillText(sub, 0, 30);
    ctx.restore();
  }

  function draw(state, screen, best) {
    const { scale, ox, oy } = fit();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1220';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const shx = (Math.random() * 2 - 1) * state.shake;
    const shy = (Math.random() * 2 - 1) * state.shake;
    ctx.setTransform(scale, 0, 0, scale, ox + shx * scale, oy + shy * scale);

    drawCrowd(state);
    drawPitch();
    drawGoal(0);
    drawGoal(1);

    // Controlled player: the home player nearest the ball.
    let controlled = -1;
    if (screen === SCREEN_PLAY) {
      let bestD = Infinity;
      for (let i = 0; i < state.players.length; i += 1) {
        const p = state.players[i];
        if (p.team !== 'home') continue;
        const d = (p.x - state.ball.x) ** 2 + (p.y - state.ball.y) ** 2;
        if (d < bestD) {
          bestD = d;
          controlled = i;
        }
      }
    }
    for (let i = 0; i < state.players.length; i += 1) {
      drawPlayer(state.players[i], i === controlled);
    }
    drawBall(state);
    drawParticles(state);

    // Goal flash.
    if (state.flash > 0) {
      ctx.fillStyle = `rgba(255,255,255,${state.flash.toFixed(2)})`;
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    }

    // Vignette: two depth layers over the pitch edge.
    const grad = ctx.createRadialGradient(
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.45,
      VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.95,
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);

    drawHud(state);

    if (state.phase === 'celebrate') {
      const team = state.scorer === 'home' ? HOME : AWAY;
      banner('GOAL!', `${team.full} scores  •  ${state.score.home} - ${state.score.away}`, COLORS.accent);
    }
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(11,18,32,0.55)';
      ctx.fillRect(0, 46, VIEW.width, VIEW.height - 46);
      banner('BLORA CUP', 'Blora United vs Pati Warriors  •  2:00 on the clock', '#ffffff');
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press SPACE or click to kick off', VIEW.width / 2, 330);
      ctx.font = '15px Arial, sans-serif';
      ctx.fillStyle = '#dbeafe';
      ctx.fillText('Move: WASD / arrows  •  SPACE: shoot  •  X: pass  •  SHIFT: sprint', VIEW.width / 2, 358);
      if (best) {
        ctx.fillStyle = COLORS.accent;
        ctx.font = 'bold 15px Arial, sans-serif';
        ctx.fillText(`Best result: ${best}`, VIEW.width / 2, 384);
      }
    }
    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(11,18,32,0.6)';
      ctx.fillRect(0, 46, VIEW.width, VIEW.height - 46);
      banner('PAUSED', 'Press P or SPACE to play on', '#ffffff');
    }
    if (screen === SCREEN_OVER) {
      ctx.fillStyle = 'rgba(11,18,32,0.72)';
      ctx.fillRect(0, 46, VIEW.width, VIEW.height - 46);
      const line = state.winner === 'draw'
        ? 'A draw  •  honours even'
        : `${state.winner === 'home' ? HOME.full : AWAY.full} win it!`;
      banner('FULL TIME', `${line}  •  ${state.score.home} - ${state.score.away}`, COLORS.accent);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 18px Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Press SPACE to play again', VIEW.width / 2, 330);
    }
  }

  return { draw, clockText };
}
