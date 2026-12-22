// Piezas comunes de los menús: botones con texto debajo, cartelas de cómic y texto en varias líneas.
import { FONT, drawButton, drawCoin } from './draw.js';
import { INK, panel, stamp } from './comic.js';
import { tr } from './i18n.js';

// Tamaño de letra para que quepa en maxW (deja la fuente puesta en ctx).
export function fitFont(ctx, text, size, maxW, weight = 900) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const w = ctx.measureText(text).width;
  if (w > maxW) ctx.font = `${weight} ${(size * maxW) / w}px ${FONT}`;
  return Math.min(w, maxW);
}

export function wrapText(ctx, text, maxW) {
  const lines = [];
  let line = '';
  for (const word of text.split(' ')) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxW) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

// Texto centrado en varias líneas; (cx, cy) es el centro del bloque. Devuelve su alto.
export function textBlock(ctx, text, cx, cy, { size = 34, maxW = 600, color = INK, weight = 700, line = 1.25, align = 'center' } = {}) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  const lines = wrapText(ctx, text, maxW);
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  const lh = size * line;
  lines.forEach((l, i) => ctx.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * lh));
  return lines.length * lh;
}

// Cartela amarilla de cómic con lo que dice el narrador. (cx, y): centro de arriba. from, to: si se
// dan, no se sale de ahí (para no pisar el botón de pausa ni las monedas). oneLine: encoge la letra
// lo que haga falta para no pasar de una línea.
export function caption(ctx, text, cx, y, { size = 32, maxW = 760, fill = '#fff59d', from = null, to = null, oneLine = false } = {}) {
  if (from !== null) maxW = Math.min(maxW, to - from);
  const t = tr(text);
  ctx.font = `700 ${size}px ${FONT}`;
  if (oneLine) {
    size = Math.min(size, Math.floor((size * (maxW - 50)) / ctx.measureText(t).width));
    ctx.font = `700 ${size}px ${FONT}`;
  }
  const lines = wrapText(ctx, t, maxW - 48);
  const w = Math.min(maxW, Math.max(...lines.map((l) => ctx.measureText(l).width)) + 48);
  const h = lines.length * size * 1.25 + 26;
  if (from !== null) cx = Math.max(from + w / 2, Math.min(to - w / 2, cx));
  panel(ctx, cx - w / 2, y, w, h, 10, fill, { shadow: 6, ink: 2.5 });
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  lines.forEach((l, i) => ctx.fillText(l, cx, y + 13 + (i + 0.5) * size * 1.25));
  return h;
}

// Aviso de que ya hay monedas para un tren: una moneda que bota en la esquina del botón.
export function drawCanBuy(ctx, b, t) {
  const y = b.y - b.r * 0.72 - Math.abs(Math.sin(t * 4)) * 12;
  drawCoin(ctx, b.x + b.r * 0.78, y, Math.max(22, b.r * 0.36), t * 2);
}

// Botón redondo con su nombre en una pastilla blanca, pisando un poco el borde de abajo.
export function drawLabelButton(ctx, b, t) {
  drawButton(ctx, b, t);
  if (b.label) drawPill(ctx, tr(b.label), b.x, b.y + b.r * 0.98, b.labelSize || Math.max(24, b.r * 0.36));
}

export function drawPill(ctx, text, cx, cy, size, fill = '#ffffff', color = INK) {
  ctx.font = `900 ${size}px ${FONT}`;
  const w = ctx.measureText(text).width + size * 1.1;
  const h = size * 1.5;
  stamp(ctx, `pastilla|${text}|${size}|${fill}|${color}`, cx, cy, [-w / 2 - 6, -h / 2 - 6, w / 2 + 10, h / 2 + 12], (c) => {
    panel(c, -w / 2, -h / 2, w, h, h / 2, fill, { shadow: 4, ink: 2.5 });
    c.font = `900 ${size}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(text, 0, size * 0.06);
  }, { w: 0 });
}

// Botón rectangular (menús de mayores y carteles).
export function drawTextButton(ctx, b, t = 0) {
  const s = b.pressed ? 0.95 : 1 + (b.pulse ? Math.sin(t * 4) * 0.03 : 0);
  ctx.save();
  ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
  ctx.scale(s, s);
  panel(ctx, -b.w / 2, -b.h / 2, b.w, b.h, b.round ?? 18, b.off ? '#cfd8dc' : b.color || '#ffffff', { shadow: 5, ink: 2.5 });
  const text = tr(b.text);
  fitFont(ctx, text, b.size || 32, b.w - 28, 800);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = b.textColor || INK;
  ctx.fillText(text, 0, 2);
  ctx.restore();
}

export const inRect = (b, p, m = 6) => p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m;
