// Lo que encontraron las auditorías del 22-12-2026 (un niño, diseño infantil, juego de móvil), con
// «niños» de reglas simples que mueven las pantallas de verdad.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fakeDocument } from './lib/lienzo.js';
import { newGame } from './lib/juego.js';
import { createRng } from '../js/rng.js';
import { BOSS_INFO } from '../js/boss.js';
import { PAINTS } from '../js/custom.js';
import { getTrain } from '../js/trains.js';
import { makeRound } from '../js/cookies.js';
import { findDots } from '../js/counting.js';
import { answerNumber } from '../js/save.js';
import { LEVELS } from '../js/levels.js';

fakeDocument(); // el túnel de lavado prepara un lienzo al entrar

const all = Object.fromEntries(Array.from({ length: 32 }, (_, i) => [i, 1]));
const said = (g, text) => g.spoken.flat().filter((t) => t === text).length;

// Deja el tren delante del jefe de una parada.
function atBoss(level) {
  const g = newGame({ stars: all });
  g.go('run', { trainId: 'vapor' }, level);
  g.step(1);
  g.scene.warp(g.scene.debug().boss.x - 1600);
  return g;
}

for (const level of [0, 4, 8, 12, 16, 20, 24, 28]) {
  test(`parada ${level + 1}: al jefe se le gana solo saltando, en menos de un minuto`, () => {
    for (let seed = 1; seed <= 3; seed++) {
      const g = atBoss(level);
      const rng = createRng(seed);
      let s = 0;
      while (g.scene.debug().boss.state !== 'defeated' && s < 90) {
        g.scene.key('Space', true);
        g.scene.key('Space', false);
        const wait = 0.8 + rng() * 1.6;
        g.step(wait);
        s += wait;
      }
      assert.ok(s < 60, `tarda ${Math.round(s)} s`);
    }
  });
}

test('delante del jefe sin saber qué hacer, se repite el truco', () => {
  const g = atBoss(4);
  g.step(30);
  assert.ok(said(g, BOSS_INFO.bear.say) >= 2, `lo dice ${said(g, BOSS_INFO.bear.say)} veces`);
});

test('en las carreras, ganar no corta la explicación del jefe', () => {
  for (const level of [4, 12, 20, 28]) {
    const g = newGame({ stars: all });
    const when = {};
    let s = 0;
    const speak = g.game.speak;
    g.game.speak = (t) => { for (const x of [].concat(t)) when[x] ??= s; speak(t); };
    g.go('run', { trainId: 'vapor' }, level);
    g.step(1);
    g.scene.warp(g.scene.debug().boss.x - 5000);
    while (s < 60 && !g.scene.debug().boss.seen) { g.step(0.1); s += 0.1; g.scene.key('Space', true); }
    g.step(4);
    const boss = Object.keys(when).find((t) => t.startsWith('¡Cuidado'));
    const race = Object.keys(when).find((t) => t.includes('ganado la carrera') || t.startsWith('¡Casi!'));
    assert.ok(boss && race, 'se oyen las dos');
    assert.ok(when[boss] - when[race] > 1.65, `parada ${level + 1}: ${(when[boss] - when[race]).toFixed(1)} s entre las dos`);
  }
});

test('en el andén, un toque basta para que suba el viajero', () => {
  const g = newGame({ stars: all });
  g.go('run', { trainId: 'vapor' }, 0);
  g.scene.warp(g.scene.debug().station.stopX - 400);
  g.until((d) => d.station.state === 'boarding', 10);
  for (let i = 0; i < 4; i++) {
    const d = g.scene.debug();
    const p = d.passengers.find((o) => o.state === 'wait');
    g.tap(p.x - d.cam, p.y + d.base);
    g.step(0.8);
  }
  assert.ok(g.scene.debug().passengers.every((p) => p.state === 'boarded'));
});

test('en el andén se explica qué hacer, y al subir todos se celebra', () => {
  const g = newGame({ stars: all });
  g.go('run', { trainId: 'vapor' }, 0);
  g.scene.warp(g.scene.debug().station.stopX - 400);
  g.until((d) => d.station.state === 'boarding', 10);
  assert.equal(said(g, '¡Estos animales quieren subir al tren! Tócalos uno a uno.'), 1);
  g.step(10);
  assert.equal(said(g, '¡Estos animales quieren subir al tren! Tócalos uno a uno.'), 2, 'se repite si no hace nada');
  for (let i = 0; i < 4; i++) {
    const d = g.scene.debug();
    const p = d.passengers.find((o) => o.state === 'wait');
    g.tap(p.x - d.cam, p.y + d.base);
    g.step(0.8);
  }
  assert.equal(said(g, '¡Todos a bordo!'), 1);
});

const HELP = '¡Un animal en la vía! Toca la bocina para que se aparte.';

// Un viaje cuya misión no sea saltar animales, parado ante el primero que sale (sin nada antes que
// frene el tren o le dé turbo).
function meetAnimal(seen = {}) {
  for (let i = 0; i < 300; i++) {
    const g = newGame({ stars: { 0: 0 }, seen: { run: 9, ...seen } });
    g.go('run', { trainId: 'vapor' }, 0);
    if (g.scene.debug().mission.id === 'saltos') continue;
    const a = g.scene.debug().items.find((it) => it.kind === 'animal');
    const d = g.scene.debug();
    if (d.items.some((it) => it !== a && it.kind !== 'coin' && it.x > a.x - 1300 && it.x < a.x + 200)) continue;
    g.scene.warp(a.x - (d.front - d.x) - 1000);
    g.step(3.5);
    return { g, a };
  }
  throw new Error('no sale ninguna vía así');
}

test('ante el primer animal el tren espera, se explica la bocina y al tocarla sigue', () => {
  const { g, a } = meetAnimal();
  assert.equal(said(g, HELP), 1);
  assert.ok(g.scene.debug().speed < 5, 'espera');
  assert.ok(a.x > g.scene.debug().front, 'sin chocar con él');
  g.scene.key('KeyH', true);
  g.step(1.5);
  assert.ok(a.done);
  assert.ok(g.scene.debug().speed > 100, 'sigue');
  assert.equal(g.game.store.state.seen.animal, 1);
});

test('si no hace nada, el animal acaba apartándose solo; y quien ya sabe no tiene que esperar', () => {
  const { g, a } = meetAnimal();
  g.step(14);
  assert.ok(a.done);
  assert.equal(g.game.store.state.seen.animal, undefined, 'aún no lo ha aprendido');
  const again = meetAnimal({ animal: 3 });
  assert.equal(said(again.g, HELP), 0);
});

test('las frases del superpoder se dicen una vez por viaje', () => {
  const g = newGame({ stars: all });
  g.go('run', { trainId: 'vapor' }, 0);
  g.step(6);
  for (let i = 0; i < 3; i++) {
    g.scene.fillPower();
    g.scene.key('KeyP', true);
    g.step(3);
  }
  assert.equal(said(g, '¡Nube de vapor!'), 1);
});

// ---------- Taller y pintura ----------
test('al pintar, tocar el gorro no abre la pausa, y el primer color se nota', () => {
  const g = newGame({ stars: all, gifts: ['gorro_pirata', 'pirata'] });
  g.go('paint', { trainId: 'vapor' }, 0);
  g.step(1);
  const { hatBtn, hornBtn, pots, selected } = g.scene.debug();
  for (const b of [hatBtn, hornBtn]) {
    for (let a = 0; a < 12; a++) {
      g.tap(b.x + Math.cos(a) * b.r * 0.95, b.y + Math.sin(a) * b.r * 0.95);
      assert.equal(g.scene.shell(), 'play');
    }
  }
  assert.notEqual(PAINTS[pots[selected].i], getTrain('vapor').colors.main);
});

test('soltar una pieza cerca de su hueco basta, y la ayuda llega pronto', () => {
  const g = newGame({ stars: all });
  g.go('build', { trainId: 'vapor' }, 0);
  g.step(1);
  const { pieces, slots } = g.scene.debug();
  const pc = pieces.find((p) => p.type === 'cabin');
  const s = slots.find((o) => o.type === 'cabin');
  g.drag(pc.x, pc.y, s.x + 75, s.y + 75);
  g.step(1);
  assert.ok(s.filled);
  g.step(5);
  assert.ok(g.scene.debug().hint, 'ya enseña dónde va otra');
});

// ---------- Mapa y trenes ----------
test('en el mapa, un toque que resbala abre la parada', () => {
  for (const slip of [0, 19, 25, 40]) {
    const g = newGame({ stars: { 0: 1 } });
    g.go('map');
    g.step(1);
    const n = g.scene.debug().nodes[1];
    g.drag(n.x, n.y, n.x + slip, n.y);
    assert.equal(g.name, 'cookie', `resbalando ${slip}`);
  }
});

test('la portada y el mapa avisan cuando se puede comprar un tren, y el mapa lleva al garaje', () => {
  for (const [coins, can] of [[10, false], [60, true]]) {
    const g = newGame({ stars: { 0: 1 }, coins });
    g.go('home');
    g.step(0.1);
    assert.equal(g.scene.debug().canBuy, can);
    g.go('map');
    g.step(0.1);
    assert.equal(g.scene.debug().canBuy, can);
    const b = g.scene.debug().garage;
    g.tap(b.x, b.y);
    assert.equal(g.name, 'garage');
    g.scene.key('Escape', true);
    assert.equal(g.name, 'map');
  }
});

// ---------- Galletas ----------
function cookies(level, play) {
  const g = newGame({ stars: all });
  g.go('cookie', {}, level);
  for (let i = 0; i < 60 * 400 && g.name === 'cookie'; i++) {
    g.scene.update(1 / 60);
    if (g.name === 'cookie' && g.scene.debug().phase === 'ask') play(g, g.scene.debug());
  }
  assert.notEqual(g.name, 'cookie', 'se termina');
  return g.game.store.state.stars[level];
}
const feed = (g, d, right) => {
  const m = d.monsters.find((o) => !o.off && !!o.m.right === right);
  if (m) g.tap(m.x, g.game.view.H - 200);
};

test('galletas: esperar a que la mano diga cuál es no da la segunda estrella; saberlo, sí', () => {
  for (const level of [1, 29]) {
    assert.equal(cookies(level, (g, d) => { if (d.hint > 0) feed(g, d, true); }) & 2, 0, `parada ${level + 1}, esperando`);
    let think = 0;
    assert.equal(cookies(level, (g, d) => { think += 1 / 60; if (think > 11) { think = 0; feed(g, d, true); } }) & 2, 2, `parada ${level + 1}, pensando 11 s`);
  }
});

test('galletas: en el último mundo se cuenta de tres en adelante', () => {
  const rng = createRng(3);
  let prev = null;
  for (let i = 0; i < 400; i++) {
    prev = makeRound(rng, 'count', { i: i % 8, w: 7, prev });
    assert.ok(prev.cookie.chips >= 3);
    assert.ok(prev.monsters.filter((m) => m.right).length === 1 && prev.monsters.length === 3);
  }
});

test('galletas: rojo y verde no salen juntos cuando hay que buscar un color', () => {
  const rng = createRng(4);
  for (let i = 0; i < 2000; i++) {
    const r = makeRound(rng, 'color', { i: i % 8, w: i % 8, n: 3, sharp: i % 2 === 0 });
    const c = r.monsters.map((m) => m.color);
    assert.ok(!(['rojo', 'verde'].includes(r.cookie.color) && c.includes('rojo') && c.includes('verde')), c.join());
  }
});

// ---------- Vías ----------
function rails(level, every, pickTap, seed = level + 1) {
  const g = newGame({ stars: all });
  const now = Date.now;
  Date.now = () => seed * 7919; // los tableros de esta semilla, siempre los mismos
  g.go('rails', {}, level);
  Date.now = now;
  const rng = createRng(seed);
  let s = 0;
  for (let i = 0; i < 60 * 900 && g.name === 'rails'; i++) {
    g.scene.update(1 / 60);
    if (g.name !== 'rails') break;
    s += 1 / 60;
    if (s > every && g.scene.debug().phase === 'play') { s = 0; pickTap(g, g.scene.debug(), rng); }
  }
  assert.notEqual(g.name, 'rails', 'se termina');
  return g.game.store.state.stars[level];
}
const cellXY = (d, c) => [d.ox + (c.c + 0.5) * d.S, d.oy + (c.r + 0.5) * d.S];
const solve = (g, d) => {
  const bad = d.puzzle.cells.find((c) => c.loose && c.piece !== c.need);
  if (bad) { g.tap(...cellXY(d, bad)); return; }
  const hole = d.puzzle.cells.find((c) => c.gap && !c.piece);
  const p = hole && d.pieces.find((o) => !o.used && o.piece === hole.need && !o.back);
  if (p) { const [x, y] = cellXY(d, hole); g.drag(p.x, p.y, x, y + d.S * 0.12); }
};

test('vías: pensar despacio no quita la segunda estrella', () => {
  for (const level of [3, 11, 19, 31]) assert.equal(rails(level, 13, solve) & 2, 2, `parada ${level + 1}`);
});

test('vías: girar sin mirar se puede terminar siempre, pero desde la parada 16 casi nunca da la segunda estrella', () => {
  const blind = (g, d, rng) => {
    const loose = d.puzzle.cells.filter((c) => c.loose);
    if (loose.length) g.tap(...cellXY(d, loose[Math.floor(rng() * loose.length)]));
  };
  // Con suerte se acierta alguna vez (un 8 % en la 16 y un 2 % en la 24): se mira la proporción.
  const N = 60;
  const won = (level) => Array.from({ length: N }, (_, i) => rails(level, 0.7, blind, i + 1) & 2).filter(Boolean).length;
  assert.equal(won(7), N, 'en la 8 aún se perdona');
  for (const level of [15, 23]) assert.ok(won(level) <= N * 0.2, `parada ${level + 1}: ${won(level)} de ${N}`);
});

// ---------- Números ----------
test('números: tras fallar «¿dónde está el…?», el tablero enseña cuántos son; sin voz, desde el principio', () => {
  assert.equal(findDots({ q: { type: 'find' }, tries: 0, muted: false }), false);
  assert.equal(findDots({ q: { type: 'find' }, tries: 1, muted: false }), true);
  assert.equal(findDots({ q: { type: 'find' }, tries: 0, muted: true }), true);
  assert.equal(findDots({ q: { type: 'count' }, tries: 2, muted: true }), false);
});

test('números: fallar a la primera resta, y lo que ya se sabe no se pierde', () => {
  let s = { count: { skill: 3, nums: { 4: 2, 5: 3 }, streak: 1, best: 1, trips: 0 } };
  s = answerNumber(s, { answer: 4, correct: false, first: true });
  s = answerNumber(s, { answer: 5, correct: false, first: true });
  s = answerNumber(s, { answer: 6, correct: false, first: true });
  assert.deepEqual([s.count.nums[4], s.count.nums[5], s.count.nums[6] || 0], [1, 3, 0]);
});

// ---------- Lo que añadió el diseñador de juegos de móvil ----------
test('sin tocar nada, o solo pitando, también se pasa al jefe', () => {
  for (const level of [0, 4, 8, 12, 16, 20, 24, 28]) {
    for (const key of [null, 'KeyH']) {
      const g = atBoss(level);
      let s = 0;
      for (; s < 150 && g.scene.debug().boss.state !== 'defeated'; s += 1) {
        if (key) { g.scene.key(key, true); g.scene.key(key, false); }
        g.step(1);
      }
      assert.ok(s < 150, `parada ${level + 1}, ${key || 'nada'}`);
    }
  }
});

test('tocar al jefe o al propio tren hace saltar', () => {
  const g = atBoss(0);
  g.until((d) => d.boss.x - d.front < 500 && !d.airborne, 20);
  let d = g.scene.debug();
  g.tap(d.boss.x - d.cam + 100, d.base - 80);
  assert.ok(g.scene.debug().airborne, 'tocando al jefe');
  g.until((o) => !o.airborne, 5);
  d = g.scene.debug();
  g.tap((d.front + d.back) / 2 - d.cam, d.base - 90);
  assert.ok(g.scene.debug().airborne, 'tocando el tren');
});

test('con la campaña hecha, se celebra y siempre brilla una parada a la que le falte algo', () => {
  const almost = { ...all };
  delete almost[31];
  const g = newGame({ stars: { ...almost, 0: 7, 1: 7 } });
  g.game.lastResult = { level: 31, before: 0, after: 1 };
  g.game.store.state.stars[31] = 1;
  g.go('map');
  g.step(8);
  assert.ok(said(g, '¡Lo has conseguido!') === 1);
  assert.equal(g.scene.debug().next, 2);
  const h = newGame({ stars: Object.fromEntries(Array.from({ length: 32 }, (_, i) => [i, 7])) });
  h.go('map');
  h.step(2);
  assert.equal(h.scene.debug().next, 32);
});

test('una parada ya hecha deja saltarse el montaje, sin premio', () => {
  for (const [stars, can] of [[{}, false], [{ 0: 1 }, true]]) {
    const g = newGame({ stars });
    g.go('build', { trainId: 'vapor' }, 0);
    g.step(1);
    const { skip } = g.scene.debug();
    g.tap(skip.x, skip.y);
    g.step(3);
    assert.equal(g.name, can ? 'paint' : 'build');
    assert.equal(g.coins, 0);
  }
});

test('desde el garaje se pinta el tren elegido y se vuelve, sin monedas', () => {
  const g = newGame({ stars: all });
  g.go('garage', { from: 'map' });
  g.step(0.5);
  const c = g.scene.debug().cards.find((o) => o.train.id === 'vapor');
  g.tap(c.x + c.w / 2, c.y + c.h / 2);
  assert.equal(g.name, 'paint');
  const { goBtn } = g.scene.debug();
  g.tap(goBtn.x, goBtn.y);
  assert.equal(g.name, 'garage');
  g.scene.key('Escape', true);
  assert.equal(g.name, 'map');
  assert.equal(g.coins, 0);
});

test('números: el segundo fallo en el mismo hueco es corto', () => {
  const g = newGame({ stars: all });
  g.go('numbers', {}, 2);
  const wrong = () => {
    const d = g.scene.debug();
    const st = d.stones.find((o) => !o.gone && o.n !== d.q.answer);
    g.scene.key(`Digit${st.n % 10}`, true);
    let s = 0;
    for (; s < 30 && !(s > 0.5 && g.scene.debug().phase === 'ask'); s += 0.1) g.step(0.1);
    return s;
  };
  g.until((d) => d.phase === 'ask', 20);
  const one = wrong();
  const two = wrong();
  assert.ok(two < one - 1.5 && two < 7, `${one.toFixed(1)} s y ${two.toFixed(1)} s`);
});

// ---------- El primer viaje, la gasolinera, tocar el tren y la zona de padres ----------
test('el primer viaje es corto y solo pide saltar y pitar; después sale todo', () => {
  for (let i = 0; i < 30; i++) {
    const g = newGame({ stars: {} });
    g.go('run', { trainId: 'vapor' }, 0);
    const d = g.scene.debug();
    assert.ok(d.firstRide && d.surprises.length === 0 && d.egg.where === 'air');
    assert.ok(d.egg.x > 4000 && d.egg.x < d.boss.x - 1500, `huevo en ${d.egg.x}`);
    assert.ok(!d.items.some((it) => it.kind === 'star'));
  }
  const g = newGame({ stars: {} });
  g.go('run', { trainId: 'vapor' }, 0);
  let s = 0;
  for (; s < 240 && g.name === 'run'; s += 1) {
    const d = g.scene.debug();
    assert.notEqual(d.fork.state, 'choose');
    if (s % 2) { g.scene.key('Space', true); g.scene.key('Space', false); }
    g.step(1);
  }
  assert.ok(s < 200, `llega al final (${s} s)`);
  const h = newGame({ stars: { 0: 1 } });
  h.go('run', { trainId: 'vapor' }, 0);
  const d = h.scene.debug();
  assert.ok(!d.firstRide && d.surprises.length > 0 && d.items.some((it) => it.kind === 'star'));
});

test('gasolinera: con el botón rojo antes que la manguera, la mano sale enseguida', () => {
  const g = newGame({ stars: all });
  g.go('fuel', { trainId: 'vapor' });
  g.step(0.5);
  const { pumpBtn } = g.scene.debug();
  g.tap(pumpBtn.x, pumpBtn.y);
  assert.equal(g.scene.debug().state, 'choose');
  assert.ok(g.scene.debug().idle >= 1, 'la pista está al caer');
});

test('en galletas y vías, tocar el tren pita y no cuenta como fallo', () => {
  for (const [name, level] of [['cookie', 1], ['rails', 3]]) {
    const g = newGame({ stars: all });
    let honks = 0;
    g.game.horn = () => { honks += 1; };
    g.go(name, {}, level);
    g.until((d) => d.phase === (name === 'cookie' ? 'ask' : 'play'), 20);
    const { train } = g.scene.debug();
    g.tap(train.x, train.y);
    assert.equal(honks, 1, name);
  }
});

test('vías: la primera pieza torcida se gira aunque el tren asome por encima', () => {
  const level = LEVELS.findIndex((l) => l.kind === 'rails' && l.w === 1);
  let seen = 0;
  for (let i = 0; i < 400 && seen < 3; i++) {
    const g = newGame({ stars: all });
    g.go('rails', {}, level);
    g.until((d) => d.phase === 'play', 20);
    const d = g.scene.debug();
    const cell = d.puzzle.cells[0];
    if (!cell.loose) continue;
    seen += 1;
    const was = cell.piece;
    g.tap(d.ox + (cell.c + 0.2) * d.S, d.oy + (cell.r + 0.5) * d.S);
    assert.notEqual(cell.piece, was);
  }
  assert.ok(seen > 0, 'ha salido alguna vez');
});

test('mapa: al acabar la última parada pendiente no se anuncia como nueva una ya hecha', () => {
  const stars = { ...Object.fromEntries(LEVELS.map((_, i) => [i, i < 9 ? 7 : 1])), 8: 7 };
  const g = newGame({ stars });
  g.game.lastResult = { level: 8, before: 0, after: 7, bits: 7, openBefore: 31 };
  g.go('map');
  const kinds = g.scene.debug().anim.steps.map((s) => s.kind);
  assert.ok(kinds.includes('end') && !kinds.includes('open'), kinds.join());
});
