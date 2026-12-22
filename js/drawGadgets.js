// Dibujos de las cosas de la vía que se estrenan en el mapa: trampolín, paso a nivel,
// puente levadizo y cañón. (x, base): esquina inferior izquierda, en la vía.
import { GADGETS } from './config.js';
import { circle, fillRoundRect, roundRectPath, starPath } from './draw.js';
import { INK, inkify, frameOf } from './comic.js';

// squash: 0..1, se hunde al botar el tren.
function drawTrampolineRaw(ctx, x, base, squash = 0, t = 0) {
  const { w, h } = GADGETS.trampoline;
  const top = base - h + squash * 18;
  // Muelles
  ctx.strokeStyle = '#78909c';
  ctx.lineWidth = 6;
  ctx.lineJoin = 'round';
  for (const sx of [x + 30, x + w / 2, x + w - 30]) {
    ctx.beginPath();
    const n = 5;
    for (let i = 0; i <= n; i++) ctx.lineTo(sx + (i % 2 ? -10 : 10), base - 4 - ((base - 4 - top) * i) / n);
    ctx.stroke();
  }
  fillRoundRect(ctx, x - 6, base - 12, w + 12, 12, 6, '#455a64');
  // Lona elástica
  fillRoundRect(ctx, x - 10, top - 14, w + 20, 22, 11, '#e53935');
  ctx.fillStyle = '#ffeb3b';
  for (let i = 0; i < 5; i++) {
    starPath(ctx, x + 18 + i * ((w - 36) / 4), top - 3, 7);
    ctx.fill();
  }
  // Flechas que invitan a botar
  const k = (t * 1.5) % 1;
  ctx.globalAlpha = 1 - k;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  const ay = top - 40 - k * 50;
  ctx.moveTo(x + w / 2, ay - 22);
  ctx.lineTo(x + w / 2 + 20, ay);
  ctx.lineTo(x + w / 2 - 20, ay);
  ctx.fill();
  ctx.globalAlpha = 1;
}

// k: 0 cerrada (brazo atravesado) → 1 abierta (brazo arriba).
function drawBarrierRaw(ctx, x, base, k = 0, t = 0) {
  const { w, h } = GADGETS.barrier;
  const px = x + w - 20;
  // Poste con luces
  fillRoundRect(ctx, px - 12, base - h, 24, h, 8, '#eceff1');
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#e53935';
    ctx.fillRect(px - 12, base - h + 30 + i * 46, 24, 20);
  }
  fillRoundRect(ctx, px - 46, base - h - 40, 92, 44, 22, '#263238');
  const blink = k < 1 && Math.sin(t * 10) > 0;
  circle(ctx, px - 24, base - h - 18, 15, blink ? '#ff1744' : '#4e342e');
  circle(ctx, px + 24, base - h - 18, 15, !blink && k < 1 ? '#ff1744' : '#4e342e');
  if (k >= 1) {
    circle(ctx, px - 24, base - h - 18, 15, '#00e676');
    circle(ctx, px + 24, base - h - 18, 15, '#00e676');
  }
  // Brazo a rayas, gira desde el poste
  const e = k * k * (3 - 2 * k);
  ctx.save();
  ctx.translate(px, base - 120);
  ctx.rotate(e * Math.PI * 0.5);
  const len = w - 14;
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#e53935';
    ctx.fillRect(-len + (i * len) / 6, -14, len / 6 + 1, 28);
  }
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-len, -14, len, 28);
  ctx.restore();
  circle(ctx, px, base - 120, 16, '#37474f');
}

// Río con el puente levadizo. k: 0 levantado → 1 bajado (se puede pasar).
// Primero el agua (antes de la vía) y luego las hojas del puente.
function drawDrawbridgeRaw(ctx, x, base, k = 0, t = 0) {
  const { w, pillar } = GADGETS.drawbridge;
  const x0 = x + pillar;
  const x1 = x + w - pillar;
  // Agua cortando la vía
  ctx.fillStyle = '#29b6f6';
  ctx.fillRect(x0, base - 6, x1 - x0, 130);
  ctx.strokeStyle = '#e1f5fe';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const wy = base + 20 + i * 30;
    for (let xx = x0 + 10; xx < x1 - 20; xx += 40) {
      const o = Math.sin(t * 3 + xx * 0.05 + i) * 6;
      ctx.moveTo(xx + o, wy);
      ctx.quadraticCurveTo(xx + 10 + o, wy - 8, xx + 20 + o, wy);
    }
  }
  ctx.stroke();
  // Barquito que pasa mientras el puente está levantado
  if (k < 1) {
    const bx = x0 + 40 + ((t * 40) % (x1 - x0 - 80));
    const by = base + 4 + Math.sin(t * 3) * 3;
    ctx.fillStyle = '#ff7043';
    ctx.beginPath();
    ctx.moveTo(bx - 34, by - 14);
    ctx.lineTo(bx + 34, by - 14);
    ctx.lineTo(bx + 22, by + 4);
    ctx.lineTo(bx - 22, by + 4);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(bx, by - 16);
    ctx.lineTo(bx, by - 70);
    ctx.lineTo(bx + 30, by - 20);
    ctx.fill();
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(bx - 3, by - 72, 4, 58);
  }
  // Pilares
  for (const px of [x, x1]) {
    fillRoundRect(ctx, px, base - 70, pillar, 200, 8, '#8d6e63');
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    for (let i = 0; i < 4; i++) ctx.fillRect(px, base - 60 + i * 44, pillar, 6);
    fillRoundRect(ctx, px - 6, base - 86, pillar + 12, 22, 6, '#6d4c41');
  }
  // Hojas del puente: giran en cada pilar
  const e = k * k * (3 - 2 * k);
  const leaf = (x1 - x0) / 2;
  const angle = (1 - e) * Math.PI * 0.44;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side < 0 ? x0 : x1, base - 6);
    ctx.rotate(side < 0 ? -angle : angle);
    const lx = side < 0 ? 0 : -leaf;
    fillRoundRect(ctx, lx, -14, leaf, 24, 6, '#a1887f');
    ctx.fillStyle = '#6d4c41';
    for (let i = 0; i < 6; i++) ctx.fillRect(lx + 6 + i * (leaf / 6), -14, 6, 24);
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(lx, -18, leaf, 6);
    // Cadena hasta lo alto del pilar
    ctx.restore();
    const tipX = side < 0 ? x0 + Math.cos(angle) * leaf : x1 - Math.cos(angle) * leaf;
    const tipY = base - 6 - Math.sin(angle) * leaf;
    ctx.strokeStyle = '#424242';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(side < 0 ? x + pillar / 2 : x1 + pillar / 2, base - 84);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }
}

// Cañón de circo. state: 'idle' | 'loaded' (el tren dentro, tiembla) | 'fired'. k: tiempo en ese estado.
function drawCannonRaw(ctx, x, base, state = 'idle', k = 0, t = 0) {
  const { w } = GADGETS.cannon;
  const shake = state === 'loaded' ? Math.sin(t * 50) * (2 + k * 2) : 0;
  const recoil = state === 'fired' ? Math.max(0, 1 - k * 3) * 20 : 0;
  ctx.save();
  ctx.translate(x + shake - recoil, base);
  // Soporte
  fillRoundRect(ctx, 30, -70, 150, 50, 14, '#5d4037');
  // Tubo (hacia arriba a la derecha)
  ctx.save();
  ctx.translate(w * 0.35, -70);
  ctx.rotate(-0.61);
  const L = 200;
  const g = ctx.createLinearGradient(0, -48, 0, 48);
  g.addColorStop(0, '#ef5350');
  g.addColorStop(1, '#b71c1c');
  roundRectPath(ctx, -70, -46, L + 70, 92, 40);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = '#ffeb3b';
  for (const bx of [-20, 70, 150]) ctx.fillRect(bx, -48, 14, 96);
  ctx.fillStyle = '#ffffff';
  for (const sx of [25, 110]) {
    starPath(ctx, sx, 0, 18);
    ctx.fill();
  }
  // Boca
  fillRoundRect(ctx, L - 14, -56, 30, 112, 12, '#ffca28');
  ctx.beginPath();
  ctx.ellipse(L + 16, 0, 12, 40, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#212121';
  ctx.fill();
  ctx.restore();
  // Ruedas grandes
  for (const wx of [60, 150]) {
    circle(ctx, wx, -34, 34, '#6d4c41');
    circle(ctx, wx, -34, 24, '#a1887f');
    circle(ctx, wx, -34, 9, '#4e342e');
  }
  // Mecha encendida cuando el tren está dentro
  if (state === 'loaded') {
    const fx0 = 18;
    const fy0 = -108;
    ctx.strokeStyle = '#4e342e';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fx0 + 20, fy0 + 20);
    ctx.quadraticCurveTo(fx0, fy0 + 10, fx0 - 6, fy0 - 14);
    ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const a = t * 20 + i * 1.3;
      circle(ctx, fx0 - 6 + Math.cos(a) * 9, fy0 - 16 + Math.sin(a) * 9, 4 + (i % 2) * 2, i % 2 ? '#ffeb3b' : '#ff6d00');
    }
  }
  ctx.restore();
}

// Boca del cañón en coordenadas de la vía (para sacar al tren).
export function cannonMouth(x) {
  const { mouth, alt } = GADGETS.cannon;
  return { x: x + mouth, alt };
}

// ---------- Con contorno de cómic (cajas holgadas: lo que se salga no se ve) ----------
export const drawTrampoline = inkify(drawTrampolineRaw, (x, base) => [x - 40, base - 160, x + GADGETS.trampoline.w + 40, base + 16], { norm: (q = 0, t = 0) => [Math.round(q * 8) / 8, frameOf(t, 1 / 1.5, 8)] });
export const drawBarrier = inkify(drawBarrierRaw, (x, base) => [x - 80, base - GADGETS.barrier.h - 160, x + GADGETS.barrier.w + 260, base + 16], { norm: (k = 0, t = 0) => [Math.round(k * 8) / 8, k >= 1 ? 0 : frameOf(t, Math.PI / 5, 2) + 0.05] });
export const drawDrawbridge = inkify(drawDrawbridgeRaw, (x, base) => [x - 120, base - GADGETS.drawbridge.h - 320, x + GADGETS.drawbridge.w + 120, base + 220], { live: true });
export const drawCannon = inkify(drawCannonRaw, (x, base) => [x - 80, base - GADGETS.cannon.h - 200, x + GADGETS.cannon.w + 120, base + 16], { shade: true, live: (state, k) => state === 'loaded' || (state === 'fired' && k < 0.34), norm: (state) => (state === 'fired' ? ['fired', 1, 0] : [state, 0, 0]) });

// Cuerda del Súper Gancho, de (x0, y0) a (x1, y1). hook: tamaño del gancho de la punta (0: sin él).
export function drawRope(ctx, x0, y0, x1, y1, hook = 0) {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.lineWidth = 11;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#d7ccc8';
  ctx.stroke();
  if (!hook) return;
  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(Math.atan2(y1 - y0, x1 - x0) + Math.PI / 2);
  // Puntas hacia arriba y hacia los lados
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(0, hook * 0.6);
    ctx.lineTo(0, -hook * 0.7);
    ctx.moveTo(-hook * 0.9, hook * 0.15);
    ctx.quadraticCurveTo(-hook * 0.8, -hook * 0.7, 0, -hook * 0.7);
    ctx.quadraticCurveTo(hook * 0.8, -hook * 0.7, hook * 0.9, hook * 0.15);
  };
  path();
  ctx.lineWidth = hook * 0.42;
  ctx.strokeStyle = INK;
  ctx.stroke();
  path();
  ctx.lineWidth = hook * 0.24;
  ctx.strokeStyle = '#ffca28';
  ctx.stroke();
  ctx.restore();
}
