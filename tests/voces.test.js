// La app de Android no tiene voz de reserva: una frase sin grabar sale muda. Aquí se mira que cada
// frase que dice el juego tenga su archivo en los dos idiomas, y que no sobre ninguno.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openSync, readSync, closeSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { allPhrases } from '../js/phrases.js';
import { voiceId } from '../js/voicefile.js';
import { VOICE_IDS } from '../js/voicelist.js';

const DIR = fileURLToPath(new URL('../voices/', import.meta.url));

for (const lang of ['es', 'en']) {
  test(`voces (${lang}): cada frase tiene su grabación`, () => {
    const phrases = allPhrases(lang);
    const listed = new Set(VOICE_IDS[lang].split(/\s+/).filter(Boolean));
    const files = new Set(readdirSync(DIR + lang).map((f) => f.replace('.mp3', '')));
    const missing = phrases.filter((t) => !listed.has(voiceId(t)) || !files.has(voiceId(t)));
    assert.deepEqual(missing, [], 'graba estas frases: ver tools/voices/LEEME.md');
    assert.equal(files.size, phrases.length, 'sobran archivos');
  });

  test(`voces (${lang}): ningún archivo está vacío ni dura una barbaridad`, () => {
    for (const f of readdirSync(DIR + lang)) {
      const { size } = statSync(DIR + lang + '/' + f);
      assert.ok(size > 1500 && size < 90000, `${f}: ${size} bytes`); // 48 kbps: 0,25 s – 15 s
      const b = Buffer.alloc(3);
      const fd = openSync(DIR + lang + '/' + f);
      readSync(fd, b, 0, 3, 0);
      closeSync(fd);
      assert.ok((b[0] === 0xff && (b[1] & 0xe0) === 0xe0) || b.toString('latin1') === 'ID3', `${f}: no es un mp3`);
    }
  });
}
