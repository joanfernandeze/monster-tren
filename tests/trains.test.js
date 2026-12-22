import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRAINS, TRAIN_IDS, getTrain, trainBounds } from '../js/trains.js';
import { BUILD } from '../js/config.js';
import { SHAPE_NAMES } from '../js/drawTrain.js';
import { GIFT_TRAIN } from '../js/support.js';

test('hay 15 trenes con ids únicos, y el de regalo aparte', () => {
  assert.equal(TRAINS.filter((t) => !t.gift).length, 15);
  assert.equal(new Set(TRAIN_IDS).size, 16);
  assert.deepEqual(TRAINS.filter((t) => t.gift).map((t) => t.id), [GIFT_TRAIN]);
});

test('el primero es el de vapor, gratis, y los precios nunca bajan', () => {
  assert.equal(TRAINS[0].id, 'vapor');
  assert.equal(TRAINS[0].price, 0);
  const list = TRAINS.filter((t) => !t.gift);
  for (let i = 1; i < list.length; i++) assert.ok(list[i].price >= list[i - 1].price);
});

test('los trenes nuevos: dinosaurio y policía de 10 piezas; cohete y circo de 12', () => {
  const size = (id) => getTrain(id).pieces.filter((p) => !BUILD.preplaced.includes(p.type)).length;
  assert.deepEqual(['dinosaurio', 'policia', 'cohete', 'circo'].map(size), [10, 10, 12, 12]);
  assert.deepEqual(['dinosaurio', 'policia', 'cohete', 'circo'].map((id) => getTrain(id).price), [200, 250, 350, 450]);
});

test('camión de bomberos y de la basura de 10 piezas; excavadora de 12 con dos vagones', () => {
  const ids = ['camionbomberos', 'basura', 'excavadora'];
  const size = (id) => getTrain(id).pieces.filter((p) => !BUILD.preplaced.includes(p.type)).length;
  assert.deepEqual(ids.map(size), [10, 10, 12]);
  assert.deepEqual(ids.map((id) => getTrain(id).price), [500, 600, 700]);
  assert.equal(getTrain('excavadora').pieces.filter((p) => p.type === 'wagon').length, 2);
});

for (const train of TRAINS) {
  const puzzle = train.pieces.filter((p) => !BUILD.preplaced.includes(p.type));
  const byType = (type) => train.pieces.filter((p) => p.type === type);

  test(`${train.id}: puzzle de 6, 8, 10 o 12 piezas, con 2 ruedas solo si es de 6`, () => {
    const wheels = byType('wheel').length;
    assert.ok([6, 8, 10, 12].includes(puzzle.length), `${puzzle.length} piezas`);
    assert.equal(wheels, puzzle.length === 6 ? 2 : 4);
  });

  test(`${train.id}: un chasis, un cuerpo, una cabina, un accesorio y 1 o 2 vagones`, () => {
    for (const type of ['chassis', 'body', 'cabin', 'accessory']) assert.equal(byType(type).length, 1, type);
    assert.ok([1, 2].includes(byType('wagon').length));
  });

  test(`${train.id}: las piezas que comparten tipo son idénticas (así encajan en cualquiera de sus huecos)`, () => {
    const types = new Set(train.pieces.map((p) => p.type));
    for (const type of types) {
      const list = byType(type);
      for (const p of list) {
        assert.equal(p.shape, list[0].shape, type);
        assert.equal(p.w, list[0].w, type);
        assert.equal(p.h, list[0].h, type);
        assert.equal(p.y, list[0].y, type);
        assert.equal(p.cargo, list[0].cargo, type);
      }
    }
  });

  test(`${train.id}: ids únicos, formas conocidas, tamaños que se pueden coger; ruedas y vagones en el suelo`, () => {
    assert.equal(new Set(train.pieces.map((p) => p.id)).size, train.pieces.length);
    for (const p of train.pieces) {
      assert.ok(SHAPE_NAMES.includes(p.shape), p.shape);
      assert.ok(p.w >= 30 && p.h >= 30, p.id);
    }
    for (const p of [...byType('wheel'), ...byType('wagon')]) assert.equal(p.y + p.h / 2, 0, p.id);
  });

  test(`${train.id}: los vagones van enganchados en fila detrás de la locomotora`, () => {
    const wagons = byType('wagon').sort((a, b) => b.x - a.x);
    let edge = Math.min(...train.pieces.filter((p) => p.type !== 'wagon').map((p) => p.x - p.w / 2));
    for (const wg of wagons) {
      assert.ok(wg.x + wg.w / 2 <= edge, `${wg.id} se solapa`);
      assert.ok(edge - (wg.x + wg.w / 2) <= 20, `${wg.id} demasiado lejos`);
      assert.ok(wg.r > 0 && wg.cargo);
      edge = wg.x - wg.w / 2;
    }
  });
}

test('getTrain devuelve el de vapor si el id no existe', () => {
  assert.equal(getTrain('no-existe').id, 'vapor');
  assert.equal(getTrain('bala').id, 'bala');
});

test('trainBounds calcula la caja del tren de vapor, con su vagón', () => {
  assert.deepEqual(trainBounds(getTrain('vapor')), { minX: -530, maxX: 210, minY: -357, maxY: 0, w: 740, h: 357 });
});

test('los tres trenes de superhéroes cuestan 50 y cada uno tiene su poder', () => {
  const ids = ['arana', 'gigante', 'rayo'];
  assert.deepEqual(ids.map((id) => getTrain(id).price), [50, 50, 50]);
  assert.deepEqual(ids.map((id) => getTrain(id).power), ['hook', 'smash', 'spark']);
  const size = (id) => getTrain(id).pieces.filter((p) => !BUILD.preplaced.includes(p.type)).length;
  assert.deepEqual(ids.map(size), [8, 10, 8]);
});
