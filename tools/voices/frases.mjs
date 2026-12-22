// Lista de frases que hay que grabar, para los programas de voz.
// Uso: node tools/voices/frases.mjs carpeta   → frases-es.json y frases-en.json ([{ id, text }])
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { allPhrases } from '../../js/phrases.js';
import { voiceId } from '../../js/voicefile.js';

const out = process.argv[2];
for (const lang of ['es', 'en']) {
  const list = allPhrases(lang).map((text) => ({ id: voiceId(text), text }));
  writeFileSync(join(out, `frases-${lang}.json`), JSON.stringify(list, null, 1));
  console.log(lang, list.length);
}
