// La campaña: un camino de 32 paradas por los 8 mundos (4 en cada uno). En cada mundo salen las
// cuatro pantallas del juego, siempre en el mismo orden, así que nunca se repite la misma dos veces
// seguidas. Cada parada da hasta 3 estrellas: terminarla, hacerlo bien y encontrar el huevo dorado.
// Solo datos y reglas; el mapa se dibuja en scenes/map.js.

export const MAP_WORLDS = ['campo', 'bosque', 'desierto', 'selva', 'mar', 'nieve', 'caramelo', 'espacio'];

// run: el viaje en tren; cookie: cañón de galletas; numbers: tren de los números; rails: construir vías.
export const KINDS = ['run', 'cookie', 'numbers', 'rails'];
export const PER_WORLD = KINDS.length;

export const WORLD_NAMES = {
  campo: '¡El campo!', bosque: '¡El bosque!', desierto: '¡El desierto!', selva: '¡La selva!',
  mar: '¡El fondo del mar!', nieve: '¡La nieve!', caramelo: '¡El país de caramelo!', espacio: '¡El espacio!',
};

// Cosas nuevas de la vía del tren: en qué mundo aparecen por primera vez (y siguen después).
export const NEW_AT = { trampoline: 1, barrier: 2, cannon: 3, drawbridge: 4 };

export const LEVELS = MAP_WORLDS.flatMap((world, w) => KINDS.map((kind, k) => ({
  index: w * PER_WORLD + k,
  world,
  w,
  stage: k,
  kind,
  race: kind === 'run' && w % 2 === 1, // en los mundos pares, el viaje es una carrera
  difficulty: w / (MAP_WORLDS.length - 1), // 0 → 1
})));

export const STAR = { arrive: 1, mission: 2, egg: 4 };
export const MAX_STARS = LEVELS.length * 3;

const levelAt = (i) => LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i))];

// Cosas especiales que puede traer la vía de la parada i.
export function levelKinds(i) {
  return Object.keys(NEW_AT).filter((k) => NEW_AT[k] <= levelAt(i).w);
}

// Lo que se estrena en la parada i (para el cartel de "¡nuevo!" del mapa), o null.
export function newInLevel(i) {
  const lv = levelAt(i);
  return (lv.kind === 'run' && Object.keys(NEW_AT).find((k) => NEW_AT[k] === lv.w)) || null;
}

export const starCount = (bits) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);

export function totalStars(stars) {
  return Object.values(stars).reduce((n, b) => n + starCount(b), 0);
}

// Primera parada sin terminar. Si están todas, LEVELS.length.
export function firstOpen(stars) {
  let i = 0;
  while (i < LEVELS.length && (stars[i] & STAR.arrive)) i++;
  return i;
}

// reach: hasta dónde se había llegado con el mapa antiguo (eso sigue abierto).
export const isUnlocked = (stars, i, reach = 0) => i >= 0 && i < LEVELS.length && i <= Math.max(firstOpen(stars), reach);

// Trofeo de un mundo: 'none', 'silver' (todas sus paradas terminadas) o 'gold' (todas las estrellas).
export function trophy(stars, w) {
  const bits = Array.from({ length: PER_WORLD }, (_, k) => stars[w * PER_WORLD + k] || 0);
  if (bits.every((b) => b === 7)) return 'gold';
  if (bits.every((b) => b & STAR.arrive)) return 'silver';
  return 'none';
}

// Partidas de antes (24 vías de tren, 3 por mundo): sus estrellas pasan a la parada de tren de su
// mundo, y lo que ya estaba abierto sigue abierto.
export function migrateStars(old) {
  const OLD_PER = 3;
  const OLD_N = MAP_WORLDS.length * OLD_PER;
  const stars = {};
  let first = 0;
  while (first < OLD_N && (old[first] & 1)) first++;
  for (let i = 0; i < OLD_N; i++) {
    if (!(old[i] & 1)) continue;
    const to = Math.floor(i / OLD_PER) * PER_WORLD;
    stars[to] = (stars[to] || 0) | (old[i] & 7);
  }
  const w = Math.floor(first / OLD_PER);
  const reach = first >= OLD_N ? LEVELS.length - 1 : w * PER_WORLD + (first % OLD_PER ? 1 : 0);
  return { stars, reach };
}
