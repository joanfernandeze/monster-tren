import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSnapSlot, isComplete } from '../js/snap.js';

const slots = () => [
  { type: 'cabin', x: 100, y: 100, filled: false },
  { type: 'wheel', x: 200, y: 300, filled: false },
  { type: 'wheel', x: 400, y: 300, filled: false },
];

test('encaja en el hueco de su tipo si está cerca', () => {
  const s = slots();
  assert.equal(findSnapSlot('cabin', s, 130, 120, 80), s[0]);
});

test('no encaja si está demasiado lejos', () => {
  assert.equal(findSnapSlot('cabin', slots(), 300, 300, 80), null);
});

test('no encaja en huecos de otro tipo', () => {
  assert.equal(findSnapSlot('cabin', slots(), 200, 300, 80), null);
});

test('una rueda vale para cualquier hueco de rueda libre: el más cercano', () => {
  const s = slots();
  assert.equal(findSnapSlot('wheel', s, 390, 310, 80), s[2]);
  s[2].filled = true;
  assert.equal(findSnapSlot('wheel', s, 390, 310, 250), s[1]);
});

test('justo en el radio también encaja', () => {
  const s = slots();
  assert.equal(findSnapSlot('cabin', s, 180, 100, 80), s[0]);
});

test('isComplete solo es cierto con todos los huecos llenos', () => {
  const s = slots();
  assert.equal(isComplete(s), false);
  s.forEach((x) => { x.filled = true; });
  assert.equal(isComplete(s), true);
});
