import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng, randInt, pick, shuffle } from '../js/rng.js';

test('la misma semilla da la misma secuencia', () => {
  const a = createRng(42);
  const b = createRng(42);
  for (let i = 0; i < 20; i++) assert.equal(a(), b());
});

test('los valores están en [0, 1)', () => {
  const r = createRng(7);
  for (let i = 0; i < 1000; i++) {
    const v = r();
    assert.ok(v >= 0 && v < 1);
  }
});

test('randInt incluye ambos extremos y no se sale', () => {
  const r = createRng(1);
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const v = randInt(r, 2, 4);
    assert.ok(v >= 2 && v <= 4);
    seen.add(v);
  }
  assert.deepEqual([...seen].sort(), [2, 3, 4]);
});

test('pick devuelve un elemento de la lista', () => {
  const r = createRng(3);
  for (let i = 0; i < 50; i++) assert.ok(['a', 'b', 'c'].includes(pick(r, ['a', 'b', 'c'])));
});

test('shuffle conserva los elementos y no modifica la lista original', () => {
  const list = [1, 2, 3, 4, 5, 6];
  const out = shuffle(createRng(9), list);
  assert.deepEqual(list, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...out].sort((a, b) => a - b), list);
});
