// Card and relic definitions (v5: 36 cards incl. 2 curses, 20 relics, 5 potions,
// Ember Moth familiar, shrine Blessings & Curses, run Mutators). Effects are data,
// executed by the combat engine in main.js: dmg / block / burn / poison / stun /
// draw / energy / heal / vuln / weak / strength / hits / aoe / exhaust / execute
// (bonus vs <50% HP) / mothStrike / blessingEnergy / unplayable / loseGold.
// `up` is the numeric bonus applied to dmg/block/burn/heal when the card is upgraded (+).
export const CARDS = {
  strike:      { name: 'Ember Strike',   cost: 1, type: 'Attack', rarity: 'starter', target: 'enemy', icon: '⚔', hue: '#c94f30', dmg: 6, up: 3 },
  guard:       { name: 'Ashen Guard',    cost: 1, type: 'Skill',  rarity: 'starter', target: 'self',  icon: '🛡', hue: '#4d6f8f', block: 5, up: 3 },
  kindle:      { name: 'Kindle',         cost: 0, type: 'Spell',  rarity: 'starter', target: 'enemy', icon: '✦', hue: '#d98a2b', burn: 3, up: 2 },
  heavy:       { name: 'Bell Hammer',    cost: 2, type: 'Attack', rarity: 'common',  target: 'enemy', icon: '🔔', hue: '#b5522f', dmg: 14, up: 5 },
  cinder:      { name: 'Cinder Rain',    cost: 2, type: 'Spell',  rarity: 'common',  target: 'all',   icon: '☄', hue: '#c45a24', dmg: 5, burn: 2, aoe: true, up: 2 },
  flare:       { name: 'Lantern Flare',  cost: 1, type: 'Attack', rarity: 'common',  target: 'enemy', icon: '🏮', hue: '#d9772f', dmg: 4, draw: 2, up: 3 },
  ironbell:    { name: 'Iron Bell',      cost: 2, type: 'Skill',  rarity: 'common',  target: 'self',  icon: '⛨', hue: '#54677d', block: 14, up: 5 },
  wax:         { name: 'Wax Shield',     cost: 0, type: 'Skill',  rarity: 'common',  target: 'self',  icon: '🕯', hue: '#8f7a4d', block: 4, exhaust: true, up: 3 },
  oil:         { name: 'Oil Flask',      cost: 1, type: 'Spell',  rarity: 'common',  target: 'enemy', icon: '🧪', hue: '#5f8f4d', vuln: 2, weak: 1, up: 1 },
  stoke:       { name: 'Stoke the Fire', cost: 0, type: 'Skill',  rarity: 'common',  target: 'self',  icon: '♨', hue: '#c97b2d', energy: 1, exhaust: true, up: 0 },
  chain:       { name: 'Spark Chain',    cost: 1, type: 'Attack', rarity: 'common',  target: 'all',   icon: '⚡', hue: '#b58a2d', dmg: 4, aoe: true, up: 2 },
  twin:        { name: 'Twin Candles',   cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: '🕯', hue: '#c96a3a', dmg: 4, hits: 2, up: 2 },
  secondwind:  { name: 'Second Wind',    cost: 1, type: 'Skill',  rarity: 'uncommon', target: 'self',  icon: '🌬', hue: '#4d8f7a', draw: 3, exhaust: true, up: 0 },
  thorn:       { name: 'Thorn Candle',   cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: '🌹', hue: '#8f4d6a', dmg: 7, block: 5, up: 3 },
  phoenix:     { name: 'Phoenix Sigil',  cost: 2, type: 'Spell',  rarity: 'uncommon', target: 'self',  icon: '🔥', hue: '#c94f2d', block: 10, heal: 6, exhaust: true, up: 4 },
  rage:        { name: 'Kindled Rage',   cost: 1, type: 'Power',  rarity: 'uncommon', target: 'self',  icon: '💢', hue: '#a83a3a', strength: 2, exhaust: true, up: 1 },
  executioner: { name: "Pyre Verdict",   cost: 2, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: '☠', hue: '#7a3a5f', dmg: 10, burnBonus: 2, up: 4 },
  mirror:      { name: 'Mirror Shard',   cost: 1, type: 'Skill',  rarity: 'uncommon', target: 'self',  icon: '🪞', hue: '#5f7a9f', block: 7, draw: 1, up: 3 },
  inferno:     { name: 'Inferno',        cost: 3, type: 'Spell',  rarity: 'rare',    target: 'enemy', icon: '🌋', hue: '#b52f1f', dmg: 18, burn: 5, up: 6 },
  supernova:   { name: 'Supernova',      cost: 3, type: 'Spell',  rarity: 'rare',    target: 'all',   icon: '✸', hue: '#d94f2d', dmg: 12, burn: 4, aoe: true, exhaust: true, up: 4 },
  timestop:    { name: 'Stolen Hour',    cost: 2, type: 'Spell',  rarity: 'rare',    target: 'self',  icon: '⏳', hue: '#6a5fbf', draw: 3, energy: 2, exhaust: true, up: 0 },
  aegis:       { name: 'Aegis of Dawn',  cost: 2, type: 'Power',  rarity: 'rare',    target: 'self',  icon: '🌅', hue: '#bf8a2d', block: 12, strength: 1, heal: 4, exhaust: true, up: 5 },
  // --- v3: Poison / Stun / Combo archetypes ---------------------------------
  venom:       { name: 'Venom Sting',    cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: '🐍', hue: '#4d9f4d', dmg: 5, poison: 4, up: 2 },
  toxicrain:   { name: 'Toxic Rain',     cost: 2, type: 'Spell',  rarity: 'uncommon', target: 'all',   icon: '☣', hue: '#5fbf6a', dmg: 3, poison: 3, aoe: true, up: 2 },
  frozen:      { name: 'Frozen Minute',  cost: 1, type: 'Spell',  rarity: 'uncommon', target: 'enemy', icon: '❄', hue: '#5fa8bf', stun: 1, draw: 1, exhaust: true, up: 0 },
  waltz:       { name: 'Ember Waltz',    cost: 0, type: 'Attack', rarity: 'common',   target: 'enemy', icon: '💃', hue: '#e56a8a', dmg: 4, draw: 1, up: 2 },
  shatter:     { name: 'Shatter Bell',   cost: 2, type: 'Attack', rarity: 'rare',     target: 'enemy', icon: '💥', hue: '#8a6adf', dmg: 12, stun: 1, exhaust: true, up: 5 },
  guillotine:  { name: 'Midnight Guillotine', cost: 3, type: 'Attack', rarity: 'rare', target: 'enemy', icon: '🌙', hue: '#3a4a8f', dmg: 16, execute: 14, up: 6 },
  // --- v4: Surge-era hybrids (damage + sustain / control) -------------------
  dawnblade:   { name: 'Dawnblade',      cost: 2, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: '🌅', hue: '#bf6a2d', dmg: 9, heal: 4, up: 3 },
  gravebell:   { name: 'Gravebell Toll', cost: 1, type: 'Spell',  rarity: 'uncommon', target: 'enemy', icon: '🔔', hue: '#5f4a8f', dmg: 7, vuln: 1, weak: 2, up: 3 },
  starfall:    { name: 'Starfall Hour',  cost: 2, type: 'Attack', rarity: 'rare',     target: 'all',   icon: '🌠', hue: '#4a5fbf', dmg: 7, draw: 1, aoe: true, up: 3 },
  ironroot:    { name: 'Ironroot Aegis', cost: 1, type: 'Power',  rarity: 'common',   target: 'self',  icon: '🌳', hue: '#4d7a4d', block: 9, strength: 1, exhaust: true, up: 4 },
  // --- v5: familiar / blessing synergy --------------------------------------
  mothfire:    { name: 'Mothfire',       cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', icon: '🦋', hue: '#d97a2d', dmg: 6, mothStrike: true, up: 3 },
  blessedbell: { name: 'Blessed Bell',   cost: 1, type: 'Skill',  rarity: 'uncommon', target: 'self',  icon: '✦', hue: '#8a6adf', block: 8, blessingEnergy: true, up: 3 },
  // --- v5 CURSES: the price of a shrine Blessing. Never in reward/shop pools;
  // they only enter the deck when you accept a Blessing at a Shrine node.
  crackedhour: { name: 'Cracked Hour',   cost: 0, type: 'Curse',  rarity: 'curse',    target: 'self',  icon: '☠', hue: '#3a2438', unplayable: true, up: 0,
                 text: 'Unplayable. Lose 2 HP at end of turn.' },
  heavytoll:   { name: 'Heavy Toll',     cost: 1, type: 'Curse',  rarity: 'curse',    target: 'self',  icon: '⏳', hue: '#33283f', loseGold: 5, exhaust: true, up: 0,
                 text: 'Lose 5 gold. Exhaust.' }
};

// v5 EMBER MOTH familiar: strikes the front enemy at end of your turn.
// Upgrade Lv1→2→3 at the shop (or rest) for gold; Moth Lantern relic adds +2 dmg.
export const FAMILIAR = {
  name: 'Ember Moth', icon: '🦋',
  levels: [null,
    { dmg: 4, burn: 1, upgradeCost: 70 },
    { dmg: 6, burn: 2, upgradeCost: 110 },
    { dmg: 9, burn: 3, upgradeCost: 0 }]
};

// v5 BLESSINGS: permanent run-long gifts from Shrine nodes — each one shuffles
// a Curse card into your deck as its price.
export const BLESSINGS = {
  firstfree:  { name: 'First Light',   icon: '✦', short: 'First card free',    text: 'The first card you play each turn costs 0.' },
  dawnenergy: { name: 'Dawn Tithe',    icon: '☀', short: '+1 Energy turn 1',   text: '+1 Energy on turn 1 of each fight.' },
  comboheal:  { name: 'Warm Chain',    icon: '⚡', short: 'Combo Burst heals 3', text: 'Combo Burst also heals you 3 HP.' },
  emberheart: { name: 'Ember Heart',   icon: '🔥', short: 'Burn cards +1 Burn', text: 'Your cards apply +1 extra Burn.' },
  thickcloak: { name: 'Thick Cloak',   icon: '🛡', short: 'Start fights +6 Block', text: 'Start each fight with 6 extra Block.' },
  greedybell: { name: 'Greedy Bell',   icon: '🪙', short: '+25% gold',          text: 'Enemies drop +25% gold.' }
};
export const BLESSING_POOL = Object.keys(BLESSINGS);
export const CURSE_POOL = ['crackedhour', 'heavytoll'];

// v5 RUN MUTATORS: pick 1 of 3 before the climb; it bends the whole run.
export const MUTATORS = {
  glass:     { name: 'Glass Tower', icon: '◆', short: '+50% dmg dealt & taken',
               text: '+50% damage dealt AND taken. Kill fast or shatter.' },
  richvein:  { name: 'Rich Vein',   icon: '🪙', short: '+60% gold, elite +potion',
               text: '+60% gold from fights. Elites drop an extra potion.' },
  frostbite: { name: 'Frostbite',   icon: '❄', short: 'Foes start Weak, heal −30%',
               text: 'Enemies start Weak 2. Your healing is 30% weaker.' },
  mothswarm: { name: 'Moth Swarm',  icon: '🦋', short: 'Moth +3 dmg, foes +15% HP',
               text: 'Ember Moth deals +3 damage. Enemies have +15% HP.' },
  thincurse: { name: 'Thin Hours',  icon: '⏳', short: 'Draw +1, start −10 HP',
               text: 'Draw +1 card each turn. Start the run at −10 HP.' }
};
export const MUTATOR_POOL = Object.keys(MUTATORS);

// v4 POTIONS: single-use belt items (keys Z / X / C / V), usable only in combat.
// They do not cost Energy and do not break the combo chain — pure panic buttons.
export const POTIONS = {
  ember: { name: 'Ember Draught', icon: '🧪', color: '#ff7a33', text: '12 damage + 3 Burn to ALL enemies.' },
  iron:  { name: 'Iron Tonic',    icon: '🛡', color: '#7ab8e8', text: 'Gain 16 Block instantly.' },
  swift: { name: 'Swift Elixir',  icon: '⚡', color: '#ffd97a', text: 'Gain 2 Energy and draw 2 cards.' },
  venom: { name: 'Venom Flask',   icon: '☣', color: '#7be86a', text: 'Apply 8 Poison to ALL enemies.' },
  dawn:  { name: 'Dawn Cordial',  icon: '🌅', color: '#ffb3d9', text: 'Heal 20 HP, cleanse Weak/Vuln.' }
};
export const POTION_POOL = Object.keys(POTIONS);

export const STARTER_DECK = ['strike', 'strike', 'strike', 'strike', 'guard', 'guard', 'guard', 'guard', 'kindle', 'flare'];
export const REWARD_POOL = Object.keys(CARDS).filter(id =>
  CARDS[id].rarity !== 'starter' && CARDS[id].rarity !== 'curse');
export const rarityWeight = (id) => ({ common: 10, uncommon: 5, rare: 2 }[CARDS[id].rarity] || 1);

// Effective numbers for a card instance {id, up}.
export function cardStats(inst) {
  const d = CARDS[inst.id]; const b = inst.up ? d.up : 0;
  return {
    ...d,
    dmg: d.dmg ? d.dmg + b : 0,
    block: d.block ? d.block + b : 0,
    burn: d.burn ? d.burn + b : 0,
    heal: d.heal ? d.heal + b : 0,
    strength: d.strength ? d.strength + (inst.up ? 1 : 0) : 0,
    vuln: d.vuln ? d.vuln + (inst.up ? 1 : 0) : 0,
    poison: d.poison ? d.poison + (inst.up ? 2 : 0) : 0,
    stun: d.stun || 0,
    execute: d.execute ? d.execute + b : 0
  };
}

export function cardText(inst) {
  const s = cardStats(inst);
  if (s.text) return s.text; // curses carry their exact rules text
  const parts = [];
  if (s.dmg) parts.push(`Deal ${s.dmg} damage${s.hits ? ` ${s.hits} times` : ''}${s.aoe ? ' to ALL enemies' : ''}.`);
  if (s.burnBonus) parts.push(`+${s.burnBonus} per Burn on target.`);
  if (s.execute) parts.push(`+${s.execute} if target below half HP.`);
  if (s.burn) parts.push(`Apply ${s.burn} Burn${s.aoe ? ' to all' : ''}.`);
  if (s.poison) parts.push(`Apply ${s.poison} Poison${s.aoe ? ' to all' : ''}.`);
  if (s.stun) parts.push(`Stun ${s.stun}: enemy skips its move.`);
  if (s.block) parts.push(`Gain ${s.block} Block.`);
  if (s.heal) parts.push(`Heal ${s.heal} HP.`);
  if (s.strength) parts.push(`Gain ${s.strength} Strength.`);
  if (s.vuln) parts.push(`Apply ${s.vuln} Vulnerable.`);
  if (s.weak) parts.push(`Apply ${s.weak} Weak.`);
  if (s.draw) parts.push(`Draw ${s.draw} card${s.draw > 1 ? 's' : ''}.`);
  if (s.energy) parts.push(`Gain ${s.energy} Energy.`);
  if (s.mothStrike) parts.push('Your Ember Moth strikes this enemy now.');
  if (s.blessingEnergy) parts.push('Gain 1 Energy if you have a Blessing.');
  if (s.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export const RELICS = {
  brasskey:   { name: 'Brass Key',      icon: '🗝', text: '+1 Energy on turn 1 of each fight.' },
  oilheart:   { name: 'Oil Heart',      icon: '🫀', text: 'Burn deals +1 damage each turn.' },
  wildfire:   { name: 'Wildfire Wick',  icon: '🧨', text: 'When an enemy burns, Burn spreads 1 to others.' },
  warmcloak:  { name: 'Warm Cloak',     icon: '🧥', text: 'Heal 6 HP after every victory.' },
  ironlantern:{ name: 'Iron Lantern',   icon: '🏮', text: 'Start each fight with 8 Block.' },
  mothwing:   { name: 'Moth Wing',      icon: '🦋', text: 'Draw +1 card on turn 1.' },
  coinpurse:  { name: 'Coin Purse',     icon: '👛', text: 'Enemies drop +40% gold.' },
  whetstone:  { name: 'Whetstone',      icon: '🪨', text: 'Start each fight with 1 Strength.' },
  thornring:  { name: 'Thorn Ring',     icon: '💍', text: 'Attackers take 3 damage back.' },
  hourglass:  { name: 'Cracked Hourglass', icon: '⏳', text: '+12 Max HP. Heal 12 now.' },
  haggle:     { name: "Haggler's Token", icon: '🪙', text: 'Shop prices are 25% cheaper.' },
  phoenixegg: { name: 'Phoenix Egg',    icon: '🥚', text: 'Once per run, survive death at 15 HP.' },
  // --- v3 relics -------------------------------------------------------------
  venomvial:  { name: 'Venom Vial',     icon: '🧪', text: 'Your Poison applies +2 extra stacks.' },
  combobell:  { name: 'Combo Bell',     icon: '🔔', text: 'Combo Burst deals +5 damage and heals 2.' },
  stunlens:   { name: 'Stasis Lens',    icon: '🔮', text: 'Stunned enemies also gain 2 Vulnerable.' },
  dawnmantle: { name: 'Dawn Mantle',    icon: '🧣', text: 'Keep half your Block between turns.' },
  // --- v4 relics -------------------------------------------------------------
  surgelantern:{ name: 'Surge Lantern', icon: '☀', text: 'Lantern Surge charges 50% faster.' },
  satchel:    { name: 'Alchemist Satchel', icon: '🎒', text: '+1 potion slot. Gain a potion now.' },
  // --- v5 relics: familiar + shrine synergy ----------------------------------
  mothlantern:{ name: 'Moth Lantern',   icon: '🦋', text: 'Ember Moth familiar deals +2 damage.' },
  shrinebell: { name: 'Shrine Bell',    icon: '✦', text: 'Taking a shrine Blessing also heals 8 HP.' }
};
export const RELIC_POOL = Object.keys(RELICS);
