// Manchas de barro del tren y medición de lo limpio que está.
import { DIRT } from './config.js';

// Devuelve una lista nueva con hasta n manchas más (sin pasar de DIRT.max).
export function addSpots(spots, n, rng, train) {
  const out = spots.slice();
  for (let i = 0; i < n && out.length < DIRT.max; i++) {
    const p = train.pieces[Math.floor(rng() * train.pieces.length)];
    out.push({
      x: p.x + (rng() - 0.5) * p.w * 0.7,
      y: p.y + (rng() - 0.5) * p.h * 0.7,
      r: 22 + Math.floor(rng() * 19),
      seed: Math.floor(rng() * 1e6),
    });
  }
  return out;
}

// Opacidad a partir de la cual un píxel de barro cuenta como sucio.
export const DIRTY_ALPHA = 40;

// Cuenta los píxeles con opacidad suficiente en un ImageData.data (RGBA).
export function countDirty(data, threshold = DIRTY_ALPHA) {
  let n = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > threshold) n++;
  return n;
}

// Cuánto barro queda: suma de opacidades (lo casi transparente ya cuenta como limpio).
// Así el medidor sube poco a poco mientras se frota, no de golpe.
export function dirtAmount(data, floor = 16) {
  let n = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > floor) n += data[i];
  return n;
}

export function cleanFraction(initialDirty, nowDirty) {
  if (initialDirty <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - nowDirty / initialDirty));
}

// Opacidad que le queda al barro tras frotar con el cepillo durante unos segundos.
export function scrub(alpha, power, seconds) {
  return alpha * Math.exp(-power * seconds);
}
