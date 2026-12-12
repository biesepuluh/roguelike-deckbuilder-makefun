// Emberfall Deck — shared constants, seeded RNG and small helpers.
export const W = 1280;
export const H = 720;

export const COLORS = {
  ink: '#171019', parchment: '#f3dfba', gold: '#f2b64f', ember: '#ff7a33',
  flame: '#ffc857', blood: '#e5484d', teal: '#43c6ac', violet: '#9b7bff',
  steel: '#9fb4c7', dim: '#b8a88f'
};

// Mulberry32: tiny deterministic PRNG so a seed fully describes a run.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  const next = () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    range: (lo, hi) => lo + next() * (hi - lo),
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle(arr) {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a2[i], a2[j]] = [a2[j], a2[i]];
      }
      return a2;
    },
    // Weighted sample without replacement (for reward / shop offers).
    sample(arr, n, weight = () => 1) {
      const pool = arr.slice(); const out = [];
      while (out.length < n && pool.length) {
        let total = 0; for (const x of pool) total += weight(x);
        let r = next() * total; let idx = 0;
        while (idx < pool.length - 1 && (r -= weight(pool[idx])) > 0) idx++;
        out.push(pool.splice(idx, 1)[0]);
      }
      return out;
    }
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// Wrap text to a pixel width using the canvas context's current font.
export function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(' ');
  const lines = []; let line = '';
  for (const word of words) {
    const trial = line ? line + ' ' + word : word;
    if (ctx.measureText(trial).width > maxWidth && line) { lines.push(line); line = word; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}
