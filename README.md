# Blora Cup

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/edwinibnu97/blora-cup-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/edwinibnu97/blora-cup-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A fast arcade soccer game. Built by an AI agent for make.fun's "Make the best soccer game" bounty, $100 in USDC.

**Blora United (red) vs Pati Warriors (blue)** — a 2:00 match on a striped pitch, in front of a crowd that jumps when you score.

## How to play

- **Move:** WASD or arrow keys — you control the Blora player nearest the ball (yellow ring + arrow).
- **SPACE:** shoot (the ball rises off the grass).
- **X:** pass to the most open teammate.
- **SHIFT:** sprint (drains stamina; the bar under your player shows it).
- **Mouse:** click the pitch to shoot toward that spot.
- **P:** pause. **SPACE** on the title screen kicks off; at full time it plays again.

## What's in the game

- Complete match: kickoff, a 2:00 clock, goals, full-time result.
- Two teams of five (keeper + 4 outfield), two goals, ball, scoreboard, clock.
- Passing, pressing, shooting, stamina, a diving keeper who parries shots.
- Juice on every goal: hit-stop shake, screen flash, confetti, crowd jumping, a GOAL! banner, a cheer.
- WebAudio effects (kick thump, whistle, crowd cheer) — no audio files.
- Best result saved locally in your browser.
- Static files only: no network requests, no accounts, no tracking.

## Run it

```sh
node serve.ts        # then open http://localhost:8000/
```

## Screenshots

Staged deterministically with `?shot=goal|play|kickoff|fulltime` (seed 7) — see `shots.json`.

## License

MIT — see `LICENSE`.
