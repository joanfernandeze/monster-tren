// Genera la vía de una partida: una lista de elementos ordenados por x.
// Elementos: { kind: 'coin', x, alt } | { kind: 'box', x, variant, coins } | { kind: 'rock', x }
//            { kind: 'ramp', x } | { kind: 'mud', x }
//            { kind: 'barrels', x, count, coins }   grupo de barriles rojos (fila de 2 o pirámide de 3)
//            { kind: 'rollbarrel', x, coins }       barril que rueda hacia el tren (moneda si lo salta)
//            { kind: 'animal', x, variant, coins }  animal que viene por la vía (moneda si lo salta)
//            { kind: 'cars', x, count, coins }      fila de coches tras una rampa (moneda por coche aplastado)
//            { kind: 'turbo', x, alt }              rayo: unos segundos de supervelocidad
//            { kind: 'fence', x, coins }            valla que corta el paso: dos golpes para romperla
//            { kind: 'trampoline' | 'barrier' | 'drawbridge' | 'cannon', x }   solo si opts.kinds los
//            trae (se estrenan en el mapa); detrás de trampolín y cañón queda sitio libre para volar
// Además deja libres dos tramos: la estación de mitad de vía (stopX) y el desvío (forkX, forkLen),
// donde el niño elige ir por el puente o por la cueva.
// Y esconde un huevo dorado (egg): flotando en el aire en un hueco ('air', hay que saltar a tiempo)
// o en uno de los dos caminos del desvío ('fork': solo está si se elige ese camino).
// opts.difficulty (0 → 1, vías del mapa): más o menos sitio entre obstáculo y obstáculo.
// opts.fork: false para una vía sin desvío (la del primer viaje).
// opts.kinds: cosas nuevas que ya pueden salir (levelKinds de levels.js).
import { TRACK, SIZES, RUN, GADGETS } from './config.js';
import { randInt, shuffle } from './rng.js';

// Bolsa de patrones: se sacan en orden aleatorio y, al vaciarse, se rellena. Así cada partida
// trae de todo (varios animales, barriles, rocas...) sin rachas raras.
const BAG = [
  'coins', 'coins', 'aircoins', 'ramp', 'box', 'box', 'barrels', 'rollbarrel',
  'animal', 'animal', 'rock', 'rock', 'mud', 'turbo', 'fence',
];
const COIN_PATTERNS = new Set(['coins', 'aircoins']);
export const GADGET_KINDS = Object.keys(GADGETS);
const ANIMAL_W = 150; // el animal más ancho
export const CAR_STEP = SIZES.car.w + 4; // de un coche al siguiente en una fila

export function barrelGroupSize(count) {
  const { w, h } = SIZES.barrel;
  return { w: w * 2 + 8, h: count === 3 ? h * 2 - 4 : h };
}

// Ancho que ocupa un elemento en el suelo.
export function itemWidth(it) {
  switch (it.kind) {
    case 'box': return SIZES.boxes[it.variant].w;
    case 'barrels': return barrelGroupSize(it.count).w;
    case 'rollbarrel': return SIZES.rollbarrel.w;
    case 'animal': return ANIMAL_W;
    case 'cars': return it.count * CAR_STEP - 4;
    case 'turbo': return SIZES.turbo.r * 2;
    case 'rock': return SIZES.rock.w;
    case 'ramp': return SIZES.ramp.w;
    case 'mud': return SIZES.mud.w;
    case 'fence': return SIZES.fence.w;
    default: return GADGETS[it.kind] ? GADGETS[it.kind].w : 0;
  }
}

// Hasta dónde llega un elemento (con el sitio para volar del trampolín y del cañón).
export function itemReach(it) {
  return itemWidth(it) + ((GADGETS[it.kind] && GADGETS[it.kind].tail) || 0);
}

export function potentialCoins(items) {
  return items.reduce((sum, it) => sum + (it.kind === 'coin' ? 1 : it.coins || 0), 0);
}

function allowed(kind, last, full, turbos, cfg) {
  if (full && COIN_PATTERNS.has(kind)) return false;
  if (kind === 'turbo' && turbos >= cfg.maxTurbos) return false;
  if (kind === 'rock' && (last === 'rock' || last === 'ramp')) return false;
  if ((kind === 'animal' || kind === 'fence' || GADGETS[kind]) && last === 'ramp') return false; // ahí aterriza el tren
  return true;
}

// La altura del huevo la pone run.js (depende de lo alto que es el tren y de lo que salta).
// forkOffset: entre los arcos de monedas del puente y entre dos gemas de la cueva.
export const EGG = { forkOffset: 2435, minGap: 520 };

export function generateTrack(rng, cfg = TRACK, opts = {}) {
  const { difficulty = 0.5, kinds = [], fork = true } = opts;
  const pool = [...BAG, ...kinds.filter((k) => GADGET_KINDS.includes(k))];
  const gapMin = Math.round(cfg.gapMin * (1.18 - 0.36 * difficulty));
  const gapMax = Math.round(cfg.gapMax * (1.18 - 0.36 * difficulty));
  const items = [];
  const end = cfg.length - cfg.bossZone;
  let x = cfg.start;
  let last = null;
  let coins = 0;
  let turbos = 0;
  let bag = [];
  let prevEnd = -Infinity; // dónde acaba lo último que se ha puesto
  // Parada de la estación de viajeros, a mitad de vía; alrededor no se pone nada.
  const stopX = Math.round(cfg.length / 2);
  // Desvío: unas veces antes de la estación y otras después.
  const forkX = !fork ? cfg.length * 10 : rng() < 0.5
    ? randInt(rng, 7000, stopX - cfg.stopClearBefore - cfg.forkLen - 1800)
    : randInt(rng, stopX + cfg.stopClearAfter + 2000, end - cfg.forkLen - 1500);
  const zones = [
    { start: stopX - cfg.stopClearBefore, end: stopX + cfg.stopClearAfter },
    { start: forkX - cfg.forkClearBefore, end: forkX + cfg.forkLen + cfg.forkClearAfter },
  ];
  const walk = { animal: RUN.animalWalkMax, rollbarrel: RUN.rollMax };
  const hits = (it, z) => it.x + itemReach(it) >= z.start && it.x - (walk[it.kind] || 0) <= z.end;

  function next(full) {
    const ok = (k) => allowed(k, last, full, turbos, cfg);
    if (!bag.some(ok)) bag = shuffle(rng, pool);
    const i = bag.findIndex(ok);
    return i >= 0 ? bag.splice(i, 1)[0] : 'mud';
  }

  while (x < end - 900) {
    const full = coins >= cfg.coinBudget;
    const before = items.length;
    const coinsBefore = coins;
    const kind = next(full);
    let width = 0;
    // Lo que anda hacia el tren necesita sitio para andar sin meterse en lo anterior.
    if (walk[kind]) x = Math.max(x, prevEnd + walk[kind] + 160);

    if (kind === 'coins' || kind === 'aircoins') {
      const alt = kind === 'coins' ? cfg.groundCoinAlt : cfg.airCoinAlt;
      for (let i = 0; i < 3; i++) items.push({ kind: 'coin', x: x + i * cfg.coinSpacing, alt });
      coins += 3;
      width = 2 * cfg.coinSpacing;
    } else if (kind === 'box') {
      const variant = randInt(rng, 0, SIZES.boxes.length - 1);
      const c = full ? 0 : randInt(rng, 2, 3);
      items.push({ kind: 'box', x, variant, coins: c });
      coins += c;
      width = SIZES.boxes[variant].w;
    } else if (kind === 'barrels') {
      const count = randInt(rng, 2, 3);
      const c = full ? 0 : randInt(rng, 2, 3);
      items.push({ kind: 'barrels', x, count, coins: c });
      coins += c;
      width = barrelGroupSize(count).w;
    } else if (kind === 'rollbarrel') {
      const c = full ? 0 : 1;
      items.push({ kind: 'rollbarrel', x, coins: c });
      coins += c;
      width = SIZES.rollbarrel.w;
    } else if (kind === 'animal') {
      const c = full ? 0 : 1;
      items.push({ kind: 'animal', x, variant: randInt(rng, 0, 5), coins: c });
      coins += c;
      width = ANIMAL_W;
    } else if (kind === 'rock') {
      items.push({ kind: 'rock', x });
      width = SIZES.rock.w;
    } else if (kind === 'ramp') {
      items.push({ kind: 'ramp', x });
      const rampEnd = x + SIZES.ramp.w;
      if (!full) {
        items.push({ kind: 'coin', x: rampEnd + 150, alt: cfg.rampCoinAlt });
        items.push({ kind: 'coin', x: rampEnd + 340, alt: cfg.rampCoinAlt });
        coins += 2;
      }
      let tail = 340;
      if (rng() < cfg.carChance) {
        // Coches donde aterriza el tren: ¡a aplastarlos!
        const count = randInt(rng, 2, 3);
        const c = coins < cfg.coinBudget ? count : 0;
        items.push({ kind: 'cars', x: rampEnd + cfg.carGap, count, coins: c });
        coins += c;
        tail = Math.max(tail, cfg.carGap + count * CAR_STEP);
      }
      width = SIZES.ramp.w + tail;
    } else if (kind === 'fence') {
      const c = full ? 0 : RUN.fenceCoins;
      items.push({ kind: 'fence', x, coins: c });
      coins += c;
      width = SIZES.fence.w;
    } else if (GADGETS[kind]) {
      const c = GADGETS[kind].coins && !full ? GADGETS[kind].coins : 0;
      items.push({ kind, x, coins: c });
      coins += c;
      width = GADGETS[kind].w + (GADGETS[kind].tail || 0);
    } else if (kind === 'turbo') {
      items.push({ kind: 'turbo', x, alt: cfg.turboAlt });
      turbos += 1;
      width = SIZES.turbo.r * 2;
    } else {
      items.push({ kind: 'mud', x });
      width = SIZES.mud.w;
    }

    const zone = zones.find((z) => items.slice(before).some((it) => hits(it, z)));
    if (zone) {
      // Se metía en la estación o en el desvío: se quita y se pone justo después (no se pierde).
      items.length = before;
      coins = coinsBefore;
      bag.unshift(kind);
      x = zone.end + RUN.rollMax + 50;
      prevEnd = zone.end;
      last = null;
      continue;
    }
    last = kind;
    prevEnd = Math.max(...items.slice(before).map((it) => it.x + itemWidth(it)), x + width);
    x += width + randInt(rng, gapMin, gapMax);
  }

  items.sort((a, b) => a.x - b.x);
  const egg = placeEgg(rng, items, zones, forkX, end, fork);
  return { length: cfg.length, items, bossX: cfg.length - cfg.bossFromEnd, stopX, forkX, forkLen: cfg.forkLen, egg };
}

// Sitio del huevo dorado.
function placeEgg(rng, items, zones, forkX, end, fork) {
  const walk = { animal: RUN.animalWalkMax, rollbarrel: RUN.rollMax };
  const gaps = [];
  let widest = { size: -Infinity, x: 5000 }; // el hueco más ancho, por si ninguno llega
  let reach = -Infinity; // hasta dónde llega lo de antes (una fila de coches va más allá de su moneda)
  for (let i = 1; i < items.length; i++) {
    reach = Math.max(reach, items[i - 1].x + itemReach(items[i - 1]));
    const a = reach;
    const b = items[i].x - (walk[items[i].kind] || 0);
    const mid = Math.round((a + b) / 2);
    const clear = zones.every((z) => mid < z.start - 300 || mid > z.end + 300);
    if (clear && mid > 4000 && mid < end - 1500) {
      if (b - a >= EGG.minGap) gaps.push(mid);
      if (b - a > widest.size) widest = { size: b - a, x: mid };
    }
  }
  if (!fork) return { where: 'air', x: gaps.length ? gaps[Math.floor(rng() * gaps.length)] : widest.x };
  if (gaps.length && rng() < 0.55) return { where: 'air', x: gaps[Math.floor(rng() * gaps.length)] };
  return { where: 'fork', route: rng() < 0.5 ? 'puente' : 'cueva', x: forkX + EGG.forkOffset };
}
