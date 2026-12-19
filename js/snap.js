// Decide en qué hueco encaja una pieza soltada con su centro en (x, y).
// Devuelve el hueco libre del mismo tipo más cercano dentro del radio, o null.
export function findSnapSlot(type, slots, x, y, radius) {
  let best = null;
  let bestDist = radius;
  for (const slot of slots) {
    if (slot.filled || slot.type !== type) continue;
    const d = Math.hypot(slot.x - x, slot.y - y);
    if (d <= bestDist) {
      best = slot;
      bestDist = d;
    }
  }
  return best;
}

export function isComplete(slots) {
  return slots.every((s) => s.filled);
}
