// Progreso guardado en el propio dispositivo (localStorage).
// Las funciones puras devuelven un estado nuevo; createStore las envuelve y guarda.
const KEY = 'monstertren.v1';
const FIRST_TRAIN = 'vapor';

export function defaultState() {
  return { coins: 0, unlocked: [FIRST_TRAIN], selected: FIRST_TRAIN };
}

export function sanitize(raw, knownIds) {
  if (!raw || typeof raw !== 'object') return defaultState();
  const coins = Number.isInteger(raw.coins) && raw.coins >= 0 ? raw.coins : 0;
  const list = Array.isArray(raw.unlocked) ? raw.unlocked : [];
  const unlocked = [...new Set([FIRST_TRAIN, ...list.filter((id) => knownIds.includes(id))])];
  const selected = unlocked.includes(raw.selected) ? raw.selected : FIRST_TRAIN;
  return { coins, unlocked, selected };
}

export function loadState(storage, knownIds) {
  try {
    const text = storage ? storage.getItem(KEY) : null;
    return text ? sanitize(JSON.parse(text), knownIds) : defaultState();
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
  return { coins: state.coins - train.price, unlocked: [...state.unlocked, train.id], selected: train.id };
}

export function select(state, id) {
  return state.unlocked.includes(id) ? { ...state, selected: id } : state;
}

export function createStore(storage, knownIds) {
  let state = loadState(storage, knownIds);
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
  };
}
