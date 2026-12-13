// Procedural WebAudio SFX — no assets. Starts on first user input (browser policy).
let ctx = null;
let muted = false;

export function unlockAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator(); const gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}
function noise(dur, vol = 0.14, delay = 0, freq = 900) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq;
  const gain = ctx.createGain(); gain.gain.value = vol;
  src.connect(filter).connect(gain).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  card: () => { noise(0.12, 0.10, 0, 1800); tone(520, 0.10, 'triangle', 0.08, 760); },
  hit: () => { noise(0.16, 0.20, 0, 500); tone(150, 0.18, 'sawtooth', 0.14, 60); },
  bigHit: () => { noise(0.3, 0.26, 0, 320); tone(90, 0.34, 'sawtooth', 0.2, 40); },
  block: () => { tone(340, 0.14, 'square', 0.07, 240); noise(0.08, 0.06, 0, 2400); },
  burn: () => noise(0.35, 0.12, 0, 700),
  heal: () => { tone(523, 0.18, 'sine', 0.12); tone(784, 0.24, 'sine', 0.12, null, 0.1); },
  coin: () => { tone(988, 0.09, 'square', 0.07); tone(1319, 0.16, 'square', 0.07, null, 0.07); },
  select: () => tone(660, 0.07, 'triangle', 0.08),
  endTurn: () => tone(392, 0.14, 'triangle', 0.1, 294),
  hurt: () => { tone(220, 0.2, 'sawtooth', 0.14, 110); noise(0.14, 0.14, 0, 600); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.13, null, i * 0.16)),
  relic: () => { tone(784, 0.2, 'sine', 0.12); tone(1175, 0.32, 'sine', 0.12, null, 0.11); },
  // v3
  combo: (n = 3) => { tone(660 + n * 90, 0.16, 'triangle', 0.16, 990 + n * 120); noise(0.18, 0.12, 0, 2600); },
  poison: () => { tone(300, 0.3, 'sine', 0.1, 140); noise(0.25, 0.07, 0, 500); },
  stun: () => { tone(1400, 0.22, 'square', 0.07, 500); tone(2100, 0.3, 'sine', 0.08, 900, 0.05); },
  slash: () => noise(0.14, 0.16, 0, 3200),
  // v4: potion glug, Dawn Nova surge, fusion forge clang.
  potion: () => { tone(420, 0.16, 'sine', 0.12, 840); tone(840, 0.2, 'sine', 0.1, 1260, 0.09); noise(0.2, 0.06, 0, 1200); },
  surge: () => { [392, 587, 880, 1175, 1568].forEach((f, i) => tone(f, 0.42, 'triangle', 0.16, null, i * 0.07)); noise(0.5, 0.2, 0.1, 420); },
  fusion: () => { tone(196, 0.4, 'square', 0.1, 98); tone(1568, 0.5, 'sine', 0.12, null, 0.08); noise(0.3, 0.14, 0, 2600); },
  // v5: Ember Moth flutter-strike, shrine blessing chime, curse toll.
  moth: () => { tone(880, 0.14, 'triangle', 0.12, 1320); noise(0.16, 0.08, 0, 3000); },
  shrine: () => { [659, 880, 1175].forEach((f, i) => tone(f, 0.4, 'sine', 0.13, null, i * 0.1)); },
  curse: () => { tone(196, 0.5, 'sine', 0.16, 147); tone(98, 0.6, 'triangle', 0.12, null, 0.08); }
};
