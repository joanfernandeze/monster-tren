// Mapa de vías: un camino de 24 vías por los 8 mundos (3 en cada uno). Cada vía terminada abre la
// siguiente, que es un poco más difícil y a veces trae algo nuevo. En cada vía hay 3 estrellas:
// llegar a la estación, cumplir la misión y encontrar el huevo dorado escondido.
// Solo datos y reglas; el mapa se dibuja en scenes/map.js.

export const MAP_WORLDS = ['campo', 'bosque', 'desierto', 'selva', 'mar', 'nieve', 'caramelo', 'espacio'];
export const PER_WORLD = 3;

// Cosas nuevas de la vía que aparecen por primera vez en una vía del mapa (y siguen después).
export const NEW_AT = { trampoline: 3, barrier: 6, cannon: 9, drawbridge: 12 };

export const LEVELS = MAP_WORLDS.flatMap((world, w) => Array.from({ length: PER_WORLD }, (_, k) => {
  const index = w * PER_WORLD + k;
  return {
    index,
    world,
    stage: k, // 0, 1, 2 dentro de su mundo; la última es la más difícil
    race: k === 1, // la del medio de cada mundo es carrera contra el tren rival
    difficulty: index / (MAP_WORLDS.length * PER_WORLD - 1), // 0 → 1
  };
}));

export const STAR = { arrive: 1, mission: 2, egg: 4 };
export const MAX_STARS = LEVELS.length * 3;

// Cosas especiales que puede traer la vía i (las que ya han aparecido hasta ella).
export function levelKinds(i) {
  return Object.keys(NEW_AT).filter((k) => NEW_AT[k] <= i);
}

// Lo que se estrena en la vía i (para el cartel de "¡nuevo!" del mapa), o null.
export function newInLevel(i) {
  return Object.keys(NEW_AT).find((k) => NEW_AT[k] === i) || null;
}

export const starCount = (bits) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);

export function totalStars(stars) {
  return Object.values(stars).reduce((n, b) => n + starCount(b), 0);
}

// Primera vía sin terminar: hasta ella se puede jugar. Si están todas, LEVELS.length.
export function firstOpen(stars) {
  let i = 0;
  while (i < LEVELS.length && (stars[i] & STAR.arrive)) i++;
  return i;
}

export const isUnlocked = (stars, i) => i >= 0 && i < LEVELS.length && i <= firstOpen(stars);

// Trofeo de un mundo: 'none', 'silver' (sus 3 vías terminadas) o 'gold' (las 9 estrellas).
export function trophy(stars, w) {
  const bits = Array.from({ length: PER_WORLD }, (_, k) => stars[w * PER_WORLD + k] || 0);
  if (bits.every((b) => b === 7)) return 'gold';
  if (bits.every((b) => b & STAR.arrive)) return 'silver';
  return 'none';
}
