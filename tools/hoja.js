// Hoja de contactos para revisar pantallas en el navegador (solo desarrollo). Avanza el juego a mano,
// guarda varias capturas y las pinta juntas en el canvas.
//   const h = await import('/tools/hoja.js'); await h.start();
//   h.go('cookie', {}, { level: 1 }); h.step(2); h.shot(); h.tap(500, 300); h.step(1); h.shot(); await h.sheet();
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let shots = [];

export async function start() {
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = () => 0; // el juego deja de moverse solo
  shots = [];
  // Espera a que pase el último fotograma que ya estaba pedido (con el panel oculto tarda más).
  await new Promise((r) => { raf(() => raf(r)); setTimeout(r, 2500); });
}

const view = () => window.__game.view;

// Tamaño del canvas en píxeles, sin depender de la ventana (para las capturas de la tienda).
export function size(w, h) {
  const v = view();
  v.dpr = 1;
  v.scale = h / 720;
  v.W = w / v.scale;
  v.portrait = false;
  v.safe = { top: 0, right: 0, bottom: 0, left: 0 };
  canvas.width = w;
  canvas.height = h;
}

export function draw() {
  const v = view();
  const k = v.dpr * v.scale;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  window.__scene().draw(ctx);
}

export function step(seconds, each = null) {
  const n = Math.round(seconds * 60);
  for (let i = 0; i < n; i++) {
    if (each) each(i);
    window.__scene().update(1 / 60);
    if (i % 6 === 0) draw();
  }
  draw();
}

export function go(name, params = {}, { level = null } = {}) {
  if (level !== null) window.__game.level = level;
  window.__game.go(name, params);
}

export function tap(x, y) {
  const s = window.__scene();
  const p = { x, y, id: 1 };
  if (s.down) s.down(p);
  if (s.up) s.up(p);
}

export function drag(x0, y0, x1, y1) {
  const s = window.__scene();
  s.down({ x: x0, y: y0, id: 1 });
  for (let i = 1; i <= 8; i++) s.move({ x: x0 + ((x1 - x0) * i) / 8, y: y0 + ((y1 - y0) * i) / 8, id: 1 });
  s.up({ x: x1, y: y1, id: 1 });
}

export function shot() {
  draw();
  const c = document.createElement('canvas');
  c.width = canvas.width;
  c.height = canvas.height;
  c.getContext('2d').drawImage(canvas, 0, 0);
  shots.push(c);
}

// Pinta las capturas en cuadrícula. cols: columnas.
export function sheet(cols = 2) {
  const rows = Math.ceil(shots.length / cols);
  const k = Math.min(1 / cols, 1 / rows);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#222';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  shots.forEach((s, i) => {
    ctx.drawImage(s, (i % cols) * canvas.width * k + 2, Math.floor(i / cols) * canvas.height * k + 2, canvas.width * k - 4, canvas.height * k - 4);
  });
  const n = shots.length;
  shots = [];
  return n;
}
