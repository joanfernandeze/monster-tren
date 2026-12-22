import { test } from 'node:test';
import { emptyStats } from '../js/album.js';
import { emptyCount } from '../js/save.js';
import assert from 'node:assert/strict';
import {
  defaultState, sanitize, loadState, saveState, addCoins, canBuy, buy, select, createStore, advanceWorld,
  setMusic, addGift, equip,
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

// Lo que hay además de monedas y trenes cuando no se ha tocado nada.
const REST = {
  world: 0, custom: {}, music: true, gifts: [], hat: null, horn: null, stars: {}, stats: emptyStats(), album: [], count: emptyCount(),
  ver: 2, reach: 0, seen: {}, lang: null, vol: { music: 0.7, sfx: 1, voice: 1 }, rest: 0, support: [],
};

test('estado inicial: 0 monedas y solo el tren de vapor', () => {
  assert.deepEqual(defaultState(), { coins: 0, unlocked: ['vapor'], selected: 'vapor', ...REST });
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
  assert.deepEqual(s, { coins: 0, unlocked: ['vapor', 'bala'], selected: 'vapor', ...REST });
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
  assert.deepEqual(s, { coins: 15, unlocked: ['vapor', 'bala'], selected: 'bala', ...REST });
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
  assert.deepEqual(again.state, { coins: 10, unlocked: ['vapor', 'bala'], selected: 'bala', ...REST });
});

test('el mundo avanza en cada partida y se guarda', () => {
  assert.equal(advanceWorld(defaultState()).world, 1);
  assert.equal(sanitize({ world: 3 }, IDS).world, 3);
  assert.equal(sanitize({ world: -2 }, IDS).world, 0);
  assert.equal(sanitize({ world: 'luna' }, IDS).world, 0);
  const storage = fakeStorage();
  const store = createStore(storage, IDS);
  assert.equal(store.nextWorld(), 0);
  assert.equal(store.nextWorld(), 1);
  assert.equal(createStore(storage, IDS).nextWorld(), 2);
});

test('comprar o elegir tren no pierde el mundo', () => {
  const s = { ...defaultState(), coins: 45, world: 4 };
  assert.equal(buy(s, bala).world, 4);
  assert.equal(select(buy(s, bala), 'vapor').world, 4);
});

test('los colores y pegatinas de cada tren se guardan y se validan al cargar', async () => {
  const { TRAINS } = await import('../js/trains.js');
  const storage = fakeStorage();
  const store = createStore(storage, IDS, TRAINS);
  store.customize('bala', { colors: { cuerpo: '#1e88e5' }, stickers: [{ kind: 'star', piece: 'cuerpo', x: 0, y: 0 }] });
  const again = createStore(storage, IDS, TRAINS);
  assert.deepEqual(again.state.custom.bala.colors, { cuerpo: '#1e88e5' });
  assert.equal(again.state.custom.bala.stickers.length, 1);
  const s = sanitize({ custom: { vapor: { colors: { cuerpo: 'morado' } }, inventado: { colors: {} } } }, IDS, TRAINS);
  assert.deepEqual(s.custom, { vapor: { colors: {}, stickers: [] } });
});

test('la música se puede apagar y se recuerda', () => {
  assert.equal(setMusic(defaultState(), false).music, false);
  assert.equal(sanitize({ music: false }, IDS).music, false);
  assert.equal(sanitize({}, IDS).music, true);
  const storage = fakeStorage();
  createStore(storage, IDS).setMusic(false);
  assert.equal(createStore(storage, IDS).state.music, false);
});

test('los regalos del cofre se guardan, sin repetir, y gorros y bocinas se ponen solos', () => {
  let s = addGift(defaultState(), 'corona');
  assert.deepEqual(s.gifts, ['corona']);
  assert.equal(s.hat, 'corona');
  s = addGift(s, 'pato');
  assert.equal(s.horn, 'pato');
  s = addGift(s, 'helado');
  assert.equal(s.hat, 'corona');
  assert.equal(addGift(s, 'corona'), s);
  assert.equal(addGift(s, 'inventado'), s);
  assert.equal(equip(s, 'hat', null).hat, null);
  assert.equal(equip(s, 'hat', 'pirata').hat, 'corona'); // no lo tiene
  assert.equal(equip(s, 'hat', 'pato').hat, 'corona'); // no es un gorro
});

test('sanitize limpia los regalos', () => {
  const s = sanitize({ gifts: ['corona', 'nada', 'corona', 'pato'], hat: 'pato', horn: 'pato' }, IDS);
  assert.deepEqual(s.gifts, ['corona', 'pato']);
  assert.equal(s.hat, null);
  assert.equal(s.horn, 'pato');
  assert.equal(sanitize({ gifts: 'x', hat: 'corona' }, IDS).hat, null);
});

test('el progreso del Tren de los Números se guarda y se valida', async () => {
  const { answerNumber, finishTrip, defaultState: def, sanitize: san } = await import('../js/save.js');
  let s = def();
  s = answerNumber(s, { answer: 3, correct: true, first: true });
  s = answerNumber(s, { answer: 3, correct: true, first: true });
  s = answerNumber(s, { answer: 2, correct: true, first: false });
  assert.deepEqual(s.count.nums, { 3: 2 }, 'solo cuentan los aciertos a la primera');
  assert.equal(s.count.streak, 2);
  s = answerNumber(s, { answer: 4, correct: false, first: true });
  assert.equal(s.count.streak, 0);
  assert.equal(s.count.best, 2);
  assert.ok(s.count.skill > 0 && s.count.skill < 0.34 * 2);
  s = finishTrip(s);
  assert.equal(s.count.trips, 1);
  const raw = san({ count: { skill: 99, nums: { 3: 2, 0: 4, 25: 1, x: 2, 5: -1, 7: 1.5 }, trips: 2, streak: 'a', best: 4 } }, ['vapor']);
  assert.deepEqual(raw.count, { skill: 9.99, nums: { 3: 2 }, trips: 2, streak: 0, best: 4 });
});

test('ajustes de la zona de padres: se validan y se recuerdan', async () => {
  const { setOption, sawHelp, resetProgress, setSupport } = await import('../js/save.js');
  let s = defaultState();
  assert.equal(setOption(s, 'lang', 'fr'), s, 'idioma desconocido');
  s = setOption(s, 'lang', 'en');
  s = setOption(s, 'music', 3);
  s = setOption(s, 'rest', 30);
  s = sawHelp(sawHelp(s, 'cookie'), 'cookie');
  s = setSupport({ ...s, coins: 50 }, ['cafe_grande', 'inventado']);
  assert.deepEqual([s.lang, s.vol.music, s.rest, s.seen.cookie, s.support], ['en', 1, 30, 2, ['cafe_grande']]);
  assert.deepEqual(sanitize(JSON.parse(JSON.stringify(s)), IDS), s, 'guardar y cargar no cambia nada');
  const r = resetProgress(s);
  assert.deepEqual([r.coins, r.seen, r.lang, r.support], [0, {}, 'en', ['cafe_grande']], 'empezar de cero respeta ajustes y apoyo');
  const bad = sanitize({ ver: 2, lang: 'xx', vol: { music: 'alta', voice: 0.5 }, rest: 7, seen: { 'x y': 3, run: -1, map: 500 }, support: 'todo', reach: 999 }, IDS);
  assert.deepEqual([bad.lang, bad.vol, bad.rest, bad.seen, bad.support, bad.reach], [null, { music: 0.7, sfx: 1, voice: 0.5 }, 0, { map: 99 }, [], 31]);
});

test('los regalos por apoyar el juego van y vienen con lo comprado', async () => {
  const { setSupport } = await import('../js/save.js');
  const { TRAIN_IDS } = await import('../js/trains.js');
  let s = setSupport(defaultState(), ['cafe_pequeno']);
  assert.equal(equip(s, 'hat', 'oro').hat, 'oro');
  assert.ok(!s.unlocked.includes('cafetero'));
  assert.equal(canBuy({ ...defaultState(), coins: 9999 }, { id: 'cafetero', price: 0, gift: true }), false, 'no se compra con monedas');
  s = setSupport(s, ['cafe_merienda']);
  s = select(equip(s, 'hat', 'oro'), 'cafetero');
  assert.equal(s.selected, 'cafetero');
  assert.deepEqual(sanitize(JSON.parse(JSON.stringify(s)), TRAIN_IDS), s);
  s = setSupport(s, []); // devolución
  assert.deepEqual([s.selected, s.hat, s.unlocked], ['vapor', null, ['vapor']]);
  assert.deepEqual(sanitize({ ver: 2, unlocked: ['cafetero'], hat: 'oro' }, TRAIN_IDS).unlocked, ['vapor']);
});
