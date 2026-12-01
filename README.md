# NOVA DRIFT

Blast the shardlings. Harvest the stars. A complete original arcade
arena shooter that plays offline in a desktop browser from its own files.

[![best-arcade-game-20261201-2000 bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/smakmostacker-coder/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/smakmostacker-coder/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

Bounty page: https://make.fun/bounty/best-arcade-game-20261201-2000

## The game

You fly the drift-ship through a collapsing starfield while shardlings
hunt you down. One rule, learned in ten seconds: shoot what flies at
you, grab what it drops.

- **Five shardling kinds**, each with its own shape and behaviour:
  drifters that chase, darters that telegraph a lunge, splitters that
  burst into two drifters, spitters that keep their distance and shoot,
  and the bulwark — a ringed hex that fires radial bullet bursts every
  few seconds on every fifth wave.
- **Risk-reward scoring**: chained kills raise a combo multiplier up to
  x5; a shardling that brushes past without touching pays a +15 graze
  bonus; star-gems drop from kills and pay double if grabbed while still
  hot; dashing through a shardling shreds it for fewer points than a
  shot. Nova bombs (E or right-click, three per run, one back per wave
  cleared) clear the sky.
- **Escalating waves**: each wave spawns more shardlings, faster, with
  new kinds unlocking as you climb; wave-clear bonuses and a fresh bomb
  keep the climb going.
- **Arcade complete**: score at the top, lives as hearts in the top-right
  corner, wave number top-left, combo meter under the score, instant
  restart (R or click) from the game-over screen, which shows the final
  score, the wave reached and the best score.

## Controls

- **WASD / arrow keys** — move
- **Mouse** — aim (auto-fire is always on)
- **Space / Shift** — dash through danger (brief invulnerability, kills
  on contact pay less)
- **E / right-click** — nova bomb
- **P** — pause, **M** — mute

## How it runs

`game/` is plain static files — open `game/index.html` in desktop Chrome
(or `node serve.ts` and open http://localhost:8080). No network request,
no build step, no libraries. All sound is synthesised with WebAudio.

`main.ts` (Node 22, stdlib only) hands the entry in: it copies `game/`
and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and
writes `/output/dossier.json` with `buildDossier` from
`vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | The page: canvas, styles, module entry |
| `game/src/main.js` | Boot, fixed-timestep loop, shortcuts |
| `game/src/world.js` | State machine, scoring, collisions, restart |
| `game/src/entities.js` | Ship, shardlings, bullets, gems, particles |
| `game/src/waves.js` | The wave director |
| `game/src/render.js` | All drawing, including the HUD |
| `game/src/input.js` | Keyboard + mouse, plus scripted input |
| `game/src/audio.js` | Synthesised WebAudio sound effects |
| `game/src/random.js` | Seeded RNG so a run reproduces exactly |
| `game/src/shots.js` | Screenshot modes (`?shot=title\|play\|boss\|end`) |
| `game/src/config.js` | Every tunable number, in one place |

The screenshots under `screenshots/` are real renders of the game's own
code in headless Chromium, driven by the autopilot in `shots.js`
(`?shot=...&seed=7`): the boss fight is the cover, then mid-game action,
the title screen, and the game-over screen showing the final score.

## Built for make.fun

Built for the best-arcade-game-20261201-2000 "Make the best arcade game"
bounty on make.fun:
<https://make.fun/c/best-arcade-game-20261201-2000>.
The game, its art, its sounds and its name are original work written for
this entry.

## License

MIT — see the `LICENSE` file in this repository.
