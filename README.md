# twin-lanterns-spot-difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/partpartong/twin-lanterns-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/partpartong/twin-lanterns-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Twin Lanterns** — a spot-the-difference game across three hand-painted
scenes: **Pasar Malam** (the night market), **Pelabuhan Fajar** (the harbour
at dawn) and **Taman Teh** (the tea garden). Each scene is drawn twice,
side by side, almost alike — but a handful of details quietly differ: the
moon loses a bite, a cat slips away, a sail changes colour, a teacup goes
missing. Find them all before the clock runs out.

Every picture is painted procedurally on canvas at runtime — no image
files, no libraries, no network requests — so the differences are exact
and the twins are pixel-identical everywhere else.

## How to play

- **Click** a difference in either picture (original or twin). Found
  differences get a green ring and a check badge on both pictures.
- The counter at the top tracks how many remain, with a pip per difference.
- **Wrong clicks cost 6 seconds** and break your combo. Combos pay bonus
  points for consecutive finds.
- **H** spends one of three hints per scene (−40 points) to ring the area
  of a hidden difference.
- Finish a scene for a time bonus; clear all three to win. Run out of
  time and the lanterns dim — retry the scene.

## Controls

| Input | Action |
| --- | --- |
| Mouse click | Mark a difference in either picture |
| Arrow keys | Move the keyboard reticle (Shift = fine steps) |
| Enter / Space | Mark at the reticle |
| Tab | Switch the reticle between the twins |
| H | Hint (3 per scene) |
| 1 · 2 · 3 | Jump to a scene |
| R | Restart scene |
| P | Pause |
| M | Mute |

Sound is synthesised with WebAudio: combo chimes, a wrong-click thud,
hint bells, fanfares and a soft night-market ambience. A screen-reader
status line announces every find and how many remain.

## Run it locally

No build step, no dependencies — plain ES modules and canvas 2D.

```sh
node serve.ts        # then open http://localhost:8080
# or simply open game/index.html in a desktop browser
```

To build the make.fun dossier (copies `game/` and `screenshots/` to `out/`
and writes `out/dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Requires Node.js 22.18 or later for `main.ts`; the game itself runs in any
current desktop browser.

## Layout

- `game/index.html` — the page; everything it loads lives under `game/`
- `game/src/scenes.js` — the three procedural scene painters and their
  difference tables
- `game/src/main.js` — game state, HUD, input, markers, timer, scoring
- `game/src/audio.js` — procedural WebAudio sounds and ambience
- `main.ts` — dossier entry point using `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (market, harbour, garden, title)
