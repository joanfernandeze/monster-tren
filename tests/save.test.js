import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaultState, sanitize, loadState, saveState, addCoins, canBuy, buy, select, createStore,
} from '../js/save.js';

const IDS = ['vapor', 'bala', 'mercancias', 'bomberos', 'monstruo'];
const bala = { id: 'bala', price: 30 };

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
  };
}

test('estado inicial: 0 monedas y solo el tren de vapor', () => {
  assert.deepEqual(defaultState(), { coins: 0, unlocked: ['vapor'], selected: 'vapor' });
});

test('sin almacenamiento se usa el estado inicial', () => {
  assert.deepEqual(loadState(null, IDS), defaultState());
});

test('datos corruptos vuelven al estado inicial', () => {
  assert.deepEqual(loadState(fakeStorage({ 'monstertren.v1': '{no es json' }), IDS), defaultState());
});

test('un almacenamiento que lanza errores no rompe nada', () => {
  const broken = {
    getItem() { throw new Error('bloqueado'); },
    setItem() { throw new Error('bloqueado'); },
  };
  assert.deepEqual(loadState(broken, IDS), defaultState());
  assert.doesNotThrow(() => saveState(broken, defaultState()));
});

test('sanitize limpia valores raros', () => {
  const s = sanitize({ coins: -5, unlocked: ['bala', 'inventado', 'bala'], selected: 'inventado' }, IDS);
  assert.deepEqual(s, { coins: 0, unlocked: ['vapor', 'bala'], selected: 'vapor' });
});

test('addCoins suma monedas enteras', () => {
  assert.equal(addCoins(defaultState(), 7).coins, 7);
});

test('no se puede comprar sin monedas suficientes', () => {
  const s = { ...defaultState(), coins: 29 };
  assert.equal(canBuy(s, bala), false);
  assert.equal(buy(s, bala), s);
});

test('comprar descuenta monedas, desbloquea y selecciona', () => {
  const s = buy({ ...defaultState(), coins: 45 }, bala);
  assert.deepEqual(s, { coins: 15, unlocked: ['vapor', 'bala'], selected: 'bala' });
});

test('no se compra dos veces el mismo tren', () => {
  const s = { coins: 100, unlocked: ['vapor', 'bala'], selected: 'vapor' };
  assert.equal(canBuy(s, bala), false);
  assert.equal(buy(s, bala), s);
});

test('solo se puede seleccionar un tren desbloqueado', () => {
  const s = defaultState();
  assert.equal(select(s, 'bala'), s);
  assert.equal(select({ ...s, unlocked: ['vapor', 'bala'] }, 'bala').selected, 'bala');
});

test('la tienda guarda y recupera el progreso', () => {
  const storage = fakeStorage();
  const store = createStore(storage, IDS);
  store.addCoins(40);
  assert.equal(store.buy(bala), true);
  assert.equal(store.buy(bala), false);
  const again = createStore(storage, IDS);
  assert.deepEqual(again.state, { coins: 10, unlocked: ['vapor', 'bala'], selected: 'bala' });
});
