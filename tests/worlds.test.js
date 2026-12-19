import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WORLDS, worldAt } from '../js/worlds.js';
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

test('los mundos salen al azar, pero cada tanda de partidas trae todos', () => {
  const n = WORLDS.length;
  for (let cycle = 0; cycle < 20; cycle++) {
    const ids = new Set();
    for (let i = 0; i < n; i++) ids.add(worldAt(cycle * n + i).id);
    assert.equal(ids.size, n, `tanda ${cycle}`);
  }
  const first = Array.from({ length: n }, (_, i) => worldAt(i).id).join();
  const second = Array.from({ length: n }, (_, i) => worldAt(n + i).id).join();
  assert.notEqual(first, second);
});

test('nunca sale el mismo mundo dos partidas seguidas', () => {
  for (let i = 1; i < 400; i++) assert.notEqual(worldAt(i).id, worldAt(i - 1).id, `partida ${i}`);
});

test('el mismo número de partida da siempre el mismo mundo', () => {
  for (let i = 0; i < 30; i++) assert.equal(worldAt(i).id, worldAt(i).id);
});
