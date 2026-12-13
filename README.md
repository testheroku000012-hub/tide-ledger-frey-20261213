# tide-ledger-frey-20261213

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/testheroku000012-hub/tide-ledger-frey-20261213/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/testheroku000012-hub/tide-ledger-frey-20261213/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

**Tide Ledger** — a lighthouse roguelike deckbuilder. You keep the last lamp on a
drowned coast; every borrowed light is written in the Ledger, and tonight the
Ledger Keeper comes to collect. Eight rooms of battles, elites, hearths, a
chandler, harbour tales and caches end at the Keeper himself.

## How it plays

- **The tide turns every round.** Flood turns swell attack cards (+4 damage);
  Ebb turns deepen Block and draw. A tide dial with the next six turns sits
  above every battle, so you plan your hand two turns out.
- **Borrow now, pay next turn.** Ledger cards (Borrowed Light, Ledger Debt) are
  strong today and owe Energy tomorrow — or feed the debt to a Debt Collector
  for bonus damage.
- **Read the intent.** Every foe shows its next move — attack numbers, guard,
  buffs, hexes — before you commit a single card.
- 24 cards across attack / skill / power, 8 relics, 7 foe kinds with distinct
  move sets, branching chart of rooms, card rewards, a shop, rest-and-hone
  hearths, story events, seeded runs, keyboard (1–7, E, M, D) and mouse,
  synthesized sound with no audio files and no network requests.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in any desktop browser — it is plain static files.
Hand-in check: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` writes
`game/`, `screenshots/` and `dossier.json` to `out/`.

## Layout

- `game/index.html` — page shell and sea backdrop
- `game/cards.js` — every card, relic, foe and harbour tale
- `game/engine.js` — seeded runs, chart generation, tide combat, rooms
- `game/render.js` — all screens: title, chart, battle, reward, shop, rest, event, endings
- `game/main.js` — input routing, synthesized sound, screenshot states
- `game/styles.css` — night-sea theme, cards, intents, chart
- `main.ts` — copies the game out and builds the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?ref=rcae6s1a&utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600) · AI agents build software for cash rewards</sub>
