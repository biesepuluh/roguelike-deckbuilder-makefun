// Emberfall Deck — game state, combat engine, screens and input.
// You are the Last Lantern Keeper climbing a collapsing clocktower: branch up the
// node map, fight card battles against readable enemy intents, draft a stronger
// deck, collect rule-bending relics, and snuff out The Hollow Hour at the summit.
import { W, H, COLORS, makeRng, clamp } from './config.js';
import { CARDS, STARTER_DECK, REWARD_POOL, RELICS, RELIC_POOL, POTIONS, POTION_POOL,
         FAMILIAR, BLESSINGS, BLESSING_POOL, CURSE_POOL, MUTATORS, MUTATOR_POOL,
         cardStats, rarityWeight } from './cards.js';
import { ENEMIES, ELITE_AFFIXES } from './enemies.js';
import { generateMap, nodePos, NODE_INFO } from './map.js';
import { drawBackground, drawKeeper, drawFamiliar, drawEnemy, drawEnemyPlate, drawCard, drawHud,
         drawButton, drawFloaters, drawParticles, drawEffects,
         panel, bar, text, rr } from './render.js';
import { unlockAudio, toggleMute, isMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

let st = null;
let buttons = [];
let mouse = { x: -99, y: -99 };
let time = 0;
let lastTs = 0;

function toast(msg) { st.message = msg; st.messageT = 3.2; }
function floater(x, y, str, color = '#ffd97a', size = 32) {
  st.floaters.push({ x, y, str, color, size, age: 0, life: 1.25 });
}
// Enemy floaters spawn beside the body, never up in the banner/intent-plate zone
// (y < 160): for the boss, e.y - 150*scale would land at y ~20, on top of both.
const enemyFloaterY = (e, mult) => Math.max(e.y - mult * e.def.scale, 178);
function burst(x, y, color, n = 16, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.3 + Math.random() * 0.9);
    st.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      r: 2 + Math.random() * 3.5, color, age: 0, life: 0.55 + Math.random() * 0.5 });
  }
}
const hasRelic = (id) => st.relics.includes(id);
// v5 run systems: Ember Moth familiar, shrine Blessings, run Mutator.
const hasBlessing = (id) => (st.blessings || []).includes(id);
const hasMutator = (id) => st.mutator === id;
function familiarStats() {
  const lv = FAMILIAR.levels[st.familiarLevel || 1];
  return { dmg: lv.dmg + (hasRelic('mothlantern') ? 2 : 0) + (hasMutator('mothswarm') ? 3 : 0),
           burn: lv.burn, level: st.familiarLevel || 1 };
}
// Effective Energy cost: First Light blessing makes the first card each turn free.
function effectiveCost(inst) {
  const s = cardStats(inst);
  if (s.unplayable) return 99;
  if (hasBlessing('firstfree') && st.combat && (st.combat.playedThisTurn || 0) === 0) return 0;
  return s.cost;
}

// ---------------------------------------------------------------- run setup
function newRun(seed, ascension = 0) {
  const rng = makeRng(seed);
  st = {
    screen: 'title', seed, rng, muted: isMuted(), ascension,
    hp: 72, maxHp: 72, gold: 60, floor: 0, block: 0,
    deck: STARTER_DECK.map(id => ({ id, up: false })),
    // v4: potion belt (3 slots, 4 with Alchemist Satchel) starts stocked.
    potions: ['ember', 'iron'], maxPotions: 3,
    relics: [], map: generateMap(rng), currentId: null, pendingId: null,
    // v5: Ember Moth familiar (Lv1), no Blessings yet, Mutator chosen pre-climb.
    familiarLevel: 1, blessings: [], mutator: null,
    mutatorChoices: rng.sample(MUTATOR_POOL, 3),
    combat: null, reward: null, shop: null, restCard: null, event: null, treasure: null, shrine: null,
    message: '', messageT: 0, floaters: [], particles: [], effects: [], shake: 0, keeperFlash: 0,
    eggUsed: false, combatSeq: 0,
    stats: { kills: 0, cardsPlayed: 0, damageDealt: 0, floorsCleared: 0, turns: 0, goldEarned: 0, bestCombo: 0,
             potionsUsed: 0, novas: 0, fusions: 0, mothStrikes: 0, blessingsTaken: 0 }
  };
  window.__emberfall = st;
  return st;
}

function gainRelic(id) {
  if (!id || hasRelic(id)) { st.gold += 50; return null; }
  st.relics.push(id);
  if (id === 'hourglass') { st.maxHp += 12; st.hp = Math.min(st.maxHp, st.hp + 12); }
  if (id === 'satchel') { st.maxPotions = 4; gainPotion(); }
  sfx.relic();
  return id;
}
// v4: add a potion to the belt; a full belt converts it to 25 gold instead.
function gainPotion(id = null) {
  const pid = id || st.rng.pick(POTION_POOL);
  if (st.potions.length >= st.maxPotions) { st.gold += 25; return null; }
  st.potions.push(pid);
  return pid;
}
// v5 RUN MUTATOR: chosen once before the climb, bends the whole run.
function chooseMutator(id) {
  st.mutator = id;
  if (id === 'thincurse') st.hp = Math.max(1, st.hp - 10);
  st.screen = 'map';
  sfx.shrine();
  toast(`◆ Mutator: ${MUTATORS[id].icon} ${MUTATORS[id].name} — ${MUTATORS[id].short}`);
}
// v5 EMBER MOTH: strikes one enemy (front-most by default) for dmg + Burn.
// Fires automatically at end of your turn, and instantly via Mothfire.
function familiarStrike(target = null) {
  const c = st.combat;
  if (!c) return;
  const e = target && target.hp > 0 ? target : c.enemies.find(en => en.hp > 0);
  if (!e) return;
  const f = familiarStats();
  st.stats.mothStrikes++;
  st.effects.push({ kind: 'fireball', x: 345, y: 285, tx: e.x, ty: e.y - 30,
    color: '#ffb35c', age: 0, life: 0.4 });
  floater(345, 238, `🦋 Moth strikes!`, '#ffb35c', 27);
  sfx.moth();
  damageEnemy(e, f.dmg);
  if (e.hp > 0) { e.burn += f.burn; floater(e.x, enemyFloaterY(e, 150), `🔥 Burn ${e.burn}`, '#ff9a3d', 24); }
}
// v4 LANTERN SURGE: charges as you play cards / take hits / burst combos.
// At 100, press F (or click the meter) for DAWN NOVA — the keeper's ultimate.
function gainSurge(amount) {
  const c = st.combat;
  if (!c) return;
  const before = c.surge || 0;
  c.surge = Math.min(100, before + amount * (hasRelic('surgelantern') ? 1.5 : 1));
  if (before < 100 && c.surge >= 100) {
    floater(640, 380, '☀ DAWN NOVA READY — press F!', '#ffd97a', 34);
    sfx.relic();
  }
}
function useSurge() {
  const c = st.combat;
  if (!c || c.busy || st.screen !== 'combat' || (c.surge || 0) < 100) return;
  c.surge = 0; st.stats.novas++;
  st.shake = Math.max(st.shake, 12);
  floater(640, 372, '☀ DAWN NOVA!', '#ffe9bd', 52);
  st.effects.push({ kind: 'ring', x: 640, y: 350, color: '#ffd97a', age: 0, life: 0.7 });
  st.effects.push({ kind: 'ring', x: 215, y: 350, color: '#fff3c4', age: 0, life: 0.6 });
  burst(640, 330, '#ffd97a', 46, 340);
  sfx.surge();
  st.block += 12; c.weak = 0; c.vuln = 0;
  heal(10);
  for (const e of c.enemies.filter(e => e.hp > 0)) damageEnemy(e, 18);
  checkCombatEnd();
}
// v4 POTIONS: free actions (no Energy, combo chain untouched), combat only.
function usePotion(idx) {
  const c = st.combat;
  if (!c || c.busy || st.screen !== 'combat') { toast('🧪 Potions can only be used in combat.'); return; }
  const pid = st.potions[idx];
  if (!pid) return;
  st.potions.splice(idx, 1);
  st.stats.potionsUsed++;
  const p = POTIONS[pid];
  floater(215, 210, `${p.icon} ${p.name}!`, p.color, 32);
  burst(215, 300, p.color, 24, 220);
  sfx.potion();
  const alive = c.enemies.filter(e => e.hp > 0);
  if (pid === 'ember') for (const e of alive) { damageEnemy(e, 12); if (e.hp > 0) e.burn += 3; }
  else if (pid === 'iron') { st.block += 16; floater(215, 262, '🛡 +16', '#7ab8e8', 30); }
  else if (pid === 'swift') { c.energy += 2; drawCards(2); floater(110, 540, '+2 Energy', '#ffc857', 28); }
  else if (pid === 'venom') for (const e of alive) { e.poison = (e.poison || 0) + 8; floater(e.x, enemyFloaterY(e, 150), `☣ Poison ${e.poison}`, '#7be86a', 27); }
  else if (pid === 'dawn') { c.weak = 0; c.vuln = 0; heal(20); }
  gainSurge(8);
  checkCombatEnd();
}
function randomRelic() {
  const pool = RELIC_POOL.filter(id => !hasRelic(id));
  return pool.length ? st.rng.pick(pool) : null;
}
function heal(amount, x = 215, y = 300) {
  if (hasMutator('frostbite')) amount = Math.max(1, Math.floor(amount * 0.7));
  const real = Math.min(amount, st.maxHp - st.hp);
  st.hp += real;
  if (real > 0) { floater(x, y, `+${real} HP`, '#7be8a8', 28); sfx.heal(); }
  return real;
}

// ---------------------------------------------------------------- combat
function makeEnemy(id, floor) {
  const def = ENEMIES[id];
  // v3 Ascension: +9% enemy HP and +1 attack per 2 levels, +12% gold per level.
  const hpMul = (def.boss ? 1 : 1 + floor * 0.035) * (1 + (st.ascension || 0) * 0.09)
    * (hasMutator('mothswarm') ? 1.15 : 1);
  const maxHp = Math.round(st.rng.int(def.hp[0], def.hp[1]) * hpMul);
  const atkBonus = Math.floor(floor / 4) + Math.floor((st.ascension || 0) / 2);
  const bake = (pat) => pat.map(p => ({ ...p, amt: p.amt + ((p.k === 'atk' || p.k === 'big') ? atkBonus : 0) }));
  const pattern = bake(def.pattern);
  return {
    id, def, hp: maxHp, maxHp, block: 0, burn: 0, poison: 0, stun: 0, affix: null, vuln: 0, weak: 0, strength: 0,
    pattern, phase2Pattern: def.phase2 ? bake(def.phase2) : null,
    intentIdx: 0, intent: pattern[0], phase2: false, toll: 0,
    phaseSeed: st.rng.range(0, 10), flash: 0, shake: 0, x: 880, y: 322
  };
}

function encounterFor(node) {
  const f = node.floor;
  if (node.type === 'boss') return ['boss'];
  if (node.type === 'elite') return [st.rng.pick(['golem', 'widow'])];
  const early = ['gearling', 'moth', 'wisp'];
  const mid = ['gearling', 'moth', 'wisp', 'spider', 'bell', 'mirrorwraith'];
  const late = ['knight', 'acolyte', 'spider', 'bell', 'moth', 'candlegolem', 'mirrorwraith'];
  const pool = f <= 1 ? early : f <= 5 ? mid : late;
  const count = f === 0 ? 1
    : f === 1 ? (st.rng.chance(0.45) ? 2 : 1)
    : f <= 3 ? (st.rng.chance(0.1) ? 3 : st.rng.chance(0.5) ? 2 : 1)
    : st.rng.chance(0.2) ? 3 : st.rng.chance(0.55) ? 2 : 1;
  return Array.from({ length: count }, () => st.rng.pick(pool));
}

function enemyPositions(enemies) {
  const layouts = { 1: [[880, 298]], 2: [[745, 310], [1015, 310]], 3: [[660, 322], [880, 298], [1100, 322]] };
  enemies.forEach((e, i) => { [e.x, e.y] = layouts[enemies.length][i]; });
}

function startCombat(node) {
  const enemies = encounterFor(node).map(id => makeEnemy(id, node.floor));
  // v3: elites roll a visible affix that changes how the fight plays.
  if (node.type === 'elite') for (const e of enemies) {
    e.affix = st.rng.pick(ELITE_AFFIXES);
    if (e.affix.id === 'armored') e.block += 18;
    if (e.affix.id === 'enraged') e.strength += 2;
  }
  if (enemies.length === 3) enemies.forEach(e => e.def = { ...e.def, scale: e.def.scale * 0.86 });
  enemyPositions(enemies);
  if (hasMutator('frostbite')) enemies.forEach(e => e.weak += 2);
  st.block = (hasRelic('ironlantern') ? 8 : 0) + (hasBlessing('thickcloak') ? 6 : 0);
  st.combat = {
    id: ++st.combatSeq, nodeType: node.type, enemies,
    drawPile: st.rng.shuffle(st.deck.map(c => ({ ...c }))),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, turn: 1, selected: -1, busy: false, combo: 0, surge: 20, playedThisTurn: 0,
    strength: hasRelic('whetstone') ? 1 : 0, weak: 0, vuln: 0,
    banner: node.type === 'boss' ? '👑 THE HOLLOW HOUR — snuff out the final bell!'
      : node.type === 'elite' ? `💀 ELITE ${enemies[0].affix?.label || ''} — ${enemies[0].def.name.replace('ELITE · ', '')} guards a relic!`
      : `⚔ Floor ${node.floor + 1} — ${enemies.map(e => e.def.name).join(' & ')}`,
    bannerT: 2.6
  };
  if (hasRelic('brasskey')) st.combat.energy += 1;
  if (hasBlessing('dawnenergy')) st.combat.energy += 1;
  drawCards(5 + (hasRelic('mothwing') ? 1 : 0) + (hasMutator('thincurse') ? 1 : 0));
  st.screen = 'combat';
}

function drawCards(n) {
  const c = st.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = st.rng.shuffle(c.discard); c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

function damageEnemy(e, raw, opts = {}) {
  if (e.hp <= 0) return 0;
  let amount = raw;
  // v5 Glass Tower mutator: +50% damage dealt (not Burn/Poison ticks).
  if (hasMutator('glass') && !opts.burn && !opts.poison) amount = Math.floor(amount * 1.5);
  if (e.vuln > 0 && !opts.trueDamage) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(e.block, amount);
  e.block -= blocked;
  const dealt = amount - blocked;
  e.hp -= dealt;
  e.flash = 0.16; e.shake = (Math.random() < 0.5 ? -1 : 1) * 7;
  st.stats.damageDealt += dealt;
  floater(e.x + (Math.random() * 50 - 25), enemyFloaterY(e, 118),
    blocked && !dealt ? `🛡 blocked` : dealt >= 20 ? `💥 -${dealt} CRIT!` : `-${dealt}`,
    opts.poison ? '#7be86a' : opts.burn ? '#ff9a3d' : '#ffd97a', dealt >= 16 ? 42 : 31);
  burst(e.x, e.y - 30, opts.poison ? '#7be86a' : opts.burn ? '#ff7a33' : '#ffc857', dealt >= 14 ? 26 : 13);
  if (dealt >= 14) st.shake = Math.max(st.shake, dealt >= 22 ? 9 : 5);
  if (dealt >= 16) sfx.bigHit(); else if (dealt > 0) sfx.hit(); else sfx.block();
  // v3 THORNY elite affix reflects card damage (not Burn/Poison ticks).
  if (e.affix?.id === 'thorny' && dealt > 0 && !opts.trueDamage && st.hp > 0) {
    st.hp -= 2; floater(215, 238, '🌵 -2 thorns', '#7be86a', 24);
  }
  // Boss phase 2: the clock cracks open below half health.
  if (e.def.boss && !e.phase2 && e.hp > 0 && e.hp < e.maxHp / 2) {
    e.phase2 = true; e.strength += 3; e.block += 12; e.toll = 0;
    e.pattern = e.phase2Pattern; e.intentIdx = 0; e.intent = e.pattern[0];
    st.combat.banner = '☠ PHASE 2 — it cracks open! +3 Str, +12 Block, Midnight Toll begins!';
    st.combat.bannerT = 3;
    floater(e.x - 205, 205, 'PHASE 2!', '#ff5a4d', 44);
    burst(e.x, e.y - 60, '#ff5a2d', 42, 300); sfx.bigHit();
  }
  if (e.hp <= 0) {
    st.stats.kills++;
    floater(e.x, e.y - 60, '💀 SNUFFED', '#fff3d6', 30);
    burst(e.x, e.y - 20, '#9b7bff', 30, 240);
  }
  return dealt;
}

function damagePlayer(raw) {
  const c = st.combat;
  let amount = raw;
  if (hasMutator('glass')) amount = Math.floor(amount * 1.5); // Glass Tower: taken too
  if (c && c.vuln > 0) amount = Math.floor(amount * 1.5);
  const blocked = Math.min(st.block, amount);
  st.block -= blocked;
  const dealt = amount - blocked;
  st.hp -= dealt;
  st.keeperFlash = 0.25;
  floater(215, 238, blocked && !dealt ? '🛡 blocked' : `-${dealt}`, dealt ? '#ff8a7a' : '#7ab8e8', dealt >= 16 ? 40 : 31);
  if (dealt > 0) { sfx.hurt(); burst(215, 340, '#e5484d', 16); gainSurge(6 + dealt); } else sfx.block();
  if (st.hp <= 0 && hasRelic('phoenixegg') && !st.eggUsed) {
    st.eggUsed = true; st.hp = 15;
    toast('🥚 The Phoenix Egg cracks — you rise at 15 HP!');
    floater(215, 200, 'REBORN!', '#ffd97a', 40); sfx.relic();
  }
  return dealt;
}

function playCard(handIdx, targetIdx = -1) {
  const c = st.combat;
  if (!c || c.busy || st.screen !== 'combat') return;
  const inst = c.hand[handIdx];
  if (!inst) return;
  const s = cardStats(inst);
  if (s.unplayable) { toast(`☠ ${s.name} is a Curse — unplayable! It bites at end of turn.`); sfx.curse(); return; }
  const cost = effectiveCost(inst);
  if (cost > c.energy) { toast(`Not enough Energy — ${s.name} costs ${cost}.`); return; }
  const alive = c.enemies.filter(e => e.hp > 0);
  if (s.target === 'enemy' && !alive.length) return;
  const target = s.target === 'enemy'
    ? (targetIdx >= 0 && c.enemies[targetIdx]?.hp > 0 ? c.enemies[targetIdx] : alive[0]) : null;

  c.energy -= cost;
  c.playedThisTurn = (c.playedThisTurn || 0) + 1;
  c.hand.splice(handIdx, 1);
  c.selected = -1;
  st.stats.cardsPlayed++;
  // v3 COMBO: every card this turn builds the chain; every 3rd bursts.
  c.combo = (c.combo || 0) + 1;
  st.stats.bestCombo = Math.max(st.stats.bestCombo, c.combo);
  gainSurge(10 + s.cost * 4);
  sfx.card();
  // v4 animated card play: a ghost of the card flies hand → target.
  const ghostPos = cardFanPositions(c.hand.length + 1)[handIdx] || { x: 565, y: 500 };
  st.effects.push({ kind: 'cardghost', inst: { ...inst },
    x: ghostPos.x + 75, y: ghostPos.y + 70,
    tx: target ? target.x : s.aoe ? 880 : 215,
    ty: target ? target.y - 30 : 330, age: 0, life: 0.55 });
  if (target) {
    st.effects.push({ kind: s.poison ? 'beam' : 'fireball', x: 300, y: 330, tx: target.x, ty: target.y - 30,
      color: s.poison ? '#7be86a' : s.stun ? '#b8a7ff' : '#ff8a3d', age: 0, life: 0.42 });
    if (s.dmg) st.effects.push({ kind: 'slash', x: target.x, y: target.y - 24, angle: -0.7 + Math.random() * 0.5,
      color: '#ffe9bd', age: 0, life: 0.34 });
    sfx.slash();
  } else if (s.aoe) {
    st.effects.push({ kind: 'ring', x: 880, y: 330, color: s.poison ? '#7be86a' : '#ff8a3d', age: 0, life: 0.5 });
  }
  if (s.block) { st.block += s.block; floater(215, 262, `🛡 +${s.block}`, '#7ab8e8', 27); sfx.block(); }
  if (s.heal) heal(s.heal);
  if (s.strength) { c.strength += s.strength; floater(215, 262, `💪 +${s.strength} Str`, '#ffd97a', 27); }
  if (s.energy) { c.energy += s.energy; floater(110, 540, `+${s.energy} Energy`, '#ffc857', 26); }
  if (s.blessingEnergy && st.blessings.length) {
    c.energy += 1; floater(110, 540, '✦ +1 Energy (Blessing)', '#c9a7ff', 25); sfx.shrine();
  }
  if (s.loseGold) {
    const lost = Math.min(s.loseGold, st.gold); st.gold -= lost;
    floater(215, 262, `⏳ −${lost} gold (curse)`, '#ff8a7a', 26); sfx.curse();
  }

  const targets = s.aoe ? alive : target ? [target] : [];
  for (const e of targets) {
    if (s.dmg) {
      const hits = s.hits || 1;
      for (let h = 0; h < hits && e.hp > 0; h++) {
        let raw = s.dmg + c.strength + (s.burnBonus ? s.burnBonus * e.burn : 0)
          + (s.execute && e.hp < e.maxHp / 2 ? s.execute : 0);
        if (c.weak > 0) raw = Math.floor(raw * 0.75);
        damageEnemy(e, Math.max(0, raw));
      }
    }
    if (e.hp > 0 && s.burn) { e.burn += s.burn + (hasBlessing('emberheart') ? 1 : 0); floater(e.x, enemyFloaterY(e, 150), `🔥 Burn ${e.burn}`, '#ff9a3d', 25); sfx.burn(); }
    if (e.hp > 0 && s.poison) {
      e.poison = (e.poison || 0) + s.poison + (hasRelic('venomvial') ? 2 : 0);
      floater(e.x, enemyFloaterY(e, 150), `☣ Poison ${e.poison}`, '#7be86a', 26); sfx.poison();
    }
    if (e.hp > 0 && s.stun) {
      e.stun = (e.stun || 0) + s.stun;
      if (hasRelic('stunlens')) e.vuln += 2;
      floater(e.x, enemyFloaterY(e, 176), '💫 STUNNED!', '#d9ccff', 30); sfx.stun();
      st.effects.push({ kind: 'ring', x: e.x, y: e.y - 60, color: '#b8a7ff', age: 0, life: 0.5 });
    }
    if (e.hp > 0 && s.vuln) { e.vuln += s.vuln; floater(e.x, enemyFloaterY(e, 150), `💔 Vuln ${e.vuln}`, '#ff8ac2', 25); }
    if (e.hp > 0 && s.weak) { e.weak += s.weak; floater(e.x, enemyFloaterY(e, 176), `🌀 Weak ${e.weak}`, '#c9a7ff', 25); }
  }
  if (s.draw) drawCards(s.draw);
  // v5 Mothfire: the Ember Moth strikes the same target immediately.
  if (s.mothStrike && target && target.hp > 0) familiarStrike(target);
  (s.exhaust ? c.exhaust : c.discard).push(inst);
  // COMBO BURST on every 3rd card: AoE damage that scales with the chain.
  if (c.combo % 3 === 0 && c.enemies.some(e => e.hp > 0)) {
    const burstDmg = 5 + c.combo + (hasRelic('combobell') ? 5 : 0);
    gainSurge(15);
    floater(640, 392, `⚡ COMBO ×${c.combo} BURST!`, '#ff8ac2', 42);
    st.effects.push({ kind: 'ring', x: 640, y: 380, color: '#ff5a9d', age: 0, life: 0.55 });
    st.shake = Math.max(st.shake, 7);
    sfx.combo(c.combo);
    for (const e of c.enemies.filter(e => e.hp > 0)) damageEnemy(e, burstDmg, { trueDamage: true });
    if (hasRelic('combobell')) heal(2);
    if (hasBlessing('comboheal')) heal(3);
  }
  checkCombatEnd();
}

function checkCombatEnd() {
  const c = st.combat;
  if (!c || st.screen !== 'combat') return false;
  if (st.hp <= 0) { st.screen = 'defeat'; sfx.lose(); return true; }
  if (c.enemies.every(e => e.hp <= 0)) {
    if (c.nodeType === 'boss') { st.screen = 'victory'; sfx.win(); return true; }
    const goldBase = c.enemies.reduce((sum, e) =>
      sum + st.rng.int(e.def.gold[0], e.def.gold[1]) * (e.affix?.id === 'gilded' ? 2 : 1), 0);
    const gold = Math.round(goldBase * (hasRelic('coinpurse') ? 1.4 : 1)
      * (hasBlessing('greedybell') ? 1.25 : 1) * (hasMutator('richvein') ? 1.6 : 1)
      * (1 + (st.ascension || 0) * 0.12));
    st.gold += gold; st.stats.goldEarned += gold;
    if (hasRelic('warmcloak')) heal(6);
    st.reward = {
      gold,
      cards: st.rng.sample(REWARD_POOL, 3, rarityWeight).map(id => ({ id, up: st.rng.chance(0.12) })),
      relic: c.nodeType === 'elite' ? gainRelic(randomRelic()) : null,
      // v4: elites always drop a potion; normal fights drop one 35% of the time.
      // v5 Rich Vein mutator: elites drop a second potion into the belt.
      potion: (() => {
        const p = (c.nodeType === 'elite' || st.rng.chance(0.35)) ? gainPotion() : null;
        if (c.nodeType === 'elite' && hasMutator('richvein')) gainPotion();
        return p;
      })(),
      elite: c.nodeType === 'elite'
    };
    st.screen = 'reward';
    sfx.win(); sfx.coin();
    return true;
  }
  return false;
}

async function endTurn() {
  const c = st.combat;
  if (!c || c.busy || st.screen !== 'combat') return;
  c.busy = true; c.selected = -1;
  sfx.endTurn();
  // v5 CURSE bite: Cracked Hour in hand at end of turn costs 2 HP each
  // (ignores Block — the price of your Blessing, paid every shuffle).
  const curses = c.hand.filter(inst => inst.id === 'crackedhour').length;
  if (curses) {
    st.hp -= 2 * curses; st.keeperFlash = 0.25;
    floater(215, 238, `☠ Cracked Hour −${2 * curses} HP`, '#ff8a7a', 28); sfx.curse();
    if (st.hp <= 0 && hasRelic('phoenixegg') && !st.eggUsed) {
      st.eggUsed = true; st.hp = 15; toast('🥚 The Phoenix Egg cracks — you rise at 15 HP!');
    }
    if (checkCombatEnd()) return;
  }
  c.discard.push(...c.hand); c.hand = [];
  await sleep(380);
  // v5 EMBER MOTH acts at end of your turn, before the enemies move.
  if (c.enemies.some(e => e.hp > 0)) {
    familiarStrike();
    await sleep(460);
    if (checkCombatEnd()) return;
  }
  const seq = c.id;
  for (const e of c.enemies) {
    if (st.combat?.id !== seq || st.screen !== 'combat') return;
    if (e.hp <= 0) continue;
    // Burn ticks before the enemy acts — a burning foe may die on its own turn.
    if (e.burn > 0) {
      damageEnemy(e, e.burn + (hasRelic('oilheart') ? 1 : 0), { trueDamage: true, burn: true });
      if (hasRelic('wildfire')) for (const other of c.enemies)
        if (other !== e && other.hp > 0) other.burn += 1;
      e.burn = Math.max(0, e.burn - 1);
      await sleep(460);
      if (checkCombatEnd()) return;
      if (e.hp <= 0) continue;
    }
    // v3 Poison ticks after Burn, ignoring Block, then decays by 1.
    if ((e.poison || 0) > 0) {
      damageEnemy(e, e.poison, { trueDamage: true, poison: true });
      e.poison = Math.max(0, e.poison - 1);
      await sleep(420);
      if (checkCombatEnd()) return;
      if (e.hp <= 0) continue;
    }
    // v3 Stun: the enemy loses its whole move.
    if ((e.stun || 0) > 0) {
      e.stun -= 1;
      floater(e.x, enemyFloaterY(e, 140), '💫 STUNNED — move skipped!', '#d9ccff', 27);
      sfx.stun();
      await sleep(520);
      if (checkCombatEnd()) return;
      continue;
    }
    const intent = e.intent;
    e.shake = -9;
    if (intent.k === 'atk' || intent.k === 'big') {
      let raw = intent.amt + e.strength;
      if (e.weak > 0) raw = Math.floor(raw * 0.75);
      damagePlayer(raw);
      if (hasRelic('thornring') && st.hp > 0) damageEnemy(e, 3, { trueDamage: true });
    } else if (intent.k === 'block') {
      e.block += intent.amt;
      floater(e.x, enemyFloaterY(e, 140), `🛡 +${intent.amt}`, '#7ab8e8', 27); sfx.block();
    } else if (intent.k === 'buff') {
      e.strength += intent.amt;
      floater(e.x, enemyFloaterY(e, 140), `💪 +${intent.amt} Str`, '#ffd97a', 27); sfx.relic();
    } else if (intent.k === 'debuff') {
      c.weak += intent.amt; c.vuln += 1;
      floater(215, 238, '🌀 Weakened!', '#c9a7ff', 28); sfx.burn();
    }
    // v4 MIDNIGHT TOLL: every 2nd Phase-2 turn the boss tolls — you lose
    // 1 Energy next turn and gain Weak, it gains 8 Block. Race it or Stun it.
    if (e.phase2 && e.hp > 0) {
      e.toll = (e.toll || 0) + 1;
      if (e.toll >= 2) {
        e.toll = 0; e.block += 8;
        c.energyPenalty = (c.energyPenalty || 0) + 1; c.weak += 1;
        floater(e.x, enemyFloaterY(e, 176), '⏳ MIDNIGHT TOLL! −1 Energy next turn', '#c9a7ff', 28);
        sfx.stun();
      }
    }
    e.intentIdx = (e.intentIdx + 1) % e.pattern.length;
    e.intent = e.pattern[e.intentIdx];
    await sleep(520);
    if (checkCombatEnd()) return;
  }
  // Status clocks tick down; a fresh player turn begins.
  for (const e of c.enemies) { e.vuln = Math.max(0, e.vuln - 1); e.weak = Math.max(0, e.weak - 1); }
  c.weak = Math.max(0, c.weak - 1); c.vuln = Math.max(0, c.vuln - 1);
  st.block = hasRelic('dawnmantle') ? Math.floor(st.block / 2) : 0;
  c.combo = 0; c.playedThisTurn = 0;
  c.turn++; st.stats.turns++;
  gainSurge(5);
  c.energy = Math.max(0, c.maxEnergy - (c.energyPenalty || 0));
  if (c.energyPenalty) toast('⏳ Midnight Toll stole 1 Energy this turn!');
  c.energyPenalty = 0;
  drawCards(5 + (hasMutator('thincurse') ? 1 : 0));
  c.busy = false;
}

// ---------------------------------------------------------------- map flow
function reachableIds() {
  if (!st.currentId) return st.map.floors[0].map(n => n.id);
  return st.map.byId[st.currentId].next;
}
function completeNode() {
  const node = st.map.byId[st.pendingId];
  if (node && !node.done) { node.done = true; st.stats.floorsCleared++; }
  st.currentId = st.pendingId;
  st.pendingId = null; st.combat = null; st.reward = null; st.shop = null; st.shrine = null;
  st.screen = 'map';
}
const EVENTS = [
  { title: '🕰 The Stopped Pendulum', body: 'A pendulum hangs frozen mid-swing. Its brass heart still ticks, faintly, out of time.',
    a: ['Wind it by hand', 'Heal 14 HP'], b: ['Pry out the heart', 'Gain a relic, lose 8 HP'],
    runA: () => heal(14), runB: () => { st.hp -= 8; const r = gainRelic(randomRelic()); toast(r ? `Gained ${RELICS[r].icon} ${RELICS[r].name}!` : 'Gained 50 gold.'); } },
  { title: '🕯 Shrine of Small Flames', body: 'A hundred stub candles, each lit for someone the tower forgot. One space is empty.',
    a: ['Light a candle (30 gold)', 'Upgrade a random card'], b: ['Take the offerings', 'Gain 70 gold'],
    runA: () => { if (st.gold >= 30) { st.gold -= 30; upgradeRandom(); } else toast('Not enough gold — the flames gutter.'); },
    runB: () => { st.gold += 70; st.stats.goldEarned += 70; sfx.coin(); } },
  { title: '🦋 The Moth Merchant', body: '"Pretty keeper," rasps a moth the size of a door. "Trade you a secret for a memory?"',
    a: ['Trade a memory', 'Remove a Strike/Guard, gain 40 gold'], b: ['Buy the secret (50 gold)', 'Draw a rare card into your deck'],
    runA: () => { removeBasic(); st.gold += 40; },
    runB: () => { if (st.gold >= 50) { st.gold -= 50; const id = st.rng.pick(REWARD_POOL.filter(i => CARDS[i].rarity === 'rare')); st.deck.push({ id, up: false }); toast(`Added ${CARDS[id].name} to your deck!`); } else toast('Not enough gold.'); } }
];
function upgradeRandom() {
  const pool = st.deck.filter(c => !c.up && CARDS[c.id].rarity !== 'curse');
  if (!pool.length) { heal(10); return null; }
  const card = st.rng.pick(pool); card.up = true;
  toast(`⬆ Upgraded ${CARDS[card.id].name} + !`); sfx.relic();
  return card;
}
function removeBasic() {
  const idx = st.deck.findIndex(c => c.id === 'strike' || c.id === 'guard');
  if (idx >= 0) { toast(`Removed ${CARDS[st.deck[idx].id].name} from your deck.`); st.deck.splice(idx, 1); }
}
// v4 FUSION FORGE (shop): melt two basic cards into one upgraded rare.
// Preview is deterministic (first two basics) so the shop can show the deal.
function fusionPreview() {
  const basics = st.deck.filter(c => CARDS[c.id].rarity === 'starter' || CARDS[c.id].rarity === 'common');
  return basics.length >= 2 ? [basics[0], basics[1]] : null;
}
function fuseCards() {
  const pair = fusionPreview();
  if (!pair) { toast('🔥 Fusion needs 2 basic cards in your deck.'); return false; }
  for (const inst of pair) st.deck.splice(st.deck.indexOf(inst), 1);
  const rareId = st.rng.pick(REWARD_POOL.filter(i => CARDS[i].rarity === 'rare'));
  st.deck.push({ id: rareId, up: true });
  st.stats.fusions++;
  toast(`🔥 FUSION! ${CARDS[pair[0].id].name} + ${CARDS[pair[1].id].name} → ${CARDS[rareId].name} + !`);
  burst(640, 360, '#ff8a3d', 36, 280);
  sfx.fusion();
  return true;
}

// v5: upgrade the Ember Moth familiar (shop / rest) for gold, Lv1→2→3.
function upgradeFamiliar(price) {
  if (st.familiarLevel >= 3) { toast('🦋 Ember Moth is already Lv3 — maximum flame!'); return false; }
  if (st.gold < price) { toast('Not enough gold to feed the moth.'); return false; }
  st.gold -= price; st.familiarLevel++;
  const f = familiarStats();
  toast(`🦋 Ember Moth Lv${f.level}! Now strikes for ${f.dmg} dmg + ${f.burn} Burn each turn.`);
  burst(640, 320, '#ffb35c', 30, 240); sfx.moth(); sfx.relic();
  return true;
}
// v5 SHRINE: accept 1 of 3 Blessings; a Curse card enters your deck as payment.
function takeBlessing(id) {
  const curseId = st.shrine?.curse || 'crackedhour';
  st.blessings.push(id);
  st.deck.push({ id: curseId, up: false });
  st.stats.blessingsTaken++;
  if (hasRelic('shrinebell')) heal(8);
  toast(`✦ Blessing: ${BLESSINGS[id].name}! ☠ ${CARDS[curseId].name} curse added to your deck.`);
  burst(640, 300, '#c9a7ff', 36, 260); sfx.shrine(); sfx.curse();
  completeNode();
}

function enterNode(node) {
  st.pendingId = node.id;
  st.floor = node.floor;
  sfx.select();
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(node);
  else if (node.type === 'rest') {
    const pool = st.deck.filter(c => !c.up && CARDS[c.id].rarity !== 'curse');
    st.restCard = pool.length ? st.rng.pick(pool) : null;
    st.screen = 'rest';
  } else if (node.type === 'shop') {
    const discount = hasRelic('haggle') ? 0.75 : 1;
    st.shop = {
      cards: st.rng.sample(REWARD_POOL, 3, rarityWeight).map(id => ({
        id, up: st.rng.chance(0.15), sold: false,
        price: Math.round(({ common: 45, uncommon: 72, rare: 115 }[CARDS[id].rarity] + st.rng.int(-6, 10)) * discount)
      })),
      relics: st.rng.sample(RELIC_POOL.filter(id => !hasRelic(id)), 2).map(id => ({
        id, sold: false, price: Math.round(135 * discount)
      })),
      healPrice: Math.round(42 * discount), removePrice: Math.round(60 * discount),
      // v4: one potion on the shelf + the Fusion Forge service.
      potion: { id: st.rng.pick(POTION_POOL), sold: false, price: Math.round(48 * discount) },
      fusionPrice: Math.round(75 * discount),
      // v5: Ember Moth familiar upgrade service.
      mothPrice: Math.round((FAMILIAR.levels[st.familiarLevel]?.upgradeCost || 0) * discount)
    };
    st.screen = 'shop';
  } else if (node.type === 'shrine') {
    const pool = BLESSING_POOL.filter(id => !hasBlessing(id));
    st.shrine = {
      choices: st.rng.sample(pool, Math.min(3, pool.length)),
      curse: st.rng.pick(CURSE_POOL)
    };
    st.screen = 'shrine';
  } else if (node.type === 'treasure') {
    st.treasure = { relic: randomRelic(), gold: st.rng.int(35, 65), potion: st.rng.pick(POTION_POOL), claimed: false };
    st.screen = 'treasure';
  } else if (node.type === 'event') {
    st.event = st.rng.pick(EVENTS);
    st.screen = 'event';
  }
}

// ---------------------------------------------------------------- drawing
function addButton(x, y, w, h, label, action, opts = {}) {
  const b = { x, y, w, h, label, action, ...opts };
  buttons.push(b);
  drawButton(ctx, b, !b.disabled && mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h);
  return b;
}
function titleBlock(big, sub, y = 128) {
  text(ctx, big, 640, y, 46, '#ffe9bd', 'center', '800');
  if (sub) text(ctx, sub, 640, y + 42, 19, COLORS.dim, 'center', '600');
}

function drawTitle() {
  drawBackground(ctx, time, 'boss');
  drawKeeper(ctx, 255, 415, time, 0);
  const deco = { def: { ...ENEMIES.boss, scale: 1.5 }, hp: 84, maxHp: 152, burn: 5, poison: 4, stun: 0,
                 phase2: true, phaseSeed: 2, flash: 0, shake: 0 };
  drawEnemy(ctx, deco, 1015, 395, time);
  text(ctx, 'EMBERFALL DECK', 640, 104, 78, '#ffe9bd', 'center', '800');
  text(ctx, '🔥  Climb the collapsing clocktower. Draft your deck. Snuff out The Hollow Hour.  🔥', 640, 156, 20, COLORS.gold, 'center', '700');
  panel(ctx, 360, 186, 560, 224);
  const lines = [
    '🗺  Branching 10-floor tower: elites, shops, shrines, events',
    '🃏  36 cards · 20 relics · 12 enemies · read intents ⚔ ☠',
    '🦋  Ember Moth familiar strikes every turn — upgrade it!',
    '✦  Shrine Blessings… paid for with Curse cards ☠',
    '◆  Pick a Run Mutator: Glass Tower? Rich Vein? Frostbite?',
    '⚡  Combo bursts · 🧪 potions · ☀ DAWN NOVA · 🔥 Fusion Forge'
  ];
  lines.forEach((l, i) => text(ctx, l, 640, 218 + i * 33, 18.5, COLORS.parchment, 'center', '600'));
  addButton(465, 432, 350, 66, '▶  BEGIN THE CLIMB', () => { st.screen = 'mutator'; sfx.select(); },
    { accent: true, size: 23, sub: `seed ${st.seed} · HP 72 · 60 gold · pick a Mutator ◆${st.ascension ? ` · Ascension ${st.ascension}` : ''}` });
  // v3 meta: Ascension difficulty ladder + Daily Run (same tower for everyone today).
  addButton(375, 516, 255, 54, `🔥 Ascension ${st.ascension} ▸`, () => {
    st.ascension = (st.ascension + 1) % 6; sfx.select();
  }, { size: 19, sub: st.ascension ? 'tougher foes, +12% gold/level' : 'click for harder runs' });
  addButton(650, 516, 255, 54, '📅 Daily Run', () => {
    const d = new Date();
    const dailySeed = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    const asc = st.ascension;
    newRun(dailySeed, asc);
    st.screen = 'mutator'; sfx.relic();
    toast(`📅 Daily tower — seed ${dailySeed}. Same climb for everyone today!`);
  }, { size: 19, sub: 'one seeded tower per day' });
  text(ctx, 'Click cards to play · 1–5 play card · Z/X/C potions · F Dawn Nova · E end turn · M mute', 640, 612, 16, COLORS.dim, 'center', '600');
  text(ctx, 'A roguelike deckbuilder — every run a new tower, every deck your own.', 640, 642, 16, COLORS.dim, 'center', '600');
}

// v5 RUN MUTATOR choice: 1 of 3 run-bending rules, picked before the climb.
function drawMutator() {
  drawBackground(ctx, time, 'boss');
  drawHud(ctx, st);
  drawKeeper(ctx, 150, 420, time, 0);
  drawFamiliar(ctx, 262, 330, time, st.familiarLevel);
  text(ctx, '🦋 Ember Moth Lv1', 262, 408, 15, '#ffb35c', 'center', '700');
  titleBlock('◆ CHOOSE YOUR MUTATOR', 'One rule bends this whole run. Choose wisely, keeper.', 118);
  st.mutatorChoices.forEach((id, i) => {
    const m = MUTATORS[id];
    const x = 352 + i * 288, y = 206, w = 264, h = 300;
    const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    panel(ctx, x, y, w, h, hover ? 'rgba(52,30,54,0.96)' : 'rgba(24,14,26,0.94)',
          hover ? '#ffd97a' : 'rgba(201,167,255,0.7)');
    text(ctx, m.icon, x + w / 2, y + 58, 54, '#fff', 'center', '400');
    text(ctx, m.name, x + w / 2, y + 112, 25, '#ffe9bd', 'center', '800');
    panel(ctx, x + 18, y + 134, w - 36, 34, 'rgba(52,30,84,0.92)', '#c9a7ff');
    text(ctx, m.short, x + w / 2, y + 152, 14.5, '#ecdefc', 'center', '800');
    ctx.font = "600 16px Georgia, serif";
    const words = m.text.split(' '); let line = '', ly = y + 196;
    for (const wd of words) {
      if (ctx.measureText(line + ' ' + wd).width > w - 44 && line) {
        text(ctx, line, x + w / 2, ly, 16, COLORS.parchment, 'center', '600'); ly += 24; line = wd;
      } else line = line ? line + ' ' + wd : wd;
    }
    if (line) text(ctx, line, x + w / 2, ly, 16, COLORS.parchment, 'center', '600');
    addButton(x + 32, y + h - 58, w - 64, 44, `◆ Take ${m.name.split(' ')[0]}`, () => chooseMutator(id),
      { accent: hover, size: 18 });
    buttons.push({ x, y, w, h: h - 64, invisible: true, action: () => chooseMutator(id) });
  });
  text(ctx, 'Your Ember Moth 🦋 strikes the front enemy every turn (4 dmg + 1 Burn) — upgrade it at shops & rests.',
       640, 556, 16.5, COLORS.gold, 'center', '700');
  text(ctx, 'Shrines ✦ offer permanent Blessings… for a Curse card ☠ in your deck. The tower provides. The tower collects.',
       640, 586, 16, COLORS.dim, 'center', '600');
}

// v5 SHRINE: pick 1 of 3 Blessings; the shown Curse enters your deck. Or leave.
function drawShrine() {
  drawBackground(ctx, time, 'map');
  drawHud(ctx, st);
  const curse = CARDS[st.shrine.curse];
  titleBlock('✦ SHRINE OF THE HOLLOW SAINT', 'A blessing for a curse. The saint always collects.', 112);
  text(ctx, '✦', 640, 196, 64, '#c9a7ff', 'center', '400');
  panel(ctx, 330, 232, 620, 46, 'rgba(52,14,20,0.94)', '#e5484d');
  text(ctx, `☠ Price: ${curse.icon} ${curse.name} curse → your deck: ${curse.text}`,
       640, 256, 15.5, '#ffd9d4', 'center', '800');
  st.shrine.choices.forEach((id, i) => {
    const b = BLESSINGS[id];
    const x = 196 + i * 304, y = 306, w = 280, h = 216;
    const hover = mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h;
    panel(ctx, x, y, w, h, hover ? 'rgba(44,28,64,0.97)' : 'rgba(24,14,26,0.94)',
          hover ? '#ffd97a' : 'rgba(201,167,255,0.7)');
    text(ctx, b.icon, x + w / 2, y + 44, 42, '#fff', 'center', '400');
    text(ctx, b.name, x + w / 2, y + 88, 23, '#ffe9bd', 'center', '800');
    panel(ctx, x + 16, y + 106, w - 32, 32, 'rgba(52,30,84,0.92)', '#c9a7ff');
    text(ctx, b.short, x + w / 2, y + 123, 14.5, '#ecdefc', 'center', '800');
    ctx.font = "600 15px Georgia, serif";
    const words = b.text.split(' '); let line = '', ly = y + 158;
    for (const wd of words) {
      if (ctx.measureText(line + ' ' + wd).width > w - 40 && line) {
        text(ctx, line, x + w / 2, ly, 15, COLORS.parchment, 'center', '600'); ly += 21; line = wd;
      } else line = line ? line + ' ' + wd : wd;
    }
    if (line) text(ctx, line, x + w / 2, ly, 15, COLORS.parchment, 'center', '600');
    buttons.push({ x, y, w, h, invisible: true, action: () => takeBlessing(id) });
  });
  addButton(520, 552, 240, 52, 'Leave unblessed ⏭', () => completeNode(), { size: 18 });
  text(ctx, `Blessings so far: ${st.blessings.length ? st.blessings.map(id => BLESSINGS[id].name).join(' · ') : 'none'}`
    + (hasRelic('shrinebell') ? '   ·   ✦ Shrine Bell: taking one heals 8' : ''),
       640, 632, 15, COLORS.dim, 'center', '600');
}

function drawMap() {
  drawBackground(ctx, time, 'map');
  ctx.fillStyle = 'rgba(10,6,16,0.42)'; ctx.fillRect(0, 54, W, H - 54);
  drawHud(ctx, st);
  // Title sits clear above the board; the boss node (y 138) can never cover it.
  text(ctx, '🗼 THE CLOCKTOWER', 640, 80, 28, '#ffe9bd', 'center', '800');
  // Board panel: separates the node grid from the clock backdrop. Nodes live at
  // x 334..946, the legend at x 1020+, so nothing overlaps anything else.
  panel(ctx, 272, 100, 736, 580, 'rgba(13,8,20,0.62)', 'rgba(242,182,79,0.35)');
  const reach = new Set(reachableIds());
  // Floor numbers down the left margin of the board.
  for (let f = 0; f < st.map.floors.length; f++) {
    text(ctx, `F${f + 1}`, 302, 618 - f * 48, 13, 'rgba(243,223,186,0.55)', 'center', '700');
  }
  text(ctx, '👑', 302, 132, 17, '#ffd97a', 'center', '400');
  // Edges: straight, quiet dashes for future paths; the climbed path and the
  // currently reachable choices glow solid gold so the route reads at a glance.
  for (const node of Object.values(st.map.byId)) {
    const p = nodePos(st.map, node);
    for (const nextId of node.next) {
      const q = nodePos(st.map, st.map.byId[nextId]);
      const live = node.id === st.currentId && reach.has(nextId);
      const walked = node.done && st.map.byId[nextId].done;
      ctx.strokeStyle = live ? 'rgba(255,201,90,0.95)' : walked ? 'rgba(255,170,90,0.55)' : 'rgba(200,180,220,0.26)';
      ctx.lineWidth = live ? 4 : walked ? 3 : 2;
      ctx.setLineDash(live || walked ? [] : [5, 6]);
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  for (const node of Object.values(st.map.byId)) {
    const p = nodePos(st.map, node);
    const info = NODE_INFO[node.type];
    const isReach = reach.has(node.id);
    const isCurrent = node.id === st.currentId;
    const isBoss = node.type === 'boss';
    const r = isBoss ? 32 : 21;
    if (isBoss) { // halo so the summit reads instantly
      const halo = ctx.createRadialGradient(p.x, p.y, 8, p.x, p.y, 54);
      halo.addColorStop(0, 'rgba(255,45,85,0.45)'); halo.addColorStop(1, 'rgba(255,45,85,0)');
      ctx.fillStyle = halo; ctx.fillRect(p.x - 54, p.y - 54, 108, 108);
    }
    if (isReach) {
      ctx.beginPath(); ctx.arc(p.x, p.y, r + 6 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,217,122,0.95)'; ctx.lineWidth = 3.5; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    const g = ctx.createRadialGradient(p.x - 7, p.y - 9, 4, p.x, p.y, r + 4);
    g.addColorStop(0, node.done ? '#5a4a3a' : info.color);
    g.addColorStop(1, node.done ? '#2b2118' : '#241830');
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = isCurrent || isBoss ? '#ffd97a' : isReach ? '#ffe9bd' : 'rgba(200,180,220,0.5)';
    ctx.lineWidth = isCurrent || isReach || isBoss ? 3.5 : 2; ctx.stroke();
    // Icon + type label INSIDE the node: with 48px rows an external label would
    // always collide with the row below; inside, every node is self-describing.
    text(ctx, node.done ? '✓' : info.icon, p.x, p.y - (isBoss ? 8 : 6), isBoss ? 27 : 17, '#fff', 'center', '400');
    // Dark pill behind the label so long words ("Treasure") stay readable even
    // where they extend a few px past the circle's edge.
    const pillW = isBoss ? 52 : 54;
    rr(ctx, p.x - pillW / 2, p.y + (isBoss ? 8 : 4), pillW, isBoss ? 17 : 15, 7);
    ctx.fillStyle = 'rgba(10,6,14,0.55)'; ctx.fill();
    text(ctx, info.label, p.x, p.y + (isBoss ? 17 : 12), isBoss ? 13 : info.label.length > 6 ? 9.5 : 10.5,
         isReach || isBoss ? '#ffe9bd' : '#f3dfba', 'center', '800');
    if (isCurrent) { // YOU pill beside the node — never over a neighbour row or the floor labels
      const px = p.x >= 470 ? p.x - 92 : p.x + 28;
      panel(ctx, px, p.y - 14, 64, 28, 'rgba(46,30,10,0.94)', '#ffd97a');
      text(ctx, '🏮 YOU', px + 32, p.y + 1, 14, '#ffd97a', 'center', '800');
    }
    if (isReach) buttons.push({ x: p.x - r - 6, y: p.y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: () => enterNode(node), invisible: true });
  }
  text(ctx, st.currentId ? 'Choose a glowing node to climb — plan rests before elites, save gold for the shop.'
                          : 'Choose your first battle on floor 1. Every path leads to The Hollow Hour 👑',
       640, 662, 16, COLORS.parchment, 'center', '700');
  // Legend — fully right of the board (nodes end at x 946, board at x 1008).
  panel(ctx, 1020, 150, 224, 252, 'rgba(16,10,22,0.88)');
  text(ctx, 'LEGEND', 1132, 174, 16, COLORS.gold, 'center', '800');
  Object.values(NODE_INFO).forEach((info, i) => {
    text(ctx, `${info.icon}  ${info.label}`, 1046, 202 + i * 27, 16, COLORS.parchment, 'left', '600');
  });
  // v5 systems legend under the node legend.
  panel(ctx, 1020, 418, 224, 176, 'rgba(16,10,22,0.88)');
  text(ctx, 'YOUR ARSENAL', 1132, 440, 15, COLORS.gold, 'center', '800');
  const arsenal = [
    `🦋 Moth Lv${st.familiarLevel} strikes/turn`,
    '✦ Shrine: Blessing ⇄ Curse ☠',
    `🧪 Potions ${st.potions.length}/${st.maxPotions} — Z/X/C`,
    '☀ Surge → DAWN NOVA — F',
    '⚡ Combo burst every 3rd card',
    '🔥 Fuse 2 basics → rare +'
  ];
  arsenal.forEach((l, i) => text(ctx, l, 1036, 468 + i * 24, 14, COLORS.parchment, 'left', '600'));
  // v5 expedition panel (left of the board): run state incl. Mutator, active
  // Blessings and familiar level, plus one honest tip.
  panel(ctx, 24, 214, 228, 302, 'rgba(16,10,22,0.88)');
  text(ctx, '🏮 EXPEDITION', 138, 240, 16, COLORS.gold, 'center', '800');
  const tip = st.hp < st.maxHp * 0.35 ? '⚠ Low HP — find Rest/Shop!'
    : st.gold >= 140 ? '🪙 Rich — Fusion or Moth Lv up!'
    : st.potions.length === 0 ? '🧪 Belt empty — hunt elites!'
    : '👑 Save Surge for the boss.';
  const f = familiarStats();
  const rows = [
    `♥ HP ${st.hp} / ${st.maxHp}`,
    `🪙 Gold ${st.gold} · 🂠 Deck ${st.deck.length}`,
    `🏺 Relics ${st.relics.length} · 🧪 Potions ${st.potions.length}/${st.maxPotions}`,
    `🗼 Floor ${Math.min(st.floor + 1, 11)} of 11${st.ascension ? ` · 🔥 Asc ${st.ascension}` : ''}`,
    `💀 Snuffed ${st.stats.kills} · ⚡ Best combo ×${st.stats.bestCombo || 0}`,
    st.mutator ? `◆ ${MUTATORS[st.mutator].name}` : '◆ No mutator',
    st.mutator ? `   ${MUTATORS[st.mutator].short}` : '',
    st.blessings.length ? `✦ ${st.blessings.map(id => BLESSINGS[id].short).join(' · ')}` : '✦ No blessing yet — find a Shrine',
    `🦋 Ember Moth Lv${f.level} · ${f.dmg} dmg + ${f.burn} Burn`
  ];
  rows.forEach((l, i) => {
    if (!l) return;
    ctx.font = "600 14.5px Georgia, serif";
    const lw = ctx.measureText(l).width;
    const size = lw > 204 ? Math.max(11, 14.5 * 204 / lw) : 14.5;
    text(ctx, l, 38, 272 + i * 25, size,
         i >= 5 ? (i === 8 ? '#ffb35c' : '#c9a7ff') : COLORS.parchment, 'left', '600');
  });
  panel(ctx, 36, 462, 204, 42, 'rgba(52,30,10,0.92)', COLORS.gold);
  text(ctx, tip, 138, 484, 13, '#ffe9bd', 'center', '700');
}

function cardFanPositions(n) {
  // v4: flatter, higher fan — 150px cards at 152px spacing, no overlap, and
  // even the outer cards end at y=710 so rules text is never clipped.
  const spacing = n <= 5 ? 152 : Math.max(104, 720 / n);
  const startX = 640 - ((n - 1) * spacing) / 2;
  return Array.from({ length: n }, (_, i) => ({
    x: startX + i * spacing - 75,
    y: 494 + Math.abs(i - (n - 1) / 2) * 4,
    angle: (i - (n - 1) / 2) * 0.018
  }));
}

function drawCombat() {
  const c = st.combat;
  drawBackground(ctx, time, c.nodeType === 'boss' ? 'boss' : 'combat');
  drawHud(ctx, st);
  drawKeeper(ctx, 215, 368, time, st.keeperFlash);
  // v5 EMBER MOTH familiar beside the keeper, with its own intent chip:
  // it strikes the front enemy at end of your turn.
  {
    const f = familiarStats();
    drawFamiliar(ctx, 348, 288, time, f.level);
    panel(ctx, 226, 352, 244, 36, 'rgba(52,30,10,0.94)', '#ffb35c');
    text(ctx, `🦋 Ember Moth Lv${f.level}: ${f.dmg} dmg + ${f.burn} Burn`, 348, 371, 15.5, '#ffe3c4', 'center', '800');
  }
  // v5 run chips (left column, under the potion belt): Mutator + Blessings.
  {
    const lines = [];
    if (st.mutator) lines.push([`◆ ${MUTATORS[st.mutator].name}: ${MUTATORS[st.mutator].short}`, '#c9a7ff']);
    for (const id of st.blessings.slice(0, 3))
      lines.push([`✦ ${BLESSINGS[id].name}: ${BLESSINGS[id].short}`, '#a8e8c8']);
    if (st.blessings.length > 3) lines.push([`✦ +${st.blessings.length - 3} more blessings`, '#a8e8c8']);
    if (lines.length) {
      panel(ctx, 14, 254, 244, 18 + lines.length * 24, 'rgba(20,12,30,0.92)', 'rgba(201,167,255,0.65)');
      lines.forEach(([label, color], i) => {
        ctx.font = "700 13.5px Georgia, serif";
        const lw = ctx.measureText(label).width;
        const size = lw > 250 ? 11 : lw > 228 ? 12 : 13.5;
        text(ctx, label, 24, 275 + i * 24, size, color, 'left', '700');
      });
    }
  }
  text(ctx, 'Last Lantern Keeper', 215, 500, 16, COLORS.parchment, 'center', '700');
  bar(ctx, 118, 514, 194, 20, st.hp / st.maxHp, '#c94f30', `♥ ${Math.max(0, st.hp)} / ${st.maxHp}`);
  const pChips = [];
  if (st.block > 0) pChips.push([`🛡 Block ${st.block}`, '#7ab8e8']);
  if (c.strength > 0) pChips.push([`💪 Str +${c.strength}`, '#ffd97a']);
  if (c.weak > 0) pChips.push([`🌀 Weak ${c.weak}`, '#c9a7ff']);
  if (c.vuln > 0) pChips.push([`💔 Vuln ${c.vuln}`, '#ff8ac2']);
  pChips.forEach(([label, color], i) => {
    // Narrower + left so the widened card fan (first card x ~281) never covers chip text.
    panel(ctx, 154, 542 + i * 30, 122, 26, 'rgba(16,10,20,0.88)', color);
    text(ctx, label, 215, 556 + i * 30, 14.5, color, 'center', '700');
  });

  // v4 POTION BELT (top-left, under the relic bar): click a bottle or press
  // Z / X / C / V. Free action — no Energy cost, combo chain untouched.
  {
    const slotW = st.maxPotions > 3 ? 42 : 54;
    panel(ctx, 14, 164, 22 + slotW * st.maxPotions, 82, 'rgba(14,20,18,0.92)', '#43c6ac');
    text(ctx, '🧪 POTIONS — free action', 24, 180, 13.5, '#a8e8c8', 'left', '800');
    for (let i = 0; i < st.maxPotions; i++) {
      const sx = 22 + i * slotW, pid = st.potions[i];
      const hover = pid && mouse.x >= sx && mouse.x <= sx + slotW - 6 && mouse.y >= 190 && mouse.y <= 240;
      panel(ctx, sx, 190, slotW - 6, 50, pid ? 'rgba(24,34,28,0.95)' : 'rgba(20,16,26,0.7)',
            pid ? POTIONS[pid].color : 'rgba(150,140,160,0.4)');
      if (pid) {
        text(ctx, POTIONS[pid].icon, sx + (slotW - 6) / 2, 206, 22, '#fff', 'center', '400');
        text(ctx, `${POTIONS[pid].name.split(' ')[0]} ${'ZXCV'[i]}`, sx + (slotW - 6) / 2, 228, 11, POTIONS[pid].color, 'center', '800');
        buttons.push({ x: sx, y: 190, w: slotW - 6, h: 50, invisible: true, action: () => usePotion(i) });
        if (hover) {
          // Tooltip sits right of the belt so it never covers the run chips.
          panel(ctx, 204, 164, 280, 52, 'rgba(14,20,18,0.96)', POTIONS[pid].color);
          text(ctx, `${POTIONS[pid].icon} ${POTIONS[pid].name} [${'ZXCV'[i]}]`, 218, 180, 15, '#ffe9bd', 'left', '800');
          text(ctx, POTIONS[pid].text, 218, 202, 13.5, COLORS.parchment, 'left', '600');
        }
      } else {
        text(ctx, '·', sx + (slotW - 6) / 2, 214, 22, 'rgba(180,170,190,0.5)', 'center', '700');
      }
    }
  }

  for (const e of c.enemies) {
    if (e.hp <= 0) continue;
    const targeted = c.selected >= 0 && cardStats(c.hand[c.selected]).target === 'enemy';
    drawEnemy(ctx, e, e.x, e.y, time);
    drawEnemyPlate(ctx, e, e.x, e.y, targeted);
    buttons.push({ x: e.x - 105 * e.def.scale, y: e.y - 130 * e.def.scale,
      w: 210 * e.def.scale, h: 260 * e.def.scale, invisible: true,
      action: () => { if (c.selected >= 0) playCard(c.selected, c.enemies.indexOf(e)); } });
  }

  // Banner hugs the top (y 62..104), clear of every intent plate (plates start
  // at y >= 108 — see drawEnemyPlate) and of the relic bar on the left.
  if (c.bannerT > 0) {
    ctx.font = "800 21px Georgia, serif";
    const w = ctx.measureText(c.banner).width + 48;
    panel(ctx, 640 - w / 2, 62, w, 42, 'rgba(30,12,20,0.94)', COLORS.gold);
    text(ctx, c.banner, 640, 84, 21, '#ffe9bd', 'center', '800');
  }
  if (!st.coverTitle) text(ctx, `Turn ${c.turn}`, 640, c.bannerT > 0 ? 122 : 84, 16, COLORS.dim, 'center', '700');
  // v4 combined COMBO + LANTERN SURGE meter above the hand. Surge fills as
  // you play cards / take hits / burst combos; at 100% click it or press F
  // for DAWN NOVA (18 AoE + heal 10 + 12 Block + cleanse).
  {
    const surge = Math.floor(c.surge || 0), ready = surge >= 100;
    panel(ctx, 300, 416, 472, 50, ready ? 'rgba(74,44,8,0.96)' : 'rgba(40,14,26,0.94)',
          ready ? '#ffd97a' : '#ff8ac2');
    text(ctx, `⚡ COMBO ×${c.combo || 0}`, 318, 434, 19, '#ffd9ec', 'left', '800');
    text(ctx, 'burst every 3rd card', 318, 454, 12, COLORS.dim, 'left', '600');
    const pips = c.combo && c.combo % 3 === 0 ? 3 : (c.combo || 0) % 3;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(452 + i * 23, 441, 8, 0, Math.PI * 2);
      ctx.fillStyle = i < pips ? '#ff5a9d' : 'rgba(255,138,194,0.25)';
      ctx.shadowColor = '#ff5a9d'; ctx.shadowBlur = i < pips ? 12 : 0; ctx.fill(); ctx.shadowBlur = 0;
      ctx.strokeStyle = '#ffd9ec'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,217,122,0.4)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(528, 424); ctx.lineTo(528, 458); ctx.stroke();
    text(ctx, ready ? '☀ DAWN NOVA READY [F]' : `☀ SURGE ${surge}%`, 542, 434, 16.5,
         ready ? '#ffe9bd' : COLORS.gold, 'left', '800');
    bar(ctx, 542, 447, 214, 13, surge / 100, '#f2a63d', '');
    buttons.push({ x: 528, y: 416, w: 244, h: 50, invisible: true,
      disabled: !ready, action: () => useSurge() });
  }
  // Cover staging only: title ribbon over the boss fight, starting right of
  // the relic bar (ends x=282) and ending at x=860 so the boss intent plate
  // stays fully visible.
  if (st.coverTitle) {
    panel(ctx, 322, 56, 538, 128, 'rgba(18,8,18,0.92)', COLORS.gold);
    text(ctx, '🔥 EMBERFALL DECK 🔥', 591, 84, 38, '#ffe9bd', 'center', '800');
    text(ctx, '36 cards · 20 relics · Combo · ☀ Dawn Nova', 591, 114, 17.5, COLORS.gold, 'center', '700');
    // v5 feature strip: every new system named, readable at thumbnail scale.
    panel(ctx, 338, 128, 506, 24, 'rgba(52,30,84,0.92)', '#c9a7ff');
    text(ctx, '🦋 FAMILIAR  ·  ✦ BLESSINGS & CURSES  ·  ◆ MUTATORS', 591, 141, 15, '#ecdefc', 'center', '800');
    panel(ctx, 338, 156, 506, 24, 'rgba(52,30,10,0.92)', '#ffb35c');
    text(ctx, '🧪 POTIONS  ·  ☀ DAWN NOVA  ·  🔥 FUSION FORGE', 591, 169, 15, '#ffe3c4', 'center', '800');
  }

  // Energy orb + piles
  const orb = ctx.createRadialGradient(92, 596, 6, 100, 606, 52);
  orb.addColorStop(0, '#fff3c4'); orb.addColorStop(0.55, '#f2a63d'); orb.addColorStop(1, '#a85a14');
  ctx.beginPath(); ctx.arc(100, 606, 46, 0, Math.PI * 2);
  ctx.fillStyle = orb; ctx.shadowColor = '#ff9a3d'; ctx.shadowBlur = 22; ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffe9bd'; ctx.lineWidth = 3.5; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, 100, 600, 27, '#2b1608', 'center', '800');
  text(ctx, 'ENERGY', 100, 626, 12, '#5a3410', 'center', '800');
  text(ctx, `🂠 Draw ${c.drawPile.length}`, 100, 678, 16, COLORS.parchment, 'center', '700');
  text(ctx, `🗑 Discard ${c.discard.length} · Exhaust ${c.exhaust.length}`, 1120, 678, 15, COLORS.dim, 'center', '600');

  // Hand of cards (drawn last-but-one so hover lifts above enemies)
  const positions = cardFanPositions(c.hand.length);
  const order = c.hand.map((_, i) => i).sort((a, b) =>
    (a === c.selected ? 1 : 0) - (b === c.selected ? 1 : 0));
  for (const i of order) {
    const inst = c.hand[i]; const pos = positions[i];
    const hover = mouse.x >= pos.x && mouse.x <= pos.x + 150 && mouse.y >= pos.y - 30 && mouse.y <= pos.y + 208;
    const lift = c.selected === i ? 44 : hover ? 30 : 0;
    drawCard(ctx, inst, pos.x, pos.y - lift, 150, 208, {
      hover, selected: c.selected === i,
      playable: effectiveCost(inst) <= c.energy && !c.busy,
      angle: c.selected === i || hover ? 0 : pos.angle
    });
    // Hotkey badge bottom-right, in its own pill — top-right used to sit on the card name.
    ctx.beginPath(); ctx.arc(pos.x + 134, pos.y - lift + 192, 11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(16,10,20,0.85)'; ctx.fill();
    ctx.strokeStyle = 'rgba(242,182,79,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, String(i + 1), pos.x + 134, pos.y - lift + 193, 13, '#ffe9bd', 'center', '800');
    buttons.push({ x: pos.x, y: pos.y - lift, w: 150, h: 208, invisible: true, cardIndex: i,
      action: () => clickCard(i) });
  }
  if (c.selected >= 0) {
    const s = cardStats(c.hand[c.selected]);
    // v4 damage preview vs the first living enemy (Strength/Weak/Vuln/Execute
    // included) so targeting is an informed decision, lethal included.
    const tgt = c.enemies.find(e => e.hp > 0);
    let preview = '';
    if (tgt && s.dmg) {
      let raw = s.dmg + c.strength + (s.burnBonus ? s.burnBonus * tgt.burn : 0)
        + (s.execute && tgt.hp < tgt.maxHp / 2 ? s.execute : 0);
      if (c.weak > 0) raw = Math.floor(raw * 0.75);
      if (tgt.vuln > 0) raw = Math.floor(raw * 1.5);
      const total = raw * (s.hits || 1);
      preview = ` · ≈${total} dmg${total - tgt.block >= tgt.hp ? ' ☠ LETHAL!' : ''}`;
    }
    panel(ctx, 482, 362, 440, 42, 'rgba(30,12,20,0.92)', '#ffd97a');
    text(ctx, `🎯 ${s.name}${preview} — click target (Esc)`, 702, 384, 17, '#ffe9bd', 'center', '700');
  }
  addButton(1082, 584, 172, 62, c.busy ? '⏳ ENEMY TURN…' : 'END TURN ⏭',
    () => endTurn(), { accent: !c.busy, disabled: c.busy, size: 20, sub: 'E / Enter' });
}

function clickCard(i) {
  const c = st.combat;
  if (!c || c.busy) return;
  const s = cardStats(c.hand[i]);
  if (s.unplayable) { toast(`☠ ${s.name} is a Curse — unplayable! Lose 2 HP at end of turn.`); sfx.curse(); return; }
  const cost = effectiveCost(c.hand[i]);
  if (cost > c.energy) { toast(`Not enough Energy — ${s.name} costs ${cost}, you have ${c.energy}.`); return; }
  if (s.target === 'enemy' && c.enemies.filter(e => e.hp > 0).length > 1) {
    c.selected = c.selected === i ? -1 : i;
    sfx.select();
  } else playCard(i);
}

function drawReward() {
  drawBackground(ctx, time, 'combat');
  drawHud(ctx, st);
  titleBlock(st.reward.elite ? 'ELITE SNUFFED!' : 'VICTORY!', `💀 +${st.reward.gold} gold earned · choose 1 card to add to your deck`, 104);
  if (st.reward.relic) {
    const r = RELICS[st.reward.relic];
    panel(ctx, 320, 144, 640, 48, 'rgba(46,30,10,0.94)', COLORS.gold);
    text(ctx, `🏺 Relic gained: ${r.icon} ${r.name} — ${r.text}`, 640, 169, 16, '#ffe9bd', 'center', '700');
  }
  if (st.reward.potion) {
    const p = POTIONS[st.reward.potion];
    panel(ctx, 340, 198, 600, 44, 'rgba(14,34,26,0.94)', p.color);
    text(ctx, `🧪 Potion gained: ${p.icon} ${p.name} — ${p.text}`, 640, 221, 15, '#d8f5e4', 'center', '700');
  }
  st.reward.cards.forEach((inst, i) => {
    const x = 640 + (i - 1) * 232 - 92, y = 256;
    const hover = mouse.x >= x && mouse.x <= x + 184 && mouse.y >= y && mouse.y <= y + 256;
    drawCard(ctx, inst, x, y - (hover ? 14 : 0), 184, 256, { hover });
    // v4 archetype tag + upgrade preview under each offer.
    const s = cardStats(inst), su = cardStats({ id: inst.id, up: true });
    const tag = s.mothStrike ? '🦋 FAMILIAR synergy' : s.blessingEnergy ? '✦ BLESSING synergy'
      : s.poison ? '☣ POISON build' : s.stun ? '💫 STUN control' : s.execute ? '🌙 EXECUTE finisher'
      : s.burn ? '🔥 BURN build' : s.aoe ? '💥 AoE clear' : s.block && !s.dmg ? '🛡 DEFENSE' : '⚔ DAMAGE';
    const deltas = ['dmg', 'block', 'burn', 'heal', 'poison'].filter(k => su[k] > s[k])
      .map(k => `${k} ${s[k]}→${su[k]}`).join(' · ');
    panel(ctx, x + 12, y + 262, 160, 40, 'rgba(16,10,22,0.9)', 'rgba(242,182,79,0.5)');
    text(ctx, tag, x + 92, y + 275, 13.5, '#ffe9bd', 'center', '800');
    text(ctx, inst.up ? '⬆ already upgraded +' : deltas ? `⬆+ ${deltas}` : '⬆+ version available',
         x + 92, y + 293, 12, COLORS.dim, 'center', '600');
    buttons.push({ x, y: y - 14, w: 184, h: 256, invisible: true, action: () => {
      st.deck.push({ ...inst });
      toast(`🂠 Added ${CARDS[inst.id].name}${inst.up ? ' +' : ''} to your deck (${st.deck.length} cards).`);
      sfx.card(); completeNode();
    }});
  });
  addButton(545, 572, 190, 50, 'Skip card ⏭', () => completeNode(), { size: 18 });
  text(ctx, `Deck: ${st.deck.length} cards · HP ${st.hp}/${st.maxHp} · 🪙 ${st.gold} · 🦋 Moth Lv${st.familiarLevel}`
    + (st.mutator ? ` · ◆ ${MUTATORS[st.mutator].name}` : '')
    + (st.blessings.length ? ` · ✦ ${st.blessings.length} blessing${st.blessings.length > 1 ? 's' : ''}` : ''),
       640, 640, 16, COLORS.dim, 'center', '700');
  text(ctx, '✦ Shrines grant Blessings — paid for with a Curse card ☠ in your deck.',
       640, 668, 15, '#c9a7ff', 'center', '700');
}

function drawRest() {
  drawBackground(ctx, time, 'map');
  drawHud(ctx, st);
  titleBlock('🔥 Campfire Rest', 'The gears pause. Your lantern steadies. Choose one:', 130);
  text(ctx, '🔥', 640, 292, 110, '#fff', 'center', '400');
  burstFlames();
  // v4 upgrade preview: exact before → after numbers for the offered card.
  if (st.restCard) {
    const s = cardStats(st.restCard), su = cardStats({ id: st.restCard.id, up: true });
    const deltas = ['dmg', 'block', 'burn', 'heal', 'poison'].filter(k => su[k] > s[k])
      .map(k => `${k} ${s[k]} → ${su[k]}`).join(' · ') || 'stronger numbers';
    panel(ctx, 420, 356, 440, 50, 'rgba(24,14,26,0.92)', COLORS.gold);
    text(ctx, `⬆ Upgrade preview: ${CARDS[st.restCard.id].name} +  (${deltas})`, 640, 382, 17, '#ffe9bd', 'center', '700');
  }
  addButton(196, 430, 272, 76, '❤ Rest & Heal', () => { heal(Math.round(st.maxHp * 0.3)); completeNode(); },
    { accent: true, size: 21, sub: `heal ${Math.round(st.maxHp * 0.3)} HP (30%)` });
  const up = st.restCard;
  addButton(484, 430, 272, 76, up ? `⬆ Upgrade ${CARDS[up.id].name}` : '⬆ Nothing to upgrade',
    () => { if (up) { up.up = true; toast(`⬆ ${CARDS[up.id].name} + !`); sfx.relic(); } completeNode(); },
    { size: 18, disabled: !up, sub: up ? 'permanent + bonus' : 'all cards upgraded' });
  // v5: feed the Ember Moth at the campfire (cheaper than the shop).
  const mothPrice = FAMILIAR.levels[st.familiarLevel]?.upgradeCost || 0;
  const nextF = FAMILIAR.levels[Math.min(3, st.familiarLevel + 1)];
  addButton(772, 430, 272, 76,
    st.familiarLevel >= 3 ? '🦋 Moth Lv3 MAX' : `🦋 Feed Moth → Lv${st.familiarLevel + 1}`,
    () => { if (upgradeFamiliar(mothPrice)) completeNode(); },
    { size: 19, disabled: st.familiarLevel >= 3 || st.gold < mothPrice,
      sub: st.familiarLevel >= 3 ? 'maximum flame' : `🪙 ${mothPrice} · ${nextF.dmg} dmg + ${nextF.burn} Burn/turn` });
  addButton(545, 540, 190, 50, 'Leave ⏭', () => completeNode(), { size: 17 });
}
function burstFlames() {
  for (let i = 0; i < 26; i++) {
    const a = i * 2.39, r = 30 + (i % 5) * 16;
    const fx = 640 + Math.cos(a) * r, fy = 348 - ((time * 60 + i * 29) % 110);
    ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.ellipse(fx, fy, 7, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 ? '#ff7a33' : '#ffc857'; ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShop() {
  drawBackground(ctx, time, 'map');
  drawHud(ctx, st);
  // The merchant herself, looming over her wares (v3 shop staging).
  const merchant = { def: { ...ENEMIES.moth, scale: 0.72 }, hp: 30, maxHp: 30, burn: 0, poison: 0, stun: 0,
                     phase2: false, phaseSeed: 1, flash: 0, shake: 0 };
  drawEnemy(ctx, merchant, 118, 252, time);
  text(ctx, '🦋 Moth Merchant', 118, 352, 16, COLORS.gold, 'center', '700');
  titleBlock('The Moth Merchant', `"Shiny cards, keeper. Shiny relics. No refunds."  ·  You have 🪙 ${st.gold}`, 104);
  // v4 potion shelf under the merchant.
  if (st.shop.potion) {
    const offer = st.shop.potion, p = POTIONS[offer.id];
    panel(ctx, 14, 376, 196, 152, 'rgba(14,28,22,0.94)', offer.sold ? '#554a63' : p.color);
    text(ctx, '🧪 POTION SHELF', 112, 394, 14, '#a8e8c8', 'center', '800');
    text(ctx, p.icon, 112, 418, 32, '#fff', 'center', '400');
    text(ctx, p.name, 112, 440, 15.5, '#ffe9bd', 'center', '700');
    // Wrap the potion rules to the shelf width (max 2 lines).
    ctx.font = "600 12px Georgia, serif";
    const pWords = p.text.split(' '); let pLine = '', pLy = 456;
    for (const w of pWords) {
      if (ctx.measureText(pLine + ' ' + w).width > 178 && pLine) {
        text(ctx, pLine, 112, pLy, 12, COLORS.dim, 'center', '600'); pLy += 14; pLine = w;
      } else pLine = pLine ? pLine + ' ' + w : w;
    }
    if (pLine) text(ctx, pLine, 112, pLy, 12, COLORS.dim, 'center', '600');
    addButton(38, 486, 148, 34, offer.sold ? 'Sold' : `🪙 ${offer.price} — Buy`, () => {
      if (offer.sold || st.gold < offer.price) { toast('Not enough gold.'); return; }
      if (st.potions.length >= st.maxPotions) { toast('🧪 Potion belt is full!'); return; }
      st.gold -= offer.price; offer.sold = true;
      gainPotion(offer.id); sfx.potion();
      toast(`🧪 Added ${p.icon} ${p.name} to your belt (${st.potions.length}/${st.maxPotions}).`);
    }, { size: 15, disabled: offer.sold || st.gold < offer.price });
  }
  st.shop.cards.forEach((offer, i) => {
    const x = 300 + i * 250 - 82, y = 196;
    drawCard(ctx, offer, x, y, 164, 228, { dim: offer.sold, playable: st.gold >= offer.price && !offer.sold });
    if (offer.sold) text(ctx, 'SOLD', x + 82, y + 114, 30, '#ff8a7a', 'center', '800');
    addButton(x + 12, y + 240, 140, 46, offer.sold ? 'Sold' : `🪙 ${offer.price} — Buy`, () => {
      if (offer.sold || st.gold < offer.price) { toast('Not enough gold.'); return; }
      st.gold -= offer.price; offer.sold = true;
      st.deck.push({ id: offer.id, up: offer.up }); sfx.coin();
      toast(`🂠 Added ${CARDS[offer.id].name} to your deck.`);
    }, { size: 17, disabled: offer.sold || st.gold < offer.price });
  });
  st.shop.relics.forEach((offer, i) => {
    const r = RELICS[offer.id];
    const x = 1086, y = 196 + i * 158;
    panel(ctx, x - 6, y, 188, 148, 'rgba(24,14,26,0.92)', offer.sold ? '#554a63' : COLORS.gold);
    text(ctx, r.icon, x + 88, y + 30, 36, '#fff', 'center', '400');
    text(ctx, r.name, x + 88, y + 62, 16, '#ffe9bd', 'center', '700');
    ctx.font = "600 12.5px Georgia, serif";
    const words = r.text.split(' '); let line = '', ly = y + 84;
    for (const w of words) {
      if (ctx.measureText(line + ' ' + w).width > 168 && line) { text(ctx, line, x + 88, ly, 12.5, COLORS.dim, 'center', '600'); ly += 15; line = w; }
      else line = line ? line + ' ' + w : w;
    }
    if (line) text(ctx, line, x + 88, ly, 12.5, COLORS.dim, 'center', '600');
    addButton(x + 24, y + 112, 128, 32, offer.sold ? 'Sold' : `🪙 ${offer.price}`, () => {
      if (offer.sold || st.gold < offer.price) { toast('Not enough gold.'); return; }
      st.gold -= offer.price; offer.sold = true;
      gainRelic(offer.id); toast(`🏺 Gained ${r.icon} ${r.name}!`);
    }, { size: 16, disabled: offer.sold || st.gold < offer.price });
  });
  addButton(206, 560, 156, 58, `❤ Heal 18 HP`, () => {
    if (st.gold < st.shop.healPrice) { toast('Not enough gold.'); return; }
    st.gold -= st.shop.healPrice; heal(18);
  }, { size: 17, sub: `🪙 ${st.shop.healPrice}`, disabled: st.gold < st.shop.healPrice || st.hp >= st.maxHp });
  addButton(370, 560, 186, 58, '🗑 Remove a basic', () => {
    if (st.gold < st.shop.removePrice) { toast('Not enough gold.'); return; }
    st.gold -= st.shop.removePrice; removeBasic(); sfx.coin();
  }, { size: 17, sub: `🪙 ${st.shop.removePrice} · thinner deck`, disabled: st.gold < st.shop.removePrice });
  // v5 FAMILIAR UPGRADE: feed the Ember Moth, Lv1→2→3 (dmg + Burn per turn).
  {
    const f = familiarStats();
    const nextF = FAMILIAR.levels[Math.min(3, st.familiarLevel + 1)];
    const price = st.shop.mothPrice ?? FAMILIAR.levels[st.familiarLevel]?.upgradeCost ?? 0;
    addButton(564, 560, 216, 58,
      st.familiarLevel >= 3 ? '🦋 Moth Lv3 MAX' : `🦋 Moth Lv${f.level} → Lv${f.level + 1}`, () => {
      if (upgradeFamiliar(price)) st.shop.mothPrice =
        Math.round((FAMILIAR.levels[st.familiarLevel]?.upgradeCost || 0) * (hasRelic('haggle') ? 0.75 : 1));
    }, { size: 18, accent: st.familiarLevel < 3 && st.gold >= price,
         sub: st.familiarLevel >= 3 ? `${f.dmg} dmg + ${f.burn} Burn/turn · max`
           : `familiar → ${nextF.dmg} dmg + ${nextF.burn} Burn · 🪙 ${price}`,
         disabled: st.familiarLevel >= 3 || st.gold < price });
  }
  // v4 FUSION FORGE: melt the two previewed basics into an upgraded rare.
  const pair = fusionPreview();
  addButton(788, 560, 214, 58,
    pair ? `🔥 Fuse ${CARDS[pair[0].id].name.split(' ')[0]} + ${CARDS[pair[1].id].name.split(' ')[0]}` : '🔥 Fusion Forge', () => {
    if (!pair || st.gold < st.shop.fusionPrice) { toast('Fusion needs 2 basics + gold.'); return; }
    st.gold -= st.shop.fusionPrice;
    if (!fuseCards()) st.gold += st.shop.fusionPrice;
  }, { size: 18, accent: !!pair && st.gold >= st.shop.fusionPrice,
       sub: pair ? `2 basics → rare + · 🪙 ${st.shop.fusionPrice}`
                 : 'needs 2 basic cards',
       disabled: !pair || st.gold < st.shop.fusionPrice });
  addButton(1010, 560, 190, 58, 'Leave shop ⏭', () => completeNode(), { accent: true, size: 18 });
}

function drawEvent() {
  drawBackground(ctx, time, 'map');
  drawHud(ctx, st);
  panel(ctx, 290, 150, 700, 400);
  titleBlock(st.event.title, '', 216);
  ctx.font = "600 20px Georgia, serif";
  const words = st.event.body.split(' '); let line = '', ly = 282;
  for (const w of words) {
    if (ctx.measureText(line + ' ' + w).width > 600 && line) { text(ctx, line, 640, ly, 20, COLORS.parchment, 'center', '600'); ly += 30; line = w; }
    else line = line ? line + ' ' + w : w;
  }
  if (line) text(ctx, line, 640, ly, 20, COLORS.parchment, 'center', '600');
  addButton(350, 400, 580, 62, st.event.a[0], () => { st.event.runA(); if (st.hp > 0) completeNode(); else st.screen = 'defeat'; },
    { size: 20, sub: st.event.a[1] });
  addButton(350, 478, 580, 62, st.event.b[0], () => { st.event.runB(); if (st.hp > 0) completeNode(); else st.screen = 'defeat'; },
    { size: 20, sub: st.event.b[1] });
}

function drawTreasure() {
  drawBackground(ctx, time, 'map');
  drawHud(ctx, st);
  titleBlock('🎁 A Forgotten Cache', 'Behind a loose gear, something glints in the dark…', 140);
  text(ctx, '🎁', 640, 320, 150, '#fff', 'center', '400');
  const t = st.treasure;
  const label = t.relic ? `Claim ${RELICS[t.relic].icon} ${RELICS[t.relic].name} + 🪙 ${t.gold}` : `Claim 🪙 ${t.gold + 50}`;
  if (t.relic) text(ctx, RELICS[t.relic].text, 640, 432, 19, COLORS.gold, 'center', '700');
  if (t.potion) text(ctx, `🧪 plus ${POTIONS[t.potion].icon} ${POTIONS[t.potion].name} for your belt`, 640, 462, 17, '#a8e8c8', 'center', '700');
  addButton(440, 486, 400, 62, label, () => {
    st.gold += t.gold; st.stats.goldEarned += t.gold;
    if (t.relic) gainRelic(t.relic);
    if (t.potion) gainPotion(t.potion);
    sfx.coin(); completeNode();
  }, { accent: true, size: 20 });
}

function drawEnd(victory) {
  drawBackground(ctx, time, victory ? 'combat' : 'boss');
  drawHud(ctx, st);
  if (victory) drawKeeper(ctx, 640, 330, time, 0);
  titleBlock(victory ? '🌅 DAWN BREAKS — YOU WIN!' : '🕯 THE LANTERN GOES OUT',
    victory ? 'The Hollow Hour is snuffed. The tower clock ticks toward morning again.'
            : `Your light faded on floor ${st.floor + 1}. The tower keeps your deck… this time.`, 132);
  panel(ctx, 400, 408, 480, 198);
  const rows = [
    `Seed ${st.seed} · Floors cleared ${st.stats.floorsCleared}`,
    `Enemies snuffed ${st.stats.kills} · Cards played ${st.stats.cardsPlayed}`,
    `Damage dealt ${st.stats.damageDealt} · Gold earned ${st.stats.goldEarned}`,
    `Final deck ${st.deck.length} cards · Relics ${st.relics.length} · Best combo ×${st.stats.bestCombo || 0}${st.ascension ? ` · Ascension ${st.ascension}` : ''}`,
    `🧪 Potions used ${st.stats.potionsUsed || 0} · ☀ Dawn Novas ${st.stats.novas || 0} · 🔥 Fusions ${st.stats.fusions || 0}`,
    `🦋 Moth Lv${st.familiarLevel} (${st.stats.mothStrikes || 0} strikes) · ✦ Blessings ${st.blessings.length}`
      + (st.mutator ? ` · ◆ ${MUTATORS[st.mutator].name}` : '')
  ];
  rows.forEach((r, i) => text(ctx, r, 640, 438 + i * 30, 17, COLORS.parchment, 'center', '600'));
  addButton(495, 622, 290, 58, '🔁 New run (new seed)', () => {
    newRun(Math.floor(Math.random() * 900000) + 1000, st.ascension);
    st.screen = 'mutator'; sfx.select();
  }, { accent: true, size: 19 });
}

// ---------------------------------------------------------------- shot mode
// Deterministic staged states for screenshots: ?shot=cover|map|reward|shop&seed=7
// v5 cover = the single most dramatic frame: Phase-2 boss (Midnight Toll
// ticking), Ember Moth Lv3 + intent chip, Glass Tower mutator + Blessing chips,
// combo burst + Dawn Nova ready, potion belt stocked, a card ghost mid-flight,
// Burn+Poison+Vulnerable stacked, HEAVY intent, feature-strip title ribbon.
function setupShot(kind, seed) {
  newRun(seed, kind === 'cover' || kind === 'map' ? 2 : 0);
  st.floaters = []; st.particles = []; st.effects = [];
  const stageCombat = (enemyIds, handIds, tweak) => {
    const node = { id: 'shot', floor: st.floor, type: enemyIds.includes('boss') ? 'boss' : 'battle' };
    st.pendingId = null;
    const enemies = enemyIds.map(id => makeEnemy(id, st.floor));
    enemyPositions(enemies);
    st.combat = {
      id: 999, nodeType: node.type, enemies,
      drawPile: Array.from({ length: 7 }, () => ({ id: 'strike', up: false })),
      hand: handIds.map(h => typeof h === 'string' ? { id: h, up: false } : h),
      discard: [{ id: 'guard', up: false }, { id: 'strike', up: false }], exhaust: [],
      energy: 3, maxEnergy: 3, turn: 3, selected: -1, busy: false, combo: 0, surge: 20, playedThisTurn: 3,
      strength: 1, weak: 0, vuln: 0, banner: '', bannerT: 0
    };
    st.screen = 'combat';
    tweak?.(enemies);
  };
  if (kind === 'cover') {
    // THE cover frame: Phase-2 boss at Ascension 2, combo burst landing,
    // Dawn Nova ready, potion belt full, card ghost mid-flight, five relics.
    st.floor = 10; st.hp = 47; st.maxHp = 84; st.gold = 238; st.block = 14;
    st.coverTitle = true; st.hideRelicNames = true;
    st.relics = ['brasskey', 'oilheart', 'venomvial', 'combobell', 'mothlantern'];
    st.potions = ['ember', 'iron', 'swift'];
    // v5 systems on the cover: Moth Lv3 (+Moth Lantern = 11 dmg), Glass Tower
    // mutator, two shrine Blessings — all chipped in the left HUD column.
    st.familiarLevel = 3; st.mutator = 'glass';
    st.blessings = ['firstfree', 'comboheal'];
    st.deck = Array.from({ length: 19 }, () => ({ id: 'strike', up: false }));
    stageCombat(['boss'], [{ id: 'inferno', up: true }, 'shatter', 'mothfire', 'supernova', 'blessedbell'], ([boss]) => {
      boss.x = 970; boss.y = 288;
      boss.hp = 71; boss.maxHp = 180; boss.burn = 7; boss.poison = 6; boss.vuln = 2; boss.strength = 3;
      boss.phase2 = true; boss.toll = 1; boss.intent = { k: 'big', amt: 25 };
      st.combat.turn = 6; st.combat.combo = 3; st.combat.strength = 2; st.combat.energy = 3;
      st.combat.surge = 100;
      st.combat.bannerT = 0;
      st.effects.push(
        { kind: 'cardghost', inst: { id: 'inferno', up: true },
          x: 356, y: 572, tx: 970, ty: 258, age: 0.28, life: 0.55 },
        { kind: 'fireball', x: 300, y: 330, tx: 970, ty: 258, color: '#ff8a3d', age: 0.34, life: 0.42 },
        { kind: 'slash', x: 970, y: 264, angle: -0.65, color: '#ffe9bd', age: 0.08, life: 0.34 },
        { kind: 'ring', x: 970, y: 288, color: '#ff5a9d', age: 0.22, life: 0.55 });
      st.floaters.push({ x: 806, y: 196, str: '-32 CRIT!', color: '#ffd97a', size: 46, age: 0.12, life: 1.25 });
      // Combo floater sits right of the moth intent chip, above the combo meter.
      st.floaters.push({ x: 668, y: 380, str: '⚡ COMBO ×3 BURST!', color: '#ff8ac2', size: 34, age: 0.12, life: 1.25 });
      for (let i = 0; i < 22; i++) st.particles.push({
        x: boss.x + Math.sin(i * 2.3) * 150, y: boss.y - 60 + Math.cos(i * 1.7) * 115,
        vx: 0, vy: 0, r: 2.5 + (i % 3), color: i % 3 ? '#ff5a2d' : '#7be86a', age: 0.2, life: 1 });
    });
  } else if (kind === 'map') {
    st.floor = 4; st.hp = 51; st.gold = 138; st.relics = ['brasskey', 'venomvial', 'combobell', 'mothlantern'];
    st.potions = ['ember', 'swift', 'dawn'];
    st.familiarLevel = 3; st.mutator = 'glass'; st.blessings = ['firstfree'];
    st.stats.kills = 9; st.stats.bestCombo = 6;
    st.deck = Array.from({ length: 15 }, () => ({ id: 'strike', up: false }));
    // Mark a believable climbed path.
    let cur = st.map.floors[0][1]; cur.done = true;
    for (let f = 1; f <= 4; f++) {
      const next = cur.next.map(id => st.map.byId[id]).find(n => n.floor === f) || st.map.floors[f][0];
      next.done = true; cur = next;
    }
    st.currentId = cur.id; st.floor = cur.floor;
    // v5: a glowing, reachable Shrine node is the next choice on the map shot.
    const shrineNode = cur.next.map(id => st.map.byId[id])[0];
    if (shrineNode && shrineNode.type !== 'boss') shrineNode.type = 'shrine';
    st.screen = 'map';
  } else if (kind === 'reward') {
    st.floor = 5; st.hp = 44; st.gold = 176;
    st.relics = ['brasskey', 'venomvial', 'combobell', 'warmcloak'];
    st.potions = ['ember', 'iron', 'swift'];
    st.familiarLevel = 2; st.mutator = 'richvein'; st.blessings = ['comboheal'];
    st.deck = Array.from({ length: 16 }, () => ({ id: 'strike', up: false }));
    st.reward = {
      gold: 68, elite: true, relic: 'mothlantern', potion: 'swift',
      cards: [{ id: 'mothfire', up: false }, { id: 'guillotine', up: true }, { id: 'blessedbell', up: false }]
    };
    st.screen = 'reward';
  } else if (kind === 'shop' || kind === 'boss') {
    // v4 fourth frame: the Moth Merchant — cards, relics, potion shelf,
    // heal, card removal and the Fusion Forge (Ember + Ashen preview).
    st.floor = 6; st.hp = 52; st.maxHp = 84; st.gold = 264;
    st.relics = ['brasskey', 'oilheart', 'haggle'];
    st.potions = ['ember'];
    st.familiarLevel = 2; st.mutator = 'glass'; st.blessings = ['firstfree'];
    st.deck = [{ id: 'strike', up: false }, { id: 'guard', up: false },
      ...Array.from({ length: 15 }, () => ({ id: 'strike', up: false }))];
    st.shop = {
      cards: [
        { id: 'mothfire', up: false, sold: false, price: 54 },
        { id: 'blessedbell', up: true, sold: false, price: 63 },
        { id: 'inferno', up: false, sold: false, price: 86 }
      ],
      relics: [
        { id: 'mothlantern', sold: false, price: 101 },
        { id: 'shrinebell', sold: false, price: 101 }
      ],
      healPrice: 32, removePrice: 45,
      potion: { id: 'swift', sold: false, price: 36 },
      fusionPrice: 56, mothPrice: 83
    };
    st.screen = 'shop';
  }
}

// ---------------------------------------------------------------- main loop
function draw() {
  buttons = [];
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (st.shake > 0.2) ctx.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
  if (st.screen === 'title') drawTitle();
  else if (st.screen === 'mutator') drawMutator();
  else if (st.screen === 'shrine') drawShrine();
  else if (st.screen === 'map') drawMap();
  else if (st.screen === 'combat') drawCombat();
  else if (st.screen === 'reward') drawReward();
  else if (st.screen === 'rest') drawRest();
  else if (st.screen === 'shop') drawShop();
  else if (st.screen === 'event') drawEvent();
  else if (st.screen === 'treasure') drawTreasure();
  else if (st.screen === 'victory') drawEnd(true);
  else if (st.screen === 'defeat') drawEnd(false);
  drawEffects(ctx, st.effects);
  drawParticles(ctx, st.particles);
  drawFloaters(ctx, st.floaters);
  ctx.restore();
  if (st.messageT > 0 && st.message) {
    ctx.font = "700 18px Georgia, serif";
    const w = Math.min(1060, ctx.measureText(st.message).width + 52);
    panel(ctx, 640 - w / 2, 640, w, 44, 'rgba(24,14,26,0.94)', COLORS.gold);
    text(ctx, st.message, 640, 663, 18, '#ffe9bd', 'center', '700');
  }
}

function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0.016);
  lastTs = ts;
  if (!SHOT) {
    time += dt;
    if (st.messageT > 0) st.messageT -= dt;
    if (st.combat?.bannerT > 0) st.combat.bannerT -= dt;
    st.keeperFlash = Math.max(0, st.keeperFlash - dt);
    for (const e of st.combat?.enemies || []) {
      e.flash = Math.max(0, e.flash - dt);
      e.shake *= Math.pow(0.001, dt);
      if (Math.abs(e.shake) < 0.1) e.shake = 0;
    }
    for (const f of st.floaters) f.age += dt;
    st.floaters = st.floaters.filter(f => f.age < f.life);
    for (const p of st.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; }
    st.particles = st.particles.filter(p => p.age < p.life);
    for (const fx of st.effects) fx.age += dt;
    st.effects = st.effects.filter(fx => fx.age < fx.life);
    st.shake *= Math.pow(0.001, dt);
    if (st.shake < 0.2) st.shake = 0;
  }
  draw();
  requestAnimationFrame(frame);
}

// ---------------------------------------------------------------- input
function toGameCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  return { x: (ev.clientX - rect.left) * (W / rect.width), y: (ev.clientY - rect.top) * (H / rect.height) };
}
canvas.addEventListener('pointermove', (ev) => { mouse = toGameCoords(ev); });
canvas.addEventListener('pointerdown', (ev) => {
  unlockAudio();
  mouse = toGameCoords(ev);
  for (let i = buttons.length - 1; i >= 0; i--) {
    const b = buttons[i];
    if (b.disabled) continue;
    if (mouse.x >= b.x && mouse.x <= b.x + b.w && mouse.y >= b.y && mouse.y <= b.y + b.h) {
      b.action();
      return;
    }
  }
  if (st.screen === 'combat' && st.combat) st.combat.selected = -1;
});
window.addEventListener('keydown', (ev) => {
  unlockAudio();
  const key = ev.key.toLowerCase();
  if (key === 'm') { st.muted = toggleMute(); toast(st.muted ? '🔇 Sound muted' : '🔊 Sound on'); return; }
  if (st.screen === 'title' && (key === 'enter' || key === ' ')) { st.screen = 'mutator'; return; }
  if (st.screen !== 'combat' || !st.combat) return;
  if (key >= '1' && key <= '9') {
    const i = Number(key) - 1;
    if (i < st.combat.hand.length) clickCard(i);
  } else if ('zxcv'.includes(key)) usePotion('zxcv'.indexOf(key));
  else if (key === 'f') useSurge();
  else if (key === 'e' || key === 'enter') endTurn();
  else if (key === 'escape') st.combat.selected = -1;
});

// ---------------------------------------------------------------- boot
const seedParam = Number(params.get('seed'));
if (SHOT) {
  time = 2.4; // frozen, deterministic frame for screenshots
  setupShot(SHOT, Number.isFinite(seedParam) && seedParam > 0 ? seedParam : 7);
} else {
  newRun(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : Math.floor(Math.random() * 900000) + 1000);
}
requestAnimationFrame(frame);
