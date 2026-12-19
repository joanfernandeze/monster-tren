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

// Cuenta los píxeles con opacidad suficiente en un ImageData.data (RGBA).
export function countDirty(data, threshold = 40) {
  let n = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > threshold) n++;
  return n;
}

export function cleanFraction(initialDirty, nowDirty) {
  if (initialDirty <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - nowDirty / initialDirty));
}
