import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './lib/juego.js';
import { TRAIN_IDS } from '../js/trains.js';
import { buildPause } from '../js/scenes/build.js';

const all = Object.fromEntries(Array.from({ length: 32 }, (_, i) => [i, 1]));

function station(g) {
  g.go('run', { trainId: 'vapor' }, 0);
  g.scene.warp(g.scene.debug().station.stopX - 400);
  g.until((d) => d.station.state === 'boarding', 10);
  const d = g.scene.debug();
  return { d, at: (p) => [p.x - d.cam, p.y + d.base] };
}

test('en el andén, dos dedos a la vez no dejan a nadie sin subir', () => {
  const g = newGame({ stars: all });
  const { d, at } = station(g);
  const [a, b] = d.passengers;
  g.down(1, ...at(a));
  g.down(2, ...at(b));
  g.up(1, ...at(a));
  g.up(2, ...at(b));
  assert.ok(d.passengers.every((p) => p.state !== 'held'));
  g.until((o) => o.passengers.every((p) => p.state === 'boarded'), 90);
  assert.ok(g.scene.debug().passengers.every((p) => p.state === 'boarded'));
  g.until((o) => o.speed > 0, 15);
  assert.ok(g.scene.debug().speed > 0, 'el tren arranca');
});

test('pausar con un viajero en el dedo no lo deja colgado', () => {
  const g = newGame({ stars: all });
  const { d, at } = station(g);
  g.down(1, ...at(d.passengers[0]));
  g.pause();
  g.up(1, 0, 0);
  g.menu(0);
  assert.equal(g.scene.shell(), 'play');
  assert.ok(d.passengers.every((p) => p.state !== 'held'));
});

test('pausar arrastrando una pieza: al seguir, el taller y las vías responden', () => {
  const g = newGame({ stars: all });
  g.go('build', { trainId: 'vapor' }, 0);
  g.step(1);
  let pc = g.scene.debug().pieces[0];
  g.down(1, pc.x, pc.y);
  g.pause();
  g.up(1, 640, 300);
  g.menu(0);
  g.step(2);
  for (let i = 0; i < 12 && !g.scene.debug().done; i++) {
    const { pieces, slots } = g.scene.debug();
    pc = pieces.find((p) => slots.some((s) => !s.filled && s.type === p.type) && !p.placed);
    if (!pc) break;
    const s = slots.find((o) => !o.filled && o.type === pc.type);
    g.drag(pc.x, pc.y, s.x, s.y);
    g.step(1);
  }
  assert.ok(g.scene.debug().done, 'se puede terminar el tren');

  g.go('rails', {}, 3);
  g.step(1);
  const p = g.scene.debug().pieces[0];
  g.down(1, p.x, p.y);
  g.pause();
  g.up(1, 640, 300);
  g.menu(0);
  g.step(2);
  const n = g.spoken.length;
  g.step(40);
  assert.ok(g.spoken.length > n, 'vuelve a dar pistas');
});

test('pausar pintando no deja muerto el botón verde', () => {
  const g = newGame();
  g.go('paint', { trainId: 'vapor' });
  g.step(1);
  const { tray, goBtn } = g.scene.debug();
  g.down(1, tray[0].x, tray[0].y);
  g.pause();
  g.up(1, 640, 300);
  g.menu(0);
  g.tap(goBtn.x, goBtn.y);
  assert.equal(g.name, 'run');
});

test('un dedo que ya estaba puesto no anula el botón del menú de pausa', () => {
  const g = newGame();
  g.go('paint', { trainId: 'vapor' });
  g.step(1);
  g.down(1, 640, 300);
  g.pause();
  const { view } = g.game;
  const x = view.W / 2 - 1.5 * Math.min(230, (view.W - 120) / 4);
  g.down(2, x, view.H * 0.52);
  g.up(1, 640, 300);
  g.up(2, x, view.H * 0.52);
  assert.equal(g.scene.shell(), 'play');
});

test('cofre: las monedas se guardan aunque se salga al mapa, y «Repetir» no da otro regalo', () => {
  const g = newGame({ coins: 10 });
  g.go('chest', { trainId: 'vapor', coins: 70 }, 0);
  g.step(1);
  const { chest } = g.scene.debug();
  for (let i = 0; i < 3; i++) g.tap(chest.x, chest.y - 80);
  assert.equal(g.game.store.state.gifts.length, 1);
  g.pause();
  g.menu(1);
  assert.equal(g.name, 'reward');
  assert.equal(g.game.store.state.gifts.length, 1);
  assert.equal(g.coins, 80);
});

test('el viaje en tren guarda cada moneda una sola vez, de la vía a los premios', () => {
  const g = newGame({ coins: 5 });
  g.go('fuel', { trainId: 'vapor', earned: 20, coins: 7 }, 0);
  g.pause();
  g.menu(3);
  assert.equal(g.name, 'map');
  assert.equal(g.coins, 12);

  g.go('chest', { trainId: 'vapor', earned: 20 }, 0);
  g.step(1);
  const { chest } = g.scene.debug();
  for (let i = 0; i < 3; i++) g.tap(chest.x, chest.y - 80);
  g.step(5);
  assert.equal(g.name, 'reward');
  assert.equal(g.coins, 12);
  assert.equal(g.scene.debug().earned, 20);
});

test('galletas: al acabar, la estrella y las monedas ya están guardadas', () => {
  const g = newGame({ stars: { 0: 1 } });
  g.go('cookie', {}, 1);
  for (let i = 0; i < 12000 && g.scene.debug().phase !== 'end'; i++) {
    const d = g.scene.debug();
    if (d.phase === 'ask') g.tap(d.monsters.find((o) => o.m.right).x, g.game.view.H - 150);
    g.scene.update(1 / 60);
  }
  const { coins } = g.scene.debug();
  assert.ok(coins > 0);
  g.pause();
  g.menu(3);
  assert.equal(g.name, 'map');
  assert.ok(g.game.store.state.stars[1] & 1, 'parada superada');
  assert.equal(g.coins, coins);
});

test('números: la pregunta se repite al seguir y si se queda pensando', () => {
  const g = newGame({ stars: all });
  g.go('numbers', {}, 2);
  g.until((d) => d.phase === 'ask');
  g.step(0.3);
  const n = g.spoken.length;
  g.pause();
  g.step(1);
  g.menu(0);
  g.step(1);
  assert.equal(g.spoken.length, n + 1);
  g.step(11);
  assert.equal(g.spoken.length, n + 2);
  g.step(60);
  assert.ok(g.spoken.length <= n + 6, 'sin agobiar');
});

test('la pantalla de descanso no se salta por el tren de los números', () => {
  const g = newGame({ stars: all, rest: 15 });
  g.game.played = 16 * 60;
  for (const [name, p] of [['map'], ['numhome'], ['numbers', { free: true }]]) {
    g.go(name, p);
    assert.equal(g.name, 'rest', name);
  }
  g.go('numbers', {}, 2);
  assert.equal(g.name, 'numbers', 'una parada empezada no se corta');
});

test('al montar el tren, el botón de pausa no tapa ninguna pieza, en ningún tamaño de pantalla', () => {
  const g = newGame({ stars: all });
  const { view } = g.game;
  const before = { W: view.W, safe: { ...view.safe } };
  try {
    for (const [W, side] of [[960, 0], [1152, 0], [1280, 0], [1560, 59], [1599, 85], [1680, 0]]) {
      Object.assign(view, { W, safe: { top: 0, bottom: 0, left: side, right: side } });
      const b = buildPause(view);
      for (const trainId of TRAIN_IDS) {
        g.go('build', { trainId }, 0);
        for (const { piece, homeX, homeY, trayScale } of g.scene.debug().pieces) {
          const dx = Math.max(0, Math.abs(b.x - homeX) - (piece.w * trayScale) / 2);
          const dy = Math.max(0, Math.abs(b.y - homeY) - (piece.h * trayScale) / 2);
          assert.ok(Math.hypot(dx, dy) >= 40, `${trainId}, ${piece.id}, pantalla de ${W}`);
        }
      }
    }
  } finally {
    Object.assign(view, before);
  }
});
