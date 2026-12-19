import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addSpots, countDirty, cleanFraction } from '../js/dirt.js';
import { getTrain, trainBounds } from '../js/trains.js';
import { createRng } from '../js/rng.js';
import { DIRT } from '../js/config.js';

const train = getTrain('vapor');

test('addSpots añade manchas sin modificar la lista original', () => {
  const start = [];
  const out = addSpots(start, 3, createRng(1), train);
  assert.equal(start.length, 0);
  assert.equal(out.length, 3);
});

test('nunca hay más manchas que el máximo', () => {
  let spots = [];
  for (let i = 0; i < 10; i++) spots = addSpots(spots, 4, createRng(i), train);
  assert.equal(spots.length, DIRT.max);
});

test('las manchas caen dentro del tren y tienen un tamaño razonable', () => {
  const b = trainBounds(train);
  for (const s of addSpots([], DIRT.max, createRng(3), train)) {
    assert.ok(s.x >= b.minX && s.x <= b.maxX && s.y >= b.minY && s.y <= b.maxY);
    assert.ok(s.r >= 22 && s.r <= 40);
  }
});

test('countDirty cuenta los píxeles con suficiente opacidad', () => {
  const data = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 10, 0, 0, 0, 41, 0, 0, 0, 0]);
  assert.equal(countDirty(data), 2);
});

test('cleanFraction', () => {
  assert.equal(cleanFraction(100, 100), 0);
  assert.equal(cleanFraction(100, 10), 0.9);
  assert.equal(cleanFraction(0, 0), 1);
  assert.equal(cleanFraction(100, 150), 0);
});
