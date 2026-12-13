// Enemy definitions. `pattern` is a looping intent script the player can read:
// atk = strike for amt, big = telegraphed heavy strike, block, buff (+Strength),
// debuff (Weak/Vulnerable on the player), burn (sets the player's lantern smoking: Weak).
export const ENEMIES = {
  gearling:  { name: 'Gearling',        shape: 'gear',   hp: [28, 34], gold: [12, 20], scale: 0.92, body: '#8a6a3f', accent: '#f2b64f',
               pattern: [{ k: 'atk', amt: 7 }, { k: 'atk', amt: 7 }, { k: 'block', amt: 8 }] },
  moth:      { name: 'Cinder Moth',     shape: 'moth',   hp: [24, 30], gold: [12, 18], scale: 0.9,  body: '#6a4d7a', accent: '#ffb35c',
               pattern: [{ k: 'debuff', amt: 1 }, { k: 'atk', amt: 6 }, { k: 'atk', amt: 9 }] },
  wisp:      { name: 'Lost Wisp',       shape: 'wisp',   hp: [20, 26], gold: [10, 16], scale: 0.85, body: '#3f6a7a', accent: '#8fe3ff',
               pattern: [{ k: 'atk', amt: 5 }, { k: 'buff', amt: 1 }, { k: 'atk', amt: 8 }] },
  knight:    { name: 'Rust Knight',     shape: 'knight', hp: [42, 50], gold: [18, 28], scale: 1.05, body: '#5f4a3f', accent: '#e5484d',
               pattern: [{ k: 'atk', amt: 9 }, { k: 'block', amt: 10 }, { k: 'big', amt: 16 }] },
  bell:      { name: 'Tolling Bell',    shape: 'bell',   hp: [38, 46], gold: [16, 26], scale: 1.0,  body: '#7a642f', accent: '#ffd97a',
               pattern: [{ k: 'debuff', amt: 1 }, { k: 'atk', amt: 8 }, { k: 'atk', amt: 8 }, { k: 'block', amt: 12 }] },
  spider:    { name: 'Clock Spider',    shape: 'spider', hp: [30, 38], gold: [14, 22], scale: 0.95, body: '#3f3a5f', accent: '#9b7bff',
               pattern: [{ k: 'atk', amt: 6 }, { k: 'atk', amt: 6 }, { k: 'buff', amt: 2 }] },
  acolyte:   { name: 'Ash Acolyte',     shape: 'acolyte', hp: [32, 40], gold: [16, 24], scale: 1.0, body: '#6a2f2f', accent: '#ff7a33',
               pattern: [{ k: 'buff', amt: 2 }, { k: 'atk', amt: 10 }, { k: 'debuff', amt: 1 }, { k: 'atk', amt: 10 }] },
  // --- v3 enemies -------------------------------------------------------------
  candlegolem:{ name: 'Candle Golem',   shape: 'golem',   hp: [48, 58], gold: [20, 30], scale: 1.12, body: '#8a6a4a', accent: '#ffd97a',
               pattern: [{ k: 'block', amt: 12 }, { k: 'atk', amt: 11 }, { k: 'big', amt: 17 }] },
  mirrorwraith:{ name: 'Mirror Wraith', shape: 'wisp',    hp: [30, 38], gold: [18, 28], scale: 1.0, body: '#5f4a8f', accent: '#d9b8ff',
               pattern: [{ k: 'debuff', amt: 1 }, { k: 'atk', amt: 8 }, { k: 'buff', amt: 2 }, { k: 'atk', amt: 11 }] },
  // Elites: bigger, meaner, drop a relic.
  golem:     { name: 'ELITE · Gear Golem', shape: 'golem', hp: [78, 88], gold: [45, 60], scale: 1.35, body: '#6a5636', accent: '#ffc857', elite: true,
               pattern: [{ k: 'atk', amt: 12 }, { k: 'block', amt: 16 }, { k: 'big', amt: 22 }, { k: 'buff', amt: 2 }] },
  widow:     { name: 'ELITE · Widow of Hours', shape: 'widow', hp: [68, 76], gold: [45, 60], scale: 1.3, body: '#2f2440', accent: '#c9a7ff', elite: true,
               pattern: [{ k: 'debuff', amt: 2 }, { k: 'atk', amt: 11 }, { k: 'atk', amt: 11 }, { k: 'big', amt: 20 }] },
  // The boss. Below 50% HP it cracks open: +3 Strength and a crueler pattern (phase 2).
  boss:      { name: 'THE HOLLOW HOUR', shape: 'boss', hp: [152, 152], gold: [150, 150], scale: 1.85, body: '#33241f', accent: '#ff5a2d', boss: true,
               pattern: [{ k: 'atk', amt: 12 }, { k: 'debuff', amt: 1 }, { k: 'big', amt: 22 }, { k: 'block', amt: 18 }],
               phase2:  [{ k: 'big', amt: 25 }, { k: 'atk', amt: 14 }, { k: 'buff', amt: 2 }, { k: 'atk', amt: 14 }] }
};

// v3: elite affixes — one random modifier per elite, shown on its plate.
export const ELITE_AFFIXES = [
  { id: 'armored', label: '🛡 ARMORED', text: 'starts with 18 Block' },
  { id: 'enraged', label: '💢 ENRAGED', text: '+2 Strength' },
  { id: 'thorny',  label: '🌵 THORNY',  text: 'reflects 2 damage' },
  { id: 'gilded',  label: '🪙 GILDED',  text: 'drops double gold' }
];

export const INTENT_LABEL = {
  atk: (amt) => `⚔ Attack ${amt}`,
  big: (amt) => `☠ HEAVY ${amt}`,
  block: (amt) => `🛡 Block ${amt}`,
  buff: (amt) => `✦ Strength +${amt}`,
  debuff: () => '✦ Weaken you'
};
