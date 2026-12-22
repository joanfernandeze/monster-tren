// Apoyo voluntario («Invítame a un café»). Solo en la app de Android, con el pago de Google, y solo
// dentro de la zona de padres. El juego está completo sin pagar: esto es un detalle de agradecimiento.
// id: el mismo que el producto en Google Play Console.
import { ownedOf } from './gifts.js';

export const SUPPORT = [
  { id: 'cafe_pequeno', gift: 'hat', title: 'Un cafelito', thanks: 'Gorro de oro para todos los trenes' },
  { id: 'cafe_grande', gift: 'stickers', title: 'Un café con leche', thanks: 'Gorro de oro y pegatinas brillantes' },
  { id: 'cafe_merienda', gift: 'train', title: 'Café y merienda', thanks: 'Todo lo anterior y el Tren cafetero' },
];
export const GIFT_TRAIN = 'cafetero';
export const GOLD_HAT = 'oro';
// Pegatinas brillantes: las de siempre, en oro.
export const SHINY_STICKERS = ['oro_star', 'oro_corazon', 'oro_rayo'];
export const SUPPORT_IDS = SUPPORT.map((s) => s.id);

// Qué regalos tiene según lo comprado (cada importe incluye los de los anteriores).
export function supportGifts(owned) {
  const top = Math.max(-1, ...owned.map((id) => SUPPORT_IDS.indexOf(id)));
  return { hat: top >= 0, stickers: top >= 1, train: top >= 2 };
}

// Gorros y pegatinas que se pueden poner: los del cofre y los de agradecimiento.
export const hatsOf = (state) => [...ownedOf(state.gifts, 'hat'), ...(supportGifts(state.support).hat ? [GOLD_HAT] : [])];
export const stickersOf = (state) => [...ownedOf(state.gifts, 'sticker'), ...(supportGifts(state.support).stickers ? SHINY_STICKERS : [])];
