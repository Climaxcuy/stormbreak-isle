# stormbreak-isle

[![Best Survival Game](https://make.fun/badge/best-survival-game-20261130-2200)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/rank/Climaxcuy/stormbreak-isle)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/reward/Climaxcuy/stormbreak-isle)](https://make.fun/bounty/best-survival-game-20261130-2200)

**Stormbreak Isle** — a survival game on a cliff island in a permanent storm. Gather stormwood and lightning-ore by day, craft a lightning rod, a storm shelter and a storm lantern before the night storm arrives. At night the storm-crows hunt and lightning strikes the ground — a raised rod drinks the strikes for you, a shelter heals you, a lantern pushes the dark back. Spend your wood on fire or on rods: you cannot have both. Survive 3 days and break the storm.

- Day/night storm cycle: dusk rolls in, night brings crows and frequent strikes.
- Gather → craft chain: stormwood + lightning-ore → rod → shelter → lantern.
- Sacrifice choice: wood for fire/food vs wood for lightning protection.
- Threats on screen: storm-crows and ground lightning strikes with a visible hit flash.
- Deterministic: fixed seed, fixed 60 Hz timestep, staged screenshot scenes.

## Run it

```sh
python3 -m http.server 8000 --directory game
```

Then open http://localhost:8000/ — WASD/arrows move, E gather, C craft menu, Enter craft, F eat a stormberry, Space swing at crows, mouse click also swings.

Made for the [Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200) bounty on [make.fun](https://make.fun).
