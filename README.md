# 🔥 Emberfall Deck — a roguelike deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/biesepuluh/roguelike-deckbuilder-makefun/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/biesepuluh/roguelike-deckbuilder-makefun/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

You are the **Last Lantern Keeper**, climbing a collapsing clocktower whose
great clock is creeping toward a midnight that never ends. Every floor is a
branching map of battles, elites, campfires, a moth merchant, treasure caches,
strange events and **✦ Shrines**. Before the climb you pick a **◆ Run Mutator**
that bends the whole run; at your shoulder hovers the **🦋 Ember Moth**
familiar, striking the front enemy every turn. Draft cards after every
victory, bend the rules with relics, chain **Combo Bursts**, stack **Burn +
Poison**, **Stun** the boss out of its heaviest move, pop **potions** from your
belt, charge the **Lantern Surge** into a **☀ Dawn Nova**, **fuse** two basic
cards into an upgraded rare at the shop forge, trade a **Curse card** for a
permanent shrine **Blessing**, and snuff out **The Hollow Hour** at the summit
— before your lantern goes out. Every run is seeded (the seed is shown in the
HUD), so a tower can be replayed or shared with `?seed=123`. Climb harder with
**Ascension 1–5** (tougher foes, +12% gold per level) or take the **Daily Run**
— one seeded tower per day, the same climb for everyone.

**v5 — Ember Moth Familiar, Blessings & Curses, Run Mutators.**

## How to play

- **◆ Run Mutator (new in v5):** before the climb, pick 1 of 3 mutators that
  bend the whole run — **Glass Tower** (+50% damage dealt *and* taken), **Rich
  Vein** (+60% gold, elites drop an extra potion), **Frostbite** (enemies start
  Weak 2, your healing −30%), **Moth Swarm** (familiar +3 damage, enemies +15%
  HP) or **Thin Hours** (draw +1 each turn, start at −10 HP). The active
  mutator shows as a chip in combat and on the map's expedition panel.
- **🦋 Ember Moth familiar (new in v5):** your moth hovers beside you with its
  own intent chip (`Ember Moth Lv2: 6 dmg + 2 Burn`) and strikes the front
  enemy at the end of every turn. Upgrade it Lv1→2→3 (4+1 → 6+2 → 9+3
  damage/Burn) for gold at the **shop** or **campfire**; the Moth Lantern relic
  adds +2 damage, and **Mothfire** makes it strike immediately.
- **✦ Shrines, Blessings & Curses (new in v5):** Shrine nodes offer 1 of 3
  permanent **Blessings** (first card each turn costs 0, +1 Energy on turn 1,
  Combo Burst heals 3, Burn cards +1 Burn, start fights with +6 Block, +25%
  gold) — paid for with a **Curse card** shuffled into your deck: **Cracked
  Hour** (unplayable, lose 2 HP at end of turn) or **Heavy Toll** (1 Energy,
  lose 5 gold, exhaust). Active blessings show as HUD chips; you may also
  leave a shrine unblessed.
- **Map:** click a glowing node to climb. Plan rests before elites, save gold
  for the shop (or the moth), and remember HP persists between fights.
- **Combat:** you have **3 Energy** and draw **5 cards** each turn. Enemies
  telegraph their next move above their heads — `⚔ Attack X`, `🛡 Block X`,
  `✦ buff/debuff`, `☠ HEAVY X` — so every turn is a puzzle: block the heavy
  hit, or race the kill?
- **⚡ Combo:** every card you play in a turn builds the chain — every **3rd
  card** triggers a **COMBO BURST** (AoE damage that scales with the chain,
  screen-shake and all). Cheap 0-cost cards like Ember Waltz exist to feed it.
  Played cards visibly fly from your hand to their target.
- **🧪 Potions:** a 3-slot belt (4 with the Alchemist Satchel), stocked at run
  start and refilled by elites (always), normal fights (35%), treasure caches
  and the shop shelf. Potions are **free actions** — no Energy cost, combo
  chain untouched: Ember Draught (12 AoE + 3 Burn), Iron Tonic (16 Block),
  Swift Elixir (+2 Energy, draw 2), Venom Flask (8 Poison to all), Dawn
  Cordial (heal 20 + cleanse). Click a bottle or press `Z`/`X`/`C`/`V`.
- **☀ Lantern Surge:** playing cards, bursting combos and taking hits charge
  the Surge meter above your hand. At 100%, press `F` (or click the meter)
  for **DAWN NOVA** — 18 damage to all enemies, heal 10, gain 12 Block and
  cleanse Weak/Vulnerable. The Surge Lantern relic charges it 50% faster.
- **Statuses:** 🔥 **Burn** and ☣ **Poison** tick at the start of the enemy's
  turn, ignoring Block (both can kill before it acts), 💫 **Stun** makes an
  enemy skip its whole move, 💔 **Vulnerable** = +50% damage taken, 🌀 **Weak**
  = −25% damage dealt, 💪 **Strength** adds to every attack, 🛡 **Block**
  absorbs damage and resets each turn.
- **Deckbuilding:** after each victory pick **1 of 3 cards** (or skip to keep
  the deck thin) — each offer shows its archetype tag and exact `+` upgrade
  preview. Elites roll a visible **affix** (🛡 Armored, 💢 Enraged,
  🌵 Thorny, 🪙 Gilded) and grant **relics + a potion**; campfires heal 30%
  or upgrade a card (`+`, with before→after preview); the shop sells cards,
  relics, a potion, healing and card removal — and runs the **🔥 Fusion
  Forge**: melt two basic cards (previewed on the button) into one upgraded
  rare — and the **🦋 familiar upgrade** service. Campfires can also feed the
  moth. The map screen shows your expedition state (mutator, blessings,
  familiar level) and one honest tip.
- **Win / lose:** defeat the boss — who cracks into **Phase 2** below half HP
  with +3 Strength, +12 Block, a crueler pattern and the **⏳ Midnight Toll**
  (every 2nd Phase-2 turn it steals 1 Energy next turn, Weakens you and gains
  8 Block; the countdown is on its plate) — or fall, and read your run summary
  (best combo, potions used, Dawn Novas and fusions included).

### Controls

| Input | Action |
|---|---|
| Click card | Play it (self/AoE cards play instantly; Curses can't be played) |
| Click card, then enemy | Target a single-enemy card |
| Click mutator / blessing | Choose your Run Mutator / shrine Blessing |
| `1`–`5` | Play / select card in hand |
| `Z` / `X` / `C` / `V` | Drink potion in belt slot 1–4 |
| `F` | ☀ Dawn Nova (when Surge is 100%) |
| `E` or `Enter` | End turn |
| `Esc` | Cancel targeting |
| `M` | Mute / unmute procedural sound |

## Cards (36)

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
New in v4: **Ironroot Aegis** (Block + Strength), **Dawnblade** (dmg + heal),
**Gravebell Toll** (dmg + Vulnerable + Weak), **Starfall Hour** (AoE + draw).
New in v5: **Mothfire** (dmg + your Ember Moth strikes now), **Blessed Bell**
(Block + 1 Energy if you hold a Blessing), and the 2 **Curses** — **Cracked
Hour** and **Heavy Toll** — which only enter your deck as the price of a
shrine Blessing (never in reward/shop pools). Every non-Curse card can be
upgraded (`+`) for bigger numbers.

## Relics (20)

Brass Key (+1 Energy turn 1) · Oil Heart (Burn +1) · Wildfire Wick (Burn
spreads) · Warm Cloak (heal after victories) · Iron Lantern (start with
Block) · Moth Wing (draw +1 turn 1) · Coin Purse (+40% gold) · Whetstone
(+1 Strength) · Thorn Ring (reflect 3) · Cracked Hourglass (+12 Max HP) ·
Haggler's Token (−25% shop prices) · Phoenix Egg (survive death once) ·
**Venom Vial** (Poison +2 stacks) · **Combo Bell** (Burst +5 dmg, heal 2) ·
**Stasis Lens** (Stun also applies Vulnerable) · **Dawn Mantle** (keep half
your Block between turns) · **Surge Lantern** (Surge charges 50% faster) ·
**Alchemist Satchel** (+1 potion slot, gain a potion) ·
**Moth Lantern** (Ember Moth familiar +2 damage) ·
**Shrine Bell** (taking a Blessing also heals 8).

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
`?shot=cover&seed=7` (Phase-2 boss + Midnight Toll + Ember Moth Lv3 with intent
chip + Glass Tower mutator & Blessing chips + combo burst + Dawn Nova ready +
potion belt + feature strip: FAMILIAR • BLESSINGS & CURSES • MUTATORS •
POTIONS • DAWN NOVA • FUSION FORGE), `?shot=map&seed=7` (glowing Shrine node +
expedition panel with mutator/blessing/familiar), `?shot=reward&seed=7`
(Moth Lantern relic + potion drop, Mothfire/Blessed Bell offers),
`?shot=shop&seed=7` (potion shelf + familiar upgrade + Fusion Forge) — see
`shots.json`.

## Layout

```
game/index.html        page shell (1280×720 canvas, letterboxed)
game/styles.css        stage styling
game/src/config.js     constants, seeded RNG, text wrapping
game/src/cards.js      36 cards (incl. 2 curses) + 20 relics + 5 potions, familiar/blessings/mutators as data
game/src/enemies.js    12 enemies, intent patterns, elite affixes
game/src/map.js        branching 10-floor tower (incl. Shrine nodes) + boss generation
game/src/render.js     backdrop, keeper/Ember Moth/enemy art, cards, HUD, slash/combo/ghost FX
game/src/audio.js      procedural WebAudio SFX (incl. combo/potion/surge/fusion/moth/shrine/curse)
game/src/main.js       state, combat engine (combo/potions/surge/toll/fusion/familiar/blessings/mutators), screens, input
main.ts                make.fun courier: copies game/ + screenshots/, writes dossier.json
serve.ts               tiny static server for local play (port 8080)
vendor/makefun-game.ts official make.fun kit library (unmodified)
screenshots/           01-cover, 02-map, 03-reward, 04-shop
shots.json             screenshot staging queries
```

## License

MIT — see [LICENSE](LICENSE).
