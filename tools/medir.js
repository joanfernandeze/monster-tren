// Para medir la fluidez desde la consola del navegador (solo en localhost).
//   await import('/tools/medir.js').then((m) => m.medir('run', { trainId: 'vapor' }))
// Pinta fotogramas seguidos y espera de verdad a que la gráfica termine cada uno.
export async function medir(scene, params = {}, { seconds = 4, prep = 0, each = null, dt = 1 / 60 } = {}) {
  const game = window.__game;
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const v = game.view;
  const raf = window.requestAnimationFrame;
  window.requestAnimationFrame = () => 0;
  await new Promise((r) => setTimeout(r, 60));
  game.go(scene, params);
  const sc = () => window.__scene();
  for (let i = 0; i < prep * 60; i++) sc().update(dt);
  const times = [];
  const n = Math.round(seconds * 60);
  for (let i = 0; i < n; i++) {
    const t0 = performance.now();
    if (each) each(i, sc());
    sc().update(dt);
    ctx.setTransform(v.dpr * v.scale, 0, 0, v.dpr * v.scale, 0, 0);
    sc().draw(ctx);
    ctx.getImageData(0, 0, 1, 1); // obliga a terminar de pintar
    times.push(performance.now() - t0);
    if (i % 20 === 19) await new Promise((r) => setTimeout(r, 0));
  }
  window.requestAnimationFrame = raf;
  times.sort((a, b) => a - b);
  const q = (k) => Math.round(times[Math.floor(k * (n - 1))] * 10) / 10;
  return { scene, media: Math.round((times.reduce((a, b) => a + b, 0) / n) * 10) / 10, mediana: q(0.5), p95: q(0.95), peor: q(1), px: `${canvas.width}x${canvas.height}` };
}
