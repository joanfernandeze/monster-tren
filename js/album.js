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
  return { cars: 0, boxes: 0, jumps: 0, fences: 0, eggs: 0, races: 0, powers: 0, cannons: 0, cookies: 0, cookiesOk: 0, rails: 0, bosses: [], worlds: [] };
}

export const STICKERS = [
  { id: 'primera', say: 'Termina la primera parada', goal: 1, value: (s) => (s.stars[0] ? 1 : 0), icon: 'flag' },
  { id: 'coches10', say: 'Aplasta diez coches', goal: 10, value: (s) => s.stats.cars, icon: 'car' },
  { id: 'coches50', say: 'Aplasta cincuenta coches', goal: 50, value: (s) => s.stats.cars, icon: 'car', gold: true },
  { id: 'cajas30', say: 'Rompe treinta cajas', goal: 30, value: (s) => s.stats.boxes, icon: 'box' },
  { id: 'saltos20', say: 'Salta por encima de veinte animales', goal: 20, value: (s) => s.stats.jumps, icon: 'animal' },
  { id: 'vallas10', say: 'Rompe diez vallas', goal: 10, value: (s) => s.stats.fences, icon: 'fence' },
  { id: 'huevo1', say: 'Encuentra un huevo dorado', goal: 1, value: (s) => s.stats.eggs, icon: 'egg' },
  { id: 'huevos10', say: 'Encuentra diez huevos dorados', goal: 10, value: (s) => s.stats.eggs, icon: 'eggs' },
  { id: 'carrera1', say: 'Gana una carrera', goal: 1, value: (s) => s.stats.races, icon: 'race' },
  { id: 'carreras5', say: 'Gana cinco carreras', goal: 5, value: (s) => s.stats.races, icon: 'race', gold: true },
  ...MAP_WORLDS.map((w) => ({
    id: `jefe_${BOSS_OF[w]}`,
    say: BOSS_INFO[BOSS_OF[w]].album,
    goal: 1,
    value: (s) => (s.stats.bosses.includes(BOSS_OF[w]) ? 1 : 0),
    icon: 'boss',
    boss: BOSS_OF[w],
  })),
  { id: 'mundos', say: 'Visita los ocho mundos', goal: MAP_WORLDS.length, value: (s) => s.stats.worlds.length, icon: 'worlds' },
  { id: 'poder10', say: 'Usa el superpoder diez veces', goal: 10, value: (s) => s.stats.powers, icon: 'power' },
  { id: 'canon5', say: 'Sal disparado del cañón cinco veces', goal: 5, value: (s) => s.stats.cannons, icon: 'cannon' },
  { id: 'trenes5', say: 'Consigue cinco trenes', goal: 5, value: (s) => s.unlocked.length, icon: 'train' },
  { id: 'gorros', say: 'Consigue todos los gorros', goal: HAT_COUNT, value: (s) => s.gifts.filter((g) => giftKind(g) === 'hat').length, icon: 'hat' },
  { id: 'estrellas30', say: 'Consigue treinta estrellas en el mapa', goal: 30, value: (s) => totalStars(s.stars), icon: 'star' },
  { id: 'copa', say: 'Gana una copa de oro', goal: 1, value: (s) => (MAP_WORLDS.some((_, w) => trophy(s.stars, w) === 'gold') ? 1 : 0), icon: 'cup' },
  // Tren de los Números
  { id: 'viajenum', say: 'Haz un viaje en el tren de los números', goal: 1, value: (s) => s.count.trips, icon: 'nums', nums: [1, 2, 3] },
  { id: 'num5', say: 'Aprende los números del uno al cinco', goal: 1, value: (s) => (learnedUpTo(s.count.nums, 5) ? 1 : 0), icon: 'nums', nums: [5] },
  { id: 'num10', say: 'Aprende los números del uno al diez', goal: 1, value: (s) => (learnedUpTo(s.count.nums, 10) ? 1 : 0), icon: 'nums', nums: [10] },
  { id: 'num20', say: 'Aprende los números del uno al veinte', goal: 1, value: (s) => (learnedUpTo(s.count.nums, 20) ? 1 : 0), icon: 'nums', nums: [20], gold: true },
  { id: 'racha10', say: 'Acierta diez números seguidos', goal: 10, value: (s) => s.count.best, icon: 'streak' },
  // Cañón de galletas y constructor de vías
  { id: 'galletas10', say: 'Da de comer a diez monstruitos', goal: 10, value: (s) => s.stats.cookies, icon: 'cookie' },
  { id: 'galletas50', say: 'Da de comer a cincuenta monstruitos', goal: 50, value: (s) => s.stats.cookies, icon: 'cookie', gold: true },
  { id: 'vias5', say: 'Construye cinco vías', goal: 5, value: (s) => s.stats.rails, icon: 'rails' },
  { id: 'vias20', say: 'Construye veinte vías', goal: 20, value: (s) => s.stats.rails, icon: 'rails', gold: true },
  { id: 'mundo1', say: 'Termina todas las paradas de un mundo', goal: 1, value: (s) => (MAP_WORLDS.some((_, w) => trophy(s.stars, w) !== 'none') ? 1 : 0), icon: 'silvercup' },
];

export const STICKER_IDS = STICKERS.map((st) => st.id);

export function stickerProgress(state, st) {
  return Math.min(st.goal, st.value(state));
}

// Cromos que ya se han ganado según el progreso (estén o no pegados en el álbum).
export function earnedStickers(state) {
  return STICKERS.filter((st) => st.value(state) >= st.goal).map((st) => st.id);
}
