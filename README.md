# garden-game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/zuoyilove/garden-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/zuoyilove/garden-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

四季菜园 (Four-Season Garden) — a 2D canvas gardening game: plant seeds, water them, shoo the aphids, harvest when ripe, and sell at the season's price. Four crops pay off on different schedules, water and soil carry between days, and every season rewards different crops. A year is 32 days; bank 300 coins by year's end for a harvest year.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. No build step, no network requests — everything is static files under `game/`.

### How to play

- **WASD / arrows** — walk the gardener (watering can always in hand)
- **Mouse click** — plant / water / harvest the plot you click; click the pond to refill the can
- **Space** — work the plot at your feet
- **1–4** — pick a seed (radish, lettuce, tomato, pumpkin); click a seed card again to buy one
- **5 / C** — take the watering can
- **E** — end the day · **P** — pause · **M** — sound · **R** — plant another year

### The crops

- **萝卜 Radish** — 2 days, spring & winter love it
- **生菜 Lettuce** — 3 days, spring & summer
- **番茄 Tomato** — 4 days, summer & autumn
- **南瓜 Pumpkin** — 6 days, autumn's golden prize

A crop in season sells for +50%. Crops only grow while their soil is wet, and each harvest spends the soil's fertility — leave a bed fallow and it recovers. Aphids land on growing crops at dawn; shoo them the same day or they eat a third of the plant's growth.

---

<sub>Entered on [make.fun](https://make.fun/?ref=dcz81z7d&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
