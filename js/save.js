// Progreso guardado en el propio dispositivo (localStorage).
// Las funciones puras devuelven un estado nuevo; createStore las envuelve y guarda.
import { sanitizeCustom } from './custom.js';
import { GIFT_IDS, giftKind } from './gifts.js';
import { LEVELS, isUnlocked } from './levels.js';

const KEY = 'monstertren.v1';
const FIRST_TRAIN = 'vapor';

export function defaultState() {
  // world: partidas jugadas (para ir cambiando de minijuego); music: música encendida;
  // gifts: regalos del cofre; hat/horn: el gorro y la bocina que lleva;
  // stars: estrellas de cada vía del mapa ({ índice: 1 llegar + 2 misión + 4 huevo }).
  return {
    coins: 0, unlocked: [FIRST_TRAIN], selected: FIRST_TRAIN, world: 0, custom: {}, music: true, gifts: [], hat: null, horn: null,
    stars: {},
  };
}

// trains: la lista de trenes, para validar los colores y pegatinas de cada uno.
export function sanitize(raw, knownIds, trains = []) {
  if (!raw || typeof raw !== 'object') return defaultState();
  const coins = Number.isInteger(raw.coins) && raw.coins >= 0 ? raw.coins : 0;
  const list = Array.isArray(raw.unlocked) ? raw.unlocked : [];
  const unlocked = [...new Set([FIRST_TRAIN, ...list.filter((id) => knownIds.includes(id))])];
  const selected = unlocked.includes(raw.selected) ? raw.selected : FIRST_TRAIN;
  const world = Number.isInteger(raw.world) && raw.world >= 0 ? raw.world : 0;
  const custom = {};
  const rawCustom = raw.custom && typeof raw.custom === 'object' ? raw.custom : {};
  for (const train of trains) {
    if (knownIds.includes(train.id) && rawCustom[train.id]) custom[train.id] = sanitizeCustom(rawCustom[train.id], train);
  }
  const music = raw.music !== false;
  const gifts = [...new Set(Array.isArray(raw.gifts) ? raw.gifts.filter((id) => GIFT_IDS.includes(id)) : [])];
  const hat = gifts.includes(raw.hat) && giftKind(raw.hat) === 'hat' ? raw.hat : null;
  const horn = gifts.includes(raw.horn) && giftKind(raw.horn) === 'horn' ? raw.horn : null;
  const stars = {};
  const rawStars = raw.stars && typeof raw.stars === 'object' ? raw.stars : {};
  for (const [k, v] of Object.entries(rawStars)) {
    const i = Number(k);
    if (Number.isInteger(i) && i >= 0 && i < LEVELS.length && Number.isInteger(v) && v >= 1 && v <= 7 && (v & 1)) stars[i] = v;
  }
  return { coins, unlocked, selected, world, custom, music, gifts, hat, horn, stars };
}

export function loadState(storage, knownIds, trains = []) {
  try {
    const text = storage ? storage.getItem(KEY) : null;
    return text ? sanitize(JSON.parse(text), knownIds, trains) : defaultState();
  } catch {
    return defaultState();
  }
}

export function saveState(storage, state) {
  try {
    if (storage) storage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Sin guardado (almacenamiento bloqueado o lleno): se sigue jugando igual.
  }
}

export function addCoins(state, n) {
  return { ...state, coins: state.coins + Math.max(0, Math.round(n)) };
}

export function canBuy(state, train) {
  return !state.unlocked.includes(train.id) && state.coins >= train.price;
}

export function buy(state, train) {
  if (!canBuy(state, train)) return state;
  return { ...state, coins: state.coins - train.price, unlocked: [...state.unlocked, train.id], selected: train.id };
}

// Cuenta una partida más.
export function advanceWorld(state) {
  return { ...state, world: state.world + 1 };
}

// Colores y pegatinas de un tren (ya validados en el taller).
export function customize(state, trainId, custom) {
  return { ...state, custom: { ...state.custom, [trainId]: custom } };
}

export function setMusic(state, on) {
  return { ...state, music: !!on };
}

// Un regalo nuevo del cofre. Los gorros y las bocinas se ponen enseguida.
export function addGift(state, id) {
  if (!GIFT_IDS.includes(id) || state.gifts.includes(id)) return state;
  const next = { ...state, gifts: [...state.gifts, id] };
  const kind = giftKind(id);
  if (kind === 'hat') next.hat = id;
  if (kind === 'horn') next.horn = id;
  return next;
}

// Elegir gorro o bocina de los que ya tiene (null: sin gorro / bocina de siempre).
export function equip(state, kind, id) {
  if (id !== null && (!state.gifts.includes(id) || giftKind(id) !== kind)) return state;
  return kind === 'hat' ? { ...state, hat: id } : kind === 'horn' ? { ...state, horn: id } : state;
}

// Vía del mapa terminada: se suman las estrellas conseguidas (nunca se pierden las de antes).
export function completeLevel(state, index, bits) {
  if (!isUnlocked(state.stars, index)) return state;
  const b = ((state.stars[index] || 0) | bits | 1) & 7;
  return { ...state, stars: { ...state.stars, [index]: b } };
}

export function select(state, id) {
  return state.unlocked.includes(id) ? { ...state, selected: id } : state;
}

export function createStore(storage, knownIds, trains = []) {
  let state = loadState(storage, knownIds, trains);
  const commit = (next) => {
    state = next;
    saveState(storage, state);
    return state;
  };
  return {
    get state() {
      return state;
    },
    addCoins: (n) => commit(addCoins(state, n)),
    buy: (train) => {
      const before = state;
      return commit(buy(state, train)) !== before;
    },
    select: (id) => commit(select(state, id)),
    customize: (trainId, custom) => commit(customize(state, trainId, custom)),
    setMusic: (on) => commit(setMusic(state, on)),
    addGift: (id) => commit(addGift(state, id)),
    equip: (kind, id) => commit(equip(state, kind, id)),
    completeLevel: (index, bits) => commit(completeLevel(state, index, bits)),
    // Cuenta una partida; devuelve cuántas se habían jugado antes.
    nextWorld: () => {
      const w = state.world;
      commit(advanceWorld(state));
      return w;
    },
  };
}
