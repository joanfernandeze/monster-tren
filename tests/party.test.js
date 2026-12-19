import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createParty } from '../js/party.js';
import { createRng } from '../js/rng.js';

const W = 1500;
const H = 720;

test('salen 8 globos por debajo de la pantalla, repartidos a lo ancho', () => {
  const party = createParty(W, H, createRng(1));
  assert.equal(party.balloons.length, 8);
  for (const b of party.balloons) {
    assert.ok(b.y > H, 'empiezan abajo');
    assert.ok(b.x > W * 0.1 && b.x < W * 0.9, 'dentro de la pantalla');
  }
});

test('los globos suben', () => {
  const party = createParty(W, H, createRng(2));
  const before = party.balloons.map((b) => b.y);
  party.update(0.5);
  party.balloons.forEach((b, i) => assert.ok(b.y < before[i]));
});

test('tocar un globo lo explota; tocar el cielo vacío no hace nada', () => {
  const party = createParty(W, H, createRng(3));
  party.update(3);
  const b = party.balloons.find((q) => q.y < H && q.y > 0);
  assert.ok(b, 'hay un globo a la vista');
  assert.equal(party.pop(b.x + 10, b.y - 10), b);
  assert.ok(b.popped);
  assert.equal(party.pop(b.x, b.y), null, 'un globo explotado no se vuelve a explotar');
  assert.equal(party.pop(-500, -500), null);
  assert.equal(party.popped, 1);
});

test('la fiesta acaba cuando no quedan globos: explotados o idos por arriba', () => {
  const party = createParty(W, H, createRng(4));
  assert.ok(!party.done);
  for (let i = 0; i < 400 && !party.done; i++) party.update(0.05);
  assert.ok(party.done, 'al final todos se van volando');
  assert.equal(party.popped, 0);

  const party2 = createParty(W, H, createRng(5));
  for (let i = 0; i < 400 && !party2.done; i++) {
    party2.update(0.05);
    for (const b of party2.balloons) if (!b.popped && b.y < H - 50) party2.pop(b.x, b.y);
  }
  assert.ok(party2.done);
  assert.equal(party2.popped, 8);
});
