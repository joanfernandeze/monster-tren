// La voz del juego. Cada frase está grabada (voices/idioma/huella.mp3); si alguna faltara, la dice la
// voz del aparato. Mientras se habla, la música baja.
import { voiceOut, duckMusic } from './audio.js';
import { getLang, tr } from './i18n.js';
import { voiceId } from './voicefile.js';
import { VOICE_IDS } from './voicelist.js';

const KEEP = 60; // frases que se guardan en memoria
const has = {};
for (const lang of Object.keys(VOICE_IDS)) has[lang] = new Set(VOICE_IDS[lang].split(/\s+/).filter(Boolean));

const clips = new Map(); // idioma/huella → promesa del audio
let queue = [];
let playing = null; // { stop } de lo que suena ahora
let turn = 0; // cambia al callar: lo que estaba cargando ya no suena

function load(ac, lang, id) {
  const key = `${lang}/${id}`;
  let p = clips.get(key);
  if (p) clips.delete(key);
  else {
    p = fetch(`voices/${key}.mp3`)
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.arrayBuffer();
      })
      .then((b) => ac.decodeAudioData(b));
    p.catch(() => clips.delete(key));
  }
  clips.set(key, p);
  if (clips.size > KEEP) clips.delete(clips.keys().next().value);
  return p;
}

function finish(mine) {
  if (mine !== turn) return;
  playing = null;
  if (queue.length) setTimeout(() => mine === turn && next(), 90);
  else duckMusic(false);
}

function sayWithDevice(text, lang, volume, mine) {
  try {
    const ss = window.speechSynthesis;
    if (!ss) return finish(mine);
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'en' ? 'en-US' : 'es-ES';
    const voice = ss.getVoices().find((v) => v.lang && v.lang.toLowerCase().startsWith(lang));
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.pitch = 1.15;
    u.volume = volume;
    u.onend = () => finish(mine);
    u.onerror = () => finish(mine);
    playing = { stop: () => ss.cancel() };
    ss.speak(u);
  } catch {
    finish(mine); // sin voz: el juego sigue igual
  }
  return undefined;
}

function next() {
  const o = voiceOut();
  const item = queue.shift();
  if (!item) return;
  if (!o || o.volume <= 0) {
    queue = [];
    duckMusic(false);
    return;
  }
  const mine = turn;
  playing = { stop() {} };
  duckMusic(true);
  const id = voiceId(item.text);
  if (!has[item.lang].has(id)) {
    sayWithDevice(item.text, item.lang, o.volume, mine);
    return;
  }
  load(o.ac, item.lang, id).then((buffer) => {
    if (mine !== turn) return;
    const src = o.ac.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = item.rate;
    src.connect(o.node);
    src.onended = () => finish(mine);
    playing = {
      stop() {
        src.onended = null;
        src.stop();
      },
    };
    src.start();
  }).catch(() => {
    if (mine === turn) sayWithDevice(item.text, item.lang, o.volume, mine);
  });
}

// Dice una frase, o varias seguidas (lista). queue: espera a que acabe lo que se está diciendo; si
// no, lo corta. rate: más de 1, más aguda (los monstruitos).
export function speak(text, { queue: wait = false, rate = 1 } = {}) {
  const lang = getLang();
  const list = (Array.isArray(text) ? text : [text]).filter(Boolean).map((t) => ({ text: tr(t), lang, rate }));
  if (!wait) hush();
  queue.push(...list);
  if (!playing) next();
}

export function hush() {
  turn += 1;
  queue = [];
  const p = playing;
  playing = null;
  try {
    if (p) p.stop();
  } catch {
    // Ya había terminado.
  }
  duckMusic(false);
}

export const isSpeaking = () => !!playing;

// Carga frases antes de que hagan falta, para que salgan al momento.
export function preloadVoice(texts) {
  const o = voiceOut();
  if (!o) return;
  const lang = getLang();
  for (const t of texts) {
    const id = voiceId(tr(t));
    if (has[lang].has(id)) load(o.ac, lang, id).catch(() => {});
  }
}
