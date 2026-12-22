import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { EN } from '../js/lang/en.js';
import { detectLang, setLang, tr, numberWord, getLang } from '../js/i18n.js';
import { allPhrases, FIXED } from '../js/phrases.js';
import { voiceId } from '../js/voicefile.js';

const files = [...readdirSync('js').filter((f) => f.endsWith('.js')).map((f) => `js/${f}`), ...readdirSync('js/scenes').map((f) => `js/scenes/${f}`)];
const code = files.map((f) => [f, readFileSync(f, 'utf8')]);

test('el idioma sale del aparato: español si está en español, inglés en los demás', () => {
  assert.equal(detectLang(['es-MX', 'en']), 'es');
  assert.equal(detectLang(['ca-ES']), 'es');
  assert.equal(detectLang(['en-US', 'es']), 'en');
  assert.equal(detectLang(['fr-FR']), 'en');
  assert.equal(detectLang([]), 'es');
});

test('traducir con huecos, y los números en palabras', () => {
  setLang('en');
  assert.equal(tr('¡Rompe {n} cajas!', { n: numberWord(3) }), 'Smash three boxes!');
  assert.equal(tr('texto sin traducir'), 'texto sin traducir');
  setLang('es');
  assert.equal(tr('¡Rompe {n} cajas!', { n: numberWord(3) }), '¡Rompe tres cajas!');
  assert.equal(numberWord(1, 'f'), 'una');
  assert.equal(getLang(), 'es');
});

test('la traducción conserva los huecos', () => {
  for (const [es, en] of Object.entries(EN)) {
    assert.deepEqual((en.match(/\{\w+\}/g) || []).sort(), (es.match(/\{\w+\}/g) || []).sort(), es);
    assert.ok(en.length > 0, es);
  }
});

test('todo texto entre ¡! o ¿? que hay en el código está traducido', () => {
  const missing = new Set();
  for (const [f, text] of code) {
    if (f === 'js/phrases.js' || f === 'js/voice.js') continue;
    const clean = text.replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
    for (const m of clean.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) {
      const s = m[1];
      if (/[¡¿]/.test(s) && !/^\/|^\[/.test(s) && EN[s] === undefined) missing.add(`${f}: ${s}`);
    }
  }
  assert.deepEqual([...missing], []);
});

test('las frases habladas son las mismas en los dos idiomas y ninguna se queda en español', () => {
  const es = allPhrases('es');
  const en = allPhrases('en');
  assert.ok(es.length > 500);
  const same = es.filter((p) => en.includes(p));
  assert.deepEqual(same.filter((p) => !['¡Bravo!'].includes(p)), []);
  assert.equal(new Set([...es, ...en].map(voiceId)).size, new Set([...es, ...en]).size, 'cada frase, su archivo');
  for (const p of FIXED) assert.ok(EN[p], p);
});

test('la zona de padres está entera en los dos idiomas', () => {
  const missing = new Set();
  for (const f of ['js/scenes/parents.js', 'js/support.js']) {
    const clean = readFileSync(f, 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/ .*$/gm, '');
    for (const m of clean.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) {
      const s = m[1];
      if (/^[·A-ZÁÉÍÓÚ¿¡].{2,}/.test(s) && EN[s] === undefined && !['Español', 'English', 'Turbo Chu Chu', 'Escape', 'Backspace', 'Enter', 'NumpadEnter'].includes(s)) missing.add(s);
    }
  }
  assert.deepEqual([...missing], []);
});
