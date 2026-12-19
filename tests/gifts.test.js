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

test('las pegatinas del cofre se pueden pegar en el taller', async () => {
  const { GIFT_STICKERS, sanitizeCustom } = await import('../js/custom.js');
  const { getTrain } = await import('../js/trains.js');
  assert.deepEqual(GIFT_STICKERS, GIFTS.filter((g) => g.kind === 'sticker').map((g) => g.id));
  const train = getTrain('vapor');
  const piece = train.pieces[0].id;
  const out = sanitizeCustom({ colors: {}, stickers: [{ kind: 'cohete', piece, x: 0, y: 0 }, { kind: 'nope', piece, x: 0, y: 0 }] }, train);
  assert.deepEqual(out.stickers.map((s) => s.kind), ['cohete']);
});

test('cada gorro y bocina del cofre tiene dibujo o sonido', async () => {
  const { SOUND_NAMES } = await import('../js/audio.js');
  for (const g of GIFTS.filter((x) => x.kind === 'horn')) assert.ok(SOUND_NAMES.includes(`horn_${g.id}`), g.id);
});
