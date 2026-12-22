// Todas las frases que el juego puede decir en voz alta, ya montadas y en el idioma pedido. Sirve
// para grabarlas (tools/voices) y para comprobar en las pruebas que no falta ninguna.
import { getLang, setLang, tr, numberWord, cap } from './i18n.js';
import { missionText } from './missions.js';
import { BOSS_INFO } from './boss.js';
import { STYLES } from './powers.js';
import { ENDINGS, COUNT_THINGS, ADD_THINGS, MAX_NUM, NUM_LEVELS, questionText } from './counting.js';
import { STICKERS } from './album.js';
import { TRAINS } from './trains.js';
import { WORLD_NAMES } from './levels.js';
import {
  COLOR_IDS, SHAPE_IDS, SIZE_IDS, PAIR_COLORS, PAIR_SHAPES, MIXES, MAX_CHIPS, MODE_HELP, questionOf, yumText, yuckText,
} from './cookies.js';

export const PRAISE = ['¡Muy bien!', '¡Genial!', '¡Bravo!', '¡Eso es!', '¡Fantástico!', '¡Lo has conseguido!'];

// Frases fijas (en español; tr las traduce).
export const FIXED = [
  '¡Turbo Chu Chu!', '¡Toca el botón verde para jugar!', '¡Toca la parada que brilla!', '¡Uy! Primero termina la parada de antes.',
  '¡Elige tu tren!', '¡Tren nuevo!', '¡Uy! Te faltan monedas.', 'Este es tu álbum de cromos.', 'Solo para mayores.',
  '¡Qué bien hemos jugado! El tren tiene sueño. ¡Hasta luego!',
  '¡Mundo nuevo!', '¡Copa de oro!', '¡Copa de plata!', '¡Vamos!',
  'Toca la flecha para saltar. Toca la bocina para apartar a los animales.', 'Escucha la pregunta y toca el número.',
  'Arrastra cada trozo de vía a su hueco.', 'Toca los trozos de vía para girarlos.', 'Pon los trozos que faltan y gira los torcidos.',
  'Mira bien la galleta y toca al monstruo que la quiere.',
  '¡Monta tu tren! Arrastra cada pieza a su sitio.', '¡Píntalo! Elige un color y toca una pieza.', '¡Cuánto barro! Mueve el cepillo para limpiar el tren.',
  'Engancha una manguera al tren y mantén pulsado el botón rojo.', 'Mueve el vagón y atrapa todo lo que cae.', '¡Ruedas nuevas! Arrastra cada una a su sitio.',
  '¡Un cofre! Tócalo tres veces.',
  '¡Misión completada!', '¡Tres estrellas! ¡Perfecto!', '¡Dos estrellas! ¡Muy bien!', '¡Una estrella! ¡Bien!',
  ...PRAISE,
  '¡Misión cumplida!', '¡Superpoder listo!', '¡Huevo dorado!', '¿Por dónde vamos? ¿Por el puente o por la cueva?',
  '¡Un animal en la vía! Toca la bocina para que se aparte.', '¡Estos animales quieren subir al tren! Tócalos uno a uno.', '¡Todos a bordo!',
  '¡Carrera! Llega a la meta antes que el otro tren.', '¡Has ganado la carrera!', '¡Casi! El otro tren ha llegado antes. ¡La próxima vez!',
  '¡Un gorro nuevo para tu tren!', '¡Una bocina nueva!', '¡Una pegatina nueva! Pégala en el taller.', '¡Monedas!',
  '¡Cromo nuevo!', '¡Conseguido!',
  '¡El tren de los números!', '¡Vamos a contar juntos!', '¡Al rescate!', '¡Globos al rescate!', '¡Has llegado a la estación!',
  '¡Qué ricas! ¡Ya no tenemos hambre!',
  '¡Falta un trozo de vía! Arrástralo a su hueco.', '¡La vía está torcida! Toca las piezas para girarlas.', 'Esa no encaja aquí. ¡Prueba otra!',
  'Mira, esta va aquí.', '¡Vía completa! ¡Nos vamos!', '¡Otra vía!', '¡La última vía!',
];

// Frases del número n (con las piezas que se dicen seguidas, cada una por separado).
export const numberPhrases = {
  name: (n) => `${cap(numberWord(n))}.`,
  where: (n) => tr('¿Dónde está el {w}?', { w: numberWord(n) }),
  yes: (n) => tr('¡El {w}!', { w: numberWord(n) }),
  that: (n) => tr('Ese es el {w}.', { w: numberWord(n) }),
  total: (n) => tr('¡Son {w}!', { w: numberWord(n) }),
  learned: (n) => tr('¡Ya sabes el {w}!', { w: numberWord(n) }),
};

function build() {
  const out = [];
  const add = (...t) => out.push(...t);
  add(...FIXED.map((t) => tr(t)));
  add(...Object.values(WORLD_NAMES).map((t) => tr(t)));
  add(...Object.values(MODE_HELP).map((t) => tr(t)));
  // Misiones del tren
  for (const [id, goals] of Object.entries({ cajas: [2, 3, 4], saltos: [2, 3], coches: [2, 3, 4], vallas: [1, 2], monedas: [25], bocina: [5] })) {
    for (const g of goals) add(missionText(id, g));
  }
  add(...Object.values(BOSS_INFO).map((b) => tr(b.say)));
  add(...Object.values(STYLES).map((s) => tr(s.say)));
  add(...STICKERS.map((s) => tr(s.say)));
  add(...TRAINS.map((t) => tr(t.name)));
  // Números
  add(...ENDINGS.map((e) => tr(e.say)));
  for (let n = 1; n <= MAX_NUM; n++) {
    const p = numberPhrases;
    add(p.name(n), p.where(n), p.yes(n), p.that(n), p.learned(n));
    if (n > 1 && n <= 10) add(p.total(n));
    if (n >= 2) {
      const seq = [];
      for (let k = Math.max(1, n - 3); k < n; k++) seq.push(k);
      add(questionText({ type: 'next', answer: n, seq }));
    }
  }
  for (const thing of COUNT_THINGS) add(questionText({ type: 'count', thing }));
  const topAdd = Math.max(...NUM_LEVELS.map((l) => l.add || 0));
  for (const thing of ADD_THINGS) for (let a = 1; a < topAdd; a++) for (let b = 1; a + b <= topAdd; b++) add(questionText({ type: 'add', a, b, thing }));
  // Galletas
  const cookie = (mode, c, extra = {}) => {
    const r = { mode, cookie: c, ...extra };
    add(questionOf(r), yumText(r), yuckText(r, c));
  };
  for (const color of COLOR_IDS) cookie('color', { color, shape: 'circulo' });
  for (const shape of SHAPE_IDS) cookie('shape', { shape, color: 'rojo' });
  for (const size of SIZE_IDS) cookie('size', { size, shape: 'circulo', color: 'rojo' });
  for (const color of PAIR_COLORS) for (const shape of PAIR_SHAPES) cookie('shapecolor', { color, shape });
  for (const mix of MIXES) cookie('mix', { color: mix.to, shape: 'circulo' }, { mix });
  for (const mode of ['shadow', 'pattern']) cookie(mode, { color: 'rojo', shape: 'circulo' });
  for (let chips = 1; chips <= MAX_CHIPS; chips++) cookie('count', { chips, color: 'rojo', shape: 'circulo' });
  return [...new Set(out)];
}

export function allPhrases(lang) {
  const before = getLang();
  setLang(lang);
  try {
    return build();
  } finally {
    setLang(before);
  }
}
