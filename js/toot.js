// Tocar el tren: pita y da un saltito. Es lo primero que toca un niño, así que responde en
// todas las pantallas donde se ve grande.
export function createToot(game) {
  let t = 9;
  return {
    update(dt) { t += dt; },
    // Altura del saltito ahora.
    hop: () => (t < 0.45 ? Math.sin((t / 0.45) * Math.PI) * 34 : 0),
    // ¿Ha tocado el tren? (rectángulo en pantalla)
    hit(p, x0, y0, x1, y1) {
      if (p.x < x0 || p.x > x1 || p.y < y0 || p.y > y1) return false;
      if (t > 0.5) {
        t = 0;
        game.horn();
      }
      return true;
    },
  };
}
