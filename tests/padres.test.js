// La zona de padres dentro de la app de Android, con una app de mentira.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const calls = [];
let withCoffee = true;
globalThis.window = {
  TurboApp: {
    version: () => '1.0', cafes: () => withCoffee, ready() {}, refresh() {},
    rate: () => calls.push('rate'), share: (t) => calls.push(t), buy: (id) => calls.push(id), open: (u) => calls.push(u),
  },
};
const { newGame } = await import('./lib/juego.js');
const { connectShop, shop } = await import('../js/bridge.js');
const { fakeDocument } = await import('./lib/lienzo.js');
const ctx = fakeDocument();

function parents(tab) {
  const g = newGame({});
  connectShop({ onOwned: (ids) => g.game.store.setSupport(ids) });
  g.go('parents', { tab });
  const { quiz } = g.scene.debug();
  for (const k of String(quiz.a * quiz.b)) g.scene.key(`Digit${k}`, true);
  g.scene.key('Enter', true);
  g.step(0.1);
  assert.equal(g.scene.debug().mode, 'main');
  return g;
}
const button = (g, id) => g.scene.debug().buttons.find((b) => b.id === id);
const press = (g, id) => { const b = button(g, id); g.tap(b.x + b.w / 2, b.y + b.h / 2); };

test('la versión sin cafés no enseña «Apoyar», y opinar y compartir funcionan', () => {
  withCoffee = false;
  const g = parents('progreso');
  assert.equal(shop.cafes, false);
  assert.equal(button(g, 'tab_apoyar'), undefined);
  press(g, 'opinar');
  press(g, 'compartir');
  assert.equal(calls[0], 'rate');
  assert.match(calls[1], /https:\/\/play\.google\.com\/store\/apps\/details\?id=io\.github\.joanfernandeze\.turbochuchu$/);
  g.scene.draw(ctx);
});

test('con cafés: tras comprar se dan las gracias y no quedan botones que cobren por nada', () => {
  withCoffee = true;
  const g = parents('apoyar');
  assert.ok(button(g, 'tab_apoyar'));
  window.turboEvent({ type: 'products', prices: { cafe_pequeno: '1,99 €', cafe_grande: '4,99 €', cafe_merienda: '9,99 €' } });
  window.turboEvent({ type: 'status', status: 'ready' });
  g.step(0.1);
  assert.equal(button(g, 'buy_cafe_grande').text, '4,99 €');
  press(g, 'buy_cafe_grande');
  assert.equal(calls.at(-1), 'cafe_grande');
  window.turboEvent({ type: 'owned', ids: ['cafe_grande'] });
  g.step(0.1);
  assert.match(g.scene.debug().thanks, /pegatinas/);
  assert.deepEqual(['cafe_pequeno', 'cafe_grande', 'cafe_merienda'].map((id) => !!button(g, `buy_${id}`).dead), [true, true, false]);
  g.scene.draw(ctx);
  // Al volver otro día no se repiten las gracias, pero lo comprado sigue.
  g.go('parents', { tab: 'apoyar' });
  g.step(0.1);
  assert.equal(g.scene.debug().thanks, '');
});
