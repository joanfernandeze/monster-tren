// Capturas para la ficha de Google Play: juega un momento a cada pantalla, le pone un rótulo encima y se
// la manda a tools/graficos.mjs. Desde la consola del juego servido en http://localhost:8137 :
//   await (await import('/tools/capturas.js')).todas();
import * as h from './hoja.js';
import { comicWord, INK } from '../js/comic.js';
import { roundRectPath } from '../js/draw.js';
import { getTrain } from '../js/trains.js';

const KINDS = { movil: [1920, 1080], tablet: [1920, 1200] };
const TEXTS = {
  es: ['¡SALTA Y TOCA LA BOCINA!', '¿QUIÉN QUIERE ESTA GALLETA?', '¡APRENDE A CONTAR!', '¡CONSTRUYE LA VÍA!', '¡PINTA TU TREN!', '¡UN JUEGO EN CADA PARADA!'],
  en: ['JUMP AND HONK!', 'WHO WANTS THIS COOKIE?', 'LEARN TO COUNT!', 'BUILD THE TRACK!', 'PAINT YOUR TRAIN!', 'A GAME AT EVERY STOP!'],
};
const BACK = [['#ef5350', '#e53935'], ['#ff9800', '#fb8c00'], ['#26a69a', '#00897b'], ['#42a5f5', '#1e88e5'], ['#ec407a', '#d81b60'], ['#7e57c2', '#673ab7']];
const game = window.__game;
const canvas = document.getElementById('game');

// Semilla fija: las capturas salen siempre igual.
function seed(n) {
  let s = n;
  Math.random = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function progress(lang) {
  const { store } = game;
  store.reset();
  store.setOption('lang', lang);
  game.applyLang();
  store.addCoins(800);
  for (const [id, price] of [['bala', 30], ['arana', 50], ['gigante', 50], ['rayo', 50]]) store.buy({ id, price });
  for (const [i, bits] of [[0, 7], [1, 7], [2, 3], [3, 7], [4, 3], [5, 7]]) store.completeLevel(i, bits);
  for (const s of ['run', 'cookie', 'numbers', 'rails', 'paint']) for (let i = 0; i < 9; i++) store.sawHelp(s);
  game.lastResult = null;
}

const card = () => {
  h.step(0.6);
  if (window.__scene().shell && window.__scene().shell() === 'card') h.tap(game.view.W / 2, game.view.H / 2);
};

const SHOTS = [
  () => {
    // Una vía que sale siempre igual; se va hasta un animal y se salta por encima.
    game.store.select('gigante');
    const now = Date.now;
    Date.now = () => 7919;
    h.go('run', { trainId: 'gigante' }, { level: 4 });
    Date.now = now;
    card();
    const s = window.__scene();
    const d0 = s.debug();
    const animal = d0.items.find((it) => it.kind === 'animal' && it.x > 3500);
    s.warp(animal.x - (d0.front - d0.x) - 1000);
    for (let k = 0; k < 400; k++) {
      h.step(1 / 60);
      const d = s.debug();
      const it = d.items.find((o) => o.kind === 'animal' && !o.done && o.x > d.front);
      if (d.airborne || !it || it.x - d.front > 170) continue;
      s.key('Space', true);
      h.step(0.32);
      return;
    }
    throw new Error('sin salto');
  },
  () => { h.go('cookie', {}, { level: 5 }); card(); h.step(2.6); },
  () => {
    // Una cuenta con unos cuantos animales
    game.store.state.count.skill = 4.2;
    for (let i = 1; i < 60; i++) {
      seed(100 + i);
      h.go('numbers', {}, { level: 2 });
      card();
      h.step(6.5);
      const { q } = window.__scene().debug();
      if (q && q.type === 'count' && q.answer >= 3 && q.answer <= 5) return;
    }
    throw new Error('sin cuenta');
  },
  () => { h.go('rails', {}, { level: 7 }); card(); h.step(2); },
  () => {
    const train = getTrain('gigante');
    const stick = (kind, type, dx = 0) => { const q = train.pieces.find((o) => o.type === type); return { kind, piece: q.id, x: dx, y: 0 }; };
    const colors = {};
    train.pieces.filter((q) => ['body', 'cabin', 'wagon'].includes(q.type)).forEach((q, i) => { colors[q.id] = ['#1e88e5', '#fdd835', '#43a047'][i % 3]; });
    game.store.state.custom.gigante = { colors, stickers: [stick('star', 'body', -60), stick('rayo', 'body', 40), stick('corazon', 'wagon')] };
    game.store.select('gigante');
    h.go('paint', { trainId: 'gigante' });
    h.step(4);
  },
  () => { h.go('map'); h.step(2.5); },
];

function compose(text, [a, b], w, height) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = height;
  const x = c.getContext('2d');
  x.fillStyle = a;
  x.fillRect(0, 0, w, height);
  x.fillStyle = b;
  for (let i = 0; i < 20; i++) {
    const t = (i * Math.PI * 2) / 20;
    x.beginPath();
    x.moveTo(w / 2, height * 0.6);
    x.lineTo(w / 2 + Math.cos(t) * w, height * 0.6 + Math.sin(t) * w);
    x.lineTo(w / 2 + Math.cos(t + 0.157) * w, height * 0.6 + Math.sin(t + 0.157) * w);
    x.fill();
  }
  const top = height * 0.155;
  const k = (height - top - height * 0.035) / height;
  const gw = w * k;
  const gh = height * k;
  const gx = (w - gw) / 2;
  x.fillStyle = INK;
  roundRectPath(x, gx - 9, top - 9, gw + 28, gh + 28, 40);
  x.fill();
  x.save();
  roundRectPath(x, gx, top, gw, gh, 32);
  x.clip();
  x.drawImage(canvas, gx, top, gw, gh);
  x.restore();
  x.translate(w / 2, top * 0.5);
  x.rotate(-0.012);
  comicWord(x, text, 104, '#ffeb3b', w * 0.9);
  return c;
}

export async function todas({ langs = ['es', 'en'], kinds = Object.keys(KINDS), only = null, send = true } = {}) {
  await h.start();
  const out = [];
  for (const lang of langs) {
    for (const kind of kinds) {
      const [w, height] = KINDS[kind];
      for (let i = 0; i < SHOTS.length; i++) {
        if (only !== null && only !== i) continue;
        seed(11 + i);
        h.size(w, height);
        progress(lang);
        SHOTS[i]();
        h.draw();
        const c = compose(TEXTS[lang][i], BACK[i], w, height);
        out.push(c);
        if (!send) continue;
        const blob = await new Promise((r) => c.toBlob(r));
        await fetch(`/guardar/${lang}/${kind}-${i + 1}.png`, { method: 'POST', body: blob });
      }
    }
  }
  return out;
}

// Enseña las capturas juntas, encima del juego.
export function ver(list, cols = 3) {
  document.getElementById('capturas')?.remove();
  const box = document.createElement('div');
  box.id = 'capturas';
  box.style.cssText = `position:fixed;inset:0;z-index:9;background:#222;display:grid;grid-template-columns:repeat(${cols},1fr);gap:4px;align-content:start`;
  for (const c of list) {
    c.style.cssText = 'width:100%;height:auto;display:block;position:static';
    box.append(c);
  }
  document.body.append(box);
}
