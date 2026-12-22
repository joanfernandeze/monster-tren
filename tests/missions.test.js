import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MISSION_IDS, missionText, missionGoals, pickMission, missionEvent } from '../js/missions.js';
import { planSurprises, freeSpans, SURPRISES } from '../js/surprises.js';
import { generateTrack } from '../js/track.js';
import { createRng } from '../js/rng.js';
import { EXTRAS } from '../js/config.js';

const SEEDS = Array.from({ length: 60 }, (_, i) => i + 1);

test('la misión siempre se puede cumplir con la vía que ha salido', () => {
  for (const seed of SEEDS) {
    const { items } = generateTrack(createRng(seed));
    const m = pickMission(createRng(seed * 3), items);
    assert.ok(MISSION_IDS.includes(m.id));
    assert.ok(m.goal >= 1);
    const boxes = items.filter((it) => it.kind === 'box' || it.kind === 'barrels').length;
    const animals = items.filter((it) => it.kind === 'animal').length;
    const cars = items.filter((it) => it.kind === 'cars').reduce((n, it) => n + it.count, 0);
    const fences = items.filter((it) => it.kind === 'fence').length;
    const max = { cajas: boxes, saltos: animals, coches: cars, vallas: fences, monedas: 30, bocina: 99 }[m.id];
    assert.ok(m.goal <= max, `semilla ${seed}: ${m.id} ${m.goal} de ${max}`);
    assert.ok(m.text.startsWith('¡') && m.text.endsWith('!'));
  }
});

test('hay variedad de misiones', () => {
  const seen = new Set(SEEDS.map((seed) => pickMission(createRng(seed), generateTrack(createRng(seed)).items).id));
  assert.ok(seen.size >= 5, [...seen].join(','));
});

test('la misión cuenta solo lo suyo y avisa una vez al cumplirse', () => {
  const m = { id: 'cajas', goal: 2, done: 0, complete: false };
  assert.equal(missionEvent(m, 'horn'), false);
  assert.equal(m.done, 0);
  assert.equal(missionEvent(m, 'box'), false);
  assert.equal(missionEvent(m, 'box'), true);
  assert.equal(missionEvent(m, 'box'), false);
  assert.equal(m.done, 2);
  assert.ok(m.complete);
  assert.equal(missionEvent(null, 'box'), false);
});

test('las metas no piden más de lo que hay', () => {
  const goals = missionGoals([{ kind: 'box' }, { kind: 'fence' }]);
  assert.deepEqual(Object.keys(goals).sort(), ['bocina', 'monedas', 'vallas']);
  assert.equal(goals.vallas, 1);
  assert.equal(missionText('vallas', 1), '¡Rompe la valla!');
  assert.equal(missionText('cajas', 3), '¡Rompe tres cajas!');
});

test('dos sorpresas distintas por partida, en tramos libres y sin pisarse', () => {
  for (const seed of SEEDS) {
    const track = generateTrack(createRng(seed));
    const plan = planSurprises(createRng(seed + 1000), track);
    assert.equal(plan.length, 2, `semilla ${seed}`);
    assert.notEqual(plan[0].kind, plan[1].kind);
    const spans = freeSpans(track);
    for (const sp of plan) {
      assert.ok(SURPRISES.includes(sp.kind));
      assert.ok(spans.some(([a, b]) => sp.x >= a && sp.x + sp.len <= b), `semilla ${seed}: ${sp.kind} en ${sp.x}`);
      assert.ok(sp.x + sp.len < track.forkX - EXTRAS.forkSign || sp.x > track.forkX + track.forkLen, `semilla ${seed}`);
    }
    assert.ok(plan[0].x + plan[0].len + 2500 <= plan[1].x, `semilla ${seed}`);
  }
});
