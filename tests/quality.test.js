import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createQuality, LEVELS_Q } from '../js/quality.js';
import { frameOf, stamp } from '../js/comic.js';

function run(q, ms, frames) {
  for (let i = 0; i < frames; i++) q.frame(ms);
}

test('si va fluido, la calidad no baja', () => {
  const calls = [];
  const q = createQuality((l) => calls.push(l));
  run(q, 16.7, 2000);
  assert.equal(q.level, 0);
  assert.deepEqual(calls, []);
});

test('si va a tirones un rato, baja un nivel cada vez y para en el último', () => {
  const calls = [];
  const q = createQuality((l) => calls.push(l));
  run(q, 40, 5000);
  assert.equal(q.level, LEVELS_Q.length - 1);
  assert.deepEqual(calls, [1, 2, 3]);
});

test('un tirón suelto o volver de otra app no baja la calidad', () => {
  const q = createQuality(() => assert.fail('no debía bajar'));
  for (let k = 0; k < 10; k++) {
    run(q, 16, 300);
    run(q, 60, 5);
    q.frame(5000);
  }
  assert.equal(q.level, 0);
});

test('los fotogramas de cargar una pantalla no cuentan', () => {
  const q = createQuality(() => assert.fail('no debía bajar'));
  for (let k = 0; k < 40; k++) {
    q.pause(30);
    run(q, 90, 30);
    run(q, 16, 100);
  }
  assert.equal(q.level, 0);
});

test('empieza con la calidad guardada, aunque el dato sea raro', () => {
  assert.equal(createQuality(() => {}, 2).level, 2);
  assert.equal(createQuality(() => {}, 99).level, LEVELS_Q.length - 1);
  assert.equal(createQuality(() => {}, -4).level, 0);
  assert.equal(createQuality(() => {}, NaN).level, 0);
});

test('frameOf redondea el tiempo a unos pocos fotogramas de un ciclo', () => {
  const seen = new Set();
  for (let t = -5; t < 20; t += 0.01) seen.add(frameOf(t, 2, 8));
  assert.equal(seen.size, 8);
  for (const v of seen) assert.ok(v >= 0 && v < 2);
});

test('sin pantalla (pruebas), una pegatina se dibuja tal cual en su sitio', () => {
  const log = [];
  const ctx = { save: () => log.push('save'), restore: () => log.push('restore'), translate: (x, y) => log.push([x, y]) };
  stamp(ctx, 'x', 5, 6, [0, 0, 1, 1], () => log.push('dibujo'));
  assert.deepEqual(log, ['save', [5, 6], 'dibujo', 'restore']);
});
