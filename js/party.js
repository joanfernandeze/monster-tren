// Fiesta al llegar a la estación: globos que suben y se explotan con el dedo.
// Lógica pura (sin dibujo) para poder probarla.
import { shuffle } from './rng.js';

const COLORS = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00', '#ec407a', '#00acc1'];

export function createParty(W, H, rng, count = 8) {
  // Cada globo sale de un carril distinto, en orden aleatorio y escalonados.
  const order = shuffle(rng, Array.from({ length: count }, (_, i) => i));
  const balloons = order.map((lane, i) => ({
    x: W * (0.14 + 0.72 * ((lane + 0.5) / count)) + (rng() - 0.5) * W * 0.05,
    y: H + 60 + rng() * 80 + i * 55,
    vy: 120 + rng() * 40,
    r: 46,
    color: COLORS[lane % COLORS.length],
    phase: rng() * Math.PI * 2,
    sx: 0,
    popped: false,
    gone: false,
  }));
  let t = 0;
  let popped = 0;

  return {
    balloons,
    update(dt) {
      t += dt;
      for (const b of balloons) {
        if (b.popped || b.gone) continue;
        b.y -= b.vy * dt;
        b.sx = Math.sin(t * 2 + b.phase) * 14; // se mecen
        if (b.y < -b.r * 3) b.gone = true;
      }
    },
    // Explota el globo más cercano al dedo (zona generosa). Devuelve el globo o null.
    pop(x, y) {
      let best = null;
      let bestD = Infinity;
      for (const b of balloons) {
        if (b.popped || b.gone) continue;
        const d = Math.hypot(x - (b.x + b.sx), y - b.y);
        if (d <= b.r * 1.5 && d < bestD) {
          best = b;
          bestD = d;
        }
      }
      if (best) {
        best.popped = true;
        popped += 1;
      }
      return best;
    },
    get popped() {
      return popped;
    },
    get done() {
      return balloons.every((b) => b.popped || b.gone);
    },
  };
}
