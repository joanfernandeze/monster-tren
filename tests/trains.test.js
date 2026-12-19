import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRAINS, TRAIN_IDS, getTrain, trainBounds } from '../js/trains.js';
import { BUILD } from '../js/config.js';

const KNOWN_SHAPES = [
  'chassis', 'boiler', 'cabin', 'nose', 'pantograph', 'chimney', 'container',
  'beacon', 'tank', 'ladder', 'monster', 'teeth', 'wheel', 'wagon',
];

test('hay 5 trenes con ids únicos', () => {
  assert.equal(TRAINS.length, 5);
  assert.equal(new Set(TRAIN_IDS).size, 5);
});

test('el primero es el de vapor, gratis, y los precios suben', () => {
  assert.equal(TRAINS[0].id, 'vapor');
  assert.equal(TRAINS[0].price, 0);
  for (let i = 1; i < TRAINS.length; i++) assert.ok(TRAINS[i].price > TRAINS[i - 1].price);
});

for (const train of TRAINS) {
  const puzzle = train.pieces.filter((p) => !BUILD.preplaced.includes(p.type));

  test(`${train.id}: puzzle de 6 piezas con 2 ruedas u 8 piezas con 4 ruedas`, () => {
    const wheels = puzzle.filter((p) => p.type === 'wheel').length;
    assert.ok((puzzle.length === 6 && wheels === 2) || (puzzle.length === 8 && wheels === 4));
  });

  test(`${train.id}: una pieza de cada tipo que no es rueda, vagón incluido`, () => {
    for (const type of ['chassis', 'body', 'cabin', 'accessory', 'wagon']) {
      assert.equal(train.pieces.filter((p) => p.type === type).length, 1, type);
    }
  });

  test(`${train.id}: ids únicos, formas conocidas, tamaños positivos; ruedas y vagón en el suelo`, () => {
    assert.equal(new Set(train.pieces.map((p) => p.id)).size, train.pieces.length);
    for (const p of train.pieces) {
      assert.ok(KNOWN_SHAPES.includes(p.shape), p.shape);
      assert.ok(p.w > 0 && p.h > 0, p.id);
    }
    for (const p of train.pieces.filter((q) => q.type === 'wheel' || q.type === 'wagon')) {
      assert.equal(p.y + p.h / 2, 0, p.id);
    }
  });

  test(`${train.id}: el vagón va enganchado detrás de la locomotora`, () => {
    const wagon = train.pieces.find((p) => p.type === 'wagon');
    const locoMinX = Math.min(...train.pieces.filter((p) => p.type !== 'wagon').map((p) => p.x - p.w / 2));
    assert.ok(wagon.x + wagon.w / 2 <= locoMinX);
    assert.ok(locoMinX - (wagon.x + wagon.w / 2) <= 20);
    assert.ok(wagon.r > 0 && wagon.cargo);
  });
}

test('getTrain devuelve el de vapor si el id no existe', () => {
  assert.equal(getTrain('no-existe').id, 'vapor');
  assert.equal(getTrain('bala').id, 'bala');
});

test('trainBounds calcula la caja del tren de vapor, con su vagón', () => {
  assert.deepEqual(trainBounds(getTrain('vapor')), { minX: -530, maxX: 210, minY: -357, maxY: 0, w: 740, h: 357 });
});
