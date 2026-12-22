import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, MAP_WORLDS, KINDS, PER_WORLD, NEW_AT, STAR, MAX_STARS, levelKinds, newInLevel, starCount, totalStars, firstOpen, isUnlocked,
  trophy, migrateStars,
} from '../js/levels.js';
import { WORLDS } from '../js/worlds.js';
import { defaultState, completeLevel, sanitize } from '../js/save.js';

test('la campaña tiene 32 paradas: las 4 pantallas en cada uno de los 8 mundos, de menos a más difícil', () => {
  assert.equal(LEVELS.length, 32);
  assert.equal(MAX_STARS, 96);
  assert.deepEqual([...new Set(LEVELS.map((l) => l.world))], MAP_WORLDS);
  for (const id of MAP_WORLDS) {
    assert.ok(WORLDS.some((w) => w.id === id), id);
    assert.deepEqual(LEVELS.filter((l) => l.world === id).map((l) => l.kind), KINDS);
  }
  assert.equal(LEVELS[0].difficulty, 0);
  assert.equal(LEVELS[31].difficulty, 1);
  for (let i = 1; i < LEVELS.length; i++) {
    assert.ok(LEVELS[i].difficulty >= LEVELS[i - 1].difficulty);
    assert.notEqual(LEVELS[i].kind, LEVELS[i - 1].kind, 'nunca dos pantallas iguales seguidas');
  }
  const races = LEVELS.filter((l) => l.race);
  assert.equal(races.length, 4);
  assert.ok(races.every((l) => l.kind === 'run'));
});

test('las cosas nuevas de la vía van apareciendo y se quedan', () => {
  assert.deepEqual(levelKinds(0), []);
  assert.deepEqual(levelKinds(NEW_AT.trampoline * PER_WORLD), ['trampoline']);
  assert.deepEqual(levelKinds(31).sort(), Object.keys(NEW_AT).sort());
  assert.equal(newInLevel(NEW_AT.cannon * PER_WORLD), 'cannon');
  assert.equal(newInLevel(NEW_AT.cannon * PER_WORLD + 1), null, 'solo en el viaje en tren');
  assert.equal(newInLevel(0), null);
});

test('estrellas: se cuentan bien y abren la parada siguiente', () => {
  assert.equal(starCount(7), 3);
  assert.equal(starCount(STAR.arrive | STAR.egg), 2);
  assert.equal(firstOpen({}), 0);
  assert.ok(isUnlocked({}, 0));
  assert.ok(!isUnlocked({}, 1));
  assert.ok(isUnlocked({}, 5, 5), 'lo que ya estaba abierto en el mapa antiguo');
  assert.ok(!isUnlocked({}, 6, 5));
  const stars = { 0: 1, 1: 7, 2: 3, 3: 1 };
  assert.equal(firstOpen(stars), 4);
  assert.equal(totalStars(stars), 7);
  assert.ok(isUnlocked(stars, 4));
  assert.ok(!isUnlocked(stars, 5));
  assert.equal(trophy(stars, 0), 'silver');
  assert.equal(trophy({ 0: 7, 1: 7, 2: 7, 3: 7 }, 0), 'gold');
  assert.equal(trophy({ 0: 7, 1: 7, 2: 7 }, 0), 'none');
  assert.equal(trophy(stars, 1), 'none');
});

test('las partidas del mapa antiguo (24 vías) no pierden nada', () => {
  assert.deepEqual(migrateStars({}), { stars: {}, reach: 0 });
  // Mundo 1 completo y primera vía del mundo 2.
  assert.deepEqual(migrateStars({ 0: 7, 1: 3, 2: 1, 3: 5 }), { stars: { 0: 7, 4: 5 }, reach: 5 });
  const all = Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i, 1]));
  const res = migrateStars(all);
  assert.equal(res.reach, 31);
  assert.equal(Object.keys(res.stars).length, 8);
  // Al cargar una partida guardada antes, se pasa sola (y solo una vez).
  const s = sanitize({ stars: { 0: 7, 1: 3, 2: 1, 3: 5 } }, ['vapor']);
  assert.deepEqual([s.stars, s.reach, s.ver], [{ 0: 7, 4: 5 }, 5, 2]);
  assert.deepEqual(sanitize(JSON.parse(JSON.stringify(s)), ['vapor']), s);
});

test('al terminar una vía se guardan sus estrellas sin perder las de antes', () => {
  let s = defaultState();
  s = completeLevel(s, 0, STAR.mission);
  assert.equal(s.stars[0], 3);
  s = completeLevel(s, 0, STAR.egg);
  assert.equal(s.stars[0], 7);
  assert.equal(completeLevel(s, 5, 7), s, 'una vía cerrada no se puede terminar');
  s = completeLevel(s, 1, 0);
  assert.equal(s.stars[1], 1);
});

test('las estrellas guardadas se validan al cargar', () => {
  const s = sanitize({ ver: 2, stars: { 0: 7, 1: 2, 2: 9, 40: 1, x: 1, 3: 5 } }, ['vapor']);
  assert.deepEqual(s.stars, { 0: 7, 3: 5 });
});
