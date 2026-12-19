import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  LEVELS, MAP_WORLDS, NEW_AT, STAR, MAX_STARS, levelKinds, newInLevel, starCount, totalStars, firstOpen, isUnlocked, trophy,
} from '../js/levels.js';
import { WORLDS } from '../js/worlds.js';
import { defaultState, completeLevel, sanitize } from '../js/save.js';

test('el mapa tiene 24 vías, 3 por cada uno de los 8 mundos, de menos a más difícil', () => {
  assert.equal(LEVELS.length, 24);
  assert.equal(MAX_STARS, 72);
  assert.deepEqual([...new Set(LEVELS.map((l) => l.world))], MAP_WORLDS);
  for (const id of MAP_WORLDS) assert.ok(WORLDS.some((w) => w.id === id), id);
  assert.equal(LEVELS[0].difficulty, 0);
  assert.equal(LEVELS[23].difficulty, 1);
  for (let i = 1; i < LEVELS.length; i++) assert.ok(LEVELS[i].difficulty > LEVELS[i - 1].difficulty);
  assert.equal(LEVELS.filter((l) => l.race).length, 8);
});

test('las cosas nuevas van apareciendo y se quedan', () => {
  assert.deepEqual(levelKinds(0), []);
  assert.deepEqual(levelKinds(NEW_AT.trampoline), ['trampoline']);
  assert.deepEqual(levelKinds(23).sort(), Object.keys(NEW_AT).sort());
  assert.equal(newInLevel(NEW_AT.cannon), 'cannon');
  assert.equal(newInLevel(1), null);
});

test('estrellas: se cuentan bien y abren la vía siguiente', () => {
  assert.equal(starCount(7), 3);
  assert.equal(starCount(STAR.arrive | STAR.egg), 2);
  assert.equal(firstOpen({}), 0);
  assert.ok(isUnlocked({}, 0));
  assert.ok(!isUnlocked({}, 1));
  const stars = { 0: 1, 1: 7, 2: 3 };
  assert.equal(firstOpen(stars), 3);
  assert.equal(totalStars(stars), 6);
  assert.ok(isUnlocked(stars, 3));
  assert.ok(!isUnlocked(stars, 4));
  assert.equal(trophy(stars, 0), 'silver');
  assert.equal(trophy({ 0: 7, 1: 7, 2: 7 }, 0), 'gold');
  assert.equal(trophy(stars, 1), 'none');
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
  const s = sanitize({ stars: { 0: 7, 1: 2, 2: 9, 30: 1, x: 1, 3: 5 } }, ['vapor']);
  assert.deepEqual(s.stars, { 0: 7, 3: 5 });
});
