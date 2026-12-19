import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoarding, grabPassenger, dropPassenger, allBoarded, platformSlots, seatSpot } from '../js/passengers.js';

const slots = [{ x: 1000, y: -40 }, { x: 1130, y: -40 }, { x: 1260, y: -40 }, { x: 1390, y: -40 }];
const wagons = [{ x: 400, y: -140, w: 155, h: 140 }];
const make = () => createBoarding(slots, ['vaca', 'oveja', 'cerdo', 'vaca']);

test('hay 4 viajeros esperando en el andén', () => {
  const b = make();
  assert.equal(b.list.length, 4);
  b.list.forEach((p, i) => {
    assert.equal(p.x, slots[i].x);
    assert.equal(p.state, 'wait');
  });
  assert.equal(b.list[1].species, 'oveja');
});

test('se coge el viajero más cercano al dedo; lejos no se coge nada', () => {
  const b = make();
  assert.equal(grabPassenger(b, 1140, -70), b.list[1]);
  assert.equal(b.list[1].state, 'held');
  assert.equal(grabPassenger(b, 1140, -70), null, 'uno ya cogido no se vuelve a coger');
  assert.equal(grabPassenger(b, 3000, -70), null);
});

test('soltarlo cerca del vagón lo sube; lejos, vuelve a su sitio', () => {
  const b = make();
  const p = grabPassenger(b, 1000, -60);
  assert.equal(dropPassenger(b, p, 700, -100, wagons), false);
  assert.equal(p.state, 'wait');
  assert.equal(p.x, 1000);
  grabPassenger(b, 1000, -60);
  assert.equal(dropPassenger(b, p, 470, -100, wagons), true);
  assert.equal(p.state, 'boarded');
  assert.equal(p.seat, 0);
});

test('zona generosa: un poco fuera del vagón también vale', () => {
  const b = make();
  const p = grabPassenger(b, 1000, -60);
  assert.equal(dropPassenger(b, p, 400 + 155 + 40, -200, wagons), true);
});

test('con los 4 dentro, se puede seguir', () => {
  const b = make();
  assert.ok(!allBoarded(b));
  for (const sl of slots) {
    const p = grabPassenger(b, sl.x, sl.y - 20);
    dropPassenger(b, p, 470, -80, wagons);
  }
  assert.ok(allBoarded(b));
  assert.deepEqual(b.list.map((p) => p.seat), [0, 1, 2, 3]);
});

test('andén ancho: los 4 en fila, sin salirse', () => {
  const slots = platformSlots(1000, 1800);
  assert.equal(slots.length, 4);
  assert.ok(slots.every((sl) => sl.foot === slots[0].foot && sl.scale === 1));
  assert.ok(slots[0].x - 75 >= 1000 && slots[3].x + 75 <= 1800);
  for (let i = 1; i < 4; i++) assert.ok(slots[i].x - slots[i - 1].x >= 150);
});

test('andén estrecho: dos filas, sin salirse', () => {
  const slots = platformSlots(1000, 1350);
  assert.equal(new Set(slots.map((sl) => sl.foot)).size, 2);
  for (const sl of slots) assert.ok(sl.x - 75 * sl.scale >= 1000 && sl.x + 75 * sl.scale <= 1350);
});

test('asientos: con un vagón van todos en él; con dos, dos en cada uno', () => {
  assert.deepEqual([0, 1, 2, 3].map((i) => seatSpot(1, i).wagon), [0, 0, 0, 0]);
  assert.deepEqual([0, 1, 2, 3].map((i) => seatSpot(2, i).wagon), [0, 0, 1, 1]);
  const fr = [0, 1, 2, 3].map((i) => seatSpot(1, i).frac);
  assert.ok(fr.every((f, i) => f > 0 && f < 1 && (i === 0 || f > fr[i - 1])));
});
