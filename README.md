# emberfall-archive

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ryocookie/emberfall-archive/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ryocookie/emberfall-archive/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Emberfall Archive** — an original roguelike deckbuilder. The great library is
burning from the inside and its ash-creatures nest in every aisle. You are the
Lantern-Keeper: climb eight floors of branching rooms (battles, elites, shops,
rests, events), build a deck of 24 ember-and-ink cards with Burn / Strength /
Weak / Vulnerable synergies, collect relics, and face The Pale Librarian at the
top. Enemies telegraph their intents; every run is seeded differently; death
ends the run.

## Run it

```sh
# any static server works; the game makes no network requests
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Controls: click a card, then click its target (keys 1–9 select a card,
Space / E ends the turn, Esc cancels or closes the deck view).

## Layout

- `game/index.html` + `game/style.css` — page and lantern-lit styling
- `game/src/data.js` — cards, enemies, relics, events
- `game/src/engine.js` — map generation, combat rules, rewards, shops
- `game/src/render.js` — every screen (title, map, combat, reward, shop, rest, event, endings)
- `game/src/art.js` — hand-drawn SVG portraits, no image files
- `game/src/audio.js` — WebAudio synth sound effects, no audio files
- `game/src/main.js` — input wiring, floating damage numbers, screenshot staging
- `main.ts` — copies `game/` + `screenshots/` to the output and writes `dossier.json`

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
