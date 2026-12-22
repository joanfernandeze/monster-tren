// Arranque: tamaño del canvas, bucle de animación, entrada y cambio de escenas.
import { H } from './config.js';
import { view } from './view.js';
import { createStore } from './save.js';
import { TRAIN_IDS, TRAINS } from './trains.js';
import { attachInput } from './input.js';
import { unlockAudio, playSound, setMusic, setMusicEnabled, setVolumes } from './audio.js';
import { speak, hush } from './voice.js';
import { detectLang, setLang } from './i18n.js';
import { drawRotateHint } from './draw.js';
import { comic, clearStamps } from './comic.js';
import { createQuality } from './quality.js';
import { createScenes } from './scenes/index.js';
import { restFirst } from './scenes/rest.js';
import { shop, connectShop, appInsets, appDebug } from './bridge.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false }); // opaco: se pinta más rápido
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
  setVolumes,
  speak,
  hush,
  // Idioma: el elegido en la zona de padres o, si no, el del aparato.
  applyLang() {
    const lang = game.store.state.lang || detectLang(navigator.languages || [navigator.language]);
    setLang(lang);
    document.documentElement.lang = lang;
    clearStamps();
  },
  level: null, // vía del mapa que se está jugando (la elige el mapa)
  lastResult: null, // estrellas de la última vía, para la animación del mapa
  // Descansos (zona de padres): segundos jugados desde el último.
  played: 0,
  rested() {
    game.played = 0;
  },
  go(name, params = {}) {
    if (restFirst(name, params, game.store.state.rest, game.played)) name = 'rest';
    if (!scenes[name]) console.warn(`La pantalla "${name}" todavía no existe; vuelvo al inicio.`);
    const next = scenes[name] || scenes.home;
    if (current && current.exit) current.exit();
    current = next;
    quality.pause();
    if (current.enter) current.enter(params);
  },
};

// Si va a tirones, baja la resolución y las chispas (y se recuerda para la próxima vez).
const quality = createQuality((level, now) => {
  comic.stamps = now.stamps;
  view.fx = now.fx;
  try {
    localStorage.setItem('monstertren.calidad', String(level));
  } catch {
    // Sin almacenamiento: se vuelve a medir la próxima vez.
  }
  clearStamps();
  resize();
}, savedQuality());
comic.stamps = quality.now.stamps;
view.fx = quality.now.fx;

function savedQuality() {
  try {
    return Number(localStorage.getItem('monstertren.calidad')) || 0;
  } catch {
    return 0;
  }
}

function resize() {
  const cssW = window.innerWidth;
  const cssH = window.innerHeight;
  view.dpr = Math.min(window.devicePixelRatio || 1, quality.now.dpr);
  view.scale = cssH / H;
  view.W = cssW / view.scale;
  view.portrait = cssH > cssW;
  canvas.width = Math.round(cssW * view.dpr);
  canvas.height = Math.round(cssH * view.dpr);
  const cs = getComputedStyle(safeProbe);
  const app = appInsets();
  const edge = (pad, i) => Math.max(parseFloat(pad) || 0, app[i]) / view.scale;
  view.safe = {
    left: edge(cs.paddingLeft, 0),
    top: edge(cs.paddingTop, 1),
    right: edge(cs.paddingRight, 2),
    bottom: edge(cs.paddingBottom, 3),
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
    if (current.up) current.up(p); // siempre: si no, al girar el aparato se queda algo en el dedo
  },
  key(code, isDown) {
    unlockAudio();
    if (current.key) current.key(code, isDown);
  },
});

let last = performance.now();
let time = 0;
let loading = document.getElementById('carga');
function frame(now) {
  if (!view.portrait) quality.frame(now - last);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  game.played += dt;
  ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
  if (view.portrait) {
    drawRotateHint(ctx, view.W, view.H, time);
  } else {
    if (current.update) current.update(dt);
    current.draw(ctx);
  }
  if (loading) loading = loading.remove();
  requestAnimationFrame(frame);
}

// Al salir de la app: silencio y juego en pausa. Diez minutos fuera cuentan como descanso.
let leftAt = 0;
document.addEventListener('visibilitychange', () => {
  const away = document.hidden;
  if (!away && leftAt && Date.now() - leftAt > 600000) game.rested();
  if (away) {
    leftAt = Date.now();
    hush();
    if (current && current.sleep) current.sleep();
  }
  last = performance.now();
  quality.pause();
});

// Botón de atrás de Android: pausa, volver a la pantalla de antes o, en la portada, salir.
window.turboBack = () => {
  if (current === scenes.home) return 'exit';
  if (current.key) current.key('Escape', true);
  return 'ok';
};

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));
resize();
game.applyLang();
setVolumes(game.store.state.vol);
setMusicEnabled(game.store.state.music);
scenes = createScenes(game);
connectShop({ onOwned: (ids) => game.store.setSupport(ids) });
game.go('home');
// Solo al probar en el ordenador: permite saltar a cualquier pantalla desde la consola.
if (location.hostname === 'localhost' || appDebug()) {
  window.__game = game;
  window.__scene = () => current;
}
requestAnimationFrame(frame);
// Los textos se guardan ya dibujados: al llegar la letra de cómic, se repiten.
if (document.fonts) document.fonts.load('700 40px "Comic Neue"', 'ñ').then(clearStamps, () => {});

if ('serviceWorker' in navigator && location.protocol === 'https:' && !shop.inApp) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
