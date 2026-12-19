// Generador pseudoaleatorio con semilla (mulberry32): misma semilla, misma secuencia.
export function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

// Elemento i de una secuencia sin fin hecha de tandas: cada tanda trae los n índices (0..n-1) en un
// orden al azar, y nunca sale el mismo dos veces seguidas. Siempre igual para el mismo i y salt.
export function bagAt(i, n, salt = 0) {
  const raw = (cycle) => shuffle(createRng(cycle * 7919 + salt), Array.from({ length: n }, (_, k) => k));
  const cycle = Math.floor(i / n);
  const order = raw(cycle);
  if (n > 2 && order[0] === raw(cycle - 1)[n - 1]) [order[0], order[1]] = [order[1], order[0]];
  return order[((i % n) + n) % n];
}

export function shuffle(rng, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
