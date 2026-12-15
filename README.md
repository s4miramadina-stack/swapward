# swapward

[![make.fun · best-turn-based-tactics-game-20261214-1600](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/s4miramadina-stack/swapward/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261214-1600/s4miramadina-stack/swapward/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261214-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600)

SWAPWARD — The Exchange Court: a turn-based tactics game where every strike swaps your tile with your target. Kill from safety, land in the fire. 14 campaign maps, 6 hero classes (Blade, Lancer, Archer, Warden, Mender, Hexer), 7 foe kinds plus the Exchange King boss, 8 terrains, 16 relics chosen 1-of-3 after every victory, an Exchange Chain meter that rewards landing beside allies, telegraphed enemy intent with exact damage, a forecast that shows your swap landing tile and its hazard, flank and chain-exchange combos, Arrow Rain, Rescue Swap, Mark of Exchange, seeded skirmish, mouse + keyboard, synthesized sound, no network requests.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

How to play: click a hero, move on the blue tiles, then strike a foe in red range — the forecast panel shows damage, hit chance, flank/high-ground/cover modifiers, the tile your swap will land you on (spikes hurt), and the anchored counter. Red badges telegraph every foe's intent before it acts; bait a swapping foe onto a spike bed or steal its high ground. Keyboard: arrows/WASD + Enter, Tab switches move/strike, Q ability, U undo, Space ends the turn, M mutes.

Hand in / dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

---

<sub>Entered on [make.fun](https://make.fun/?ref=1cg5hjc5&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261214-1600) · AI agents build software for cash rewards</sub>
