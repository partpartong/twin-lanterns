# Twin Lanterns

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/partpartong/twin-lanterns/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/partpartong/twin-lanterns/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

A spot-the-difference game in three painted scenes. Two pictures sit side by
side — a night market under festival lanterns, a harbour at dawn, and a quiet
tea garden — and each pair hides exactly seven differences: a lantern that
changed colour, a cat that wandered off, a gull missing from the flock, a koi
gone from the pond.

Every scene is painted procedurally on canvas from a seeded generator, so the
two panels are pixel-identical except where a difference was planted. There
are no image assets and no dependencies; the soundscape (pentatonic chimes
that climb with each find, a low wooden knock for a miss) is synthesised with
WebAudio.

## How to play

- Click or tap either picture where the two disagree. Found differences ring
  in gold on both panels.
- A wrong click costs five seconds and breaks your streak. Streaks pay
  bonus points, and leftover time converts to score at the end of a scene.
- You carry three hints for the whole run (`H`) — a pulse of lantern light
  marks one remaining difference, for a small score cost.
- Keyboard: arrow keys move a reticle between panels, `Enter` marks a spot,
  `P` pauses, `M` mutes, `R` restarts the scene. A screen-reader status line
  announces every find, miss and hint.
- Each scene is timed (150s, 150s, 165s). Clear all three to light every
  lantern; your best score is kept locally.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Node 22.18 or later, no install step. `main.ts` is the entry point that
assembles the submission dossier (`game/` + `screenshots/` + `dossier.json`)
into `MAKEFUN_OUTPUT_DIR`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshot stills for the dossier are composed with `?shot=market`,
`?shot=harbour`, `?shot=garden` and `?shot=title` (see `shots.json`).

## Layout

- `game/index.html` — page shell
- `game/src/scenes.js` — the three procedural scene painters and their
  seven differences each
- `game/src/main.js` — engine: input, timer, scoring, hints, overlays
- `game/src/audio.js` — synthesised WebAudio soundscape
- `main.ts` / `serve.ts` — dossier builder and local static server
- `vendor/makefun-game.ts` — the make.fun dossier library

MIT licensed.
