// Cañón de galletas: lógica pura (sin dibujo). El cañón lleva una galleta y hay que elegir al
// monstruito que la quiere. Cada mundo del mapa estrena un reto; los de antes se repasan.
import { pick, shuffle } from './rng.js';
import { tr, getLang, numberWord, cap } from './i18n.js';

export const ROUNDS = 8;
export const COOKIE_COINS = { first: 3, retry: 1, end: 10 };
export const GOOD_ROUNDS = 5; // aciertos a la primera para la segunda estrella

// El reto de cada mundo del mapa, en orden.
export const MODES = ['color', 'shape', 'size', 'shapecolor', 'mix', 'shadow', 'pattern', 'count'];

// Lo que dice el cartel del principio.
export const MODE_HELP = {
  color: 'Mira el color de la galleta y toca al monstruo de ese color.',
  shape: 'Mira la forma de la galleta y toca la boca que encaja.',
  size: 'Mira si la galleta es grande o pequeña y toca la boca que encaja.',
  shapecolor: 'Mira la forma y el color, y toca al monstruo que la quiere.',
  mix: 'Mezcla los dos colores y toca al monstruo del color que sale.',
  shadow: 'Busca la sombra de la galleta y tócala.',
  pattern: 'Mira la fila de galletas y toca la que viene después.',
  count: 'Cuenta las pepitas y toca el número.',
};

// es: nombre; f: en femenino (la galleta...). far: los que se confunden, que no salen juntos al principio.
export const COLORS = {
  rojo: { hex: '#e53935', name: 'rojo', f: 'roja', en: 'red', near: ['naranja', 'rosa'] },
  azul: { hex: '#1e88e5', name: 'azul', f: 'azul', en: 'blue', near: ['morado'] },
  amarillo: { hex: '#fdd835', name: 'amarillo', f: 'amarilla', en: 'yellow', near: ['naranja'] },
  verde: { hex: '#43a047', name: 'verde', f: 'verde', en: 'green', near: [] },
  naranja: { hex: '#fb8c00', name: 'naranja', f: 'naranja', en: 'orange', near: ['rojo', 'amarillo'] },
  morado: { hex: '#8e24aa', name: 'morado', f: 'morada', en: 'purple', near: ['azul', 'rosa'] },
  rosa: { hex: '#f06292', name: 'rosa', f: 'rosa', en: 'pink', near: ['rojo', 'morado'] },
  blanco: { hex: '#fafafa', name: 'blanco', f: 'blanca', en: 'white', near: [] },
};
export const COLOR_IDS = Object.keys(COLORS).filter((c) => c !== 'blanco');

export const SHAPES = {
  circulo: { name: 'círculo', g: 'm', en: 'circle' },
  cuadrado: { name: 'cuadrado', g: 'm', en: 'square' },
  triangulo: { name: 'triángulo', g: 'm', en: 'triangle' },
  estrella: { name: 'estrella', g: 'f', en: 'star' },
  corazon: { name: 'corazón', g: 'm', en: 'heart' },
  rombo: { name: 'rombo', g: 'm', en: 'diamond' },
};
export const SHAPE_IDS = Object.keys(SHAPES);

export const SIZES = {
  grande: { k: 1, name: 'grande', en: 'big' },
  mediana: { k: 0.72, name: 'mediana', en: 'medium' },
  pequena: { k: 0.46, name: 'pequeña', en: 'small' },
};
export const SIZE_IDS = Object.keys(SIZES);

// Mezclas de dos colores.
export const MIXES = [
  { a: 'rojo', b: 'amarillo', to: 'naranja' },
  { a: 'azul', b: 'amarillo', to: 'verde' },
  { a: 'rojo', b: 'azul', to: 'morado' },
  { a: 'rojo', b: 'blanco', to: 'rosa' },
];

// Galletas con forma de cosas, para buscar su sombra.
export const THINGS = ['pez', 'luna', 'flor', 'casa', 'coche', 'arbol', 'corona', 'nube', 'mariposa', 'pera'];

// Para forma y color juntos (menos combinaciones: cada una es una frase grabada).
export const PAIR_COLORS = ['rojo', 'azul', 'amarillo', 'verde'];
export const PAIR_SHAPES = ['circulo', 'cuadrado', 'triangulo', 'estrella', 'corazon'];
export const MAX_CHIPS = 9;

// ---------- Frases ----------
export function describe(mode, c) {
  const en = getLang() === 'en';
  const col = COLORS[c.color];
  const sh = SHAPES[c.shape];
  if (mode === 'color') return en ? `the ${col.en} cookie` : `la galleta ${col.f}`;
  if (mode === 'shape') return en ? `the ${sh.en} cookie` : `la galleta con forma de ${sh.name}`;
  if (mode === 'size') return en ? `the ${SIZES[c.size].en} cookie` : `la galleta ${SIZES[c.size].name}`;
  if (mode === 'shapecolor') {
    return en ? `the ${col.en} ${sh.en}` : `${sh.g === 'f' ? 'la' : 'el'} ${sh.name} ${sh.g === 'f' ? col.f : col.name}`;
  }
  return '';
}

export function questionOf(r) {
  if (r.mode === 'mix') {
    const n = (id) => (getLang() === 'en' ? COLORS[id].en : COLORS[id].name);
    return tr('{a} y {b}. ¿Qué color sale?', { a: cap(n(r.mix.a)), b: n(r.mix.b) });
  }
  if (r.mode === 'shadow') return tr('¿Cuál es la sombra de esta galleta?');
  if (r.mode === 'pattern') return tr('¿Qué galleta viene después?');
  if (r.mode === 'count') return tr('¿Cuántas pepitas tiene la galleta?');
  return tr('¿Quién quiere {x}?', { x: describe(r.mode, r.cookie) });
}

// Al acertar: se nombra lo aprendido.
export function yumText(r) {
  if (r.mode === 'mix') return tr('¡Ñam! ¡{X}!', { X: cap(getLang() === 'en' ? COLORS[r.mix.to].en : COLORS[r.mix.to].name) });
  if (r.mode === 'count') return tr('¡Ñam! ¡{X}!', { X: cap(numberWord(r.cookie.chips)) });
  if (r.mode === 'shadow' || r.mode === 'pattern') return tr('¡Muy bien!');
  return tr('¡Ñam! ¡{X}!', { X: cap(describe(r.mode, r.cookie)) });
}

// Al fallar, el monstruo dice lo que quiere él.
export function yuckText(r, m) {
  if (['color', 'shape', 'size', 'shapecolor'].includes(r.mode)) return tr('¡Puaj! Yo quiero {x}.', { x: describe(r.mode, m) });
  return tr('¡Puaj! Esa no. ¡Prueba otra vez!');
}

// ---------- Rondas ----------
// Los retos de una misión: el del mundo y, a mitad y casi al final, un repaso de los anteriores.
export function missionModes(rng, w) {
  const main = MODES[Math.max(0, Math.min(MODES.length - 1, w))];
  return Array.from({ length: ROUNDS }, (_, i) => (w > 0 && (i === 3 || i === 6) ? MODES[Math.floor(rng() * w)] : main));
}

function pickColors(rng, n, pool = COLOR_IDS, easy = true) {
  const out = [];
  for (const c of shuffle(rng, pool)) {
    if (out.length === n) break;
    if (easy && out.some((o) => COLORS[o].near.includes(c))) continue;
    out.push(c);
  }
  for (const c of shuffle(rng, pool)) if (out.length < n && !out.includes(c)) out.push(c);
  return out;
}

// Series: qué elemento va en cada sitio.
const PATTERNS = { AB: [0, 1], ABB: [0, 1, 1], AAB: [0, 0, 1], ABC: [0, 1, 2] };

// Rojo y verde: los colores que más se confunden (daltonismo). No se piden uno contra otro.
const CONFUSED = { rojo: 'verde', verde: 'rojo' };

// Una ronda. i: 0..7 (las primeras, más fáciles). n: cuántos monstruos. prev: la anterior.
// sharp: va sobrado, así que las otras opciones se parecen más a la buena.
export function makeRound(rng, mode, { i = 0, w = 0, n = 3, prev = null, sharp = false } = {}) {
  const easy = (w < 3 || i < 2) && !sharp;
  let right;
  let wrong;
  const r = { mode, cookie: null, monsters: [], mix: null, seq: null };
  const base = { color: 'amarillo', shape: 'circulo', size: 'grande', thing: null, chips: 0, digit: null };
  const same = (c) => prev && prev.mode === mode && prev.key === c;
  const first = (list) => list.find((c) => !same(c)) || list[0];

  if (mode === 'color') {
    const key = first(shuffle(rng, COLOR_IDS));
    const others = pickColors(rng, 6, COLOR_IDS.filter((c) => c !== key && c !== CONFUSED[key] && !(easy && COLORS[key].near.includes(c))), false);
    if (sharp) others.sort((a, b) => COLORS[key].near.includes(b) - COLORS[key].near.includes(a));
    right = { ...base, color: key };
    wrong = others.map((c) => ({ ...base, color: c }));
    r.key = key;
  } else if (mode === 'shape') {
    const key = first(shuffle(rng, SHAPE_IDS));
    const color = pick(rng, COLOR_IDS);
    // Rombo y cuadrado se parecen: juntos solo cuando ya se sabe.
    const clash = { rombo: 'cuadrado', cuadrado: 'rombo' }[key];
    right = { ...base, shape: key, color };
    wrong = shuffle(rng, SHAPE_IDS.filter((s) => s !== key && !(easy && s === clash))).sort((a, b) => sharp * ((b === clash) - (a === clash))).map((s) => ({ ...base, shape: s, color }));
    r.key = key;
  } else if (mode === 'size') {
    const pool = i < 2 ? ['grande', 'pequena'] : SIZE_IDS;
    const key = first(shuffle(rng, pool));
    const shape = pick(rng, SHAPE_IDS);
    const color = pick(rng, COLOR_IDS);
    right = { ...base, size: key, shape, color };
    wrong = shuffle(rng, pool.filter((s) => s !== key)).map((s) => ({ ...base, size: s, shape, color }));
    r.key = key;
  } else if (mode === 'shapecolor') {
    const [c1, c2] = shuffle(rng, PAIR_COLORS);
    const [s1, s2] = shuffle(rng, PAIR_SHAPES);
    right = { ...base, color: c1, shape: s1 };
    // Los otros comparten el color o la forma: hay que mirar las dos cosas.
    wrong = [{ ...base, color: c2, shape: s1 }, { ...base, color: c1, shape: s2 }];
    r.key = `${c1}|${s1}`;
  } else if (mode === 'mix') {
    const mix = first(shuffle(rng, MIXES.map((m) => m.to)));
    r.mix = MIXES.find((m) => m.to === mix);
    right = { ...base, color: mix };
    wrong = shuffle(rng, COLOR_IDS.filter((c) => c !== mix && c !== r.mix.a && c !== r.mix.b)).map((c) => ({ ...base, color: c }));
    // Una de las falsas es uno de los dos colores de la mezcla (el error típico).
    if (i >= 3) wrong = [{ ...base, color: rng() < 0.5 || r.mix.b === 'blanco' ? r.mix.a : r.mix.b }, ...wrong];
    r.key = mix;
  } else if (mode === 'shadow') {
    const key = first(shuffle(rng, THINGS));
    const color = pick(rng, COLOR_IDS);
    right = { ...base, thing: key, color };
    wrong = shuffle(rng, THINGS.filter((s) => s !== key)).map((s) => ({ ...base, thing: s, color }));
    r.key = key;
  } else if (mode === 'pattern') {
    const kind = i < 4 ? 'AB' : pick(rng, ['ABB', 'AAB', 'ABC']);
    const by = rng() < 0.6 ? 'color' : 'shape';
    const vals = by === 'color' ? pickColors(rng, 3) : shuffle(rng, SHAPE_IDS.filter((s) => s !== 'rombo')).slice(0, 3);
    const color = pick(rng, COLOR_IDS);
    const el = (k) => (by === 'color' ? { ...base, color: vals[k] } : { ...base, shape: vals[k], color });
    const p = PATTERNS[kind];
    const len = kind === 'AB' ? 4 + Math.floor(rng() * 2) : p.length + 2 + Math.floor(rng() * 2);
    r.seq = Array.from({ length: len }, (_, k) => el(p[k % p.length]));
    const next = p[len % p.length];
    right = el(next);
    wrong = [0, 1, 2].filter((k) => k !== next).map(el);
    r.key = `${kind}|${by}|${vals.join()}|${len}`;
  } else {
    const top = Math.min(MAX_CHIPS, 4 + i);
    const nums = Array.from({ length: top }, (_, k) => k + 1).filter((k) => k >= (w >= 7 ? 3 : 1) && !same(String(k)));
    const key = pick(rng, nums);
    const color = pick(rng, ['rosa', 'amarillo', 'verde', 'naranja']);
    right = { ...base, color, chips: key, digit: key };
    const cand = shuffle(rng, [key - 2, key - 1, key + 1, key + 2].filter((k) => k >= 1 && k <= MAX_CHIPS));
    if (sharp) cand.sort((a, b) => Math.abs(a - key) - Math.abs(b - key));
    const palette = shuffle(rng, COLOR_IDS);
    right.body = palette[0];
    wrong = cand.map((k, j) => ({ ...base, digit: k, body: palette[(j + 1) % palette.length] }));
    r.key = String(key);
  }
  if (same(r.key)) return makeRound(rng, mode, { i, w, n, prev, sharp }); // dos veces seguidas la misma, no
  r.cookie = { ...right };
  r.monsters = shuffle(rng, [{ ...right, right: true }, ...wrong.slice(0, n - 1).map((m) => ({ ...m, right: false }))]);
  return r;
}

// ¿Quiere este monstruo la galleta? (lo mismo que right, comprobado con sus datos)
export function fits(r, m) {
  if (r.mode === 'color' || r.mode === 'mix') return m.color === r.cookie.color;
  if (r.mode === 'shape') return m.shape === r.cookie.shape;
  if (r.mode === 'size') return m.size === r.cookie.size;
  if (r.mode === 'shadow') return m.thing === r.cookie.thing;
  if (r.mode === 'count') return m.digit === r.cookie.chips;
  return m.shape === r.cookie.shape && m.color === r.cookie.color;
}
