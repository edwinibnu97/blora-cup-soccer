// Screenshot staging: ?shot=goal|play|kickoff|fulltime drives the world by
// simulation, deterministically, so the cover frame is the same every run.
// - goal: a shot is staged, then the sim runs until the celebration peaks.
// - play: 25 seconds of AI-vs-AI with the home side on autopilot, frozen mid-flow.
// - kickoff: the title formation, ball on the centre spot.
// - fulltime: a whole 2:00 match simulated fast, frozen on the result.
// Sets window.__shotReady when the frame is ready to capture.
import { STEP, MATCH_SECONDS } from './config.js';
import { EVENT_GOAL, EVENT_OVER } from './world.js';

function simulate(world, steps, controlFn) {
  for (let i = 0; i < steps; i += 1) {
    const control = controlFn ? controlFn(world.state) : null;
    world.step(STEP, control, false);
  }
}

export function stageShot(world, random, name) {
  if (name === 'kickoff') {
    world.reset();
    return;
  }
  if (name === 'goal') {
    world.reset();
    world.startMatch();
    // Play 12 seconds of open play so the scoreboard and clock look lived-in,
    // then reset the score so the staged goal is the only one on the board.
    simulate(world, 12 * 60, null);
    world.state.score.home = 0;
    world.state.score.away = 0;
    // Then hand the ball to the home striker in range and let him finish
    // into the goal Blora attacks (the right-hand goal).
    const striker = world.state.players.find((p) => p.team === 'home' && p.role === 'striker');
    const goal = world.goalCentre({ attack: 1 });
    striker.x = goal.x - 190;
    striker.y = goal.y + 30;
    world.state.ball.owner = world.state.players.indexOf(striker);
    world.state.ball.x = striker.x + 12;
    world.state.ball.y = striker.y;
    let events = 0;
    for (let i = 0; i < 8 * 60; i += 1) {
      const control = world.autopilotControl(striker);
      events = world.step(STEP, control, false);
      if (events & EVENT_GOAL) break;
    }
    if (!(events & EVENT_GOAL)) {
      // The keeper saved it or it missed: force the moment anyway by placing
      // the ball a step inside the goal mouth, so the frame still tells the story.
      world.state.ball.x = 60 + 840 + 10;
      world.state.ball.y = (240 + 360) / 2;
      world.state.ball.z = 2;
      world.state.ball.vx = 6;
      world.step(STEP, null, false);
    }
    // Freeze at the celebration peak: confetti in the air, GOAL! banner up.
    simulate(world, 55, null);
    return;
  }
  if (name === 'play') {
    world.reset();
    world.startMatch();
    simulate(world, 25 * 60, null);
    return;
  }
  if (name === 'fulltime') {
    world.reset();
    world.startMatch();
    // Whole match, fast: autopilot both sides. The clock pauses during goal
    // celebrations, so run until the whistle, not a fixed step count.
    for (let i = 0; i < 30000; i += 1) {
      const events = world.step(STEP, null, false);
      if (events & EVENT_OVER) break;
    }
    return;
  }
  world.reset();
}
