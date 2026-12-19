// Regalos del cofre sorpresa: gorros para el maquinista, bocinas y pegatinas nuevas.
// Solo datos y reglas; se dibujan en drawTrain.js y suenan en audio.js.
export const GIFTS = [
  { id: 'fiesta', kind: 'hat' },
  { id: 'corona', kind: 'hat' },
  { id: 'vaquero', kind: 'hat' },
  { id: 'pirata', kind: 'hat' },
  { id: 'mago', kind: 'hat' },
  { id: 'bombero', kind: 'hat' },
  { id: 'pato', kind: 'horn' },
  { id: 'trompeta', kind: 'horn' },
  { id: 'barco', kind: 'horn' },
  { id: 'payaso', kind: 'horn' },
  { id: 'arcoiris', kind: 'sticker' },
  { id: 'helado', kind: 'sticker' },
  { id: 'pez', kind: 'sticker' },
  { id: 'cohete', kind: 'sticker' },
];

export const GIFT_IDS = GIFTS.map((g) => g.id);
export const GIFT_COINS = 20; // si ya los tiene todos, el cofre trae monedas

export function giftKind(id) {
  const g = GIFTS.find((x) => x.id === id);
  return g ? g.kind : null;
}

export const ownedOf = (owned, kind) => owned.filter((id) => giftKind(id) === kind);

// Regalo que trae el cofre: uno que aún no tenga, al azar (null si ya los tiene todos).
// Se alternan los tipos: si el último fue un gorro, se intenta que este no lo sea.
export function pickGift(rng, owned, lastKind = null) {
  const left = GIFTS.filter((g) => !owned.includes(g.id));
  if (!left.length) return null;
  const fresh = left.filter((g) => g.kind !== lastKind);
  const pool = fresh.length ? fresh : left;
  return pool[Math.floor(rng() * pool.length)].id;
}
