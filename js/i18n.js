// Idiomas. El texto en español es la clave: tr('¡Hola!') devuelve la traducción si el juego está en
// otro idioma. Con huecos: tr('¡Rompe {n} cajas!', { n: 'tres' }).
import { EN } from './lang/en.js';

export const LANGS = ['es', 'en'];
const DICT = { es: null, en: EN };
let lang = 'es';

export const getLang = () => lang;

export function setLang(id) {
  lang = LANGS.includes(id) ? id : 'es';
  return lang;
}

// Idioma del aparato: español si está en español (o en otra lengua de España); si no, inglés.
export function detectLang(list) {
  const first = String((list && list[0]) || 'es').toLowerCase();
  return /^(es|ca|eu|gl)/.test(first) ? 'es' : 'en';
}

export function tr(text, params = null) {
  const dict = DICT[lang];
  const base = dict && dict[text] !== undefined ? dict[text] : text;
  if (!params) return base;
  return base.replace(/\{(\w+)\}/g, (m, k) => (k in params ? params[k] : m));
}

const WORDS = {
  es: ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez',
    'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte'],
  en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
    'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'],
};
const TENS = { es: { 25: 'veinticinco', 30: 'treinta', 50: 'cincuenta' }, en: { 25: 'twenty-five', 30: 'thirty', 50: 'fifty' } };

// Nombre del número. g = 'f' para contar cosas femeninas (una vaca).
export function numberWord(n, g = 'm') {
  if (lang === 'es' && n === 1 && g === 'f') return 'una';
  return WORDS[lang][n] ?? TENS[lang][n] ?? String(n);
}

export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
