// Branching tower map: 10 floors of choices, then the boss at the summit.
// Node types: battle, elite, rest, shop, treasure, event, shrine (v5: trade a
// Curse card for a permanent Blessing), boss.
export const NODE_INFO = {
  battle:   { icon: '⚔', label: 'Battle',   color: '#e5484d' },
  elite:    { icon: '💀', label: 'Elite',    color: '#ff5a2d' },
  rest:     { icon: '🔥', label: 'Rest',     color: '#43c6ac' },
  shop:     { icon: '🛒', label: 'Shop',     color: '#f2b64f' },
  treasure: { icon: '🎁', label: 'Treasure', color: '#ffd97a' },
  event:    { icon: '❓', label: 'Event',    color: '#9b7bff' },
  shrine:   { icon: '✦', label: 'Shrine',   color: '#c9a7ff' },
  boss:     { icon: '👑', label: 'BOSS',     color: '#ff2d55' }
};

export const FLOORS = 10;

export function generateMap(rng) {
  const floors = [];
  for (let f = 0; f < FLOORS; f++) {
    const count = f === 0 ? 3 : rng.int(2, 4);
    const nodes = [];
    for (let i = 0; i < count; i++) {
      let type = 'battle';
      if (f === 0) type = 'battle';
      else if (f === 4) type = rng.pick(['treasure', 'rest', 'shop', 'shrine']);
      else if (f === 8) type = rng.pick(['rest', 'shop', 'elite']);
      else if (f === 9) type = rng.pick(['rest', 'elite', 'battle']);
      else {
        const r = rng.next();
        type = r < 0.40 ? 'battle' : r < 0.52 ? 'elite' : r < 0.62 ? 'event'
             : r < 0.73 ? 'rest' : r < 0.84 ? 'shop' : r < 0.93 ? 'shrine' : 'treasure';
      }
      // Guarantee at least one rest and one shop somewhere in the middle floors.
      nodes.push({ id: `${f}-${i}`, floor: f, lane: i, type, next: [], done: false });
    }
    floors.push(nodes);
  }
  // Guarantee coverage so no run is starved of healing or a shop.
  floors[5][0].type = 'rest';
  floors[6][floors[6].length - 1].type = 'shop';
  floors[3][0].type = 'treasure';
  // v5: every tower offers at least one Shrine (Blessing-for-a-Curse trade).
  floors[7][0].type = 'shrine';

  const boss = { id: 'boss', floor: FLOORS, lane: 0, type: 'boss', next: [], done: false };
  // Edges: each node links to the 1-2 nearest lanes on the next floor; then repair
  // so every next-floor node is reachable from at least one node below.
  for (let f = 0; f < FLOORS; f++) {
    const cur = floors[f];
    const nxt = f === FLOORS - 1 ? [boss] : floors[f + 1];
    for (const node of cur) {
      const sorted = nxt.slice().sort((a, b) =>
        Math.abs(a.lane / Math.max(1, nxt.length - 1) - node.lane / Math.max(1, cur.length - 1)) -
        Math.abs(b.lane / Math.max(1, nxt.length - 1) - node.lane / Math.max(1, cur.length - 1)));
      node.next = [sorted[0].id];
      if (sorted[1] && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    for (const target of nxt) {
      if (!cur.some(n => n.next.includes(target.id))) {
        const donor = cur[Math.floor(rng.next() * cur.length)];
        donor.next.push(target.id);
      }
    }
  }
  const all = [...floors.flat(), boss];
  return { floors, boss, byId: Object.fromEntries(all.map(n => [n.id, n])) };
}

// Pixel position of a node on the 1280x720 map screen (boss at top, floor 0 at bottom).
// Compact board (x 334..946) so the legend panel on the right never covers a node,
// fixed 190px lane spacing so labels never collide horizontally, and 48px rows with
// the type label drawn INSIDE each node (see drawMap) so rows never overlap either.
export function nodePos(map, node) {
  if (node.type === 'boss') return { x: 640, y: 132 };
  const row = map.floors[node.floor];
  const x = 640 + (node.lane - (row.length - 1) / 2) * 190;
  const y = 618 - node.floor * 48;
  return { x, y };
}
