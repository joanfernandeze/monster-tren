// Progreso guardado en el propio dispositivo (localStorage).
// Las funciones puras devuelven un estado nuevo; createStore las envuelve y guarda.
import { sanitizeCustom } from './custom.js';

const KEY = 'monstertren.v1';
const FIRST_TRAIN = 'vapor';

export function defaultState() {
  return { coins: 0, unlocked: [FIRST_TRAIN], selected: FIRST_TRAIN, world: 0, custom: {} };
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
  return { coins, unlocked, selected, world, custom };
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

// Cada partida va a un mundo distinto, en orden: se guarda cuál toca la próxima vez.
export function advanceWorld(state) {
  return { ...state, world: state.world + 1 };
}

// Colores y pegatinas de un tren (ya validados en el taller).
export function customize(state, trainId, custom) {
  return { ...state, custom: { ...state.custom, [trainId]: custom } };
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
    // Devuelve el mundo que toca ahora y deja guardado el siguiente.
    nextWorld: () => {
      const w = state.world;
      commit(advanceWorld(state));
      return w;
    },
  };
}
