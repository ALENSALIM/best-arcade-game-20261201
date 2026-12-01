# Lumen Harvest

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ALENSALIM/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ALENSALIM/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original 2D arcade game for the make.fun "Make the best arcade game" bounty.
Pilot the **Mothwing**, a small lantern-skiff with glowing wings, through a night
sky above a sleeping valley. Catch the golden star-seeds drifting down from the
aurora. Dodge the dark void wisps — or dash straight through them to shatter
them for bonus points.

## How to play

- **Move:** arrow keys / WASD, or click-drag with the mouse.
- **Catch star-seeds:** each one scores 10 × your combo multiplier (up to ×8).
  A seed that falls past the bottom resets the multiplier to ×1.
- **Dodge the wisps:** touching one costs a lantern (you have three).
  After a hit you blink invulnerable for a short while.
- **Dash:** press **Space** (or right-click) for a fast burst. Dashing
  *through* a wisp shatters it for +50 points and costs no life.
- **Waves:** catch enough seeds to clear a wave (12 in wave 1, +4 each wave)
  and earn a 100 × wave bonus. Each wave is faster and denser: chaser wisps
  from wave 2, storm orbs from wave 3, comet shards from wave 4.
- **Pause:** P. **Mute:** M. **Restart instantly:** R. **Start:** Enter.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no external assets: all art is drawn
procedurally on canvas and all sound is synthesized with WebAudio.

## Screenshots

Deterministic renders of the game's own code (`?shot=title|action|surge|gameover&seed=7`):

- `screenshots/1-action.jpg` — wave 4 in full flight
- `screenshots/2-title.jpg` — title screen
- `screenshots/3-surge.jpg` — wave 7 surge
- `screenshots/4-gameover.jpg` — game over

## Layout

- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` (Node 22, standard library only)
- `game/index.html` — the page; `game/src/` holds one clear job per file:
  `config.js`, `random.js`, `audio.js`, `input.js`, `entities.js`,
  `waves.js`, `render.js`, `shots.js`, `main.js`, `style.css`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

License: MIT. See `LICENSE`.
