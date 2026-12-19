import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateTrack, potentialCoins, itemWidth, itemReach, EGG, GADGET_KINDS } from '../js/track.js';
import { createRng } from '../js/rng.js';
import { TRACK, RUN, SIZES } from '../js/config.js';

const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);
const MOVERS = { animal: RUN.animalWalkMax, rollbarrel: RUN.rollMax };

test('la misma semilla genera la misma vía', () => {
  assert.deepEqual(generateTrack(createRng(5)), generateTrack(createRng(5)));
});

test('la vía es larga: unos 40000', () => {
  assert.ok(TRACK.length >= 40000);
});

test('los elementos están ordenados y dentro de la vía', () => {
  for (const seed of SEEDS) {
    const { length, items } = generateTrack(createRng(seed));
    assert.equal(length, TRACK.length);
    for (let i = 0; i < items.length; i++) {
      assert.ok(items[i].x >= TRACK.start, `semilla ${seed}`);
      assert.ok(items[i].x < length - 200, `semilla ${seed}`);
      if (i > 0) assert.ok(items[i].x >= items[i - 1].x, `semilla ${seed}`);
    }
  }
});

test('nunca hay una roca justo después de una rampa', () => {
  for (const seed of SEEDS) {
    const { items } = generateTrack(createRng(seed));
    for (const ramp of items.filter((it) => it.kind === 'ramp')) {
      const close = items.some((it) => it.kind === 'rock' && it.x > ramp.x && it.x - ramp.x < 1200);
      assert.ok(!close, `semilla ${seed}`);
    }
  }
});

test('nunca hay un animal donde aterriza el tren después de una rampa', () => {
  for (const seed of SEEDS) {
    const { items } = generateTrack(createRng(seed));
    for (const ramp of items.filter((it) => it.kind === 'ramp')) {
      const close = items.some((it) => it.kind === 'animal' && it.x > ramp.x && it.x - RUN.animalWalkMax - ramp.x < 1100);
      assert.ok(!close, `semilla ${seed}`);
    }
  }
});

test('dos rocas siempre tienen espacio entre ellas', () => {
  for (const seed of SEEDS) {
    const rocks = generateTrack(createRng(seed)).items.filter((it) => it.kind === 'rock');
    for (let i = 1; i < rocks.length; i++) assert.ok(rocks[i].x - rocks[i - 1].x >= 1500, `semilla ${seed}`);
  }
});

test('lo que se mueve hacia el tren tiene sitio y no se mete en lo de atrás', () => {
  for (const seed of SEEDS) {
    const solid = generateTrack(createRng(seed)).items.filter((it) => it.kind !== 'coin');
    for (let i = 1; i < solid.length; i++) {
      const it = solid[i];
      if (!(it.kind in MOVERS)) continue;
      const prev = solid[i - 1];
      const room = it.x - MOVERS[it.kind] - (prev.x + itemWidth(prev));
      assert.ok(room >= 150, `semilla ${seed}: ${it.kind} tras ${prev.kind}, sitio ${room}`);
    }
  }
});

// (Aparte, la lluvia de monedas, el desvío y la misión dan más.)
test('hay entre 36 y 56 monedas posibles por partida en la vía', () => {
  for (const seed of SEEDS) {
    const n = potentialCoins(generateTrack(createRng(seed)).items);
    assert.ok(n >= 36 && n <= 56, `semilla ${seed}: ${n}`);
  }
});

test('animales y barriles rodantes dan 0 o 1 moneda; los grupos de barriles son de 2 o 3', () => {
  for (const seed of SEEDS.slice(0, 20)) {
    for (const it of generateTrack(createRng(seed)).items) {
      if (it.kind === 'animal' || it.kind === 'rollbarrel') assert.ok(it.coins === 0 || it.coins === 1);
      if (it.kind === 'animal') assert.ok(Number.isInteger(it.variant) && it.variant >= 0);
      if (it.kind === 'barrels') assert.ok(it.count === 2 || it.count === 3);
    }
  }
});

test('hay variedad: monedas, cajas, rocas, rampas, barro, animales y barriles', () => {
  const kinds = new Set();
  for (const seed of SEEDS.slice(0, 10)) generateTrack(createRng(seed)).items.forEach((it) => kinds.add(it.kind));
  for (const k of ['coin', 'box', 'rock', 'ramp', 'mud', 'animal', 'barrels', 'rollbarrel']) assert.ok(kinds.has(k), k);
});

test('cada partida trae varios animales y barriles', () => {
  for (const seed of SEEDS) {
    const items = generateTrack(createRng(seed)).items;
    const animals = items.filter((it) => it.kind === 'animal').length;
    const barrels = items.filter((it) => it.kind === 'barrels' || it.kind === 'rollbarrel').length;
    assert.ok(animals >= 2, `semilla ${seed}: ${animals} animales`);
    assert.ok(barrels >= 2, `semilla ${seed}: ${barrels} barriles`);
  }
});

test('muchas rampas llevan detrás una fila de 2 o 3 coches para aplastar, donde aterriza el tren', () => {
  let ramps = 0;
  let withCars = 0;
  for (const seed of SEEDS) {
    const { items } = generateTrack(createRng(seed));
    for (const ramp of items.filter((it) => it.kind === 'ramp')) {
      ramps += 1;
      const cars = items.find((it) => it.kind === 'cars' && it.x > ramp.x && it.x - ramp.x < 1000);
      if (!cars) continue;
      withCars += 1;
      const gap = cars.x - (ramp.x + SIZES.ramp.w);
      assert.ok(gap >= 200 && gap <= 320, `semilla ${seed}: hueco ${gap}`);
      assert.ok(cars.count === 2 || cars.count === 3);
      assert.ok(cars.coins === 0 || cars.coins === cars.count);
    }
    for (const cars of items.filter((it) => it.kind === 'cars')) {
      assert.ok(items.some((it) => it.kind === 'ramp' && it.x < cars.x && cars.x - it.x < 1000), `semilla ${seed}: coches sin rampa`);
    }
  }
  assert.ok(withCars / ramps > 0.5, `${withCars} de ${ramps}`);
});

test('cada partida trae 1 o 2 turbos, nunca en el aire', () => {
  for (const seed of SEEDS) {
    const turbos = generateTrack(createRng(seed)).items.filter((it) => it.kind === 'turbo');
    assert.ok(turbos.length >= 1 && turbos.length <= 2, `semilla ${seed}: ${turbos.length}`);
    for (const tb of turbos) assert.ok(tb.alt > 0 && tb.alt < 150);
  }
});

test('el final de la vía queda libre para el jefe', () => {
  for (const seed of SEEDS) {
    const { items, bossX, length } = generateTrack(createRng(seed));
    assert.ok(bossX > length - 2600 && bossX < length - 1200, `semilla ${seed}: ${bossX}`);
    for (const it of items) assert.ok(it.x + itemWidth(it) < bossX - 600, `semilla ${seed}: ${it.kind} en ${it.x}`);
  }
});

test('a mitad de la vía hay una estación con sitio libre para parar', () => {
  for (const seed of SEEDS) {
    const { items, stopX, length } = generateTrack(createRng(seed));
    assert.ok(stopX > length * 0.45 && stopX < length * 0.55, `semilla ${seed}`);
    for (const it of items) {
      const walk = MOVERS[it.kind] || 0;
      const clear = it.x + itemWidth(it) < stopX - 1500 || it.x - walk > stopX + 1000;
      assert.ok(clear, `semilla ${seed}: ${it.kind} en ${it.x}`);
    }
  }
});

test('cada partida trae alguna valla, nunca donde aterriza el tren', () => {
  for (const seed of SEEDS) {
    const { items } = generateTrack(createRng(seed));
    const fences = items.filter((it) => it.kind === 'fence');
    assert.ok(fences.length >= 1, `semilla ${seed}: ${fences.length} vallas`);
    for (const fe of fences) {
      assert.ok(fe.coins === 0 || fe.coins === RUN.fenceCoins);
      const ramp = items.some((it) => it.kind === 'ramp' && it.x < fe.x && fe.x - it.x < 1100);
      assert.ok(!ramp, `semilla ${seed}: valla tras una rampa`);
    }
  }
});

test('el desvío es un tramo libre, lejos de la estación y del jefe', () => {
  const walk = { animal: RUN.animalWalkMax, rollbarrel: RUN.rollMax };
  for (const seed of SEEDS) {
    const { items, stopX, forkX, forkLen, bossX } = generateTrack(createRng(seed));
    assert.ok(forkX > 5000, `semilla ${seed}`);
    assert.ok(forkX + forkLen < stopX - TRACK.stopClearBefore || forkX > stopX + TRACK.stopClearAfter, `semilla ${seed}`);
    assert.ok(forkX + forkLen < bossX - 2500, `semilla ${seed}`);
    for (const it of items) {
      const clear = it.x + itemWidth(it) < forkX - TRACK.forkClearBefore || it.x - (walk[it.kind] || 0) > forkX + forkLen;
      assert.ok(clear, `semilla ${seed}: ${it.kind} en ${it.x} (desvío en ${forkX})`);
    }
  }
});

test('cada vía esconde un huevo dorado: en el aire en un hueco libre o en un camino del desvío', () => {
  const walk = { animal: RUN.animalWalkMax, rollbarrel: RUN.rollMax };
  const where = new Set();
  for (const seed of SEEDS) {
    const { items, egg, forkX, stopX, bossX } = generateTrack(createRng(seed));
    where.add(egg.where);
    if (egg.where === 'fork') {
      assert.ok(['puente', 'cueva'].includes(egg.route));
      assert.equal(egg.x, forkX + EGG.forkOffset);
      continue;
    }
    assert.ok(egg.x > 4000 && egg.x < bossX, `semilla ${seed}`);
    assert.ok(Math.abs(egg.x - stopX) > 1500, `semilla ${seed}`);
    for (const it of items) {
      const near = it.x - (walk[it.kind] || 0) < egg.x + EGG.minGap / 2 - 1 && it.x + itemWidth(it) > egg.x - EGG.minGap / 2 + 1;
      assert.ok(!near, `semilla ${seed}: ${it.kind} en ${it.x} junto al huevo en ${egg.x}`);
    }
  }
  assert.deepEqual([...where].sort(), ['air', 'fork']);
});

test('las vías difíciles tienen más obstáculos que las fáciles', () => {
  const count = (d) => SEEDS.slice(0, 30).reduce((n, seed) => n + generateTrack(createRng(seed), TRACK, { difficulty: d }).items.filter((it) => it.kind !== 'coin').length, 0);
  assert.ok(count(1) > count(0) * 1.15, `${count(0)} → ${count(1)}`);
});

test('fácil o difícil, los obstáculos que se mueven siempre tienen sitio', () => {
  const MOVERS = { animal: RUN.animalWalkMax, rollbarrel: RUN.rollMax };
  for (const d of [0, 1]) {
    for (const seed of SEEDS.slice(0, 40)) {
      const solid = generateTrack(createRng(seed), TRACK, { difficulty: d }).items.filter((it) => it.kind !== 'coin');
      for (let i = 1; i < solid.length; i++) {
        const it = solid[i];
        if (!(it.kind in MOVERS)) continue;
        const prev = solid[i - 1];
        assert.ok(it.x - MOVERS[it.kind] - (prev.x + itemWidth(prev)) >= 150, `dificultad ${d}, semilla ${seed}`);
      }
    }
  }
});

test('las cosas nuevas del mapa solo salen si la vía las trae, y con sitio para volar detrás', () => {
  for (const seed of SEEDS.slice(0, 40)) {
    assert.ok(!generateTrack(createRng(seed)).items.some((it) => GADGET_KINDS.includes(it.kind)), `semilla ${seed}`);
  }
  const seen = new Set();
  for (const seed of SEEDS) {
    const { items } = generateTrack(createRng(seed), TRACK, { difficulty: 1, kinds: GADGET_KINDS });
    const solid = items.filter((it) => it.kind !== 'coin');
    for (let i = 0; i < solid.length; i++) {
      const it = solid[i];
      if (!GADGET_KINDS.includes(it.kind)) continue;
      seen.add(it.kind);
      const next = solid[i + 1];
      if (next) {
        const walk = next.kind === 'animal' ? RUN.animalWalkMax : next.kind === 'rollbarrel' ? RUN.rollMax : 0;
        assert.ok(next.x - walk >= it.x + itemReach(it), `semilla ${seed}: ${next.kind} dentro del ${it.kind}`);
      }
      const prev = solid[i - 1];
      // Justo detrás de una rampa no (ahí aterriza el tren); después de una estación o un desvío, sí.
      if (prev && prev.kind === 'ramp') assert.ok(it.x - prev.x > 2000, `semilla ${seed}: ${it.kind} donde aterriza el tren`);
      assert.ok(it.x + itemReach(it) < TRACK.length - TRACK.bossFromEnd, `semilla ${seed}: ${it.kind} en el jefe`);
    }
  }
  assert.deepEqual([...seen].sort(), [...GADGET_KINDS].sort());
});
