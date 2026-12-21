// Estilo cómic: tinta negra gruesa, tramas de puntos, sombras planas, líneas de velocidad y onomatopeyas.
// No toca el DOM al cargarse (los tests de Node importan módulos que lo usan).

export const INK = '#161616';
export const COMIC_FONT = '"Chalkboard SE", "Comic Sans MS", "Comic Neue", "Marker Felt", -apple-system, system-ui, sans-serif';

// on: se puede apagar el contorno con lienzo de apoyo (por ejemplo si el móvil va lento).
// stamps: copias de la silueta para hacer el contorno (más = más redondo, menos = más rápido).
export const comic = { on: true, stamps: 12 };

const hasDom = () => typeof document !== 'undefined';

// Si dibujar cuesta demasiado (móvil lento), el contorno se simplifica solo: menos copias de la
// silueta y, si aún va lento, sin contorno con lienzo de apoyo. ms: lo que tardó update + draw.
let paceSum = 0;
let paceN = 0;
export function comicPace(ms) {
  if (!comic.on || ms > 200) return;
  paceSum += ms;
  paceN += 1;
  if (paceN < 120) return;
  const avg = paceSum / paceN;
  paceSum = 0;
  paceN = 0;
  if (avg < 11) return;
  if (comic.stamps > 8) comic.stamps = 8;
  else if (comic.stamps > 6) comic.stamps = 6;
  else comic.on = false;
}

// ---------- Tramas de puntos (como los tebeos impresos) ----------
// La loseta se pinta a 3x para que los puntos salgan nítidos aunque el lienzo esté escalado.
const TILE_RES = 3;
const tiles = new Map();
function dotTile(step, size, color) {
  const key = `${step}|${size}|${color}`;
  let c = tiles.get(key);
  if (c) return c;
  c = document.createElement('canvas');
  c.width = Math.round(step * TILE_RES);
  c.height = Math.round(step * 2 * TILE_RES);
  const g = c.getContext('2d');
  g.scale(TILE_RES, TILE_RES);
  g.fillStyle = color;
  const r = (step / 2) * size;
  g.beginPath();
  for (const [x, y] of [[step / 2, step / 2], [0, step * 1.5], [step, step * 1.5]]) {
    g.moveTo(x + r, y);
    g.arc(x, y, r, 0, Math.PI * 2);
  }
  g.fill();
  tiles.set(key, c);
  return c;
}

// Patrón de puntos listo para fillStyle. size: 0..1 (tamaño del punto respecto al hueco).
// ox, oy: desplaza los puntos (para que se muevan con el paisaje).
const patterns = new WeakMap();
export function dots(ctx, color, step = 12, size = 0.5, ox = 0, oy = 0) {
  let map = patterns.get(ctx);
  if (!map) {
    map = new Map();
    patterns.set(ctx, map);
  }
  const key = `${step}|${size}|${color}`;
  let p = map.get(key);
  if (!p) {
    p = ctx.createPattern(dotTile(step, size, color), 'repeat');
    map.set(key, p);
  }
  if (p.setTransform) {
    const k = 1 / TILE_RES;
    const px = ((ox % step) + step) % step;
    const py = ((oy % (step * 2)) + step * 2) % (step * 2);
    p.setTransform({ a: k, b: 0, c: 0, d: k, e: px, f: py });
  }
  return p;
}

export function fillDots(ctx, x, y, w, h, color, step = 12, size = 0.5, ox = 0, oy = 0) {
  if (!hasDom() || w <= 0 || h <= 0) return;
  ctx.fillStyle = dots(ctx, color, step, size, ox, oy);
  ctx.fillRect(x, y, w, h);
}

// Trama que crece de arriba (from) a abajo (to), en franjas.
export function fillDotsRamp(ctx, x, y, w, h, color, step = 12, from = 0, to = 0.9, bands = 5, ox = 0) {
  const bh = h / bands;
  for (let i = 0; i < bands; i++) {
    const size = Math.round((from + ((to - from) * (i + 0.5)) / bands) * 10) / 10;
    if (size <= 0.05) continue;
    fillDots(ctx, x, y + i * bh, w, bh + 0.5, color, step, size, ox);
  }
}

// ---------- Contorno de tinta para cualquier dibujo ----------
// Pinta draw(c) en un lienzo de apoyo, le pone un contorno negro grueso (copias de la silueta
// alrededor) y lo pega en ctx. (x0, y0, x1, y1): caja del dibujo en las coordenadas actuales.
// o.w: grosor del contorno; o.after(c): se llama con el dibujo ya hecho (para sombras y brillos,
// con 'source-atop' solo pinta encima del dibujo).
let surfA = null;
let surfO = null;
let surfC = null;
let busy = false;
function surface(s, w, h) {
  if (!s) {
    const canvas = document.createElement('canvas');
    s = { canvas, ctx: canvas.getContext('2d') };
  }
  if (s.canvas.width < w || s.canvas.height < h) {
    s.canvas.width = Math.max(s.canvas.width, Math.ceil(w / 64) * 64);
    s.canvas.height = Math.max(s.canvas.height, Math.ceil(h / 64) * 64);
  }
  return s;
}

export function inked(ctx, x0, y0, x1, y1, draw, o = {}) {
  if (!comic.on || busy || !hasDom() || !ctx.getTransform || o.w === 0) {
    draw(ctx);
    return;
  }
  const w = o.w ?? 6;
  const m = ctx.getTransform();
  const sc = Math.hypot(m.a, m.b);
  const pad = w * sc + 3;
  let bx0 = Infinity;
  let by0 = Infinity;
  let bx1 = -Infinity;
  let by1 = -Infinity;
  for (const [x, y] of [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]) {
    const X = m.a * x + m.c * y + m.e;
    const Y = m.b * x + m.d * y + m.f;
    bx0 = Math.min(bx0, X);
    bx1 = Math.max(bx1, X);
    by0 = Math.min(by0, Y);
    by1 = Math.max(by1, Y);
  }
  bx0 = Math.max(0, Math.floor(bx0 - pad));
  by0 = Math.max(0, Math.floor(by0 - pad));
  bx1 = Math.min(ctx.canvas.width, Math.ceil(bx1 + pad));
  by1 = Math.min(ctx.canvas.height, Math.ceil(by1 + pad));
  const bw = bx1 - bx0;
  const bh = by1 - by0;
  if (bw <= 0 || bh <= 0) return;
  busy = true;
  try {
    // 1. El dibujo, a resolución completa.
    surfA = surface(surfA, bw, bh);
    const a = surfA.ctx;
    a.setTransform(1, 0, 0, 1, 0, 0);
    a.globalCompositeOperation = 'source-over';
    a.globalAlpha = 1;
    // Se borra el lienzo entero: si quedan restos fuera de la caja, al escalar se cuelan como rayitas.
    a.clearRect(0, 0, surfA.canvas.width, surfA.canvas.height);
    a.setTransform(m.a, m.b, m.c, m.d, m.e - bx0, m.f - by0);
    a.save();
    draw(a);
    a.restore();
    if (o.after) {
      a.save();
      o.after(a);
      a.restore();
    }
    // 2. El contorno: copias de la silueta alrededor, a media resolución en pantallas retina.
    const res = sc >= 1.5 ? 0.5 : 1;
    const sw = Math.ceil(bw * res);
    const sh = Math.ceil(bh * res);
    surfO = surface(surfO, sw, sh);
    const oc = surfO.ctx;
    oc.setTransform(1, 0, 0, 1, 0, 0);
    oc.globalCompositeOperation = 'source-over';
    oc.clearRect(0, 0, surfO.canvas.width, surfO.canvas.height);
    const r = w * sc * res;
    const n = comic.stamps;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + 0.26;
      oc.drawImage(surfA.canvas, 0, 0, bw, bh, Math.cos(ang) * r, Math.sin(ang) * r, sw, sh);
    }
    oc.globalCompositeOperation = 'source-in';
    oc.fillStyle = o.ink || INK;
    oc.fillRect(0, 0, sw, sh);
    oc.globalCompositeOperation = 'source-over';
    oc.clearRect(sw, 0, surfO.canvas.width - sw, surfO.canvas.height);
    oc.clearRect(0, sh, sw, surfO.canvas.height - sh);
    // 3. Se pega en la pantalla: primero la tinta, encima el dibujo.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (ctx.globalAlpha < 1) {
      // Con transparencia hay que juntarlos antes, si no la tinta se ve a través.
      surfC = surface(surfC, bw, bh);
      const cc = surfC.ctx;
      cc.setTransform(1, 0, 0, 1, 0, 0);
      cc.clearRect(0, 0, surfC.canvas.width, surfC.canvas.height);
      cc.drawImage(surfO.canvas, 0, 0, sw, sh, 0, 0, bw, bh);
      cc.drawImage(surfA.canvas, 0, 0, bw, bh, 0, 0, bw, bh);
      ctx.drawImage(surfC.canvas, 0, 0, bw, bh, bx0, by0, bw, bh);
    } else {
      ctx.drawImage(surfO.canvas, 0, 0, sw, sh, bx0, by0, bw, bh);
      ctx.drawImage(surfA.canvas, 0, 0, bw, bh, bx0, by0, bw, bh);
    }
    ctx.restore();
  } finally {
    busy = false;
  }
}

// Envuelve una función de dibujo (ctx, ...args) para que salga con contorno de cómic.
// box(...args) devuelve [x0, y0, x1, y1] (y si se quiere el grosor) en coordenadas de quien llama;
// lo que se salga de la caja no se ve, así que mejor holgada. o.shade: sombra plana abajo.
export function inkify(fn, box, o = {}) {
  return function inkedDraw(ctx, ...args) {
    const b = box(...args);
    const shade = o.shade ? (c) => flatShade(c, b[0], b[1] + (b[3] - b[1]) * 0.64, b[2], b[3]) : null;
    inked(ctx, b[0], b[1], b[2], b[3], (c) => fn(c, ...args), { w: b[4] ?? o.w ?? 5, after: shade });
  };
}

// Sombra plana con trama en la parte de abajo de un dibujo (usar dentro de o.after de inked).
export function flatShade(c, x0, y, x1, y1, step = 10) {
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = 'rgba(30, 10, 70, 0.2)';
  c.fillRect(x0, y, x1 - x0, y1 - y);
  fillDots(c, x0, y, x1 - x0, y1 - y, 'rgba(30, 10, 70, 0.3)', step, 0.45);
  c.globalCompositeOperation = 'source-over';
}

// Contorno de tinta de una forma ya trazada: stroke grueso por debajo y relleno encima, así las
// formas hechas de varios círculos (nubes, árboles) solo llevan la línea de fuera.
export function inkFill(ctx, fill, w = 6) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = w * 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  ctx.fillStyle = fill;
  ctx.fill();
}

// Viñeta o cartela de cómic: sombra dura negra, relleno y borde de tinta.
export function panel(ctx, x, y, w, h, r, fill, o = {}) {
  const { shadow = 6, ink = 3 } = o;
  const path = (px, py) => {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(px + rr, py);
    ctx.arcTo(px + w, py, px + w, py + h, rr);
    ctx.arcTo(px + w, py + h, px, py + h, rr);
    ctx.arcTo(px, py + h, px, py, rr);
    ctx.arcTo(px, py, px + w, py, rr);
    ctx.closePath();
  };
  if (shadow) {
    path(x + shadow * 0.8, y + shadow);
    ctx.fillStyle = INK;
    ctx.fill();
  }
  path(x, y);
  inkFill(ctx, fill, ink);
}

export function inkStroke(ctx, w = 5) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = w;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

// ---------- Explosión de cómic con su palabra ----------
export function burstPath(ctx, rx, ry, spikes = 14, seed = 0) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2;
    const k = i % 2 ? 0.64 + (((i + seed) * 37) % 7) * 0.025 : 1;
    ctx.lineTo(Math.cos(a) * rx * k, Math.sin(a) * ry * k);
  }
  ctx.closePath();
}

// Palabra de cómic con contorno negro grueso, centrada en (0, 0).
export function comicWord(ctx, word, size, fill = '#e53935', maxW = Infinity) {
  ctx.font = `italic 900 ${size}px ${COMIC_FONT}`;
  const tw = ctx.measureText(word).width;
  if (tw > maxW) ctx.font = `italic 900 ${(size * maxW) / tw}px ${COMIC_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(6, size * 0.2);
  ctx.strokeStyle = INK;
  ctx.strokeText(word, 0, 2);
  ctx.fillStyle = fill;
  ctx.fillText(word, 0, 2);
}

// ---------- Líneas de velocidad y de enfoque ----------
// Rayas horizontales que pasan rápido (detrás de algo que corre). k: 0..1 cuántas se ven.
export function speedLines(ctx, x0, y0, x1, y1, t, k = 1, speed = 1400) {
  if (k <= 0) return;
  const n = Math.round(14 * k);
  const span = x1 - x0 + 600;
  for (let i = 0; i < n; i++) {
    const ly = y0 + (((i * 0.618) % 1) * (y1 - y0));
    const len = 140 + ((i * 71) % 220);
    const lx = x1 + 300 - ((((i * 397 + t * speed * (0.8 + (i % 3) * 0.2)) % span) + span) % span);
    const th = 3 + (i % 3);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(22, 22, 22, 0.75)';
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(lx + len, ly - th);
    ctx.lineTo(lx + len, ly + th);
    ctx.closePath();
    ctx.fill();
  }
}

// Rayos que apuntan a (cx, cy), como cuando en un cómic pasa algo importante.
export function focusLines(ctx, cx, cy, r0, r1, alpha = 1, color = 'rgba(255, 255, 255, 0.9)', n = 28, seed = 0) {
  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + seed;
    const rr = r0 * (1 + ((i * 53) % 5) * 0.08);
    const wa = 0.012 + ((i * 29) % 4) * 0.005;
    ctx.moveTo(cx + Math.cos(a - wa) * r1, cy + Math.sin(a - wa) * r1);
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    ctx.lineTo(cx + Math.cos(a + wa) * r1, cy + Math.sin(a + wa) * r1);
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}
