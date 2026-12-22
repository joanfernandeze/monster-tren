// Sistema de partículas sencillo: chispas, trozos, confeti, gotas, explosiones y textos de cómic.
import { starPath } from './draw.js';
import { INK, COMIC_FONT, burstPath, comicWord, inkFill, focusLines, stamp } from './comic.js';
import { view } from './view.js';
import { tr } from './i18n.js';

const BOOM_WORDS = ['¡BUM!', '¡PUM!', '¡BAM!', '¡POW!'];

// Color de una bola de fuego según lo que le queda de vida: amarillo → naranja → rojo → humo.
function fireColor(k) {
  if (k < 0.08) return '#fff59d';
  if (k < 0.26) return '#ffca28';
  if (k < 0.48) return '#ff9800';
  if (k < 0.7) return '#f4511e';
  return '#8d8d8d';
}

function drawText(ctx, p, k) {
  // Aparece de golpe, crece un poco y luego se queda.
  const s = k < 0.12 ? 0.4 + (k / 0.12) * 0.8 : 1.2 - Math.min(0.2, (k - 0.12) * 1.5);
  ctx.scale(s, s);
  const boom = p.style === 'boom';
  if (boom) ctx.rotate(p.tilt);
  ctx.font = `${boom ? 'italic ' : ''}900 ${p.size}px ${COMIC_FONT}`;
  if (p.tw === undefined) p.tw = ctx.measureText(p.text).width;
  const w = p.tw;
  const r = w * 0.5 + 18;
  const hw = boom ? r * 1.35 + 8 : w / 2 + 34;
  const hh = boom ? tallOf(p, r) + 8 : p.size / 2 + 46;
  stamp(ctx, `texto|${p.style}|${p.text}|${p.size}|${p.color}|${boom ? p.seed % 3 : 0}`, 0, 0, [-hw, -hh, hw, hh], (c) => textFace(c, p, w, r), { w: 0, base: s });
}

// Medio alto del globo amarillo: los textos largos lo hacen ancho, no enorme (no tapan el tren).
const tallOf = (p, r) => Math.min(r, p.size * 1.7 + 24);

function textFace(ctx, p, w, r) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (p.style === 'boom') {
    // Explosión de cómic: picos amarillos con tinta negra y la palabra en rojo, un poco torcida.
    burstPath(ctx, r * 1.35, tallOf(p, r), 14, p.seed % 3);
    ctx.fillStyle = '#ffeb3b';
    ctx.fill();
    ctx.lineJoin = 'round';
    ctx.lineWidth = 6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    comicWord(ctx, p.text, p.size, '#e53935');
  } else {
    // Bocadillo blanco de cómic (lo que dicen los animales, la bocina...).
    ctx.font = `900 ${p.size}px ${COMIC_FONT}`;
    const bw = w + 36;
    const bh = p.size + 24;
    ctx.beginPath();
    ctx.ellipse(0, 0, bw / 2 + 6, bh / 2 + 4, 0, 0, Math.PI * 2);
    ctx.moveTo(-12, bh / 2);
    ctx.lineTo(-26, bh / 2 + 24);
    ctx.lineTo(10, bh / 2 + 1);
    ctx.closePath();
    inkFill(ctx, '#ffffff', 3.5);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, 0, 2);
  }
}

export function createFx() {
  let parts = [];
  // En móviles lentos, menos chispas (view.fx: 0.4 a 1). Nunca menos de una.
  const some = (n) => Math.max(1, Math.round(n * view.fx));

  function add(p) {
    parts.push({ g: 0, rot: 0, vr: 0, grow: 0, drag: 0, shape: 'circle', ...p, max: p.life });
  }

  return {
    burst(x, y, opts = {}) {
      const {
        count = 12, colors = ['#ffffff'], speed = 300, gravity = 900, life = 0.8,
        size = 10, shape = 'circle', up = 0, dx = 0,
      } = opts;
      const total = some(count);
      for (let i = 0; i < total; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.6);
        add({
          x, y,
          vx: Math.cos(a) * v + dx,
          vy: Math.sin(a) * v - up,
          g: gravity, life,
          size: size * (0.6 + Math.random() * 0.8),
          color: colors[i % colors.length],
          shape,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 10,
        });
      }
    },
    // Explosión de dibujos animados: destello, bola de fuego, humo, chispas, trozos y "¡BUM!".
    explode(x, y, opts = {}) {
      const { scale = 1, debris = ['#a1887f'], word = true } = opts;
      add({ x, y, vx: 0, vy: 0, life: 0.16, size: 130 * scale, grow: 1.2, shape: 'flash', color: '#ffffff' });
      for (let i = 0; i < some(14); i++) {
        const a = Math.random() * Math.PI * 2;
        const v = (60 + Math.random() * 260) * scale;
        add({
          x: x + Math.cos(a) * 20 * scale, y: y + Math.sin(a) * 20 * scale,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 - 60 * scale,
          g: -260, drag: 2.6, life: 0.7 + Math.random() * 0.5,
          size: (46 + Math.random() * 44) * scale, grow: 1.1, shape: 'fire',
        });
      }
      for (let i = 0; i < some(6); i++) {
        const a = Math.random() * Math.PI * 2;
        add({
          x: x + Math.cos(a) * 30 * scale, y: y + Math.sin(a) * 20 * scale - 20,
          vx: Math.cos(a) * 50 * scale, vy: -40 - Math.random() * 60,
          g: -50, drag: 1, life: 1.2 + Math.random() * 0.6,
          size: (50 + Math.random() * 40) * scale, grow: 1.6, shape: 'smoke', color: i % 2 ? '#9e9e9e' : '#bdbdbd',
        });
      }
      for (let i = 0; i < some(12); i++) {
        const a = Math.random() * Math.PI * 2;
        const v = (420 + Math.random() * 420) * scale;
        add({
          x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120,
          g: 900, drag: 1.5, life: 0.45 + Math.random() * 0.3, size: 26 * scale, shape: 'spark',
          color: i % 2 ? '#fff176' : '#ffffff',
        });
      }
      this.burst(x, y, {
        count: 14, colors: debris, speed: 520 * scale, gravity: 1500, life: 1.2, size: 22 * scale, shape: 'rect', up: 380,
      });
      if (opts.focus !== false) this.impact(x, y, scale);
      if (word) this.text(x + 30, y - 130 * scale, BOOM_WORDS[Math.floor(Math.random() * BOOM_WORDS.length)], { style: 'boom', size: 46 });
    },
    // Texto que salta y se va: style 'boom' (globo amarillo de cómic) o 'say' (bocadillo blanco).
    // Una llama suelta (el fuego del turbo detrás del tren).
    flame(x, y, vx = 0) {
      add({
        x, y: y + (Math.random() - 0.5) * 24, vx: vx - 80 - Math.random() * 120, vy: -30 - Math.random() * 40,
        g: -200, drag: 2, life: 0.3 + Math.random() * 0.15, size: 34 + Math.random() * 18, grow: 0.6, shape: 'fire',
      });
    },
    // vx: para que viaje con algo que se mueve (el tren).
    text(x, y, text, { style = 'say', size = 40, color = '#37474f', life = 1.1, vx = 0 } = {}) {
      add({ x, y, vx, vy: -50, life, size, shape: 'text', text: tr(text), style, color, tilt: (Math.random() - 0.5) * 0.24, seed: Math.floor(Math.random() * 7) });
    },
    // Rayos de cómic hacia un punto, un instante (golpes gordos).
    impact(x, y, scale = 1) {
      add({ x, y, vx: 0, vy: 0, life: 0.4, size: 150 * scale, shape: 'focus', seed: Math.random() * 6 });
    },
    confetti(W, count = 80) {
      const colors = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00'];
      for (let i = 0; i < some(count); i++) {
        add({
          x: Math.random() * W, y: -20 - Math.random() * 300,
          vx: (Math.random() - 0.5) * 140, vy: 120 + Math.random() * 160,
          g: 100, life: 3.5, size: 16,
          color: colors[i % colors.length], shape: 'rect',
          rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 12,
        });
      }
    },
    update(dt) {
      for (const p of parts) {
        p.life -= dt;
        p.vy += p.g * dt;
        if (p.drag) {
          const d = Math.max(0, 1 - p.drag * dt);
          p.vx *= d;
          p.vy *= d;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
      parts = parts.filter((p) => p.life > 0);
    },
    draw(ctx, ox = 0, oy = 0) {
      for (const p of parts) {
        const k = 1 - p.life / p.max; // 0 al nacer, 1 al morir
        const size = p.size * (1 + p.grow * k);
        ctx.save();
        ctx.translate(p.x + ox, p.y + oy);
        if (p.shape === 'flash') {
          ctx.globalAlpha = 0.9 * (1 - k);
          ctx.fillStyle = k < 0.4 ? '#ffffff' : '#fff59d';
          ctx.beginPath();
          ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'focus') {
          focusLines(ctx, 0, 0, size * (1.7 + k * 0.8), 1700, (1 - k) * 0.6, 'rgba(255, 255, 255, 0.9)', 26, p.seed);
        } else if (p.shape === 'fire') {
          // Bolas de fuego de dibujo animado, con su raya de tinta.
          ctx.globalAlpha = k < 0.72 ? 1 : Math.max(0, (1 - k) / 0.28) * 0.8;
          const fc = fireColor(k);
          const fs = size / 80;
          ctx.scale(fs, fs);
          stamp(ctx, `fuego|${fc}`, 0, 0, [-46, -46, 46, 46], (c) => {
            c.beginPath();
            c.arc(0, 0, 40, 0, Math.PI * 2);
            if (k < 0.7) inkFill(c, fc, 3);
            else {
              c.fillStyle = fc;
              c.fill();
            }
          }, { w: 0, base: fs });
        } else if (p.shape === 'smoke') {
          ctx.globalAlpha = 0.55 * (1 - k) * Math.min(1, k * 6);
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.shape === 'spark') {
          ctx.globalAlpha = 1 - k;
          ctx.rotate(Math.atan2(p.vy, p.vx));
          ctx.fillStyle = p.color;
          ctx.fillRect(-size / 2, -3, size, 6);
        } else if (p.shape === 'text') {
          ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.25));
          drawText(ctx, p, k);
        } else {
          ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.3));
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          if (p.shape === 'rect') {
            ctx.fillRect(-size / 2, -size / 3, size, (size * 2) / 3);
          } else if (p.shape === 'star') {
            starPath(ctx, 0, 0, size / 2);
            ctx.fill();
          } else {
            ctx.beginPath();
            ctx.arc(0, 0, size / 2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        ctx.restore();
      }
    },
    clear() {
      parts = [];
    },
    get count() {
      return parts.length;
    },
  };
}
