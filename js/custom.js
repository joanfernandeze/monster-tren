// Personalización de cada tren (taller de pintura): colores por pieza y pegatinas.
// Formato guardado: { colors: { piezaId: color }, stickers: [{ kind, piece, x, y }] }
// x, y de una pegatina: desde el centro de su pieza, en unidades de diseño.

import { SHINY_STICKERS } from './support.js';

export const PAINTS = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#ec407a', '#ffffff', '#212121'];
export const STICKERS = ['star', 'rayo', 'corazon', 'llama', 'ojos', 'sonrisa'];
// Pegatinas que salen en el cofre sorpresa (en el taller solo se ven si ya se tienen).
export const GIFT_STICKERS = ['arcoiris', 'helado', 'pez', 'cohete'];
export const ALL_STICKERS = [...STICKERS, ...GIFT_STICKERS, ...SHINY_STICKERS];
export const MAX_STICKERS = 10;
export const STICKER_SIZE = 70; // en unidades de diseño

export function emptyCustom() {
  return { colors: {}, stickers: [] };
}

// color null = goma: la pieza vuelve a su color de fábrica.
export function paintPiece(custom, pieceId, color) {
  const colors = { ...custom.colors };
  if (color === null) delete colors[pieceId];
  else if (PAINTS.includes(color)) colors[pieceId] = color;
  else return custom;
  return { ...custom, colors };
}

// Al pasar de 10 se va la más antigua.
export function addSticker(custom, sticker) {
  const stickers = [...custom.stickers, sticker].slice(-MAX_STICKERS);
  return { ...custom, stickers };
}

export function removeSticker(custom, index) {
  return { ...custom, stickers: custom.stickers.filter((_, i) => i !== index) };
}

// Pieza del tren en el punto (x, y) en unidades de diseño; la de encima si se solapan.
export function pieceAt(train, x, y) {
  for (let i = train.pieces.length - 1; i >= 0; i--) {
    const p = train.pieces[i];
    const dx = x - p.x;
    const dy = y - p.y;
    const inside = p.type === 'wheel'
      ? Math.hypot(dx, dy) <= p.w / 2
      : Math.abs(dx) <= p.w / 2 && Math.abs(dy) <= p.h / 2;
    if (inside) return p;
  }
  return null;
}

// Pegatina soltada en (x, y): queda pegada a la pieza de debajo, sin salirse de ella.
export function stickerAt(train, kind, x, y) {
  const p = pieceAt(train, x, y);
  if (!p) return null;
  return { kind, piece: p.id, ...clampTo(p, x - p.x, y - p.y) };
}

function clampTo(p, x, y) {
  const cx = p.w / 2;
  const cy = p.h / 2;
  return { x: Math.round(Math.max(-cx, Math.min(cx, x))), y: Math.round(Math.max(-cy, Math.min(cy, y))) };
}

// Valida lo cargado: solo colores de la paleta, pegatinas conocidas y piezas que existen.
export function sanitizeCustom(raw, train) {
  const out = emptyCustom();
  if (!raw || typeof raw !== 'object') return out;
  const byId = new Map(train.pieces.map((p) => [p.id, p]));
  if (raw.colors && typeof raw.colors === 'object') {
    for (const [id, color] of Object.entries(raw.colors)) {
      if (byId.has(id) && PAINTS.includes(color)) out.colors[id] = color;
    }
  }
  if (Array.isArray(raw.stickers)) {
    for (const s of raw.stickers) {
      if (!s || !ALL_STICKERS.includes(s.kind) || !byId.has(s.piece)) continue;
      if (!Number.isFinite(s.x) || !Number.isFinite(s.y)) continue;
      out.stickers.push({ kind: s.kind, piece: s.piece, ...clampTo(byId.get(s.piece), s.x, s.y) });
    }
    out.stickers = out.stickers.slice(-MAX_STICKERS);
  }
  return out;
}

// Mezcla un color con blanco (k > 0) o con negro (k < 0).
export function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c) => Math.round(k >= 0 ? c + (255 - c) * k : c * (1 + k));
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(mix);
  return `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`;
}
