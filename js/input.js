// Entrada: eventos de puntero (dedo o ratón, varios a la vez) y teclado para probar en el ordenador.
// handlers: { down(p), move(p), up(p), key(code, isDown) } con p = { id, x, y } en coordenadas lógicas.
export function attachInput(canvas, toLogical, handlers) {
  const opts = { passive: false };
  const point = (e) => {
    const p = toLogical(e.clientX, e.clientY);
    return { id: e.pointerId, x: p.x, y: p.y };
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Algunos navegadores no permiten capturar: no pasa nada.
    }
    handlers.down(point(e));
  }, opts);
  canvas.addEventListener('pointermove', (e) => {
    e.preventDefault();
    handlers.move(point(e));
  }, opts);
  const up = (e) => {
    e.preventDefault();
    handlers.up(point(e));
  };
  canvas.addEventListener('pointerup', up, opts);
  canvas.addEventListener('pointercancel', up, opts);
  window.addEventListener('keydown', (e) => {
    if (!e.repeat) handlers.key(e.code, true);
  });
  window.addEventListener('keyup', (e) => handlers.key(e.code, false));
  // Bloquear gestos de Safari: pellizco, doble toque y desplazamiento.
  document.addEventListener('gesturestart', (e) => e.preventDefault(), opts);
  document.addEventListener('touchmove', (e) => e.preventDefault(), opts);
  document.addEventListener('dblclick', (e) => e.preventDefault(), opts);
}
