// Convierte las grabaciones (wav) en los mp3 del juego: recorta silencios, iguala el volumen y apunta
// en js/voicelist.js cuáles hay. Necesita ffmpeg.
// Uso: node tools/voices/empaquetar.mjs es carpeta_wav [en otra_carpeta_wav]
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { allPhrases } from '../../js/phrases.js';
import { voiceId } from '../../js/voicefile.js';

const ROOT = resolve(fileURLToPath(import.meta.url), '../../..');
const LOUD = -16; // LUFS
const TRIM = 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.09,areverse';

const ff = (args) => new Promise((ok, ko) => {
  execFile('ffmpeg', ['-hide_banner', '-nostdin', ...args], { maxBuffer: 1 << 24 }, (e, _, err) => (e ? ko(new Error(err.slice(-400))) : ok(err)));
});

async function pack(wav, mp3) {
  const info = await ff(['-i', wav, '-af', `${TRIM},highpass=f=70,apad=pad_dur=0.5,ebur128=peak=none`, '-f', 'null', '-']);
  const loud = Number(info.slice(info.lastIndexOf('Integrated loudness')).match(/I:\s+(-?[\d.]+)/)[1]);
  const gain = Math.max(-12, Math.min(16, LOUD - loud));
  await ff(['-y', '-i', wav, '-af', `${TRIM},highpass=f=70,volume=${gain.toFixed(1)}dB,alimiter=limit=0.9:level=false,afade=t=in:d=0.008`, '-ac', '1', '-ar', '24000', '-c:a', 'libmp3lame', '-b:a', '48k', '-map_metadata', '-1', mp3]);
}

const lists = {};
const now = readFileSync(join(ROOT, 'js/voicelist.js'), 'utf8');
for (const lang of ['es', 'en']) lists[lang] = (now.match(new RegExp(`${lang}: \`([^\`]*)\``)) || ['', ''])[1].split(/\s+/).filter(Boolean);

for (let a = 2; a + 1 < process.argv.length; a += 2) {
  const lang = process.argv[a];
  const dir = process.argv[a + 1];
  const out = join(ROOT, 'voices', lang);
  mkdirSync(out, { recursive: true });
  const ids = allPhrases(lang).map(voiceId);
  const have = ids.filter((id) => existsSync(join(dir, `${id}.wav`)));
  for (const f of readdirSync(out)) if (!ids.includes(f.replace('.mp3', ''))) rmSync(join(out, f)); // frases que ya no se dicen
  const queue = [...have];
  await Promise.all(Array.from({ length: Math.max(2, cpus().length >> 1) }, async () => {
    while (queue.length) {
      const id = queue.pop();
      await pack(join(dir, `${id}.wav`), join(out, `${id}.mp3`));
    }
  }));
  lists[lang] = ids.filter((id) => existsSync(join(out, `${id}.mp3`))); // las de esta tanda y las que ya estaban
  console.log(`${lang}: ${have.length} de ${ids.length}`);
}

const block = (ids) => {
  const rows = [];
  for (let i = 0; i < ids.length; i += 10) rows.push(ids.slice(i, i + 10).join(' '));
  return `\`\n${rows.join('\n')}\n\``;
};
writeFileSync(join(ROOT, 'js/voicelist.js'), `// Frases grabadas en cada idioma (la escribe tools/voices/empaquetar.mjs). Cada una es voices/idioma/id.mp3.
export const VOICE_IDS = {
  es: ${lists.es.length ? block(lists.es) : "''"},
  en: ${lists.en.length ? block(lists.en) : "''"},
};
`);
