// All canvas drawing: clocktower backdrop, keeper, enemies, cards, HUD.
import { W, H, COLORS, clamp, wrapText } from './config.js';
import { CARDS, RELICS, cardStats, cardText } from './cards.js';
import { INTENT_LABEL } from './enemies.js';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
export function text(ctx, str, x, y, size = 16, color = COLORS.parchment, align = 'left', weight = '600') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillText(str, x + 1, y + 2);
  ctx.fillStyle = color; ctx.fillText(str, x, y);
}
export function panel(ctx, x, y, w, h, fill = 'rgba(24,14,26,0.88)', stroke = 'rgba(242,182,79,0.55)') {
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
}
export function drawButton(ctx, b, hover) {
  const { x, y, w, h, label, sub, disabled, accent } = b;
  rr(ctx, x, y, w, h, 12);
  const g = ctx.createLinearGradient(x, y, x, y + h);
  if (disabled) { g.addColorStop(0, '#3a3340'); g.addColorStop(1, '#26202e'); }
  else if (accent) { g.addColorStop(0, hover ? '#ffb35c' : '#f08a2d'); g.addColorStop(1, '#b5521a'); }
  else { g.addColorStop(0, hover ? '#4d3a5f' : '#3a2b4d'); g.addColorStop(1, '#241a33'); }
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = disabled ? '#554a63' : COLORS.gold; ctx.lineWidth = hover && !disabled ? 3 : 2; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 - (sub ? 11 : 0), b.size || 19, disabled ? '#8d819c' : '#fff3d6', 'center', '700');
  if (sub) text(ctx, sub, x + w / 2, y + h / 2 + 15, 13, disabled ? '#776c86' : COLORS.dim, 'center', '500');
}
export function bar(ctx, x, y, w, h, frac, color, label) {
  rr(ctx, x, y, w, h, h / 2); ctx.fillStyle = 'rgba(0,0,0,0.72)'; ctx.fill();
  const fw = Math.max(0, (w - 4) * clamp(frac, 0, 1));
  if (fw > 2) {
    const g = ctx.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, '#ffb35c'); g.addColorStop(0.45, color); g.addColorStop(1, color);
    rr(ctx, x + 2, y + 2, fw, h - 4, (h - 4) / 2); ctx.fillStyle = g; ctx.fill();
    // Gloss line so the fill level reads even at screenshot scale.
    rr(ctx, x + 4, y + 3, Math.max(0, fw - 4), Math.max(2, (h - 4) / 3), 3);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fill();
  }
  ctx.strokeStyle = 'rgba(243,223,186,0.7)'; ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, h, h / 2); ctx.stroke();
  if (label) text(ctx, label, x + w / 2, y + h / 2 + 1, Math.max(12, h - 5), '#fff', 'center', '700');
}

// ---------------------------------------------------------------- backdrop
function gear(ctx, x, y, r, teeth, rot, fill, stroke) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2, step = (Math.PI * 2) / teeth;
    const pts = [[a, r * 0.82], [a + step * 0.28, r * 0.82], [a + step * 0.38, r], [a + step * 0.62, r], [a + step * 0.72, r * 0.82]];
    for (const [ang, rad] of pts) {
      const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
      if (i === 0 && ang === a) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
  }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill(); ctx.stroke();
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.11, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = stroke; ctx.fill();
  ctx.restore();
}

export function drawBackground(ctx, t, mood = 'combat') {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  if (mood === 'boss') { sky.addColorStop(0, '#1c0a18'); sky.addColorStop(0.55, '#3a1220'); sky.addColorStop(1, '#571f14'); }
  else if (mood === 'map') { sky.addColorStop(0, '#141126'); sky.addColorStop(0.6, '#241a3d'); sky.addColorStop(1, '#3d2436'); }
  else { sky.addColorStop(0, '#17122e'); sky.addColorStop(0.55, '#2e1c3d'); sky.addColorStop(1, '#4d2a24'); }
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

  // Rose window — the great clock face of the tower. On the map it shrinks and
  // dims so the node grid (drawn over a board panel) stays the loudest thing.
  const cx = 640, cy = mood === 'map' ? 380 : 215, R = mood === 'map' ? 205 : 185;
  const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, R * 1.7);
  glow.addColorStop(0, mood === 'boss' ? 'rgba(255,90,45,0.5)' : 'rgba(255,190,90,0.42)');
  glow.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = glow; ctx.fillRect(cx - R * 1.7, cy - R * 1.7, R * 3.4, R * 3.4);
  ctx.save(); ctx.translate(cx, cy);
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2);
  ctx.fillStyle = mood === 'boss' ? '#4d1a1a' : '#3d2b4d'; ctx.fill();
  ctx.strokeStyle = COLORS.gold; ctx.lineWidth = 6; ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + t * 0.01;
    ctx.save(); ctx.rotate(a);
    ctx.beginPath(); ctx.moveTo(0, 0);
    ctx.arc(0, 0, R * 0.92, -0.16, 0.16); ctx.closePath();
    ctx.fillStyle = i % 2 ? 'rgba(255,150,60,0.30)' : 'rgba(120,90,220,0.32)'; ctx.fill();
    ctx.restore();
    const hx = Math.cos(a - Math.PI / 2) * R * 0.8, hy = Math.sin(a - Math.PI / 2) * R * 0.8;
    text(ctx, ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][i], hx, hy, 17, '#ffe9bd', 'center', '700');
  }
  // Clock hands creeping toward midnight.
  ctx.strokeStyle = '#ffe9bd'; ctx.lineCap = 'round';
  ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(-Math.PI / 2 + 0.5 + t * 0.004) * R * 0.52, Math.sin(-Math.PI / 2 + 0.5 + t * 0.004) * R * 0.52); ctx.stroke();
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.lineTo(Math.cos(-Math.PI / 2 - 0.35 + t * 0.02) * R * 0.78, Math.sin(-Math.PI / 2 - 0.35 + t * 0.02) * R * 0.78); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fillStyle = COLORS.gold; ctx.fill();
  ctx.restore();

  // Turning gears in the walls.
  gear(ctx, 108, 150, 105, 12, t * 0.06, 'rgba(90,64,40,0.85)', 'rgba(242,182,79,0.65)');
  gear(ctx, 238, 268, 62, 10, -t * 0.1, 'rgba(70,52,80,0.85)', 'rgba(180,150,220,0.55)');
  gear(ctx, 1175, 138, 118, 12, -t * 0.05, 'rgba(90,64,40,0.85)', 'rgba(242,182,79,0.65)');
  gear(ctx, 1042, 272, 58, 10, t * 0.11, 'rgba(70,52,80,0.85)', 'rgba(180,150,220,0.55)');
  gear(ctx, 70, 470, 70, 11, -t * 0.07, 'rgba(60,42,36,0.8)', 'rgba(220,150,90,0.5)');
  gear(ctx, 1215, 480, 76, 11, t * 0.07, 'rgba(60,42,36,0.8)', 'rgba(220,150,90,0.5)');

  // Pillars and arches.
  ctx.fillStyle = 'rgba(20,13,28,0.9)';
  for (const px of [0, 1188]) ctx.fillRect(px, 0, 92, H);
  ctx.fillStyle = 'rgba(242,182,79,0.16)';
  for (const px of [88, 1188]) ctx.fillRect(px, 0, 4, H);
  ctx.strokeStyle = 'rgba(20,13,28,0.95)'; ctx.lineWidth = 34;
  ctx.beginPath(); ctx.arc(640, 470, 560, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();

  // Stone floor with a warm pool of lantern light.
  const floor = ctx.createLinearGradient(0, 500, 0, H);
  floor.addColorStop(0, '#2b1e2e'); floor.addColorStop(1, '#171019');
  ctx.fillStyle = floor; ctx.fillRect(0, 512, W, H - 512);
  ctx.strokeStyle = 'rgba(243,223,186,0.13)'; ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 160 - 60, H); ctx.lineTo(640 + (i - 4) * 95, 512); ctx.stroke(); }
  for (const fy of [548, 596, 656]) { ctx.beginPath(); ctx.moveTo(0, fy); ctx.lineTo(W, fy); ctx.stroke(); }
  const pool = ctx.createRadialGradient(640, 560, 40, 640, 560, 620);
  pool.addColorStop(0, 'rgba(255,160,70,0.20)'); pool.addColorStop(1, 'rgba(255,160,70,0)');
  ctx.fillStyle = pool; ctx.fillRect(0, 470, W, 250);

  // Drifting embers (deterministic from time so screenshots are stable).
  for (let i = 0; i < 70; i++) {
    const seed = i * 137.5;
    const ex = ((seed * 7.3) % W + Math.sin(t * 0.7 + seed) * 26 + W) % W;
    const ey = H - (((seed * 3.1 + t * (14 + (i % 5) * 6)) % (H + 40)));
    const s = 1.4 + (i % 3);
    ctx.globalAlpha = 0.35 + 0.4 * Math.abs(Math.sin(t * 2 + seed));
    ctx.fillStyle = i % 4 ? '#ffb35c' : '#ff7a33';
    ctx.beginPath(); ctx.arc(ex, ey, s, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  const vig = ctx.createRadialGradient(640, 360, 380, 640, 360, 820);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vig; ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- characters
export function drawKeeper(ctx, x, y, t, hurtFlash = 0) {
  const bob = Math.sin(t * 2.2) * 4;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.beginPath(); ctx.ellipse(0, 118 - bob, 74, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fill();
  // Cloak
  const cloak = ctx.createLinearGradient(0, -110, 0, 120);
  cloak.addColorStop(0, hurtFlash > 0 ? '#8f3a4d' : '#33526e');
  cloak.addColorStop(1, '#16222f');
  ctx.beginPath();
  ctx.moveTo(0, -118);
  ctx.bezierCurveTo(52, -104, 62, -30, 74, 112);
  ctx.quadraticCurveTo(36, 96, 18, 114); ctx.quadraticCurveTo(0, 98, -20, 114);
  ctx.quadraticCurveTo(-40, 96, -74, 112);
  ctx.bezierCurveTo(-62, -30, -52, -104, 0, -118);
  ctx.fillStyle = cloak; ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,110,0.5)'; ctx.lineWidth = 2.5; ctx.stroke();
  // Hood + shadowed face + glowing eyes
  ctx.beginPath(); ctx.arc(0, -88, 38, 0, Math.PI * 2);
  ctx.fillStyle = '#22384c'; ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(4, -84, 25, 29, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0d0a14'; ctx.fill();
  for (const ex of [-6, 14]) {
    ctx.beginPath(); ctx.arc(ex, -88, 3.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd97a'; ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;
  }
  // Scarf
  ctx.beginPath(); ctx.moveTo(-30, -58); ctx.quadraticCurveTo(0, -44, 34, -58);
  ctx.quadraticCurveTo(20, -38, -22, -40); ctx.closePath();
  ctx.fillStyle = '#c94f30'; ctx.fill();
  // Arm + lantern (the last light of the tower)
  const sway = Math.sin(t * 2.2 + 0.6) * 0.08;
  ctx.strokeStyle = '#22384c'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(38, -36); ctx.quadraticCurveTo(78, -18, 92, 12); ctx.stroke();
  ctx.save(); ctx.translate(96, 16); ctx.rotate(sway);
  const lg = ctx.createRadialGradient(0, 34, 4, 0, 34, 120);
  lg.addColorStop(0, 'rgba(255,205,110,0.75)'); lg.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = lg; ctx.fillRect(-120, -86, 240, 240);
  ctx.strokeStyle = '#2b2118'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 12); ctx.stroke();
  rr(ctx, -19, 12, 38, 48, 7); ctx.fillStyle = 'rgba(255,190,90,0.92)'; ctx.fill();
  ctx.strokeStyle = '#57402a'; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-19, 28); ctx.lineTo(19, 28); ctx.moveTo(-19, 46); ctx.lineTo(19, 46);
  ctx.lineWidth = 2.5; ctx.stroke();
  const fl = 1 + Math.sin(t * 11) * 0.16;
  ctx.beginPath(); ctx.ellipse(0, 38, 7 * fl, 12 * fl, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3c4'; ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 16; ctx.fill(); ctx.shadowBlur = 0;
  ctx.restore();
  // Staff in the other hand
  ctx.strokeStyle = '#4d3826'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-52, -70); ctx.lineTo(-64, 112); ctx.stroke();
  ctx.beginPath(); ctx.arc(-51, -80, 11, 0, Math.PI * 2);
  ctx.fillStyle = '#ff9a3d'; ctx.shadowColor = '#ff7a33'; ctx.shadowBlur = 18; ctx.fill(); ctx.shadowBlur = 0;
  ctx.restore();
}

// v5 EMBER MOTH familiar: a glowing moth hovering at the keeper's shoulder.
// Bigger wings + a brighter crown flame at each level so Lv1→3 reads visually.
export function drawFamiliar(ctx, x, y, t, level = 1) {
  const bob = Math.sin(t * 3.1) * 6;
  const flap = Math.sin(t * 11) * 0.38;
  const sc = 0.82 + level * 0.14;
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(sc, sc);
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 86);
  glow.addColorStop(0, 'rgba(255,190,90,0.55)'); glow.addColorStop(1, 'rgba(255,140,50,0)');
  ctx.fillStyle = glow; ctx.fillRect(-86, -86, 172, 172);
  for (const dir of [-1, 1]) {
    ctx.save(); ctx.scale(dir, 1); ctx.rotate(-flap * 0.45);
    ctx.beginPath(); ctx.ellipse(44, -26, 50, 27, -0.55, 0, Math.PI * 2);
    const wg = ctx.createRadialGradient(30, -30, 6, 44, -26, 58);
    wg.addColorStop(0, '#ffe9bd'); wg.addColorStop(0.5, '#f08a2d'); wg.addColorStop(1, '#8a3a5f');
    ctx.fillStyle = wg; ctx.fill();
    ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(38, 12, 36, 20, 0.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(122,58,95,0.92)'; ctx.fill(); ctx.stroke();
    for (const [sx, sy, sr] of [[58, -40, 9], [34, -20, 6], [42, 14, 5.5]]) {
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = '#fff3c4'; ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0;
    }
    ctx.restore();
  }
  ctx.beginPath(); ctx.ellipse(0, 4, 17, 40, 0, 0, Math.PI * 2);
  const bg = ctx.createLinearGradient(0, -38, 0, 44);
  bg.addColorStop(0, '#8a5a3a'); bg.addColorStop(1, '#3a2430');
  ctx.fillStyle = bg; ctx.fill(); ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const dir of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(dir * 6, -34);
    ctx.quadraticCurveTo(dir * 30, -64, dir * 42, -54); ctx.stroke();
    ctx.beginPath(); ctx.arc(dir * 42, -54, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd97a'; ctx.fill();
  }
  for (const ex of [-7, 7]) {
    ctx.beginPath(); ctx.arc(ex, -24, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4'; ctx.shadowColor = '#ffb35c'; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;
  }
  // Crown flame grows with level.
  const fl = (0.8 + level * 0.28) * (1 + Math.sin(t * 12) * 0.15);
  ctx.beginPath(); ctx.ellipse(0, -48, 6 * fl, 12 * fl, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#fff3c4'; ctx.shadowColor = '#ff7a33'; ctx.shadowBlur = 18; ctx.fill(); ctx.shadowBlur = 0;
  ctx.restore();
}

function eye(ctx, x, y, r, color) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0;
  ctx.beginPath(); ctx.arc(x, y, r * 0.42, 0, Math.PI * 2); ctx.fillStyle = '#14090a'; ctx.fill();
}

export function drawEnemy(ctx, e, x, y, t) {
  const s = e.def.scale;
  const bob = Math.sin(t * 1.9 + e.phaseSeed) * 5;
  const flash = e.flash > 0;
  ctx.save(); ctx.translate(x + (e.shake || 0), y + bob); ctx.scale(s, s);
  ctx.beginPath(); ctx.ellipse(0, 112 - bob / s, 82, 16, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
  const body = flash ? '#ffffff' : e.def.body;
  const accent = e.def.accent;
  ctx.lineJoin = 'round';

  if (e.def.shape === 'gear' || e.def.shape === 'golem' || e.def.shape === 'boss') {
    // Arms first, behind the gear body.
    ctx.strokeStyle = body; ctx.lineWidth = 24; ctx.lineCap = 'round';
    const swing = Math.sin(t * 1.6 + e.phaseSeed) * 10;
    ctx.beginPath(); ctx.moveTo(-66, -6); ctx.quadraticCurveTo(-112, 22 + swing, -102, 66 + swing); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(66, -6); ctx.quadraticCurveTo(112, 22 - swing, 102, 66 - swing); ctx.stroke();
    for (const hx of [-102, 102]) {
      ctx.beginPath(); ctx.arc(hx, 70 + (hx < 0 ? swing : -swing), 19, 0, Math.PI * 2);
      ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
    }
    gear(ctx, 0, -12, e.def.shape === 'boss' ? 104 : 88, 12, t * 0.14 + e.phaseSeed, body, accent);
    // Clock face / furnace chest
    ctx.beginPath(); ctx.arc(0, -12, 52, 0, Math.PI * 2);
    const chest = ctx.createRadialGradient(0, -12, 6, 0, -12, 54);
    chest.addColorStop(0, e.phase2 ? '#ff8a4d' : '#ffd97a'); chest.addColorStop(0.6, '#8a4d24'); chest.addColorStop(1, '#33241a');
    ctx.fillStyle = flash ? '#fff' : chest; ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 42, -12 + Math.sin(a) * 42);
      ctx.lineTo(Math.cos(a) * 50, -12 + Math.sin(a) * 50);
      ctx.strokeStyle = '#2b1a10'; ctx.lineWidth = 4; ctx.stroke();
    }
    ctx.strokeStyle = '#1c0f08'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(20, -38); ctx.stroke();
    ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(-30, -2); ctx.stroke();
    eye(ctx, 0, -12, 10, e.phase2 ? '#ff2d2d' : '#ffdf8a');
    if (e.def.shape !== 'gear') {
      // Crown of broken minute-hands / horns
      ctx.fillStyle = body; ctx.strokeStyle = accent; ctx.lineWidth = 3;
      for (const [hx, tilt] of [[-58, -0.5], [-20, -0.16], [20, 0.16], [58, 0.5]]) {
        ctx.save(); ctx.translate(hx, -96); ctx.rotate(tilt);
        ctx.beginPath(); ctx.moveTo(-11, 14); ctx.lineTo(0, -44); ctx.lineTo(11, 14); ctx.closePath();
        ctx.fill(); ctx.stroke(); ctx.restore();
      }
    }
    if (e.phase2) {
      ctx.strokeStyle = '#ff4d2d'; ctx.lineWidth = 3.5;
      ctx.shadowColor = '#ff2d2d'; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(-44, -70); ctx.lineTo(-22, -34); ctx.lineTo(-40, -2); ctx.lineTo(-16, 34); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(50, -58); ctx.lineTo(30, -22); ctx.lineTo(48, 16); ctx.stroke();
      ctx.shadowBlur = 0;
    }
  } else if (e.def.shape === 'moth') {
    const flap = Math.sin(t * 7 + e.phaseSeed) * 0.35;
    for (const dir of [-1, 1]) {
      ctx.save(); ctx.scale(dir, 1); ctx.rotate(-flap * 0.4);
      ctx.beginPath(); ctx.ellipse(66, -52, 72, 40, -0.55, 0, Math.PI * 2);
      ctx.fillStyle = flash ? '#fff' : 'rgba(122,84,150,0.92)'; ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(56, 6, 52, 30, 0.5, 0, Math.PI * 2);
      ctx.fillStyle = flash ? '#fff' : 'rgba(90,60,120,0.92)'; ctx.fill(); ctx.stroke();
      for (const [sx, sy, sr] of [[84, -72, 13], [48, -40, 9], [62, 12, 8]]) {
        ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fillStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0;
      }
      ctx.restore();
    }
    ctx.beginPath(); ctx.ellipse(0, 6, 30, 66, 0, 0, Math.PI * 2);
    ctx.fillStyle = body; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * 10, -56);
      ctx.quadraticCurveTo(dir * 42, -98, dir * 58, -86); ctx.stroke();
      ctx.beginPath(); ctx.arc(dir * 58, -86, 6, 0, Math.PI * 2); ctx.fillStyle = accent; ctx.fill();
    }
    eye(ctx, -13, -38, 9, '#ffd97a'); eye(ctx, 13, -38, 9, '#ffd97a');
  } else if (e.def.shape === 'wisp') {
    const wob = Math.sin(t * 3.4 + e.phaseSeed) * 6;
    ctx.beginPath();
    ctx.moveTo(0, -102);
    ctx.bezierCurveTo(52, -52, 58, 6, 34, 52);
    ctx.quadraticCurveTo(20, 30, 8, 66); ctx.quadraticCurveTo(-4, 36, -16, 70);
    ctx.quadraticCurveTo(-28, 34, -38, 54);
    ctx.bezierCurveTo(-58, 2, -48, -56, 0, -102);
    const g = ctx.createRadialGradient(0, -30, 8, 0, 0, 105);
    g.addColorStop(0, flash ? '#fff' : '#c9f4ff'); g.addColorStop(0.45, flash ? '#fff' : '#5fb8d9'); g.addColorStop(1, 'rgba(40,90,140,0.25)');
    ctx.fillStyle = g; ctx.shadowColor = '#6fd3ff'; ctx.shadowBlur = 34; ctx.fill(); ctx.shadowBlur = 0;
    eye(ctx, -16 + wob * 0.3, -34, 8, '#eaffff'); eye(ctx, 16 + wob * 0.3, -34, 8, '#eaffff');
    ctx.beginPath(); ctx.ellipse(wob * 0.3, -6, 9, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#12303f'; ctx.fill();
  } else if (e.def.shape === 'knight') {
    // Shield + sword
    ctx.beginPath(); ctx.moveTo(52, -34); ctx.lineTo(104, -22); ctx.lineTo(100, 52);
    ctx.quadraticCurveTo(78, 84, 54, 62); ctx.closePath();
    ctx.fillStyle = flash ? '#fff' : '#4d3a33'; ctx.fill();
    ctx.strokeStyle = accent; ctx.lineWidth = 4; ctx.stroke();
    text(ctx, '✦', 78, 12, 34, accent, 'center', '700');
    ctx.save(); ctx.translate(-78, 6); ctx.rotate(0.5 + Math.sin(t * 1.8 + e.phaseSeed) * 0.07);
    ctx.fillStyle = '#c7d3de'; ctx.fillRect(-5, -108, 10, 104);
    ctx.beginPath(); ctx.moveTo(-5, -108); ctx.lineTo(0, -128); ctx.lineTo(5, -108); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#57402a'; ctx.fillRect(-20, -6, 40, 8); ctx.fillRect(-4, 2, 8, 24);
    ctx.restore();
    // Armor body + helmet
    ctx.beginPath(); ctx.moveTo(-46, 108); ctx.lineTo(-38, -30); ctx.quadraticCurveTo(0, -48, 38, -30);
    ctx.lineTo(46, 108); ctx.closePath();
    const armor = ctx.createLinearGradient(-46, 0, 46, 0);
    armor.addColorStop(0, flash ? '#fff' : '#3f3230'); armor.addColorStop(0.5, flash ? '#fff' : '#6a5248'); armor.addColorStop(1, flash ? '#fff' : '#332826');
    ctx.fillStyle = armor; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -62, 40, Math.PI, 0); ctx.lineTo(40, -18); ctx.lineTo(-40, -18); ctx.closePath();
    ctx.fillStyle = flash ? '#fff' : '#57453f'; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14090a'; ctx.fillRect(-30, -52, 60, 11);
    eye(ctx, -14, -46, 5, '#ff5a4d'); eye(ctx, 14, -46, 5, '#ff5a4d');
    ctx.beginPath(); ctx.moveTo(0, -102); ctx.quadraticCurveTo(46, -118, 58, -82);
    ctx.quadraticCurveTo(28, -92, 4, -86); ctx.closePath();
    ctx.fillStyle = accent; ctx.fill();
  } else if (e.def.shape === 'bell') {
    const swing = Math.sin(t * 1.7 + e.phaseSeed) * 0.06;
    ctx.save(); ctx.rotate(swing);
    ctx.strokeStyle = '#3a2c1c'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, -128); ctx.lineTo(0, -92); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-34, -92); ctx.quadraticCurveTo(-58, -30, -76, 52);
    ctx.lineTo(76, 52); ctx.quadraticCurveTo(58, -30, 34, -92);
    ctx.quadraticCurveTo(0, -108, -34, -92); ctx.closePath();
    const brass = ctx.createLinearGradient(-76, 0, 76, 0);
    brass.addColorStop(0, flash ? '#fff' : '#6a5224'); brass.addColorStop(0.45, flash ? '#fff' : '#c99a3f'); brass.addColorStop(1, flash ? '#fff' : '#57421e');
    ctx.fillStyle = brass; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 3.5; ctx.stroke();
    ctx.fillStyle = 'rgba(43,28,12,0.85)'; ctx.fillRect(-76, 34, 152, 18);
    text(ctx, 'XII', 0, -52, 24, '#3a2a10', 'center', '700');
    eye(ctx, -22, -14, 8, '#ffe9a8'); eye(ctx, 22, -14, 8, '#ffe9a8');
    ctx.beginPath(); ctx.arc(0, 74, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#3a2c1c'; ctx.fill(); ctx.strokeStyle = accent; ctx.stroke();
    ctx.restore();
  } else if (e.def.shape === 'spider' || e.def.shape === 'widow') {
    ctx.strokeStyle = body; ctx.lineWidth = 11; ctx.lineCap = 'round';
    for (const dir of [-1, 1]) for (let i = 0; i < 4; i++) {
      const lift = Math.sin(t * 3 + i * 1.4 + e.phaseSeed) * 7;
      ctx.beginPath(); ctx.moveTo(dir * 34, -6 + i * 16);
      ctx.quadraticCurveTo(dir * 96, -58 + i * 26 + lift, dir * 118, 58 + i * 12 + lift);
      ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(0, 8, 58, 72, 0, 0, Math.PI * 2);
    const ab = ctx.createRadialGradient(-16, -26, 10, 0, 8, 82);
    ab.addColorStop(0, flash ? '#fff' : '#5f5484'); ab.addColorStop(1, flash ? '#fff' : body);
    ctx.fillStyle = ab; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
    // Hourglass marking
    ctx.fillStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.moveTo(-15, 6); ctx.lineTo(15, 6); ctx.lineTo(0, 30); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-15, 56); ctx.lineTo(15, 56); ctx.lineTo(0, 32); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc(0, -62, 34, 0, Math.PI * 2);
    ctx.fillStyle = body; ctx.fill(); ctx.stroke();
    eye(ctx, -14, -68, 7, '#ff8ac2'); eye(ctx, 14, -68, 7, '#ff8ac2');
    eye(ctx, -26, -52, 4.5, '#ff8ac2'); eye(ctx, 26, -52, 4.5, '#ff8ac2');
    ctx.strokeStyle = '#e8dff5'; ctx.lineWidth = 5;
    for (const dir of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(dir * 12, -34); ctx.quadraticCurveTo(dir * 18, -16, dir * 10, -8); ctx.stroke();
    }
    if (e.def.shape === 'widow') {
      ctx.strokeStyle = 'rgba(220,200,255,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(0, -190); ctx.stroke();
    }
  } else { // acolyte
    ctx.beginPath(); ctx.moveTo(0, -104);
    ctx.bezierCurveTo(48, -88, 56, -10, 68, 108);
    ctx.quadraticCurveTo(0, 88, -68, 108);
    ctx.bezierCurveTo(-56, -10, -48, -88, 0, -104); ctx.closePath();
    const robe = ctx.createLinearGradient(0, -104, 0, 108);
    robe.addColorStop(0, flash ? '#fff' : '#7a3535'); robe.addColorStop(1, flash ? '#fff' : '#2e1618');
    ctx.fillStyle = robe; ctx.fill(); ctx.strokeStyle = accent; ctx.lineWidth = 3; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, -66, 27, 34, 0, 0, Math.PI * 2);
    ctx.fillStyle = flash ? '#fff' : '#e8dcc4'; ctx.fill(); ctx.stroke();
    eye(ctx, -11, -72, 5.5, '#ff5a2d'); eye(ctx, 11, -72, 5.5, '#ff5a2d');
    ctx.strokeStyle = '#57402a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-13, -44); ctx.quadraticCurveTo(0, -52, 13, -44); ctx.stroke();
    // Censer staff with swinging ember ball
    ctx.strokeStyle = '#4d3826'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(58, -86); ctx.lineTo(72, 108); ctx.stroke();
    const sw = Math.sin(t * 2.4 + e.phaseSeed) * 16;
    ctx.strokeStyle = '#8a7350'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(58, -86); ctx.lineTo(58 + sw, -40); ctx.stroke();
    ctx.beginPath(); ctx.arc(58 + sw, -32, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#ff8a3d'; ctx.shadowColor = '#ff7a33'; ctx.shadowBlur = 20; ctx.fill(); ctx.shadowBlur = 0;
    text(ctx, '✦', 0, 18, 36, accent, 'center', '700');
  }

  // Burning aura (flame size counter-scaled so the huge boss isn't a fireball)
  if (e.burn > 0) {
    const fs = 1 / Math.max(1, s * 0.8);
    for (let i = 0; i < 9; i++) {
      const fx = Math.sin(i * 2.4 + t * 6) * 52;
      const fy = 62 - ((t * 90 + i * 37) % 130);
      ctx.globalAlpha = 0.7;
      ctx.beginPath(); ctx.ellipse(fx, fy, 8 * fs, 15 * fs, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#ff7a33' : '#ffc857';
      ctx.shadowColor = '#ff7a33'; ctx.shadowBlur = 14; ctx.fill(); ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  }
  // v3 poison bubbles + stun stars orbiting the head.
  if ((e.poison || 0) > 0) {
    const ps = 1 / Math.max(1, s * 0.85);
    for (let i = 0; i < 8; i++) {
      const bx = Math.sin(i * 2.9 + t * 2) * 58;
      const by = 66 - ((t * 55 + i * 31) % 120);
      ctx.globalAlpha = 0.75;
      ctx.beginPath(); ctx.arc(bx, by, (4 + (i % 3) * 1.6) * ps, 0, Math.PI * 2);
      ctx.fillStyle = '#7be86a'; ctx.shadowColor = '#4dcc3a'; ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
  }
  if ((e.stun || 0) > 0) {
    for (let i = 0; i < 3; i++) {
      const a = t * 3.2 + i * 2.09;
      text(ctx, '✦', Math.cos(a) * 52, -104 + Math.sin(a) * 12, 26, '#d9ccff', 'center', '700');
    }
  }
  ctx.restore();
}

// Intent bubble + name + HP + status chips above/below an enemy.
export function drawEnemyPlate(ctx, e, x, y, targeted) {
  const s = e.def.scale;
  const intent = e.intent;
  const stunned = (e.stun || 0) > 0;
  const label = stunned ? '💫 STUNNED — skips move!'
    : INTENT_LABEL[intent.k](intent.amt + (intent.k === 'atk' || intent.k === 'big' ? e.strength : 0));
  const danger = intent.k === 'big' && !stunned;
  ctx.font = "700 19px Georgia, serif";
  const w = Math.max(132, ctx.measureText(label).width + 34);
  // Clamp the plate below the banner strip (banner occupies y 62..104): for the
  // boss/elites the unclamped plate would sit at y ~55, under the banner.
  const bx = clamp(x - w / 2, 104, W - 104 - w);
  const by = Math.max(108, y - Math.min(128 * s, 185) - 58);
  const plateY = y + Math.min(128 * s, 130); // capped so elites/boss plates stay above the hand
  // Intent colour = danger at a glance: heavy red, attack orange, block blue,
  // buff gold, debuff purple.
  const intentStyle = stunned ? ['rgba(40,30,80,0.96)', '#b8a7ff', '#ece5ff'] : {
    big:    ['rgba(96,14,20,0.96)', '#ff5a4d', '#ffd9d4'],
    atk:    ['rgba(84,38,12,0.95)', '#ff9a3d', '#ffe3c4'],
    block:  ['rgba(16,38,64,0.95)', '#7ab8e8', '#d6ecff'],
    buff:   ['rgba(74,54,10,0.95)', '#ffd97a', '#fff0c4'],
    debuff: ['rgba(52,30,84,0.95)', '#c9a7ff', '#ecdefc']
  }[intent.k] || ['rgba(24,14,26,0.92)', 'rgba(242,182,79,0.7)', '#ffe9bd'];
  panel(ctx, bx, by, w, 40, intentStyle[0], intentStyle[1]);
  text(ctx, label, bx + w / 2, by + 21, 19, intentStyle[2], 'center', '700');
  if (targeted) {
    ctx.strokeStyle = '#ffd97a'; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
    ctx.beginPath(); ctx.ellipse(x, y + 4, 104 * s, 128 * s, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
    panel(ctx, x - 52, by + 44, 104, 26, 'rgba(46,30,10,0.92)', '#ffd97a');
    text(ctx, '▼ TARGET', x, by + 58, 15, '#ffd97a', 'center', '800');
  }
  text(ctx, e.def.name, x, plateY + 6, e.def.boss ? 21 : 17, e.def.boss ? '#ffb35c' : COLORS.parchment, 'center', '700');
  const bw = e.def.boss ? 300 : 190;
  bar(ctx, x - bw / 2, plateY + 19, bw, 22, e.hp / e.maxHp,
      e.hp / e.maxHp < 0.3 ? '#e5484d' : '#d94f30', `♥ ${Math.max(0, e.hp)} / ${e.maxHp}`);
  const chips = [];
  // v4 boss Phase 2 is a named mechanic, not just a pattern swap: the plate
  // advertises it plus the Midnight Toll countdown (energy steal + Weak).
  if (e.phase2) chips.push(['☠ PHASE 2', '#ff5a4d']);
  if (e.phase2) chips.push([`⏳ Toll in ${Math.max(1, 2 - (e.toll || 0))}`, '#c9a7ff']);
  if (e.affix) chips.push([e.affix.label, '#ffc857']);
  if (e.block > 0) chips.push([`🛡 ${e.block}`, '#7ab8e8']);
  if (e.burn > 0) chips.push([`🔥 Burn ${e.burn}`, '#ff9a3d']);
  if ((e.poison || 0) > 0) chips.push([`☣ Poison ${e.poison}`, '#7be86a']);
  if ((e.stun || 0) > 0) chips.push([`💫 Stun ${e.stun}`, '#b8a7ff']);
  if (e.vuln > 0) chips.push([`💔 Vuln ${e.vuln}`, '#ff8ac2']);
  if (e.weak > 0) chips.push([`🌀 Weak ${e.weak}`, '#9b7bff']);
  if (e.strength > 0) chips.push([`💪 Str +${e.strength}`, '#ffd97a']);
  // Boss fits 5 chips per row (Phase 2 + Toll + statuses) so a fully-stacked
  // boss stays in ONE row and never hides the hand below.
  const perRow = e.def.boss ? 6 : 4;
  const chipW = e.def.boss ? 86 : 94, chipStep = e.def.boss ? 90 : 98;
  chips.slice(0, perRow * 2).forEach(([label2, color], i) => {
    const row = Math.floor(i / perRow), col = i % perRow;
    const inRow = Math.min(perRow, chips.length - row * perRow);
    const chipX = x - inRow * chipStep / 2 + col * chipStep;
    panel(ctx, chipX, plateY + 46 + row * 29, chipW, 25, 'rgba(16,10,20,0.9)', color);
    text(ctx, label2, chipX + chipW / 2, plateY + 59 + row * 29, e.def.boss ? 12 : 13, color, 'center', '700');
  });
}

// ---------------------------------------------------------------- cards
export function drawCard(ctx, inst, x, y, w, h, opts = {}) {
  const s = cardStats(inst);
  const { hover = false, selected = false, playable = true, dim = false, angle = 0 } = opts;
  ctx.save(); ctx.translate(x + w / 2, y + h / 2); ctx.rotate(angle); ctx.translate(-w / 2, -h / 2);
  // Rarity glow is always on (rare gold, uncommon blue) so the best cards in
  // hand pop in a screenshot; hover/selection glow stronger still.
  if (hover || selected) { ctx.shadowColor = selected ? '#ffd97a' : 'rgba(255,180,90,0.85)'; ctx.shadowBlur = 28; }
  else if (s.rarity === 'rare') { ctx.shadowColor = 'rgba(255,205,90,0.9)'; ctx.shadowBlur = 20; }
  else if (s.rarity === 'curse') { ctx.shadowColor = 'rgba(229,72,77,0.85)'; ctx.shadowBlur = 18; }
  else if (s.rarity === 'uncommon') { ctx.shadowColor = 'rgba(122,184,232,0.65)'; ctx.shadowBlur = 13; }
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, s.hue); g.addColorStop(0.42, '#2e2036'); g.addColorStop(1, '#1c1426');
  rr(ctx, 0, 0, w, h, 14); ctx.fillStyle = g; ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = selected ? '#ffd97a' : s.rarity === 'rare' ? '#ffd97a' : s.rarity === 'curse' ? '#e5484d' : s.rarity === 'uncommon' ? '#7ab8e8' : 'rgba(243,223,186,0.75)';
  ctx.lineWidth = selected ? 4 : 2.5; ctx.stroke();
  rr(ctx, 6, 6, w - 12, h - 12, 10);
  ctx.strokeStyle = 'rgba(255,233,189,0.28)'; ctx.lineWidth = 1.5; ctx.stroke();
  // Art window
  const artH = h * 0.34;
  const ag = ctx.createRadialGradient(w / 2, 34 + artH / 2, 8, w / 2, 34 + artH / 2, w * 0.62);
  ag.addColorStop(0, '#ffe9bd'); ag.addColorStop(0.35, s.hue); ag.addColorStop(1, '#241830');
  rr(ctx, 12, 34, w - 24, artH, 9); ctx.fillStyle = ag; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  // Little gear motifs in the art
  ctx.save(); ctx.beginPath(); rr(ctx, 12, 34, w - 24, artH, 9); ctx.clip();
  gear(ctx, w - 26, 48, 26, 9, 0.4, 'rgba(30,18,36,0.55)', 'rgba(255,233,189,0.5)');
  gear(ctx, 26, 34 + artH - 8, 20, 9, 1.1, 'rgba(30,18,36,0.55)', 'rgba(255,233,189,0.45)');
  ctx.restore();
  text(ctx, s.icon, w / 2, 36 + artH / 2, h * 0.21, '#fff', 'center', '400');
  // Name: the cost orb owns the top-left corner, so the name is centred in the
  // space RIGHT of the orb (x 40..w-6) and auto-shrinks to fit on one line —
  // no more first letters hiding behind the orb ("Stoke the Fire", "Ashen Guard").
  const fullName = s.name + (inst.up ? ' +' : '');
  let nameSize = Math.max(14, w * 0.105);
  ctx.font = `700 ${nameSize}px Georgia, serif`;
  while (ctx.measureText(fullName).width > w - 48 && nameSize > 11.5) {
    nameSize -= 0.5;
    ctx.font = `700 ${nameSize}px Georgia, serif`;
  }
  if (ctx.measureText(fullName).width <= w - 48) {
    text(ctx, fullName, w / 2 + 17, 17, nameSize, '#fff3d6', 'center', '700');
  } else { // very narrow card: two short lines, still clear of the orb
    const nameLines = wrapText(ctx, fullName, w - 48);
    nameLines.slice(0, 2).forEach((line, i) =>
      text(ctx, line, w / 2 + 17, 11 + i * 14, Math.max(12, nameSize), '#fff3d6', 'center', '700'));
  }
  // Type + rarity ribbon
  const typeY = 42 + artH;
  rr(ctx, 14, typeY, w - 28, 21, 10); ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fill();
  text(ctx, `${s.type} · ${s.rarity}`, w / 2, typeY + 11, 12.5,
       s.rarity === 'rare' ? '#ffd97a' : s.rarity === 'uncommon' ? '#a8d4f5' : COLORS.dim, 'center', '700');
  // v3 keyword badge so Poison/Stun/Execute read at screenshot scale.
  const keyword = s.rarity === 'curse' ? ['☠ CURSE', '#ff8a7a']
    : s.mothStrike ? ['🦋 FAMILIAR', '#ffb35c'] : s.blessingEnergy ? ['✦ BLESSING', '#c9a7ff']
    : s.poison ? ['☣ POISON', '#7be86a'] : s.stun ? ['💫 STUN', '#b8a7ff']
    : s.execute ? ['🌙 EXECUTE', '#a8b8ff'] : s.burn ? ['🔥 BURN', '#ff9a3d'] : null;
  if (keyword) {
    rr(ctx, w - 82, 38, 70, 20, 9); ctx.fillStyle = 'rgba(10,6,14,0.78)'; ctx.fill();
    ctx.strokeStyle = keyword[1]; ctx.lineWidth = 1.5; ctx.stroke();
    text(ctx, keyword[0], w - 47, 49, 11, keyword[1], 'center', '800');
  }
  // Rules text
  ctx.font = `600 ${Math.max(13, w * 0.09)}px Georgia, serif`;
  const lines = wrapText(ctx, cardText(inst), w - 26);
  lines.slice(0, 5).forEach((line, i) =>
    text(ctx, line, w / 2, typeY + 38 + i * (w * 0.115), Math.max(13, w * 0.09), '#f3e6c8', 'center', '600'));
  // Energy cost orb (kept inside x <= 37 so it never touches the card name)
  const orb = ctx.createRadialGradient(17, 14, 3, 21, 20, 21);
  orb.addColorStop(0, '#fff3c4'); orb.addColorStop(0.55, '#f2a63d'); orb.addColorStop(1, '#a85a14');
  ctx.beginPath(); ctx.arc(21, 20, 16, 0, Math.PI * 2);
  ctx.fillStyle = playable ? orb : '#5a4d63'; ctx.fill();
  ctx.strokeStyle = '#ffe9bd'; ctx.lineWidth = 2.5; ctx.stroke();
  text(ctx, s.unplayable ? '✕' : String(s.cost), 21, 21, 19, '#2b1608', 'center', '800');
  if (dim || !playable) { rr(ctx, 0, 0, w, h, 14); ctx.fillStyle = 'rgba(10,6,16,0.45)'; ctx.fill(); }
  ctx.restore();
}

// ---------------------------------------------------------------- HUD
export function drawHud(ctx, st) {
  ctx.fillStyle = 'rgba(14,9,20,0.82)'; ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = 'rgba(242,182,79,0.5)'; ctx.fillRect(0, 54, W, 2);
  text(ctx, '🏮', 34, 28, 24, '#fff', 'center', '400');
  bar(ctx, 58, 15, 196, 24, st.hp / st.maxHp, st.hp / st.maxHp < 0.3 ? '#e5484d' : '#c94f30',
      `♥ ${Math.max(0, st.hp)} / ${st.maxHp}`);
  if (st.block > 0) text(ctx, `🛡 ${st.block}`, 286, 28, 18, '#7ab8e8', 'left', '700');
  text(ctx, `🪙 ${st.gold} gold`, 360, 28, 18, COLORS.gold, 'left', '700');
  text(ctx, `🗼 Floor ${Math.min(st.floor + 1, 11)} / 11`, 498, 28, 18, COLORS.parchment, 'left', '700');
  text(ctx, `🂠 Deck ${st.deck.length}`, 656, 28, 18, COLORS.parchment, 'left', '700');
  // v4 potion belt count is always in the HUD; the bottles themselves are
  // drawn (and clickable) on the combat screen.
  if (st.potions) text(ctx, `🧪 Potions ${st.potions.length}/${st.maxPotions || 3}`, 758, 28, 17, '#a8e8c8', 'left', '700');
  if (st.ascension > 0) {
    panel(ctx, 892, 12, 128, 30, 'rgba(80,18,28,0.92)', '#ff5a4d');
    text(ctx, `🔥 ASCENSION ${st.ascension}`, 956, 28, 14.5, '#ffd9d4', 'center', '800');
  }
  text(ctx, `Seed ${st.seed}`, 1148, 28, 15, COLORS.dim, 'right', '600');
  text(ctx, st.muted ? '🔇 M' : '🔊 M', 1236, 28, 16, COLORS.dim, 'right', '600');
  // Relic bar
  if (st.relics.length) {
    let rx = 16;
    for (const id of st.relics) {
      const r = RELICS[id];
      panel(ctx, rx, 64, 44, 40, 'rgba(24,14,26,0.85)', 'rgba(242,182,79,0.65)');
      text(ctx, r.icon, rx + 22, 85, 22, '#fff', 'center', '400');
      rx += 50;
    }
    if (!st.hideRelicNames) {
      // Wrap names to the left column so they never run under panels/boards.
      const names = st.relics.map(id => RELICS[id].name);
      const lines = []; let line = '';
      ctx.font = "600 12.5px Georgia, serif";
      for (const n of names) {
        const trial = line ? `${line} · ${n}` : n;
        if (ctx.measureText(trial).width > 248 && line) { lines.push(line); line = n; } else line = trial;
      }
      if (line) lines.push(line);
      lines.slice(0, 3).forEach((l, i) =>
        text(ctx, l, 16, 122 + i * 17, 12.5, 'rgba(243,223,186,0.85)', 'left', '600'));
    }
  }
}

// v3 attack effects: slash arcs, fireballs and shock rings, aged by the main loop.
export function drawEffects(ctx, effects) {
  for (const fx of effects || []) {
    const p = fx.age / fx.life;
    ctx.save();
    ctx.globalAlpha = Math.max(0, 1 - p);
    if (fx.kind === 'cardghost' && fx.inst) {
      // v4 animated card play: the played card itself flies from the hand to
      // its target, tilting and shrinking as the effect lands.
      ctx.globalAlpha = p < 0.72 ? 0.95 : Math.max(0, (1 - p) / 0.28) * 0.95;
      const gx = fx.x + (fx.tx - fx.x) * p;
      const gy = fx.y + (fx.ty - fx.y) * p - Math.sin(p * Math.PI) * 90;
      const gw = 132 - p * 34, gh = gw * 1.39;
      drawCard(ctx, fx.inst, gx - gw / 2, gy - gh / 2, gw, gh,
        { hover: true, angle: -0.22 + p * 0.5 });
    } else if (fx.kind === 'slash') {
      ctx.translate(fx.x, fx.y); ctx.rotate(fx.angle || -0.7);
      ctx.strokeStyle = fx.color; ctx.lineCap = 'round';
      ctx.shadowColor = fx.color; ctx.shadowBlur = 18;
      for (let i = -1; i <= 1; i++) {
        ctx.lineWidth = i === 0 ? 11 : 6;
        ctx.beginPath();
        ctx.arc(0, i * 26, 92 - p * 18, -0.85 + p * 0.7, 0.55 + p * 0.7);
        ctx.stroke();
      }
    } else if (fx.kind === 'fireball') {
      const x = fx.x + (fx.tx - fx.x) * p, y = fx.y + (fx.ty - fx.y) * p - Math.sin(p * Math.PI) * 70;
      const g = ctx.createRadialGradient(x, y, 2, x, y, 34);
      g.addColorStop(0, '#fff3c4'); g.addColorStop(0.45, fx.color); g.addColorStop(1, 'rgba(255,90,45,0)');
      ctx.fillStyle = g; ctx.shadowColor = fx.color; ctx.shadowBlur = 26;
      ctx.beginPath(); ctx.arc(x, y, 30, 0, Math.PI * 2); ctx.fill();
    } else if (fx.kind === 'ring') {
      ctx.strokeStyle = fx.color; ctx.lineWidth = 6 - p * 4;
      ctx.shadowColor = fx.color; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.ellipse(fx.x, fx.y, 30 + p * 150, 18 + p * 90, 0, 0, Math.PI * 2); ctx.stroke();
    } else if (fx.kind === 'beam') {
      ctx.strokeStyle = fx.color; ctx.lineWidth = 9 - p * 6; ctx.lineCap = 'round';
      ctx.shadowColor = fx.color; ctx.shadowBlur = 20;
      ctx.beginPath(); ctx.moveTo(fx.x, fx.y); ctx.lineTo(fx.tx, fx.ty); ctx.stroke();
      ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(fx.x, fx.y); ctx.lineTo(fx.tx, fx.ty); ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

export function drawFloaters(ctx, floaters) {
  for (const f of floaters) {
    const p = f.age / f.life;
    ctx.globalAlpha = p < 0.15 ? p / 0.15 : 1 - Math.max(0, (p - 0.6) / 0.4);
    // Thick dark outline first: damage numbers stay readable over any backdrop
    // (and read as foreground, never confused with the intent plate behind).
    const size = f.size || 30, fy = f.y - p * 74;
    ctx.font = `800 ${size}px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(5, size / 5);
    ctx.strokeStyle = 'rgba(12,6,10,0.88)';
    ctx.strokeText(f.str, f.x, fy);
    text(ctx, f.str, f.x, fy, size, f.color, 'center', '800');
  }
  ctx.globalAlpha = 1;
}
export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 10; ctx.fill(); ctx.shadowBlur = 0;
  }
  ctx.globalAlpha = 1;
}
export { CARDS };
