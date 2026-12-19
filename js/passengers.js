// Viajeros de la estación de mitad de vía: esperan en el andén y el niño los arrastra al vagón.
// Coordenadas del mundo de la vía: x hacia la derecha, y respecto al suelo (negativo hacia arriba).
// Cada viajero se mide por su centro (x, y).
const GRAB_R = 120; // radio generoso para cogerlos con el dedo
const DROP_MARGIN = 80; // vale soltarlos un poco fuera del vagón

export function createBoarding(slots, species) {
  return {
    list: slots.map((sl, i) => ({
      species: species[i % species.length],
      x: sl.x,
      y: sl.y,
      homeX: sl.x,
      homeY: sl.y,
      state: 'wait',
      seat: null,
    })),
  };
}

export function grabPassenger(b, x, y) {
  let best = null;
  let bestD = GRAB_R;
  for (const p of b.list) {
    if (p.state !== 'wait') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) {
      best = p;
      bestD = d;
    }
  }
  if (best) best.state = 'held';
  return best;
}

// wagons: [{ x, y, w, h }] con x, y la esquina de arriba a la izquierda.
export function dropPassenger(b, p, x, y, wagons) {
  const inside = wagons.some((w) => x >= w.x - DROP_MARGIN && x <= w.x + w.w + DROP_MARGIN
    && y >= w.y - DROP_MARGIN && y <= w.y + w.h + DROP_MARGIN);
  if (inside) {
    p.state = 'boarded';
    p.seat = b.list.filter((q) => q.state === 'boarded' && q !== p).length;
    p.x = x;
    p.y = y;
    return true;
  }
  p.state = 'wait';
  p.x = p.homeX;
  p.y = p.homeY;
  return false;
}

export function allBoarded(b) {
  return b.list.every((p) => p.state === 'boarded');
}

export const PLATFORM_H = 30; // alto del andén
const CELL = 170; // sitio que necesita cada viajero en el andén

// Huecos del andén entre L y R (x del mundo). Si no caben los 4 en fila (tablet, trenes largos),
// van en dos filas: dos en el andén y dos delante, en el suelo.
// Cada hueco: { x, foot (altura de los pies respecto al suelo), scale }.
export function platformSlots(L, R, n = 4) {
  const room = R - L;
  if (room >= CELL * n) {
    const step = Math.min(210, room / n);
    const x0 = L + (room - step * n) / 2;
    return Array.from({ length: n }, (_, i) => ({ x: x0 + step * (i + 0.5), foot: -PLATFORM_H, scale: 1 }));
  }
  const step = room / (Math.ceil(n / 2) + 0.5);
  const scale = Math.min(1, step / 150);
  return Array.from({ length: n }, (_, i) => {
    const row = i % 2; // 0: atrás, en el andén; 1: delante, en el suelo
    return { x: L + step * (Math.floor(i / 2) + 0.5 + row * 0.5), foot: row === 0 ? -PLATFORM_H : 70, scale };
  });
}

// Sitio de un viajero en los vagones: { wagon (0 = el más cercano a la locomotora), frac (0..1 a lo ancho) }.
export function seatSpot(wagonCount, seat, total = 4) {
  const per = Math.ceil(total / wagonCount);
  const wagon = Math.min(wagonCount - 1, Math.floor(seat / per));
  const j = seat - wagon * per;
  return { wagon, frac: per === 1 ? 0.5 : 0.14 + (0.72 * j) / (per - 1) };
}
