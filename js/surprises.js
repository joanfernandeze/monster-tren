// Sorpresas de la vía: dos por partida, en sitios al azar (nunca en la estación, el desvío ni el jefe).
//   lluvia: llueven monedas delante del tren.
//   dino:   un dinosaurio gigante (y simpático) persigue al tren, que corre a toda velocidad.
//   noche:  se hace de noche un rato y el tren enciende los faros.
import { EXTRAS } from './config.js';
import { shuffle } from './rng.js';

export const SURPRISES = ['lluvia', 'dino', 'noche'];
const LONG = { lluvia: 2000, dino: 4000, noche: EXTRAS.nightLen }; // tramo de vía que ocupa cada una

// Tramos donde puede caer una sorpresa: lejos del principio, de la estación, del desvío y del jefe.
export function freeSpans(track) {
  const blocked = [
    [-Infinity, 3000],
    [track.stopX - 5000, track.stopX + 2000],
    [track.forkX - EXTRAS.forkSign - 800, track.forkX + track.forkLen + 600],
    [track.bossX - 4500, Infinity],
  ].sort((a, b) => a[0] - b[0]);
  const spans = [];
  let from = -Infinity;
  for (const [a, b] of blocked) {
    if (a > from) spans.push([from, a]);
    from = Math.max(from, b);
  }
  return spans.filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
}

// Si la primera cae en mal sitio y no cabe la segunda, se vuelve a probar.
export function planSurprises(rng, track) {
  let plan = [];
  for (let i = 0; i < 30 && plan.length < 2; i++) plan = tryPlan(rng, track);
  return plan;
}

function tryPlan(rng, track) {
  const kinds = shuffle(rng, SURPRISES).slice(0, 2);
  const spans = freeSpans(track);
  const out = [];
  for (const kind of kinds) {
    // Sitios posibles: dentro de un tramo libre y a 2500 de la otra sorpresa.
    const ok = spans
      .map(([a, b]) => [a, b - LONG[kind]])
      .filter(([a, b]) => b > a)
      .flatMap(([a, b]) => {
        const parts = [[a, b]];
        for (const o of out) {
          const lo = o.x - LONG[kind] - 2500;
          const hi = o.x + LONG[o.kind] + 2500;
          for (let i = parts.length - 1; i >= 0; i--) {
            const [pa, pb] = parts[i];
            if (hi <= pa || lo >= pb) continue;
            parts.splice(i, 1, ...[[pa, lo], [hi, pb]].filter(([u, v]) => v > u));
          }
        }
        return parts;
      });
    const total = ok.reduce((n, [a, b]) => n + (b - a), 0);
    if (total <= 0) continue;
    let r = rng() * total;
    for (const [a, b] of ok) {
      if (r <= b - a) {
        out.push({ kind, x: Math.round(a + r), len: LONG[kind] });
        break;
      }
      r -= b - a;
    }
  }
  return out.sort((p, q) => p.x - q.x);
}
