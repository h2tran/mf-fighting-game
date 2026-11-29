# Ember Clash

[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/h2tran/mf-fighting-game/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/h2tran/mf-fighting-game/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

**Ember Clash** is a complete two-player fighting game that runs in a desktop
browser from static files — no build step, no network requests, no libraries.
Two fighters meet on a dusk rooftop above a city skyline: **Kai**, the ember
brawler, against **Rin**, the storm kicker. Best of three rounds, 60 seconds a
round, first to two round wins takes the match.

## How to play

Open `game/index.html` in a browser (or run `node serve.ts` and visit
http://localhost:8080). Click a mode on the title screen, or press Enter.

- **Player vs Player** — two players on one keyboard.
- **Player vs CPU** — practice against a simple AI that approaches, attacks in
  range, blocks sometimes and jumps occasionally.
- **Swap Fighters** — swap which fighter is Player 1.

## Controls

| | P1 (Kai / Rin) | P2 |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab | F | , |
| Heavy punch | G | . |
| Sweep kick | V | N |
| Uppercut | R | M |
| Special / Super | H | / |

## Moves and systems

Every move has its own reach, startup, recovery and damage: a fast short jab,
a slower long heavy punch, a low sweep that knocks down, a launching
uppercut, and a projectile special (Kai's **Ember Wave**, Rin's **Gale
Slash**). Landing hits builds meter; 50 meter fires the special, a full 100
meter fires a bigger **SUPER** with a screen flash. Blocking holds reduce
damage to a chip and show a block spark. Hits freeze the action for a few
frames (hit-stop), heavy hits shake the screen, and damage numbers float up
from every connect. A round ends by K.O. or by the timer (higher health wins);
a draw replays the round.

## File layout

- `game/index.html` — the page; loads the game modules.
- `game/src/config.js` — constants, tuning, fighter definitions.
- `game/src/input.js` — keyboard + mouse input, P1/P2 mappings.
- `game/src/fighter.js` — fighter state machine (idle/walk/jump/attack/block/hit/ko).
- `game/src/moves.js` — the move table: range, damage, startup, recovery, knockback.
- `game/src/combat.js` — hitboxes, collision, damage, meter, projectiles, rounds, timer.
- `game/src/ai.js` — the CPU opponent.
- `game/src/render.js` — canvas drawing: fighters, stage, HUD, effects, sparks.
- `game/src/audio.js` — WebAudio synth blips (silent until first input).
- `game/src/shots.js` — `?shot=` staging for the screenshots.
- `game/src/main.js` — game loop and state wiring.
- `main.ts` — the make.fun hand-in program (copies `game/` + `screenshots/`,
  writes `dossier.json`).
- `serve.ts` — lean static server for local play-testing.
- `screenshots/` — four real renders of the game in a headless browser.

## Screenshots

`shots.json` lists the four staged shots: `1-fight.jpg` (mid-fight cover),
`2-title.jpg` (title screen), `3-super.jpg` (super move), `4-ko.jpg`
(K.O. banner and winner pose).

## License

MIT — see `LICENSE`.
