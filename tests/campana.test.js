import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from './lib/juego.js';
import { mission } from '../tools/robot.js';

// Un lienzo de mentira: acepta cualquier dibujo y todo sale limpio.
const ctx = new Proxy({}, {
  get: (o, k) => (k in o ? o[k] : (...a) => (k === 'getImageData' ? { data: new Uint8ClampedArray(a[2] * a[3] * 4) } : { width: 10, addColorStop() {} })),
  set: (o, k, v) => { o[k] = v; return true; },
});
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };

test('la campaña entera se puede terminar: 32 paradas seguidas, fallando a veces', () => {
  const g = newGame();
  globalThis.window = { __game: g.game, __scene: () => g.scene };
  for (let i = 0; i < 32; i++) {
    const before = g.coins;
    const r = mission(i, { wrong: 0.2, seed: 7 + i });
    assert.ok(r.ok, JSON.stringify(r));
    assert.ok(g.game.store.state.stars[i] & 1, `estrella de la parada ${i}`);
    assert.ok(g.coins > before, `monedas de la parada ${i}`);
  }
  assert.equal(g.game.store.state.stats.rails > 0 && g.game.store.state.stats.cookies > 0, true);
});
