# 🔥 Emberfall Deck — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/biesepuluh/roguelike-deckbuilder-makefun/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/biesepuluh/roguelike-deckbuilder-makefun/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

You are the **Last Lantern Keeper**, climbing a collapsing clocktower whose
great clock is creeping toward a midnight that never ends. Every floor is a
branching map of battles, elites, campfires, a moth merchant, treasure caches
and strange events. Draft cards after every victory, bend the rules with
relics, chain **Combo Bursts**, stack **Burn + Poison**, **Stun** the boss out
of its heaviest move, and snuff out **The Hollow Hour** at the summit — before
your lantern goes out. Every run is seeded (the seed is shown in the HUD), so
a tower can be replayed or shared with `?seed=123`. Climb harder with
**Ascension 1–5** (tougher foes, +12% gold per level) or take the **Daily Run**
— one seeded tower per day, the same climb for everyone.

## How to play

- **Map:** click a glowing node to climb. Plan rests before elites, save gold
  for the shop, and remember HP persists between fights.
- **Combat:** you have **3 Energy** and draw **5 cards** each turn. Enemies
  telegraph their next move above their heads — `⚔ Attack X`, `🛡 Block X`,
  `✦ buff/debuff`, `☠ HEAVY X` — so every turn is a puzzle: block the heavy
  hit, or race the kill?
- **⚡ Combo:** every card you play in a turn builds the chain — every **3rd
  card** triggers a **COMBO BURST** (AoE damage that scales with the chain,
  screen-shake and all). Cheap 0-cost cards like Ember Waltz exist to feed it.
- **Statuses:** 🔥 **Burn** and ☣ **Poison** tick at the start of the enemy's
  turn, ignoring Block (both can kill before it acts), 💫 **Stun** makes an
  enemy skip its whole move, 💔 **Vulnerable** = +50% damage taken, 🌀 **Weak**
  = −25% damage dealt, 💪 **Strength** adds to every attack, 🛡 **Block**
  absorbs damage and resets each turn.
- **Deckbuilding:** after each victory pick **1 of 3 cards** (or skip to keep
  the deck thin). Elites roll a visible **affix** (🛡 Armored, 💢 Enraged,
  🌵 Thorny, 🪙 Gilded) and grant **relics**; campfires heal 30% or upgrade a
  card (`+`); the shop sells cards, relics, healing and card removal.
- **Win / lose:** defeat the boss — who cracks into **Phase 2** below half HP
  with +3 Strength and a crueler pattern — or fall, and read your run summary
  (best combo included).

### Controls

| Input | Action |
|---|---|
| Click card | Play it (self/AoE cards play instantly) |
| Click card, then enemy | Target a single-enemy card |
| `1`–`5` | Play / select card in hand |
| `E` or `Enter` | End turn |
| `Esc` | Cancel targeting |
| `M` | Mute / unmute procedural sound |

## Cards (28)

Starters: **Ember Strike** (6 dmg), **Ashen Guard** (5 Block), **Kindle**
(0-cost, 3 Burn), **Lantern Flare** (4 dmg, draw 2).
Draftable commons: Bell Hammer, **Cinder Rain** (AoE + Burn), Iron Bell,
Wax Shield, Oil Flask (Vulnerable + Weak), Stoke the Fire (+1 Energy),
Spark Chain (AoE), **Ember Waltz** (0-cost, dmg + draw — combo fuel).
Uncommons: Twin Candles (2 hits), Second Wind (draw 3), Thorn Candle,
**Phoenix Sigil** (Block + heal), Kindled Rage (+2 Strength), Pyre Verdict
(bonus damage per Burn), Mirror Shard, **Venom Sting** (dmg + 4 Poison),
**Toxic Rain** (AoE Poison), **Frozen Minute** (Stun + draw).
Rares: **Inferno** (18 dmg + 5 Burn), **Supernova** (12 AoE + 4 Burn),
Stolen Hour (draw 3, +2 Energy), Aegis of Dawn, **Shatter Bell**
(12 dmg + Stun), **Midnight Guillotine** (16 dmg, +14 vs below-half-HP).
Every card can be upgraded (`+`) for bigger numbers.

## Relics (16)

Brass Key (+1 Energy turn 1) · Oil Heart (Burn +1) · Wildfire Wick (Burn
spreads) · Warm Cloak (heal after victories) · Iron Lantern (start with
Block) · Moth Wing (draw +1 turn 1) · Coin Purse (+40% gold) · Whetstone
(+1 Strength) · Thorn Ring (reflect 3) · Cracked Hourglass (+12 Max HP) ·
Haggler's Token (−25% shop prices) · Phoenix Egg (survive death once) ·
**Venom Vial** (Poison +2 stacks) · **Combo Bell** (Burst +5 dmg, heal 2) ·
**Stasis Lens** (Stun also applies Vulnerable) · **Dawn Mantle** (keep half
your Block between turns).

## Enemies (12)

Gearling, Cinder Moth, Lost Wisp, Clock Spider, Tolling Bell, Rust Knight,
Ash Acolyte, **Candle Golem**, **Mirror Wraith** — plus elites **Gear Golem**
and **Widow of Hours** (random affix + relic drops), and the boss **THE
HOLLOW HOUR**, a giant clock-faced gear whose furnace heart cracks open in
Phase 2. Enemies scale with floor height and Ascension, and always show
their intent — unless you Stun them out of it.

## Run it

```sh
node serve.ts          # http://localhost:8080  (Node 22+, no dependencies)
```

Or open `game/index.html` in any modern browser — the game is fully offline,
with no libraries, no network calls and no external fonts. Sound is procedural
WebAudio and starts after your first click/keypress.

Screenshot staging (deterministic, 1280×720, no input needed):
`?shot=cover&seed=7` (Phase-2 boss + combo burst), `?shot=map&seed=7`,
`?shot=reward&seed=7`, `?shot=shop&seed=7` — see `shots.json`.

## Layout

```
game/index.html        page shell (1280×720 canvas, letterboxed)
game/styles.css        stage styling
game/src/config.js     constants, seeded RNG, text wrapping
game/src/cards.js      28 cards + 16 relics as data, card text/stats
game/src/enemies.js    12 enemies, intent patterns, elite affixes
game/src/map.js        branching 10-floor tower + boss generation
game/src/render.js     backdrop, keeper/enemy art, cards, HUD, slash/combo FX
game/src/audio.js      procedural WebAudio SFX (incl. combo/poison/stun)
game/src/main.js       state, combat engine (combo/poison/stun), screens, input
main.ts                make.fun courier: copies game/ + screenshots/, writes dossier.json
serve.ts               tiny static server for local play (port 8080)
vendor/makefun-game.ts official make.fun kit library (unmodified)
screenshots/           01-cover, 02-map, 03-reward, 04-shop
shots.json             screenshot staging queries
```

## License

MIT — see [LICENSE](LICENSE).
