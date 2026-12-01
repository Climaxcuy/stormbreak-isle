[![Bamboo Hollow on make.fun](https://make.fun/badge/best-survival-game-20261130-2200)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/rank/Climaxcuy/stormbreak-isle)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/reward/Climaxcuy/stormbreak-isle)](https://make.fun/bounty/best-survival-game-20261130-2200)

# BAMBOO HOLLOW — Monsoon Survival

A top-down 2D survival game set in a giant bamboo grove during monsoon
season. You have **6 days** to outlast the hollow: gather bamboo shoots,
poles, river stones, wild ginger and vines by day — because at night the
razorback boars charge and the river floods, shrinking your safe ground.

## The choice at the heart of the game

Every bamboo shoot is a decision: **eat it now** (+20 hunger) or **plant
it** and wait for a whole new bamboo clump to rise — food today versus a
renewable forest tomorrow.

## Features

- **Day/night gameplay shift** — calm gathering by day; aggressive boars,
  monsoon rain, fireflies and a rising river by night.
- **Active threats on screen** — razorback boars stalk, telegraph and
  charge; night floods drain your health if you wade without a raft.
- **Crafting chain** — river stone + pole → stone axe; pole + vine →
  bamboo shelter; plus bamboo fences (they stop charges), a rain barrel
  that catches drinking water, ginger tonic and a bamboo raft.
- **Original WebAudio synth sound** — gather clicks, craft chimes, boar
  grunts and charge rushes, all generated in code. No audio assets.
- **Hand-drawn canvas art** — segmented bamboo stalks with cream node
  rings, jade/emerald palette, boar-orange accents, rain particles.
- **Deterministic** — fixed seed and a 60 Hz fixed timestep; no network,
  no external assets, system fonts only.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| E (hold) | Gather the highlighted resource |
| R | Eat a bamboo shoot |
| Q | Plant a bamboo shoot |
| C | Crafting menu (arrows + Enter) |
| Space | Poke a boar (better with the stone axe) |
| F | Drink from the rain barrel |
| 1 | Drink a ginger tonic |

## Run it

Open `game/index.html` in any browser — that is the whole game.

The make.fun hand-in entrypoint is `main.ts`: it copies `game/` and
`screenshots/` into `MAKEFUN_OUTPUT_DIR` (default `/output`) and writes
`dossier.json` via the vendored `buildDossier`.

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```
