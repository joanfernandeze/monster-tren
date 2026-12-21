// Progreso guardado en el propio dispositivo (localStorage).
// Las funciones puras devuelven un estado nuevo; createStore las envuelve y guarda.
import { sanitizeCustom } from './custom.js';
import { GIFT_IDS, giftKind } from './gifts.js';
import { LEVELS, isUnlocked, MAP_WORLDS } from './levels.js';
import { emptyStats, earnedStickers, STICKER_IDS } from './album.js';
import { BOSS_OF } from './boss.js';
import { MAX_NUM, SKILL, nextSkill } from './counting.js';

// Progreso del Tren de los Números: habilidad (nivel), aciertos a la primera de cada número,
// viajes hechos y aciertos seguidos (ahora y el mejor).
export function emptyCount() {
  return { skill: 0, nums: {}, trips: 0, streak: 0, best: 0 };
}

const KEY = 'monstertren.v1';
const FIRST_TRAIN = 'vapor';

export function defaultState() {
  // world: partidas jugadas (para ir cambiando de minijuego); music: música encendida;
  // gifts: regalos del cofre; hat/horn: el gorro y la bocina que lleva;
  // stars: estrellas de cada vía del mapa ({ índice: 1 llegar + 2 misión + 4 huevo });
  // stats: lo que se lleva hecho (para el álbum); album: cromos pegados.
  return {
    coins: 0, unlocked: [FIRST_TRAIN], selected: FIRST_TRAIN, world: 0, custom: {}, music: true, gifts: [], hat: null, horn: null,
    stars: {}, stats: emptyStats(), album: [], count: emptyCount(),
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
  const stats = emptyStats();
  const rawStats = raw.stats && typeof raw.stats === 'object' ? raw.stats : {};
  for (const k of Object.keys(stats)) {
    if (Array.isArray(stats[k])) continue;
    if (Number.isInteger(rawStats[k]) && rawStats[k] >= 0) stats[k] = rawStats[k];
  }
  const bossKinds = Object.values(BOSS_OF);
  stats.bosses = [...new Set(Array.isArray(rawStats.bosses) ? rawStats.bosses.filter((b) => bossKinds.includes(b)) : [])];
  stats.worlds = [...new Set(Array.isArray(rawStats.worlds) ? rawStats.worlds.filter((w) => MAP_WORLDS.includes(w)) : [])];
  const album = [...new Set(Array.isArray(raw.album) ? raw.album.filter((id) => STICKER_IDS.includes(id)) : [])];
  const rc = raw.count && typeof raw.count === 'object' ? raw.count : {};
  const count = emptyCount();
  if (typeof rc.skill === 'number' && Number.isFinite(rc.skill)) count.skill = Math.max(0, Math.min(SKILL.max, rc.skill));
  for (const k of ['trips', 'streak', 'best']) if (Number.isInteger(rc[k]) && rc[k] >= 0) count[k] = rc[k];
  if (rc.nums && typeof rc.nums === 'object') {
    for (const [k, v] of Object.entries(rc.nums)) {
      const n = Number(k);
      if (Number.isInteger(n) && n >= 1 && n <= MAX_NUM && Number.isInteger(v) && v > 0) count.nums[n] = v;
    }
  }
  return { coins, unlocked, selected, world, custom, music, gifts, hat, horn, stars, stats, album, count };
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

// Suma lo hecho en una partida: números que se suman y listas (jefes, mundos) que se juntan.
export function addStats(state, run) {
  const stats = { ...state.stats };
  for (const [k, v] of Object.entries(run || {})) {
    if (Array.isArray(stats[k])) stats[k] = [...new Set([...stats[k], ...(Array.isArray(v) ? v : [v])])];
    else if (typeof stats[k] === 'number' && Number.isFinite(v) && v > 0) stats[k] += Math.round(v);
  }
  return { ...state, stats };
}

// Pega en el álbum los cromos ganados que aún no estaban. Devuelve el estado y los nuevos.
export function checkAlbum(state) {
  const fresh = earnedStickers(state).filter((id) => !state.album.includes(id));
  return { state: fresh.length ? { ...state, album: [...state.album, ...fresh] } : state, fresh };
}

// Respuesta en el Tren de los Números. Solo la primera respuesta de cada pregunta mueve la
// habilidad y los aciertos seguidos; un acierto a la primera suma al número de la respuesta.
export function answerNumber(state, { answer, correct, first }) {
  if (!first) return state;
  const c = { ...state.count, nums: { ...state.count.nums } };
  c.skill = nextSkill(c.skill, correct);
  if (correct) {
    c.nums[answer] = (c.nums[answer] || 0) + 1;
    c.streak += 1;
    c.best = Math.max(c.best, c.streak);
  } else {
    c.streak = 0;
  }
  return { ...state, count: c };
}

export function finishTrip(state) {
  return { ...state, count: { ...state.count, trips: state.count.trips + 1 } };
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
    addStats: (run) => commit(addStats(state, run)),
    answerNumber: (res) => commit(answerNumber(state, res)),
    finishTrip: () => commit(finishTrip(state)),
    // Pega los cromos nuevos y los devuelve (para la fiesta del álbum).
    checkAlbum: () => {
      const res = checkAlbum(state);
      commit(res.state);
      return res.fresh;
    },
    // Cuenta una partida; devuelve cuántas se habían jugado antes.
    nextWorld: () => {
      const w = state.world;
      commit(advanceWorld(state));
      return w;
    },
  };
}
