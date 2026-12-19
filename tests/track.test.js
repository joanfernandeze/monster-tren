import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateTrack, potentialCoins } from '../js/track.js';
import { createRng } from '../js/rng.js';
import { TRACK } from '../js/config.js';

const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);

test('la misma semilla genera la misma vía', () => {
  assert.deepEqual(generateTrack(createRng(5)), generateTrack(createRng(5)));
});

test('los elementos están ordenados y dentro de la vía', () => {
  for (const seed of SEEDS) {
    const { length, items } = generateTrack(createRng(seed));
    assert.equal(length, TRACK.length);
    for (let i = 0; i < items.length; i++) {
      assert.ok(items[i].x >= TRACK.start, `semilla ${seed}`);
      assert.ok(items[i].x < length - 200, `semilla ${seed}`);
      if (i > 0) assert.ok(items[i].x >= items[i - 1].x, `semilla ${seed}`);
    }
  }
});

test('nunca hay una roca justo después de una rampa', () => {
  for (const seed of SEEDS) {
    const { items } = generateTrack(createRng(seed));
    for (const ramp of items.filter((it) => it.kind === 'ramp')) {
      const close = items.some((it) => it.kind === 'rock' && it.x > ramp.x && it.x - ramp.x < 1200);
      assert.ok(!close, `semilla ${seed}`);
    }
  }
});

test('dos rocas siempre tienen espacio entre ellas', () => {
  for (const seed of SEEDS) {
    const rocks = generateTrack(createRng(seed)).items.filter((it) => it.kind === 'rock');
    for (let i = 1; i < rocks.length; i++) assert.ok(rocks[i].x - rocks[i - 1].x >= 1500, `semilla ${seed}`);
  }
});

test('hay entre 18 y 35 monedas posibles por partida', () => {
  for (const seed of SEEDS) {
    const n = potentialCoins(generateTrack(createRng(seed)).items);
    assert.ok(n >= 18 && n <= 35, `semilla ${seed}: ${n}`);
  }
});

test('hay variedad: monedas, cajas, rocas, rampas y barro', () => {
  const kinds = new Set();
  for (const seed of SEEDS.slice(0, 10)) generateTrack(createRng(seed)).items.forEach((it) => kinds.add(it.kind));
  for (const k of ['coin', 'box', 'rock', 'ramp', 'mud']) assert.ok(kinds.has(k), k);
});
