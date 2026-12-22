// Estilo cómic: tinta negra gruesa, tramas de puntos, sombras planas, líneas de velocidad y onomatopeyas.
// No toca el DOM al cargarse (los tests de Node importan módulos que lo usan).

export const INK = '#161616';
export const COMIC_FONT = '"Chalkboard SE", "Comic Sans MS", "Comic Neue", "Marker Felt", -apple-system, system-ui, sans-serif';

// stamps: copias de la silueta para hacer el contorno en vivo (más = más redondo, menos = más rápido).
export const comic = { on: true, stamps: 10 };

const hasDom = () => typeof document !== 'undefined';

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
    // Solo se borra la zona que se usa (con un margen, para que al escalar no se cuelen restos), y
    // el recorte evita que el dibujo ensucie el resto del lienzo.
    a.save();
    a.clearRect(0, 0, bw + 4, bh + 4);
    a.beginPath();
    a.rect(0, 0, bw, bh);
    a.clip();
    a.setTransform(m.a, m.b, m.c, m.d, m.e - bx0, m.f - by0);
    a.save();
    draw(a);
    a.restore();
    if (o.after) {
      a.save();
      o.after(a);
      a.restore();
    }
    a.restore();
    // 2. El contorno: copias de la silueta alrededor, a media resolución en pantallas retina.
    const res = sc >= 1.5 ? 0.5 : 1;
    const sw = Math.ceil(bw * res);
    const sh = Math.ceil(bh * res);
    surfO = surface(surfO, sw, sh);
    const oc = surfO.ctx;
    oc.setTransform(1, 0, 0, 1, 0, 0);
    oc.globalCompositeOperation = 'source-over';
    oc.clearRect(0, 0, sw + 4, sh + 4);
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
    oc.clearRect(sw, 0, 4, sh + 4);
    oc.clearRect(0, sh, sw + 4, 4);
    // 3. Se pega en la pantalla: primero la tinta, encima el dibujo.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (ctx.globalAlpha < 1) {
      // Con transparencia hay que juntarlos antes, si no la tinta se ve a través.
      surfC = surface(surfC, bw, bh);
      const cc = surfC.ctx;
      cc.setTransform(1, 0, 0, 1, 0, 0);
      cc.clearRect(0, 0, bw + 2, bh + 2);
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

// ---------- Pegatinas: dibujos ya hechos que solo se copian ----------
// Dibujar y contornear es caro; copiar una imagen es baratísimo. stamp() dibuja la primera vez en un
// lienzo propio y las demás solo lo pega. key: lo que distingue un dibujo de otro (tipo, color,
// fotograma...). El dibujo se hace alrededor de (0, 0); box: [x0, y0, x1, y1] en esas coordenadas.
// o.w: grosor de la tinta (0: sin contorno); o.after: como en inked; o.base: escala de una animación
// (botón que late, palabra que crece) para no guardar una copia por cada tamaño.
const BUDGET = 16e6; // píxeles guardados como mucho (unos 64 MB)
const sprites = new Map();
let spritePx = 0;
let tick = 0;
const toBitmap = typeof navigator !== 'undefined' && /Chrome\//.test(navigator.userAgent || '') && typeof createImageBitmap === 'function';

export const stampInfo = () => ({ count: sprites.size, px: spritePx });

export function clearStamps() {
  for (const e of sprites.values()) freeSprite(e);
  sprites.clear();
  spritePx = 0;
}

function freeSprite(e) {
  e.dead = true;
  if (e.img.close) e.img.close();
  else e.img.width = 0;
}

// Tira los que llevan más tiempo sin usarse hasta quedarse en tres cuartos del tope.
function evict() {
  const list = [...sprites.entries()].sort((a, b) => a[1].used - b[1].used);
  for (const [k, e] of list) {
    if (spritePx <= BUDGET * 0.75) break;
    spritePx -= e.pw * e.ph;
    freeSprite(e);
    sprites.delete(k);
  }
}

export function stamp(ctx, key, x, y, box, draw, o = {}) {
  if (busy || !hasDom() || !ctx.getTransform) {
    // Dentro de otro contorno (o sin pantalla, en las pruebas): se dibuja tal cual.
    ctx.save();
    ctx.translate(x, y);
    draw(ctx);
    ctx.restore();
    return;
  }
  const m = ctx.getTransform();
  const sc = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) / (o.base || 1);
  // A tamaño exacto se copia punto por punto (lo más rápido y nítido). o.loose: el tamaño cambia
  // sobre la marcha (algo que se encoge), así que se redondea para no guardar una copia por tamaño.
  const q = o.loose ? Math.max(0.125, Math.ceil(sc * 8 - 0.02) / 8) : Math.max(0.05, Math.round(sc * 1000) / 1000);
  const id = `${key}@${q}`;
  let e = sprites.get(id);
  if (!e) {
    const w = o.w ?? 6;
    const pad = w + 4 / q;
    const x0 = box[0] - pad;
    const y0 = box[1] - pad;
    const pw = Math.max(1, Math.ceil((box[2] - box[0] + pad * 2) * q));
    const ph = Math.max(1, Math.ceil((box[3] - box[1] + pad * 2) * q));
    const canvas = document.createElement('canvas');
    canvas.width = pw;
    canvas.height = ph;
    const c = canvas.getContext('2d');
    c.setTransform(q, 0, 0, q, -x0 * q, -y0 * q);
    if (w > 0) {
      const n = comic.stamps;
      comic.stamps = 14; // se hace una sola vez: con la mejor calidad
      inked(c, box[0], box[1], box[2], box[3], draw, { ...o, w });
      comic.stamps = n;
    } else {
      draw(c);
      if (o.after) o.after(c);
    }
    e = { img: canvas, x0, y0, w: pw / q, h: ph / q, pw, ph, used: tick };
    sprites.set(id, e);
    spritePx += pw * ph;
    if (spritePx > BUDGET) evict();
    if (toBitmap) {
      createImageBitmap(canvas).then((b) => {
        if (e.dead) b.close();
        else {
          e.img = b;
          canvas.width = 0;
        }
      }, () => {});
    }
  }
  e.used = ++tick;
  if (m.b === 0 && m.c === 0 && Math.abs(m.a - q) < 0.002 && Math.abs(m.d - q) < 0.002) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(e.img, Math.round(m.e + (x + e.x0) * q), Math.round(m.f + (y + e.y0) * q));
    ctx.setTransform(m.a, m.b, m.c, m.d, m.e, m.f);
    return;
  }
  ctx.drawImage(e.img, x + e.x0, y + e.y0, e.w, e.h);
}

// Envuelve una función de dibujo (ctx, x, y, ...resto) para que salga con contorno de cómic y
// quede guardada como pegatina. box(x, y, ...resto) devuelve [x0, y0, x1, y1] (y si se quiere el
// grosor); lo que se salga de la caja no se ve, así que mejor holgada. o.shade: sombra plana abajo.
// o.norm(...resto): redondea lo que cambia todo el rato (tiempo, giro) para reutilizar fotogramas.
// o.live: sin guardar, se dibuja cada vez (cosas grandes que nunca se repiten). También puede ser una
// función (...resto) que dice cuándo hace falta.
let inkSeq = 0;
export function inkify(fn, box, o = {}) {
  const name = `ink${inkSeq++}`;
  const shadeOf = (b) => (o.shade ? (c) => flatShade(c, b[0], b[1] + (b[3] - b[1]) * 0.64, b[2], b[3]) : null);
  const inkedDraw = (ctx, ...args) => {
    const b = box(...args);
    inked(ctx, b[0], b[1], b[2], b[3], (c) => fn(c, ...args), { w: b[4] ?? o.w ?? 5, after: shadeOf(b) });
  };
  if (o.live === true) return inkedDraw;
  return function stampedDraw(ctx, x, y, ...rest) {
    if (o.live && o.live(...rest)) {
      inkedDraw(ctx, x, y, ...rest);
      return;
    }
    const args = o.norm ? o.norm(...rest) : rest;
    let key = name;
    for (const a of args) key += `|${a !== null && typeof a === 'object' ? JSON.stringify(a) : a}`;
    const b = box(0, 0, ...args);
    stamp(ctx, key, x, y, b, (c) => fn(c, 0, 0, ...args), { w: b[4] ?? o.w ?? 5, after: shadeOf(b) });
  };
}

// Prepara pegatinas antes de que hagan falta (de una en una), para que no haya tirones al salir algo
// por primera vez. list: funciones (ctx) que dibujan. next() hace una; se llama en cada fotograma.
export function createWarmer(list, view) {
  let ctx = null;
  return {
    next() {
      const draw = list.shift();
      if (!draw || !hasDom()) return;
      if (!ctx) {
        const c = document.createElement('canvas');
        c.width = 1;
        c.height = 1;
        ctx = c.getContext('2d');
      }
      const k = view.dpr * view.scale;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      draw(ctx);
    },
    get left() {
      return list.length;
    },
  };
}

// Fotograma más cercano de un movimiento que se repite: devuelve un tiempo redondeado.
export function frameOf(t, period, frames) {
  const k = ((t / period) % 1 + 1) % 1;
  return (Math.floor(k * frames) / frames) * period;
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
