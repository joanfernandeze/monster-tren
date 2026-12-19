// Progreso guardado en el propio dispositivo (localStorage).
// Las funciones puras devuelven un estado nuevo; createStore las envuelve y guarda.
const KEY = 'monstertren.v1';
const FIRST_TRAIN = 'vapor';

export function defaultState() {
  return { coins: 0, unlocked: [FIRST_TRAIN], selected: FIRST_TRAIN, world: 0 };
}

export function sanitize(raw, knownIds) {
  if (!raw || typeof raw !== 'object') return defaultState();
  const coins = Number.isInteger(raw.coins) && raw.coins >= 0 ? raw.coins : 0;
  const list = Array.isArray(raw.unlocked) ? raw.unlocked : [];
  const unlocked = [...new Set([FIRST_TRAIN, ...list.filter((id) => knownIds.includes(id))])];
  const selected = unlocked.includes(raw.selected) ? raw.selected : FIRST_TRAIN;
  const world = Number.isInteger(raw.world) && raw.world >= 0 ? raw.world : 0;
  return { coins, unlocked, selected, world };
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
  return { ...state, coins: state.coins - train.price, unlocked: [...state.unlocked, train.id], selected: train.id };
}

// Cada partida va a un mundo distinto, en orden: se guarda cuál toca la próxima vez.
export function advanceWorld(state) {
  return { ...state, world: state.world + 1 };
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
    // Devuelve el mundo que toca ahora y deja guardado el siguiente.
    nextWorld: () => {
      const w = state.world;
      commit(advanceWorld(state));
      return w;
    },
  };
}
