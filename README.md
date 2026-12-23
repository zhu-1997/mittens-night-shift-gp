# Mittens Night-Shift GP

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/zhu-1997/mittens-night-shift-gp/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/zhu-1997/mittens-night-shift-gp/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600?utm_source=github&utm_medium=readme&utm_campaign=best-kart-racer-game-20261222-1600)

**Mittens Night-Shift GP** is an original browser kart racer set inside a cozy night-shift convenience store. Race around aisles, coolers, the checkout counter, the auto door, and a rainy parking lot. Pick up silly store items, outdrive three AI rivals, and finish the 3-lap night shift first.

## What’s in the game

- Complete kart racer: 4 karts on a starting grid (Mittens + 3 AI), 3-lap race, lap counter, live standings, finish/order screen.
- Original convenience-store theme: aisles, cold cases, checkout, auto door, rainy parking lot.
- Item pickups (`?` boxes): **Onigiri Boost**, **Hot Coffee Turbo**, **Umbrella Shield**, **Basket Slow** hazard.
- Keyboard + mouse controls, WebAudio synth sound effects/music cues.
- Runs offline from static files (no network requests).

## Controls

- **Drive:** `W` / `↑`
- **Brake/Reverse:** `S` / `↓`
- **Steer:** `A/D` or `←/→`
- **Use item:** `Space` or mouse click
- **Restart:** `R` (or click / Up on finish)
- **Mute:** `M`

## Run locally

Serve the `game/` folder with any static server (Node 22+):

```sh
node serve.ts
```

Then open `http://localhost:8080` in a desktop browser.

## Build the hand-in output

```sh
mkdir -p out
# PowerShell:
$env:MAKEFUN_OUTPUT_DIR='out'; node --experimental-strip-types main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json` using the vendored `makefun-game.ts` helper.

## Project layout

- `main.ts` – builds `/output` (or `MAKEFUN_OUTPUT_DIR`) with game, screenshots, and dossier.
- `serve.ts` – tiny local static server for `game/`.
- `vendor/makefun-game.ts` – make.fun game dossier helper (unchanged kit copy).
- `game/` – playable static game (HTML + JS modules).
- `screenshots/` – real in-game screenshots.
- `shots.json` – screenshot capture routes.

## License

MIT (see `LICENSE`).
