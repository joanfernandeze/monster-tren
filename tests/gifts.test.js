import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GIFTS, GIFT_IDS, pickGift, giftKind, ownedOf } from '../js/gifts.js';
import { createRng } from '../js/rng.js';

test('hay gorros, bocinas y pegatinas, con ids únicos', () => {
  assert.equal(new Set(GIFT_IDS).size, GIFTS.length);
  for (const kind of ['hat', 'horn', 'sticker']) assert.ok(GIFTS.filter((g) => g.kind === kind).length >= 4, kind);
  assert.equal(giftKind('corona'), 'hat');
  assert.equal(giftKind('nada'), null);
  assert.deepEqual(ownedOf(['corona', 'pato', 'pirata'], 'hat'), ['corona', 'pirata']);
});

test('el cofre trae siempre algo nuevo hasta tenerlo todo', () => {
  const rng = createRng(3);
  const owned = [];
  for (let i = 0; i < GIFTS.length; i++) {
    const g = pickGift(rng, owned);
    assert.ok(g && !owned.includes(g));
    owned.push(g);
  }
  assert.equal(pickGift(rng, owned), null);
});

test('el cofre intenta no repetir tipo de regalo', () => {
  const rng = createRng(9);
  for (let i = 0; i < 50; i++) assert.notEqual(giftKind(pickGift(rng, [], 'hat')), 'hat');
});
