// Arranque: tamaño del canvas, bucle de animación, entrada y cambio de escenas.
import { H } from './config.js';
import { createStore } from './save.js';
import { TRAIN_IDS, TRAINS } from './trains.js';
import { attachInput } from './input.js';
import { unlockAudio, playSound, setMusic, setMusicEnabled, speak } from './audio.js';
import { drawRotateHint } from './draw.js';
import { comicPace } from './comic.js';
import { createScenes } from './scenes/index.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const safeProbe = document.getElementById('safe');

function safeStorage() {
  try {
    const s = window.localStorage;
    s.getItem('probe');
    return s;
  } catch {
    return null; // sin almacenamiento: se juega sin guardar
  }
}

const view = { W: 1280, H, scale: 1, dpr: 1, portrait: false, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
let current = null;
let scenes = {};

const game = {
  view,
  store: createStore(safeStorage(), TRAIN_IDS, TRAINS),
  sound: playSound,
  music: setMusic, // qué canción suena en cada pantalla (empieza con el primer toque)
  // La bocina del tren: la de siempre o la que haya salido en el cofre sorpresa.
  horn() {
    const h = game.store.state.horn;
    playSound(h ? `horn_${h}` : 'horn');
  },
  setMusicEnabled,
  speak,
  level: null, // vía del mapa que se está jugando (la elige el mapa)
  lastResult: null, // estrellas de la última vía, para la animación del mapa
  go(name, params = {}) {
    if (!scenes[name]) console.warn(`La pantalla "${name}" todavía no existe; vuelvo al inicio.`);
    const next = scenes[name] || scenes.home;
    if (current && current.exit) current.exit();
    current = next;
    if (current.enter) current.enter(params);
  },
};

function resize() {
  const cssW = window.innerWidth;
  const cssH = window.innerHeight;
  view.dpr = Math.min(window.devicePixelRatio || 1, 3);
  view.scale = cssH / H;
  view.W = cssW / view.scale;
  view.portrait = cssH > cssW;
  canvas.width = Math.round(cssW * view.dpr);
  canvas.height = Math.round(cssH * view.dpr);
  const cs = getComputedStyle(safeProbe);
  view.safe = {
    top: (parseFloat(cs.paddingTop) || 0) / view.scale,
    right: (parseFloat(cs.paddingRight) || 0) / view.scale,
    bottom: (parseFloat(cs.paddingBottom) || 0) / view.scale,
    left: (parseFloat(cs.paddingLeft) || 0) / view.scale,
  };
  if (current && current.resize) current.resize();
}

function toLogical(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return { x: (clientX - r.left) / view.scale, y: (clientY - r.top) / view.scale };
}

attachInput(canvas, toLogical, {
  down(p) {
    unlockAudio();
    if (!view.portrait && current.down) current.down(p);
  },
  move(p) {
    if (!view.portrait && current.move) current.move(p);
  },
  up(p) {
    if (!view.portrait && current.up) current.up(p);
  },
  key(code, isDown) {
    unlockAudio();
    if (current.key) current.key(code, isDown);
  },
});

let last = performance.now();
let time = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
  if (view.portrait) {
    drawRotateHint(ctx, view.W, view.H, time);
  } else {
    const t0 = performance.now();
    if (current.update) current.update(dt);
    current.draw(ctx);
    comicPace(performance.now() - t0);
  }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));
resize();
setMusicEnabled(game.store.state.music);
scenes = createScenes(game);
game.go('home');
// Solo al probar en el ordenador: permite saltar a cualquier pantalla desde la consola.
if (location.hostname === 'localhost') {
  window.__game = game;
  window.__scene = () => current;
}
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
