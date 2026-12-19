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

function tone(freq, dur, { type = 'square', vol = 0.2, to = null, delay = 0 } = {}) {
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g);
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
};

export function playSound(name) {
  if (!ac || !master) return;
  try {
    if (SOUNDS[name]) SOUNDS[name]();
  } catch {
    // Si el audio falla, el juego sigue en silencio.
  }
}
