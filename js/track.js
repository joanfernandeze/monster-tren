// Genera la vía de una partida: una lista de elementos ordenados por x.
// Elementos: { kind: 'coin', x, alt } | { kind: 'box', x, variant, coins } | { kind: 'rock', x }
//            { kind: 'ramp', x } | { kind: 'mud', x }
import { TRACK, SIZES } from './config.js';
import { randInt } from './rng.js';

const PATTERNS = [
  { kind: 'coins', weight: 2, coins: true },
  { kind: 'aircoins', weight: 1.5, coins: true },
  { kind: 'box', weight: 2, coins: false }, // las cajas siempre pueden salir; sus monedas respetan el tope
  { kind: 'rock', weight: 2, coins: false },
  { kind: 'ramp', weight: 1.2, coins: true },
  { kind: 'mud', weight: 2, coins: false },
];

function choosePattern(rng, allowed) {
  const total = allowed.reduce((sum, p) => sum + p.weight, 0);
  let r = rng() * total;
  for (const p of allowed) {
    r -= p.weight;
    if (r <= 0) return p;
  }
  return allowed[allowed.length - 1];
}

export function potentialCoins(items) {
  return items.reduce((sum, it) => sum + (it.kind === 'coin' ? 1 : it.kind === 'box' ? it.coins : 0), 0);
}

export function generateTrack(rng, cfg = TRACK) {
  const items = [];
  const end = cfg.length - cfg.endMargin;
  let x = cfg.start;
  let last = null;
  let coins = 0;

  while (x < end) {
    const full = coins >= cfg.coinBudget;
    const allowed = PATTERNS.filter((p) => {
      if (p.coins && full) return false;
      if (p.kind === 'rock' && (last === 'rock' || last === 'ramp')) return false;
      return true;
    });
    const pattern = choosePattern(rng, allowed);
    let width = 0;

    if (pattern.kind === 'coins' || pattern.kind === 'aircoins') {
      const alt = pattern.kind === 'coins' ? cfg.groundCoinAlt : cfg.airCoinAlt;
      for (let i = 0; i < 3; i++) items.push({ kind: 'coin', x: x + i * cfg.coinSpacing, alt });
      coins += 3;
      width = 2 * cfg.coinSpacing;
    } else if (pattern.kind === 'box') {
      const variant = randInt(rng, 0, SIZES.boxes.length - 1);
      const c = full ? 0 : randInt(rng, 2, 3);
      items.push({ kind: 'box', x, variant, coins: c });
      coins += c;
      width = SIZES.boxes[variant].w;
    } else if (pattern.kind === 'rock') {
      items.push({ kind: 'rock', x });
      width = SIZES.rock.w;
    } else if (pattern.kind === 'ramp') {
      items.push({ kind: 'ramp', x });
      const rampEnd = x + SIZES.ramp.w;
      items.push({ kind: 'coin', x: rampEnd + 150, alt: cfg.rampCoinAlt });
      items.push({ kind: 'coin', x: rampEnd + 340, alt: cfg.rampCoinAlt });
      coins += 2;
      width = SIZES.ramp.w + 340;
    } else {
      items.push({ kind: 'mud', x });
      width = SIZES.mud.w;
    }

    last = pattern.kind;
    x += width + randInt(rng, cfg.gapMin, cfg.gapMax);
  }

  items.sort((a, b) => a.x - b.x);
  return { length: cfg.length, items };
}
