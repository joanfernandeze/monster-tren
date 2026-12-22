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

import { BOSS_OF, BOSS_INFO, BOSS_TRICKS, honkBoss, bossHeight, shotHits } from '../js/boss.js';
import { MAP_WORLDS } from '../js/levels.js';

test('cada mundo del mapa tiene su jefe, todos distintos', () => {
  const kinds = MAP_WORLDS.map((w) => BOSS_OF[w]);
  assert.equal(new Set(kinds).size, MAP_WORLDS.length);
  for (const k of kinds) assert.ok(BOSS_INFO[k] && BOSS_INFO[k].say && BOSS_INFO[k].title && BOSS_INFO[k].album, k);
});

test('el oso tapado no se deja pisar; con la bocina se destapa un rato', () => {
  const boss = createBoss(5000, 'bear');
  assert.equal(bossContact(boss, at(boss, 30, BOSS.h)), 'guard');
  assert.equal(honkBoss(boss, 5000 - BOSS_TRICKS.hornRange - 100), false, 'demasiado lejos');
  assert.equal(honkBoss(boss, 4500), true);
  assert.equal(bossContact(boss, at(boss, 30, BOSS.h)), 'stomp');
  for (let i = 0; i < 200; i++) updateBoss(boss, 0.02);
  assert.equal(bossContact(boss, at(boss, 30, BOSS.h)), 'guard', 'se vuelve a tapar');
});

test('el cactus saca y esconde los pinchos él solo', () => {
  const boss = createBoss(5000, 'cactus');
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    updateBoss(boss, 0.02);
    seen.add(bossContact(boss, at(boss, 30, BOSS.h)));
  }
  assert.deepEqual([...seen].sort(), ['guard', 'stomp']);
});

test('el cangrejo anda adelante y atrás alrededor de su sitio', () => {
  const boss = createBoss(5000, 'crab');
  let min = Infinity;
  let max = -Infinity;
  for (let i = 0; i < 300; i++) {
    updateBoss(boss, 0.02);
    min = Math.min(min, boss.x);
    max = Math.max(max, boss.x);
  }
  assert.ok(min < 4900 && max > 5100);
});

test('el gorila y el muñeco tiran cosas solo con el tren cerca; las bolas caen y se deshacen', () => {
  for (const kind of ['gorilla', 'snowman']) {
    const far = createBoss(5000, kind);
    for (let i = 0; i < 300; i++) updateBoss(far, 0.02, 1000);
    assert.equal(far.shots.length, 0, `${kind} lejos`);
    const near = createBoss(5000, kind);
    let thrown = 0;
    let landed = 0;
    for (let i = 0; i < 300; i++) {
      const before = near.shots.length;
      landed += updateBoss(near, 0.02, 4000).length;
      if (near.shots.length > before) thrown++;
    }
    assert.ok(thrown >= 2, `${kind} tira`);
    if (kind === 'snowman') assert.ok(landed >= 1);
  }
  const sh = { x: 100, alt: 60 };
  assert.ok(shotHits(sh, { x0: 0, x1: 200, alt: 0, h: 120 }));
  assert.ok(!shotHits(sh, { x0: 0, x1: 200, alt: 200, h: 120 }), 'saltado');
});

test('el muñeco de nieve encoge; el platillo y la gominola se levantan del suelo', () => {
  const sn = createBoss(5000, 'snowman');
  const h0 = bossHeight(sn);
  stompBoss(sn);
  assert.ok(bossHeight(sn) < h0);
  for (const kind of ['ufo', 'jelly']) {
    const b = createBoss(5000, kind);
    let max = 0;
    for (let i = 0; i < 200; i++) {
      updateBoss(b, 0.02);
      max = Math.max(max, b.lift);
    }
    assert.ok(max > 50, kind);
    // Por debajo de su altura de pisotón, corta el paso.
    assert.equal(bossContact(b, at(b, 30, b.lift + 10)), 'block');
  }
});
