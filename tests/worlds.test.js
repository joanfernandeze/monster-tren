import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS, worldAt } from '../js/worlds.js';
import { SPECIES } from '../js/animals.js';

test('hay 5 mundos con ids únicos, y el primero es el campo', () => {
  assert.equal(WORLDS.length, 5);
  assert.equal(new Set(WORLDS.map((w) => w.id)).size, 5);
  assert.equal(WORLDS[0].id, 'campo');
});

test('cada mundo tiene animales que existen y una gravedad razonable', () => {
  for (const w of WORLDS) {
    assert.ok(w.animals.length >= 1, w.id);
    for (const a of w.animals) assert.ok(a in SPECIES, `${w.id}: ${a}`);
    assert.ok(w.gravity > 0.4 && w.gravity <= 1, w.id);
    assert.equal(w.sky.length, 2);
    assert.equal(w.hills.length, 2);
    assert.equal(w.rock.length, 2);
  }
});

test('en la luna se salta más alto', () => {
  assert.ok(WORLDS.find((w) => w.id === 'luna').gravity < 1);
});

test('worldAt da la vuelta: después del último viene el primero', () => {
  assert.equal(worldAt(0).id, 'campo');
  assert.equal(worldAt(WORLDS.length).id, 'campo');
  assert.equal(worldAt(WORLDS.length + 1).id, WORLDS[1].id);
  assert.equal(worldAt(-1).id, WORLDS[WORLDS.length - 1].id);
});
