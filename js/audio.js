// Sonidos sintetizados con Web Audio (sin archivos).
// En iOS el audio solo puede arrancar dentro de un toque: unlockAudio() se llama en cada toque.
let ac = null;
let master = null; // efectos
let voiceGain = null; // voz
let out = null; // salida (con un limitador, para que no sature)
let noiseBuf = null;
const vol = { music: 0.7, sfx: 1, voice: 1 };
const MUSIC_K = 0.47; // la música va siempre por debajo de los efectos y de la voz
const DUCK = 0.3; // lo que queda de la música mientras se habla
let ducked = false;

export function unlockAudio() {
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      out = ac.destination;
      if (ac.createDynamicsCompressor) {
        out = ac.createDynamicsCompressor();
        out.threshold.value = -8;
        out.ratio.value = 6;
        out.connect(ac.destination);
      }
      master = ac.createGain();
      master.gain.value = 0.6 * vol.sfx;
      master.connect(out);
      voiceGain = ac.createGain();
      voiceGain.gain.value = 1.25 * vol.voice;
      voiceGain.connect(out);
      const silent = ac.createBufferSource();
      silent.buffer = ac.createBuffer(1, 1, 22050);
      silent.connect(ac.destination);
      silent.start(0);
    }
    if (ac.state !== 'running') ac.resume(); // en el iPhone también puede quedar «interrupted»
    syncMusic();
  } catch {
    ac = null;
  }
}

// Con el juego en segundo plano, silencio (y la música no se amontona al volver).
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!ac) return;
    if (document.hidden) ac.suspend();
    else ac.resume();
  });
}

// Un tono. Opciones: type, vol, to (desliza la frecuencia), delay,
// attack (s de subida), hold (fracción de la duración a volumen lleno), lp (filtro paso bajo, Hz),
// vib: { rate, depth } (vibrato en Hz).
function tone(freq, dur, { type = 'square', vol = 0.2, to = null, delay = 0, attack = 0, hold = 0, lp = 0, vib = null } = {}) {
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  if (attack > 0) {
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + attack);
  } else {
    g.gain.setValueAtTime(vol, t0);
  }
  if (hold > 0) g.gain.setValueAtTime(vol, t0 + Math.max(attack, dur * hold));
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  let out = o;
  if (lp) {
    const f = ac.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lp;
    o.connect(f);
    out = f;
  }
  if (vib) {
    const l = ac.createOscillator();
    const lg = ac.createGain();
    l.frequency.value = vib.rate;
    lg.gain.value = vib.depth;
    l.connect(lg);
    lg.connect(o.frequency);
    l.start(t0);
    l.stop(t0 + dur + 0.02);
  }
  out.connect(g);
  g.connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, { vol = 0.3, freq = 1000, type = 'lowpass', delay = 0 } = {}) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = ac.currentTime + delay;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

const SOUNDS = {
  pop: () => tone(500, 0.08, { to: 900, vol: 0.15 }),
  click: () => {
    tone(1200, 0.05, { vol: 0.2 });
    tone(800, 0.08, { vol: 0.15, delay: 0.05 });
  },
  whoosh: () => tone(700, 0.18, { type: 'sine', to: 250, vol: 0.15 }),
  coin: () => {
    tone(988, 0.08, { vol: 0.12 });
    tone(1319, 0.18, { vol: 0.12, delay: 0.07 });
  },
  jump: () => tone(280, 0.22, { to: 720, vol: 0.12 }),
  crash: () => {
    noise(0.35, { vol: 0.5, freq: 1200 });
    tone(140, 0.3, { type: 'sawtooth', to: 40, vol: 0.25 });
  },
  bonk: () => tone(320, 0.25, { type: 'triangle', to: 110, vol: 0.4 }),
  splash: () => noise(0.3, { vol: 0.35, freq: 1800, type: 'bandpass' }),
  water: () => noise(0.14, { vol: 0.12, freq: 3000, type: 'highpass' }),
  scrub: () => noise(0.2, { vol: 0.16, freq: 700, type: 'bandpass' }),
  whistle: () => {
    tone(587, 0.7, { type: 'triangle', vol: 0.2 });
    tone(740, 0.7, { type: 'triangle', vol: 0.2 });
    tone(880, 0.5, { type: 'triangle', vol: 0.15, delay: 0.75 });
  },
  fanfare: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i === 3 ? 0.5 : 0.16, { vol: 0.15, delay: i * 0.14 }));
  },
  no: () => {
    tone(220, 0.12, { vol: 0.12 });
    tone(185, 0.2, { vol: 0.12, delay: 0.13 });
  },
  boom: () => {
    noise(0.12, { vol: 0.35, freq: 3000, type: 'highpass' });
    noise(1.0, { vol: 0.8, freq: 500 });
    tone(120, 0.7, { type: 'sawtooth', to: 30, vol: 0.35, lp: 400 });
  },
  horn: () => {
    // ¡Chu-chuuu! Dos pitidos: uno corto y otro largo.
    for (const f of [392, 494, 587]) {
      tone(f, 0.28, { type: 'sawtooth', vol: 0.07, attack: 0.03, hold: 0.7, lp: 1600 });
      tone(f, 0.85, { type: 'sawtooth', vol: 0.07, attack: 0.04, hold: 0.8, lp: 1600, delay: 0.34 });
    }
  },
  yay: () => [660, 880, 1175].forEach((f, i) => tone(f, 0.14, { type: 'triangle', vol: 0.18, delay: i * 0.08 })),
  moo: () => tone(170, 0.95, { type: 'sawtooth', to: 120, vol: 0.4, attack: 0.12, hold: 0.6, lp: 650, vib: { rate: 5, depth: 4 } }),
  baa: () => tone(440, 0.65, { type: 'sawtooth', to: 400, vol: 0.25, attack: 0.04, hold: 0.6, lp: 1900, vib: { rate: 13, depth: 30 } }),
  oink: () => {
    tone(300, 0.13, { type: 'square', to: 190, vol: 0.18, lp: 1000 });
    tone(320, 0.16, { type: 'square', to: 200, vol: 0.18, lp: 1000, delay: 0.18 });
  },
  squeak: () => {
    tone(950, 0.12, { type: 'sine', to: 1400, vol: 0.22 });
    tone(1000, 0.14, { type: 'sine', to: 1500, vol: 0.22, delay: 0.16 });
  },
  roar: () => {
    noise(0.8, { vol: 0.35, freq: 700, type: 'bandpass' });
    tone(110, 0.8, { type: 'sawtooth', to: 70, vol: 0.3, attack: 0.08, lp: 500, vib: { rate: 18, depth: 12 } });
  },
  crunch: () => {
    noise(0.28, { vol: 0.55, freq: 900, type: 'bandpass' });
    tone(220, 0.2, { type: 'square', to: 60, vol: 0.2, lp: 900 });
    noise(0.12, { vol: 0.25, freq: 4000, type: 'highpass', delay: 0.05 });
  },
  turbo: () => {
    tone(150, 0.6, { type: 'sawtooth', to: 900, vol: 0.18, lp: 2200 });
    noise(0.6, { vol: 0.25, freq: 1200, type: 'bandpass' });
  },
  balloon: () => {
    noise(0.09, { vol: 0.45, freq: 2500, type: 'highpass' });
    tone(700, 0.08, { type: 'triangle', to: 250, vol: 0.15 });
  },
  firework: () => {
    tone(500, 0.3, { type: 'sine', to: 1500, vol: 0.05 });
    noise(0.5, { vol: 0.18, freq: 3000, type: 'bandpass', delay: 0.28 });
  },
  laugh: () => [0, 0.18, 0.36].forEach((d) => tone(330 - d * 100, 0.14, { type: 'square', to: 250, vol: 0.14, lp: 1400, delay: d })),
  boing: () => tone(180, 0.45, { type: 'sine', to: 620, vol: 0.3, vib: { rate: 18, depth: 40 } }),
  beep: () => [880, 660, 990].forEach((f, i) => tone(f, 0.1, { type: 'sine', vol: 0.2, delay: i * 0.12, vib: { rate: 30, depth: 40 } })),
  blub: () => [0, 0.14, 0.26].forEach((d, i) => tone(300 + i * 120, 0.12, { type: 'sine', to: 700 + i * 150, vol: 0.2, delay: d })),
  clack: () => [0, 0.12, 0.3, 0.42].forEach((d) => noise(0.05, { vol: 0.4, freq: 3500, type: 'highpass', delay: d })),
  growl: () => {
    noise(0.6, { vol: 0.25, freq: 400, type: 'bandpass' });
    tone(95, 0.6, { type: 'sawtooth', to: 75, vol: 0.25, attack: 0.06, lp: 420, vib: { rate: 22, depth: 10 } });
  },
  hop: () => [0, 0.16].forEach((d) => tone(420, 0.12, { type: 'sine', to: 980, vol: 0.2, delay: d })),
  glug: () => {
    tone(240, 0.14, { type: 'sine', to: 130, vol: 0.28 });
    noise(0.1, { vol: 0.1, freq: 500, type: 'lowpass' });
  },
  burp: () => tone(120, 0.8, { type: 'sawtooth', to: 70, vol: 0.4, lp: 650, attack: 0.03, hold: 0.5, vib: { rate: 26, depth: 16 } }),
  drill: () => {
    tone(520, 0.4, { type: 'sawtooth', to: 700, vol: 0.1, lp: 2600, vib: { rate: 45, depth: 90 } });
    noise(0.4, { vol: 0.1, freq: 2500, type: 'bandpass' });
  },
  pssst: () => noise(0.7, { vol: 0.25, freq: 3200, type: 'highpass' }),
  // Bocinas del cofre sorpresa.
  horn_pato: () => [0, 0.24].forEach((d) => tone(380, 0.18, { type: 'sawtooth', to: 300, vol: 0.3, lp: 1300, delay: d, vib: { rate: 30, depth: 20 } })),
  horn_trompeta: () => [[523, 0, 0.14], [523, 0.17, 0.14], [784, 0.34, 0.5]].forEach(([f, d, len]) => tone(f, len, { type: 'square', vol: 0.18, lp: 2600, delay: d, hold: len * 0.7 })),
  horn_barco: () => [110, 113.5].forEach((f) => tone(f, 1.3, { type: 'sawtooth', vol: 0.3, lp: 650, attack: 0.08, hold: 1 })),
  horn_payaso: () => {
    [0, 0.26].forEach((d) => tone(330, 0.2, { type: 'square', to: 250, vol: 0.22, lp: 1800, delay: d }));
    tone(900, 0.18, { type: 'sine', to: 1400, vol: 0.15, delay: 0.55 });
  },
  clac: () => {
    tone(900, 0.06, { type: 'square', vol: 0.15 });
    noise(0.05, { vol: 0.3, freq: 3000, type: 'highpass', delay: 0.02 });
  },
};

// Para la voz (voice.js): el contexto de audio y por dónde sale, si ya está en marcha.
export function voiceOut() {
  return ac && voiceGain ? { ac, node: voiceGain, volume: vol.voice } : null;
}

// Baja la música mientras se habla y la vuelve a subir después.
export function duckMusic(on) {
  if (ducked === on) return;
  ducked = on;
  applyMusicVolume(on ? 0.12 : 0.5);
}

function applyMusicVolume(time = 0.05) {
  if (!musicGain) return;
  const v = vol.music * MUSIC_K * (ducked ? DUCK : 1);
  musicGain.gain.cancelScheduledValues(ac.currentTime);
  musicGain.gain.setTargetAtTime(v, ac.currentTime, time);
}

// Volúmenes de la zona de padres (0 a 1).
export function setVolumes(v) {
  Object.assign(vol, v);
  if (!ac) return;
  master.gain.setTargetAtTime(0.6 * vol.sfx, ac.currentTime, 0.03);
  voiceGain.gain.setTargetAtTime(1.25 * vol.voice, ac.currentTime, 0.03);
  applyMusicVolume();
}

// ---------- Música ----------
// Canciones propias y sencillas: melodía, bajo y batería, sintetizadas (sin archivos).
// Pistas: una nota por corchea ('C5', 'A#4'); '-' alarga la anterior; '.' silencio; '|' solo separa
// compases. Batería: k bombo, s caja, h platillo, '.' nada (se repite en bucle).
export const SONGS = {
  menu: {
    bpm: 104, wave: 'triangle',
    melody: 'E5 - G5 - A5 - G5 E5 | D5 - E5 - C5 - - - | E5 - G5 - C6 - A5 G5 | A5 - G5 E5 D5 - - -',
    bass: 'C3 - - - A2 - - - | F2 - - - G2 - - - | C3 - - - A2 - - - | F2 - - - G2 - - -',
    drums: 'k.h.s.h.',
  },
  run: {
    bpm: 150, wave: 'square',
    melody: 'C5 E5 G5 E5 A5 G5 E5 . | D5 E5 G5 A5 G5 - E5 . | C5 E5 G5 C6 A5 G5 E5 D5 | C5 - D5 E5 C5 - - . '
      + '| A4 C5 D5 E5 G5 - E5 . | A4 C5 D5 E5 D5 - C5 . | F5 E5 D5 C5 D5 - G4 . | C5 - E5 - C5 - - .',
    bass: 'C3 . C3 . G2 . G2 . | A2 . A2 . G2 . G2 . | F2 . F2 . C3 . C3 . | G2 . G2 . C3 . C3 . '
      + '| A2 . A2 . E2 . E2 . | F2 . F2 . C3 . C3 . | F2 . F2 . G2 . G2 . | C3 . G2 . C3 . . .',
    drums: 'khshkhsh',
  },
  mini: {
    bpm: 124, wave: 'square',
    melody: 'G4 C5 E5 C5 G4 C5 E5 . | A4 D5 F5 D5 A4 D5 F5 . | G4 C5 E5 G5 F5 E5 D5 C5 | D5 - G4 - C5 - - .',
    bass: 'C3 . . . C3 . . . | D3 . . . D3 . . . | C3 . . . A2 . . . | G2 . . . C3 . . .',
    drums: 'k.h.s.h.',
  },
};

const NOTE = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

export function parseTrack(text) {
  return text.replace(/\|/g, ' ').trim().split(/\s+/);
}

export function noteFreq(name, transpose = 0) {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  if (!m) return null;
  const midi = (Number(m[2]) + 1) * 12 + NOTE[m[1]] + transpose;
  return 440 * 2 ** ((midi - 69) / 12);
}

let musicGain = null;
let musicOn = true;
let wanted = null; // { name, transpose, wave }
let playing = null;
let tracks = null;
let timer = null;
let step = 0;
let nextTime = 0;

// Qué canción debe sonar (null: ninguna). opts: transpose (semitonos), wave (timbre de la melodía).
export function setMusic(name, opts = {}) {
  wanted = name && SONGS[name] ? { name, transpose: opts.transpose || 0, wave: opts.wave || SONGS[name].wave } : null;
  syncMusic();
}

export function setMusicEnabled(on) {
  musicOn = !!on;
  syncMusic();
}

function syncMusic() {
  if (!ac || !master) return; // arranca con el primer toque (unlockAudio)
  const key = musicOn && wanted ? `${wanted.name}:${wanted.transpose}:${wanted.wave}` : null;
  if (key === playing) return;
  playing = key;
  if (!musicGain) {
    musicGain = ac.createGain();
    musicGain.gain.value = vol.music * MUSIC_K;
    musicGain.connect(out);
  }
  if (key) {
    const song = SONGS[wanted.name];
    tracks = { melody: parseTrack(song.melody), bass: parseTrack(song.bass), drums: song.drums };
    step = 0;
    nextTime = ac.currentTime + 0.12;
    if (!timer) timer = setInterval(tickMusic, 40);
  } else if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

function mnote(freq, t0, dur, type, vol) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g);
  g.connect(musicGain);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function mnoise(t0, dur, freq, type, vol) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(musicGain);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

function mkick(t0) {
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(150, t0);
  o.frequency.exponentialRampToValueAtTime(45, t0 + 0.12);
  g.gain.setValueAtTime(0.45, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
  o.connect(g);
  g.connect(musicGain);
  o.start(t0);
  o.stop(t0 + 0.18);
}

// Duración (en corcheas) de la nota que empieza en i: ella más los '-' que la siguen.
function length(track, i) {
  let n = 1;
  while (track[(i + n) % track.length] === '-' && n < track.length) n++;
  return n;
}

function playStep(t0, stepDur) {
  const { melody, bass, drums } = tracks;
  const mi = step % melody.length;
  const mf = noteFreq(melody[mi], wanted.transpose);
  if (mf) mnote(mf, t0, length(melody, mi) * stepDur * 0.9, wanted.wave, wanted.wave === 'square' ? 0.07 : 0.12);
  const bi = step % bass.length;
  const bf = noteFreq(bass[bi], wanted.transpose);
  if (bf) mnote(bf, t0, length(bass, bi) * stepDur * 0.85, 'triangle', 0.2);
  const d = drums[step % drums.length];
  if (d === 'k') mkick(t0);
  else if (d === 's') mnoise(t0, 0.12, 1800, 'bandpass', 0.2);
  else if (d === 'h') mnoise(t0, 0.04, 7000, 'highpass', 0.07);
}

function tickMusic() {
  if (!ac || !playing || ac.state !== 'running') return;
  const stepDur = 60 / SONGS[wanted.name].bpm / 2;
  if (nextTime < ac.currentTime - 0.2) nextTime = ac.currentTime + 0.05; // se había quedado atrás
  try {
    while (nextTime < ac.currentTime + 0.25) {
      playStep(nextTime, stepDur);
      step += 1;
      nextTime += stepDur;
    }
  } catch {
    // Si el audio falla, el juego sigue en silencio.
  }
}

export const SOUND_NAMES = Object.keys(SOUNDS);

export function playSound(name) {
  if (!ac || !master) return;
  try {
    if (SOUNDS[name]) SOUNDS[name]();
  } catch {
    // Si el audio falla, el juego sigue en silencio.
  }
}
