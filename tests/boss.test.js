import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBoss, bossContact, stompBoss, updateBoss, jumpInFront } from '../js/boss.js';
import { BOSS } from '../js/config.js';

const at = (boss, dx, alt, len = 370) => ({ front: boss.x + dx, back: boss.x + dx - len, alt });

test('lejos no hay contacto', () => {
  const boss = createBoss(5000);
  assert.equal(bossContact(boss, at(boss, -100, 0)), 'none');
});

test('si llega por el suelo, el jefe le corta el paso', () => {
  const boss = createBoss(5000);
  assert.equal(bossContact(boss, at(boss, 30, 0)), 'block');
});

test('si llega por el aire, aunque sea a media altura, es un pisotón (muy permisivo)', () => {
  const boss = createBoss(5000);
  assert.equal(bossContact(boss, at(boss, 30, BOSS.h * 0.5)), 'stomp');
  assert.equal(bossContact(boss, at(boss, 30, BOSS.h * 1.2)), 'stomp');
});

test('tras un pisotón el jefe se aplasta y retrocede; mientras, no hay contacto', () => {
  const boss = createBoss(5000);
  assert.equal(stompBoss(boss), 'stomped');
  assert.equal(boss.hits, 1);
  assert.equal(bossContact(boss, at(boss, 30, 0)), 'none');
  for (let i = 0; i < 100; i++) updateBoss(boss, 0.02);
  assert.equal(boss.state, 'wait');
  assert.equal(boss.x, 5000 + BOSS.retreat);
});

test('al tercer pisotón el jefe pierde y ya no estorba', () => {
  const boss = createBoss(5000);
  stompBoss(boss);
  for (let i = 0; i < 100; i++) updateBoss(boss, 0.02);
  stompBoss(boss);
  for (let i = 0; i < 100; i++) updateBoss(boss, 0.02);
  assert.equal(stompBoss(boss), 'defeated');
  assert.equal(boss.hits, BOSS.hitsToWin);
  assert.equal(bossContact(boss, at(boss, 30, 0)), 'none');
});

test('si el tren lo sobrevuela entero, el jefe vuelve a ponerse delante', () => {
  const boss = createBoss(5000);
  const pos = at(boss, BOSS.w + 400, 300);
  assert.equal(bossContact(boss, pos), 'over');
  jumpInFront(boss, pos.front);
  assert.ok(boss.x > pos.front);
  assert.equal(bossContact(boss, pos), 'none');
});
