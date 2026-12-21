// Álbum de cromos: se llena haciendo cosas en el juego. Cada cromo tiene una meta (goal) y un
// valor que se saca del progreso guardado (value): cuando el valor llega a la meta, es suyo.
// say: lo que se dice en alto al tocarlo (el niño aún no lee). Solo datos y reglas; el álbum se
// dibuja en scenes/album.js.
import { MAP_WORLDS, totalStars, trophy } from './levels.js';
import { BOSS_OF, BOSS_INFO } from './boss.js';
import { GIFTS, giftKind } from './gifts.js';
import { learnedUpTo } from './counting.js';

const HAT_COUNT = GIFTS.filter((g) => g.kind === 'hat').length;

// Lo que se cuenta en las partidas (save.js lo guarda en state.stats).
export function emptyStats() {
  return { cars: 0, boxes: 0, jumps: 0, fences: 0, eggs: 0, races: 0, powers: 0, cannons: 0, bosses: [], worlds: [] };
}

export const STICKERS = [
  { id: 'primera', say: 'Termina la primera vía', goal: 1, value: (s) => (s.stars[0] ? 1 : 0), icon: 'flag' },
  { id: 'coches10', say: 'Aplasta 10 coches', goal: 10, value: (s) => s.stats.cars, icon: 'car' },
  { id: 'coches50', say: 'Aplasta 50 coches', goal: 50, value: (s) => s.stats.cars, icon: 'car', gold: true },
  { id: 'cajas30', say: 'Rompe 30 cajas', goal: 30, value: (s) => s.stats.boxes, icon: 'box' },
  { id: 'saltos20', say: 'Salta por encima de 20 animales', goal: 20, value: (s) => s.stats.jumps, icon: 'animal' },
  { id: 'vallas10', say: 'Rompe 10 vallas', goal: 10, value: (s) => s.stats.fences, icon: 'fence' },
  { id: 'huevo1', say: 'Encuentra un huevo dorado', goal: 1, value: (s) => s.stats.eggs, icon: 'egg' },
  { id: 'huevos10', say: 'Encuentra 10 huevos dorados', goal: 10, value: (s) => s.stats.eggs, icon: 'eggs' },
  { id: 'carrera1', say: 'Gana una carrera', goal: 1, value: (s) => s.stats.races, icon: 'race' },
  { id: 'carreras5', say: 'Gana 5 carreras', goal: 5, value: (s) => s.stats.races, icon: 'race', gold: true },
  ...MAP_WORLDS.map((w) => ({
    id: `jefe_${BOSS_OF[w]}`,
    say: `Gana a ${BOSS_INFO[BOSS_OF[w]].name}`,
    goal: 1,
    value: (s) => (s.stats.bosses.includes(BOSS_OF[w]) ? 1 : 0),
    icon: 'boss',
    boss: BOSS_OF[w],
  })),
  { id: 'mundos', say: 'Visita los 8 mundos', goal: MAP_WORLDS.length, value: (s) => s.stats.worlds.length, icon: 'worlds' },
  { id: 'poder10', say: 'Usa el superpoder 10 veces', goal: 10, value: (s) => s.stats.powers, icon: 'power' },
  { id: 'canon5', say: 'Sal disparado del cañón 5 veces', goal: 5, value: (s) => s.stats.cannons, icon: 'cannon' },
  { id: 'trenes5', say: 'Consigue 5 trenes', goal: 5, value: (s) => s.unlocked.length, icon: 'train' },
  { id: 'gorros', say: 'Consigue todos los gorros', goal: HAT_COUNT, value: (s) => s.gifts.filter((g) => giftKind(g) === 'hat').length, icon: 'hat' },
  { id: 'estrellas30', say: 'Consigue 30 estrellas en el mapa', goal: 30, value: (s) => totalStars(s.stars), icon: 'star' },
  { id: 'copa', say: 'Gana una copa de oro', goal: 1, value: (s) => (MAP_WORLDS.some((_, w) => trophy(s.stars, w) === 'gold') ? 1 : 0), icon: 'cup' },
  // Tren de los Números
  { id: 'viajenum', say: 'Haz un viaje en el tren de los números', goal: 1, value: (s) => s.count.trips, icon: 'nums', nums: [1, 2, 3] },
  { id: 'num5', say: 'Aprende los números del uno al cinco', goal: 1, value: (s) => (learnedUpTo(s.count.nums, 5) ? 1 : 0), icon: 'nums', nums: [5] },
  { id: 'num10', say: 'Aprende los números del uno al diez', goal: 1, value: (s) => (learnedUpTo(s.count.nums, 10) ? 1 : 0), icon: 'nums', nums: [10] },
  { id: 'num20', say: 'Aprende los números del uno al veinte', goal: 1, value: (s) => (learnedUpTo(s.count.nums, 20) ? 1 : 0), icon: 'nums', nums: [20], gold: true },
  { id: 'racha10', say: 'Acierta 10 números seguidos', goal: 10, value: (s) => s.count.best, icon: 'streak' },
];

export const STICKER_IDS = STICKERS.map((st) => st.id);

export function stickerProgress(state, st) {
  return Math.min(st.goal, st.value(state));
}

// Cromos que ya se han ganado según el progreso (estén o no pegados en el álbum).
export function earnedStickers(state) {
  return STICKERS.filter((st) => st.value(state) >= st.goal).map((st) => st.id);
}
