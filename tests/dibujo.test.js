// Todas las pantallas se dibujan sin errores, en los momentos en que cambia lo que se pinta.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeDocument } from './lib/lienzo.js';
import { newGame } from './lib/juego.js';
import { questionText } from '../js/counting.js';

const ctx = fakeDocument();
const all = Object.fromEntries(Array.from({ length: 32 }, (_, i) => [i, 1]));
const gifts = ['pirata', 'pato', 'helado'];

// Mueve la pantalla y la dibuja varias veces por segundo.
function watch(g, seconds, each = () => {}) {
  for (let s = 0; s < seconds; s += 0.25) {
    each(s);
    g.step(0.25);
    g.scene.draw(ctx);
  }
}

test('menús', () => {
  for (const coins of [0, 900]) {
    const g = newGame({ stars: { 0: 7, 1: 1 }, coins, gifts, seen: {} });
    for (const name of ['home', 'map', 'garage', 'album', 'numhome', 'rest', 'parents', 'reward']) {
      g.game.level = 0;
      g.go(name, {}, 0);
      watch(g, 8);
    }
    g.go('paint', { trainId: 'vapor', from: 'garage' });
    watch(g, 8);
  }
});

test('mapa al acabar la campaña', () => {
  const g = newGame({ stars: all });
  g.game.lastResult = { level: 31, before: 0, after: 1 };
  g.go('map');
  watch(g, 9);
});

test('taller, pintura, lavado, minijuegos y cofre', () => {
  for (const seen of [{}, undefined]) {
    const g = newGame({ stars: all, gifts, ...(seen ? { seen } : {}) });
    for (const name of ['build', 'paint', 'wash', 'fuel', 'catch', 'wheels', 'chest']) {
      g.go(name, { trainId: 'vapor' }, 0);
      watch(g, 9);
      if (name === 'chest') {
        const { chest } = g.scene.debug();
        for (let i = 0; i < 3; i++) g.tap(chest.x, chest.y - 80);
        watch(g, 3);
      }
    }
  }
});

test('galletas, números y vías, en los ocho mundos', () => {
  for (let w = 0; w < 8; w++) {
    for (const [k, name] of ['run', 'cookie', 'numbers', 'rails'].entries()) {
      if (k === 0) continue;
      const g = newGame({ stars: all, vol: { music: 1, sfx: 1, voice: w % 2 } });
      g.go(name, {}, w * 4 + k);
      watch(g, 30, (s) => { if (name === 'numbers' && s % 4 === 0) g.scene.key(`Digit${1 + (s % 5)}`, true); });
    }
  }
});

test('el viaje en tren, en los ocho mundos, con desvío, jefe y superpoder', () => {
  let eggOnButton = 0;
  for (let w = 0; w < 8; w++) {
    for (const trainId of ['vapor', 'mercancias']) {
      const g = newGame({ stars: all, unlocked: ['vapor', 'mercancias'], gifts });
      g.go('run', { trainId }, w * 4);
      watch(g, 4);
      g.scene.fillPower();
      watch(g, 5);
      g.scene.key('KeyP', true);
      watch(g, 4);
      const { fork, egg } = g.scene.debug();
      g.scene.warp(fork.x - 3000);
      if (egg.where === 'fork') eggOnButton += 1;
      watch(g, 8);
      g.scene.warp(g.scene.debug().boss.x - 1500);
      watch(g, 34);
    }
  }
  assert.ok(eggOnButton > 0, 'alguna vez sale el huevo en un camino');
});

test('la pregunta de los números sale también escrita, y las ayudas del tren', () => {
  const words = [];
  const spy = fakeDocument();
  spy.fillText = (s) => words.push(String(s));
  const g = newGame({ stars: { 0: 0 }, seen: { run: 9, numbers: 9 } });
  g.go('numbers', { trainId: 'vapor' }, 2);
  g.until((d) => d.phase === 'ask', 20);
  g.scene.draw(spy);
  assert.ok(words.includes(questionText(g.scene.debug().q)), 'entera y en una línea');
  words.length = 0;
  g.go('run', { trainId: 'vapor' }, 0);
  g.scene.warp(g.scene.debug().station.stopX - 400);
  g.until((d) => d.station.state === 'boarding', 10);
  g.scene.draw(spy);
  assert.match(words.join(' '), /Estos animales quieren subir al tren/);
});
