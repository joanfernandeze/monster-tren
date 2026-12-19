import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS, worldById } from '../js/worlds.js';
import { SPECIES } from '../js/animals.js';

test('hay 8 mundos con ids únicos, y el primero (el de los menús) es el campo', () => {
  assert.equal(WORLDS.length, 8);
  assert.equal(new Set(WORLDS.map((w) => w.id)).size, 8);
  assert.equal(WORLDS[0].id, 'campo');
  for (const id of ['mar', 'espacio', 'bosque', 'selva', 'caramelo']) assert.ok(WORLDS.some((w) => w.id === id), id);
});

test('cada mundo tiene animales que existen y una gravedad razonable', () => {
  for (const w of WORLDS) {
    assert.ok(w.animals.length >= 1, w.id);
    for (const a of w.animals) assert.ok(a in SPECIES, `${w.id}: ${a}`);
    assert.ok(w.gravity > 0.4 && w.gravity <= 1, w.id);
    assert.equal(w.sky.length, 2);
    assert.equal(w.hills.length, 2);
    assert.equal(w.rock.length, 2);
    assert.ok([undefined, 'neon', 'candy'].includes(w.rail), w.id);
    assert.ok([undefined, 'log', 'choco'].includes(w.sleeperStyle), w.id);
  }
});

test('en el espacio y bajo el mar se salta más alto', () => {
  assert.ok(WORLDS.find((w) => w.id === 'espacio').gravity < 1);
  assert.ok(WORLDS.find((w) => w.id === 'mar').gravity < 1);
});

test('worldById encuentra cada mundo (y si no existe, el campo)', () => {
  for (const w of WORLDS) assert.equal(worldById(w.id), w);
  assert.equal(worldById('nada').id, 'campo');
});
