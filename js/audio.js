// Sonidos sintetizados con Web Audio (sin archivos).
// En iOS el audio solo puede arrancar dentro de un toque: unlockAudio() se llama en cada toque.
let ac = null;
let master = null;
let noiseBuf = null;

export function unlockAudio() {
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.6;
      master.connect(ac.destination);
      const silent = ac.createBufferSource();
      silent.buffer = ac.createBuffer(1, 1, 22050);
      silent.connect(ac.destination);
      silent.start(0);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    ac = null;
  }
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
};

export function playSound(name) {
  if (!ac || !master) return;
  try {
    if (SOUNDS[name]) SOUNDS[name]();
  } catch {
    // Si el audio falla, el juego sigue en silencio.
  }
}
