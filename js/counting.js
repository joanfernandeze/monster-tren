// Tren de los Números: lógica pura (sin dibujo) del segundo juego. Niveles, preguntas, piedras
// con números para elegir, números aprendidos y los finales cuando el tren se cae a un hueco.
// Diseño: docs/superpowers/specs/2026-12-21-tren-de-los-numeros-design.md
import { pick, shuffle } from './rng.js';
import { tr, getLang, numberWord, cap } from './i18n.js';

export { numberWord };

export const MAX_NUM = 20;
export const LEARN_AT = 3; // aciertos a la primera para que un número cuente como aprendido
export const GAPS_PER_TRIP = 8;
export const SKILL = { up: 0.34, down: 0.5, max: 9.99 };
// Cada viaje: empieza fácil, sube, descansa y acaba con un reto (se suma al nivel).
export const TRIP_WAVE = [-2, -1, 0, -1, 0, 1, -1, 1];
export const COUNT_COINS = { first: 3, retry: 1, trip: 10 };

// max: hasta qué número; count: cuántas cosas como mucho para contar; add: suma más alta.
export const NUM_LEVELS = [
  { max: 3, count: 3, types: ['find', 'count'] },
  { max: 5, count: 5, types: ['find', 'count'] },
  { max: 5, count: 5, types: ['find', 'count', 'next'] },
  { max: 6, count: 6, add: 4, types: ['find', 'count', 'next', 'add'] },
  { max: 8, count: 8, add: 6, types: ['find', 'count', 'next', 'add'] },
  { max: 10, count: 10, add: 8, types: ['find', 'count', 'next', 'add'] },
  { max: 10, count: 10, add: 10, types: ['find', 'count', 'next', 'add'] },
  { max: 12, count: 10, add: 10, types: ['find', 'count', 'next', 'add'] },
  { max: 15, count: 10, add: 10, types: ['find', 'count', 'next', 'add'] },
  { max: 20, count: 10, add: 10, types: ['find', 'count', 'next', 'add'] },
];

// Lo que se cuenta: animales que ya existen en el juego, con su nombre para la voz.
export const COUNT_THINGS = [
  { id: 'vaca', one: 'vaca', many: 'vacas', g: 'f', en: ['cow', 'cows'] },
  { id: 'oveja', one: 'oveja', many: 'ovejas', g: 'f', en: ['sheep', 'sheep'] },
  { id: 'cerdo', one: 'cerdito', many: 'cerditos', g: 'm', en: ['piggy', 'piggies'] },
  { id: 'pinguino', one: 'pingüino', many: 'pingüinos', g: 'm', en: ['penguin', 'penguins'] },
  { id: 'conejo', one: 'conejito', many: 'conejitos', g: 'm', en: ['bunny', 'bunnies'] },
  { id: 'pulpo', one: 'pulpo', many: 'pulpos', g: 'm', en: ['octopus', 'octopuses'] },
  { id: 'cangrejo', one: 'cangrejo', many: 'cangrejos', g: 'm', en: ['crab', 'crabs'] },
  { id: 'oso', one: 'osito', many: 'ositos', g: 'm', en: ['bear', 'bears'] },
];
// Para sumar, solo algunos (hay que grabar una frase por cada suma).
export const ADD_THINGS = COUNT_THINGS.filter((t) => ['vaca', 'cerdo', 'pinguino'].includes(t.id));

// Números que se confunden con facilidad (para las piedras falsas de "buscar", más adelante).
const LOOKALIKE = { 6: [9], 9: [6], 2: [5], 5: [2], 1: [7], 7: [1], 3: [8], 8: [3] };

export function levelOf(skill) {
  return Math.max(0, Math.min(NUM_LEVELS.length - 1, Math.floor(skill)));
}

// Nivel de la pregunta i del viaje (la ola), que nunca pasa más de uno por encima del de verdad.
export function questionLevel(skill, i) {
  const base = levelOf(skill);
  return Math.max(0, Math.min(NUM_LEVELS.length - 1, base + TRIP_WAVE[i % TRIP_WAVE.length]));
}

// ¿Está aprendido el número n? (nums: aciertos a la primera de cada número)
export function isLearned(nums, n) {
  return (nums[n] || 0) >= LEARN_AT;
}

export function learnedUpTo(nums, top) {
  for (let n = 1; n <= top; n++) if (!isLearned(nums, n)) return false;
  return true;
}

// Elige el número de la respuesta entre lo y hi: pesan más los recién abiertos por el nivel y los
// menos sabidos; nunca el mismo que la pregunta anterior (si hay donde elegir).
function pickTarget(rng, lo, hi, { nums = {}, fresh = 0, avoid = null } = {}) {
  const pool = [];
  for (let n = lo; n <= hi; n++) {
    if (n === avoid && hi > lo) continue;
    const w = 1 + (n > fresh ? 3 : 0) + 2 / (1 + (nums[n] || 0));
    pool.push([n, w]);
  }
  let r = rng() * pool.reduce((a, [, w]) => a + w, 0);
  for (const [n, w] of pool) {
    r -= w;
    if (r <= 0) return n;
  }
  return pool[pool.length - 1][0];
}

// Tres piedras: la buena y dos falsas, desordenadas.
export function makeOptions(rng, type, answer, max, level) {
  const top = type === 'find' ? Math.max(max, answer, 3) : Math.max(max, answer + 2, 3);
  const wrong = new Set();
  const add = (n) => {
    if (n >= 1 && n <= MAX_NUM && n !== answer && wrong.size < 2) wrong.add(n);
  };
  if (type === 'find') {
    if (level >= 3) {
      for (const n of LOOKALIKE[answer] || []) if (n <= top) add(n);
      if (answer > 10) add(answer - 10); // 13 y 3
      else if (answer + 10 <= top) add(answer + 10);
    }
    // Al principio, números que se parecen poco: lejos de la buena.
    const far = [];
    for (let n = 1; n <= top; n++) if (Math.abs(n - answer) >= (level < 3 ? 2 : 1)) far.push(n);
    for (const n of shuffle(rng, far)) add(n);
  } else {
    // Contar, sumar, después: números cercanos, para que haga falta contar.
    for (const ring of [[-1, 1], [-2, 2], [-3, 3]]) for (const d of shuffle(rng, ring)) add(answer + d);
  }
  for (let n = 1; wrong.size < 2; n++) add(n);
  return shuffle(rng, [answer, ...wrong]);
}

// Una pregunta para la posición i del viaje. prev: la pregunta anterior (para no repetir).
// Devuelve { type, answer, options, level, a?, b?, thing?, seq? }.
export function makeQuestion(rng, { skill = 0, nums = {}, i = 0, prev = null } = {}) {
  const level = questionLevel(skill, i);
  const L = NUM_LEVELS[level];
  const fresh = level > 0 ? NUM_LEVELS[level - 1].max : 0;
  const types = L.types.filter((t) => t !== (prev && prev.type) || L.types.length === 1);
  const type = pick(rng, types);
  const avoid = prev ? prev.answer : null;
  const q = { type, level };
  if (type === 'find') {
    q.answer = pickTarget(rng, 1, L.max, { nums, fresh, avoid });
  } else if (type === 'count') {
    q.answer = pickTarget(rng, 1, L.count, { nums, fresh: Math.min(fresh, L.count - 1), avoid });
    q.thing = pick(rng, COUNT_THINGS);
  } else if (type === 'next') {
    q.answer = pickTarget(rng, 2, L.max, { nums, fresh, avoid });
    q.seq = [];
    for (let n = Math.max(1, q.answer - 3); n < q.answer; n++) q.seq.push(n);
  } else {
    q.answer = pickTarget(rng, 2, L.add, { nums, fresh: Math.min(fresh, L.add - 1), avoid });
    q.a = 1 + Math.floor(rng() * (q.answer - 1));
    q.b = q.answer - q.a;
    q.thing = pick(rng, ADD_THINGS);
  }
  q.options = makeOptions(rng, type, q.answer, L.max, level);
  return q;
}

// Lo que se dice en voz alta para preguntar.
export function questionText(q) {
  const w = numberWord;
  if (q.type === 'find') return tr('¿Dónde está el {w}?', { w: w(q.answer) });
  if (getLang() === 'en') {
    if (q.type === 'count') return `How many ${q.thing.en[1]} are there?`;
    if (q.type === 'next') return `${cap(q.seq.map((n) => w(n)).join(', '))}... what comes next?`;
    return `${cap(w(q.a))} ${q.thing.en[q.a === 1 ? 0 : 1]} and ${w(q.b)} more. How many is that?`;
  }
  if (q.type === 'count') return `¿Cuánt${q.thing.g === 'f' ? 'as' : 'os'} ${q.thing.many} hay?`;
  if (q.type === 'next') return `${cap(q.seq.map((n) => w(n)).join(', '))}... ¿y después?`;
  const t = q.thing;
  const first = q.a === 1 ? `${t.g === 'f' ? 'Una' : 'Un'} ${t.one}` : `${cap(w(q.a))} ${t.many}`;
  return `${first} y ${w(q.b, t.g)} más. ¿Cuánt${t.g === 'f' ? 'as' : 'os'} son?`;
}

// Cuántas cosas se cuentan en voz alta en la ayuda (contar juntos), o null si no hay que contar.
export function helpCount(q) {
  if (q.type === 'count' || q.type === 'add' || q.type === 'next') return q.answer;
  return null;
}

// Nueva habilidad tras responder (solo cuenta la primera vez que se contesta cada pregunta).
export function nextSkill(skill, correct) {
  const s = correct ? skill + SKILL.up : skill - SKILL.down;
  return Math.max(0, Math.min(SKILL.max, s));
}

// ¿Se dibujan los puntos en el tablero de «¿dónde está el…?»? Tras un fallo, para ver cuántos son,
// y desde el principio si la voz está apagada (si no, no hay forma de saber qué se pide).
export const findDots = ({ q, tries, muted }) => q.type === 'find' && (tries > 0 || muted);

// Los 12 huecos donde se puede caer el tren. motion: sink (se hunde), bounce (bota), launch
// (sale disparado y vuelve a caer), float (cae al cielo). tint: color de las manchas que le quedan.
// rescue: quién lo saca (helicóptero o globos). say: lo que se dice al caer.
export const ENDINGS = [
  { id: 'volcan', motion: 'launch', tint: '#263238', sound: 'boom', say: '¡Uy! ¡Al volcán! ¡Qué calor!' },
  { id: 'mar', motion: 'launch', tint: null, sound: 'splash', say: '¡Al agua! ¡Hola, ballena!' },
  { id: 'barro', motion: 'sink', tint: '#6d4c2f', sound: 'splash', say: '¡Al barro! ¡Qué sucio!' },
  { id: 'nieve', motion: 'sink', tint: '#ffffff', sound: 'crunch', say: '¡A la nieve! ¡Brrr, qué frío!' },
  { id: 'gelatina', motion: 'bounce', tint: '#66bb6a', sound: 'boing', say: '¡Boing, boing! ¡Gelatina!' },
  { id: 'nubes', motion: 'float', tint: null, sound: 'whoosh', say: '¡Al cielo! ¡Menos mal que hay globos!', rescue: 'balloons' },
  { id: 'telarana', motion: 'bounce', tint: '#eceff1', sound: 'boing', say: '¡Una telaraña! ¡Hola, araña!' },
  { id: 'pajar', motion: 'sink', tint: '#fdd835', sound: 'crunch', say: '¡Al pajar! ¡Cocoricó!' },
  { id: 'tarta', motion: 'sink', tint: '#fff8e1', sound: 'splash', say: '¡A la tarta! ¡Ñam, ñam!' },
  { id: 'bolas', motion: 'sink', tint: null, sound: 'pop', say: '¡A la piscina de bolas!' },
  { id: 'miel', motion: 'sink', tint: '#ffb300', sound: 'blub', say: '¡A la miel! ¡Qué pegajoso! ¡Bzzz!' },
  { id: 'burbujas', motion: 'sink', tint: '#e1f5fe', sound: 'blub', say: '¡Al baño de burbujas! ¡Qué limpio!' },
];

export const ENDING_IDS = ENDINGS.map((e) => e.id);

// Los huecos de un viaje: sin repetirse.
export function tripEndings(rng, n = GAPS_PER_TRIP) {
  return shuffle(rng, ENDING_IDS).slice(0, n);
}

// Color de cada número (el mismo en todo el juego, para ayudar a reconocerlo).
const NUM_COLORS = ['#00897b', '#e53935', '#fb8c00', '#fdd835', '#43a047', '#00acc1', '#1e88e5', '#8e24aa', '#ec407a', '#6d4c41'];
export function numColor(n) {
  return NUM_COLORS[n % 10];
}
