// Para medir la fluidez desde la consola del navegador (solo en localhost).
//   await import('/tools/medir.js').then((m) => m.medir('run', { trainId: 'vapor' }))
// Pinta el juego en un lienzo aparte del mismo tamaño y espera a que termine de verdad. Se mide de dos
// maneras, porque el navegador puede pintar con la gráfica (lo normal en un móvil) o con el procesador:
//   grafica: ms por fotograma en tandas de 30 (esperar en cada uno mediría la espera, no el dibujo).
//   procesador: ms por fotograma, uno a uno; sirve para comparar pantallas entre sí.
export async function medir(scene, params = {}, { seconds = 2, prep = 0, dt = 1 / 60 } = {}) {
  const game = window.__game;
  const main = document.getElementById('game');
  const v = game.view;
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = () => 0;
  await new Promise((r) => setTimeout(r, 60));
  game.go(scene, params);
  const sc = () => window.__scene();
  if (sc().shell && sc().shell() === 'card') sc().key('Enter', true);
  for (let i = 0; i < prep * 60; i++) sc().update(dt);
  const n = Math.round(seconds * 60);
  const out = { scene, px: `${main.width}x${main.height}` };
  for (const [name, soft, group] of [['grafica', false, 30], ['procesador', true, 1]]) {
    const canvas = document.createElement('canvas');
    canvas.width = main.width;
    canvas.height = main.height;
    const ctx = canvas.getContext('2d', { willReadFrequently: soft });
    const times = [];
    const frames = (k) => {
      for (let i = 0; i < k; i++) {
        sc().update(dt);
        ctx.setTransform(v.dpr * v.scale, 0, 0, v.dpr * v.scale, 0, 0);
        sc().draw(ctx);
      }
      ctx.getImageData(0, 0, 1, 1); // obliga a terminar de pintar
    };
    frames(5); // calienta: guarda las pegatinas
    for (let i = 0; i < n; i += group) {
      const t0 = performance.now();
      frames(group);
      times.push((performance.now() - t0) / group);
      if (i % 30 === 0) await new Promise((r) => setTimeout(r, 0));
    }
    times.sort((a, b) => a - b);
    const q = (k) => Math.round(times[Math.floor(k * (times.length - 1))] * 10) / 10;
    out[name] = { mediana: q(0.5), p95: q(0.95), peor: q(1) };
  }
  window.requestAnimationFrame = raf;
  return out;
}
