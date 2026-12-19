import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MINIGAMES, minigameAt } from '../js/minigames.js';
import { bagAt } from '../js/rng.js';

test('hay tres minijuegos: gasolinera, carga y ruedas', () => {
  assert.deepEqual(MINIGAMES, ['fuel', 'catch', 'wheels']);
});

test('cada tanda de tres partidas trae los tres, y nunca el mismo dos veces seguidas', () => {
  for (let c = 0; c < 30; c++) {
    assert.equal(new Set([0, 1, 2].map((k) => minigameAt(c * 3 + k))).size, 3);
  }
  for (let i = 1; i < 300; i++) assert.notEqual(minigameAt(i), minigameAt(i - 1), `partida ${i}`);
});

test('bagAt da índices válidos y siempre el mismo para el mismo número', () => {
  for (let i = -5; i < 50; i++) {
    const k = bagAt(i, 5, 7);
    assert.ok(k >= 0 && k < 5);
    assert.equal(k, bagAt(i, 5, 7));
  }
});
