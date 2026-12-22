// Dibujo de trenes a partir de sus datos (ver trains.js).
// Cada forma se dibuja centrada en (0, 0) en unidades de diseño; quien llama traslada y escala.
import { roundRectPath, circle, blobPath, starPath, MUD } from './draw.js';
import { shade, STICKER_SIZE } from './custom.js';
import { inked, flatShade, stamp } from './comic.js';

const TIRE = '#212121';
const TREAD = '#424242';
const RIM = '#b0bec5';
const STEEL = '#455a64';
const WINDOW = '#b3e5fc';
const PARTY = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00'];

// Color propio de un detalle (o el pintado en el taller), o el color plano si es una silueta.
const own = (c, color) => (c.detail ? c.paint || color : c.main);

// paint: color del taller para esta pieza. En las ruedas cambia la llanta y el tapacubos.
function palette(train, flat, paint, type) {
  if (flat) {
    return { main: flat, accent: flat, dark: flat, tire: flat, tread: flat, rim: flat, steel: flat, window: flat, detail: false };
  }
  const c = { ...train.colors, tire: TIRE, tread: TREAD, rim: RIM, steel: STEEL, window: WINDOW, detail: true };
  if (!paint) return c;
  if (type === 'wheel') return { ...c, rim: shade(paint, 0.55), accent: paint };
  if (type === 'chassis') return { ...c, steel: paint, dark: shade(paint, -0.35) };
  return { ...c, main: paint, dark: shade(paint, -0.35), accent: shade(paint, 0.45), paint };
}

// Recorta al trazado actual, dibuja los detalles y quita el recorte.
function clipped(ctx, fn) {
  ctx.save();
  ctx.clip();
  fn();
  ctx.restore();
}

// Gancho de tres puntas, solo el trazado (centrado en (cx, cy), de tamaño r).
function hookPath(ctx, cx, cy, r) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r * 0.75);
  ctx.moveTo(cx - r * 0.8, cy);
  ctx.quadraticCurveTo(cx - r * 0.75, cy + r * 0.85, cx, cy + r * 0.8);
  ctx.quadraticCurveTo(cx + r * 0.75, cy + r * 0.85, cx + r * 0.8, cy);
  ctx.moveTo(cx - r * 0.28, cy - r);
  ctx.lineTo(cx + r * 0.28, cy - r);
}

// Cola de cometa hacia la izquierda, con tres puntas. r: medio alto; len: largo.
function cometPath(ctx, x, y, r, len = r * 3.4) {
  ctx.beginPath();
  ctx.moveTo(x + r * 0.2, y - r * 0.8);
  ctx.quadraticCurveTo(x - len * 0.4, y - r * 0.9, x - len, y - r * 0.55);
  ctx.quadraticCurveTo(x - len * 0.7, y - r * 0.3, x - len * 0.55, y - r * 0.22);
  ctx.quadraticCurveTo(x - len * 0.9, y - r * 0.05, x - len * 1.05, y + r * 0.12);
  ctx.quadraticCurveTo(x - len * 0.7, y + r * 0.18, x - len * 0.55, y + r * 0.3);
  ctx.quadraticCurveTo(x - len * 0.8, y + r * 0.55, x - len * 0.92, y + r * 0.8);
  ctx.quadraticCurveTo(x - len * 0.35, y + r * 0.95, x + r * 0.2, y + r * 0.8);
  ctx.closePath();
}

const SHAPES = {
  chassis(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2 + 14, -h / 2, w - 28, h, 8);
    ctx.fillStyle = c.steel;
    ctx.fill();
    ctx.fillStyle = c.dark;
    roundRectPath(ctx, -w / 2, -h * 0.35, 18, h * 0.7, 4);
    ctx.fill();
    roundRectPath(ctx, w / 2 - 18, -h * 0.35, 18, h * 0.7, 4);
    ctx.fill();
    if (c.detail) {
      for (let x = -w / 2 + 40; x < w / 2 - 30; x += 46) circle(ctx, x, 0, 5, 'rgba(255, 255, 255, 0.35)');
    }
  },
  boiler(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, h * 0.45);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.accent;
      for (const f of [-0.28, 0.02, 0.32]) ctx.fillRect(f * w - 6, -h / 2, 12, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(-w / 2, -h / 2 + 12, w, h * 0.16);
    });
    circle(ctx, w / 2 - h * 0.3, 0, h * 0.26, c.dark);
    circle(ctx, w / 2 - h * 0.3, 0, h * 0.13, '#fff59d');
  },
  cabin(ctx, w, h, c) {
    const roof = h * 0.14;
    roundRectPath(ctx, -w / 2, -h / 2 + roof * 0.5, w, h - roof * 0.5, 10);
    ctx.fillStyle = c.main;
    ctx.fill();
    roundRectPath(ctx, -w / 2, -h / 2, w, roof, 8);
    ctx.fillStyle = c.dark;
    ctx.fill();
    if (!c.detail) return;
    const wx = -w * 0.32;
    const wy = -h / 2 + roof + 14;
    const ww = w * 0.64;
    const wh = h * 0.32;
    roundRectPath(ctx, wx, wy, ww, wh, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    roundRectPath(ctx, wx + 6, wy + 6, ww - 12, wh - 12, 8);
    ctx.fillStyle = c.window;
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(-w / 2 + 10, h * 0.18, w - 20, 6);
  },
  nose(ctx, w, h, c) {
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2 + 10);
    ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + 10, -h / 2);
    ctx.lineTo(w / 2 - h, -h / 2);
    ctx.bezierCurveTo(w / 2 - h * 0.2, -h / 2, w / 2, h * 0.05, w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.closePath();
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.accent;
      ctx.fillRect(-w / 2, h * 0.08, w, h * 0.14);
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.moveTo(w / 2 - h, -h * 0.36);
      ctx.lineTo(w / 2 - h * 0.6, -h * 0.36);
      ctx.quadraticCurveTo(w / 2 - h * 0.3, -h * 0.3, w / 2 - h * 0.22, -h * 0.05);
      ctx.lineTo(w / 2 - h, -h * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c.window;
      for (let x = -w / 2 + 18; x < w / 2 - h * 1.15; x += 48) {
        roundRectPath(ctx, x, -h * 0.32, 32, h * 0.24, 6);
        ctx.fill();
      }
    });
  },
  pantograph(ctx, w, h, c) {
    roundRectPath(ctx, -w * 0.25, h / 2 - h * 0.25, w * 0.5, h * 0.25, 4);
    ctx.fillStyle = c.steel;
    ctx.fill();
    ctx.strokeStyle = c.steel;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, h * 0.25);
    ctx.lineTo(w * 0.12, -h * 0.32);
    ctx.moveTo(w * 0.2, h * 0.25);
    ctx.lineTo(-w * 0.12, -h * 0.32);
    ctx.moveTo(-w * 0.45, -h * 0.4);
    ctx.lineTo(w * 0.45, -h * 0.4);
    ctx.stroke();
  },
  chimney(ctx, w, h, c) {
    const rim = h * 0.22;
    ctx.beginPath();
    ctx.moveTo(-w * 0.32, h / 2);
    ctx.lineTo(w * 0.32, h / 2);
    ctx.lineTo(w * 0.45, -h / 2 + rim);
    ctx.lineTo(-w * 0.45, -h / 2 + rim);
    ctx.closePath();
    ctx.fillStyle = c.steel;
    ctx.fill();
    roundRectPath(ctx, -w / 2, -h / 2, w, rim, 6);
    ctx.fillStyle = c.accent;
    ctx.fill();
  },
  container(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 10);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
      for (let x = -w / 2 + 24; x < w / 2; x += 36) ctx.fillRect(x, -h / 2, 8, h);
      ctx.fillStyle = c.accent;
      ctx.fillRect(-w / 2, -h / 2, w, 12);
      ctx.fillRect(-w / 2, h / 2 - 12, w, 12);
    });
  },
  beacon(ctx, w, h, c) {
    const base = h * 0.3;
    roundRectPath(ctx, -w / 2, h / 2 - base, w, base, 4);
    ctx.fillStyle = c.steel;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, h / 2 - base, w * 0.45, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = own(c, '#ff6d00');
    ctx.fill();
    if (c.detail) circle(ctx, -w * 0.12, h / 2 - base - w * 0.2, w * 0.08, 'rgba(255, 255, 255, 0.8)');
  },
  tank(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, h / 2);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.accent;
      ctx.fillRect(-w / 2, -h * 0.08, w, h * 0.16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(-w / 2, -h / 2 + 10, w, h * 0.14);
    });
    circle(ctx, -w * 0.22, h * 0.24, h * 0.17, '#ffeb3b');
    circle(ctx, -w * 0.22, h * 0.24, h * 0.08, c.dark);
  },
  ladder(ctx, w, h, c) {
    const rail = h * 0.24;
    ctx.fillStyle = own(c, '#cfd8dc');
    ctx.fillRect(-w / 2, -h / 2, w, rail);
    ctx.fillRect(-w / 2, h / 2 - rail, w, rail);
    for (let x = -w / 2 + 6; x <= w / 2 - 14; x += 28) ctx.fillRect(x, -h / 2, 8, h);
  },
  monster(ctx, w, h, c) {
    const spikes = h * 0.2;
    const n = 6;
    const step = (w - 60) / n;
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + 20 + i * step;
      ctx.moveTo(x0, -h / 2 + spikes + 4);
      ctx.lineTo(x0 + step / 2, -h / 2);
      ctx.lineTo(x0 + step, -h / 2 + spikes + 4);
      ctx.closePath();
    }
    ctx.fill();
    roundRectPath(ctx, -w / 2, -h / 2 + spikes, w, h - spikes, 28);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      for (let i = 0; i < 7; i++) circle(ctx, -w / 2 + 30 + i * 38, h * 0.15 + (i % 2) * 22, 12, 'rgba(0, 0, 0, 0.12)');
    });
    for (const ex of [w * 0.14, w * 0.32]) {
      circle(ctx, ex, -h * 0.08, h * 0.12, '#ffffff');
      circle(ctx, ex + 5, -h * 0.06, h * 0.06, '#212121');
    }
  },
  teeth(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 16);
    ctx.fillStyle = c.detail ? '#b71c1c' : c.main;
    ctx.fill();
    if (!c.detail) return;
    const n = 3;
    const tw = (w - 12) / n;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + 6 + i * tw;
      ctx.moveTo(x0, -h / 2 + 8);
      ctx.lineTo(x0 + tw / 2, -h * 0.04);
      ctx.lineTo(x0 + tw, -h / 2 + 8);
      ctx.closePath();
      ctx.moveTo(x0, h / 2 - 8);
      ctx.lineTo(x0 + tw / 2, h * 0.04);
      ctx.lineTo(x0 + tw, h / 2 - 8);
      ctx.closePath();
    }
    ctx.fill();
  },
  // ---------- Dinosaurio ----------
  dinobody(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, h * 0.45);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = '#c5e1a5';
      ctx.beginPath();
      ctx.ellipse(0, h * 0.42, w * 0.42, h * 0.32, 0, 0, Math.PI * 2);
      ctx.fill();
      for (const [sx, sy, r] of [[-w * 0.3, -h * 0.15, 12], [-w * 0.08, -h * 0.25, 9], [w * 0.15, -h * 0.12, 13], [w * 0.33, -h * 0.28, 8]]) {
        circle(ctx, sx, sy, r, 'rgba(0, 0, 0, 0.15)');
      }
    });
  },
  trexhead(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w * 0.62, h * 0.8, h * 0.3);
    ctx.fillStyle = c.main;
    ctx.fill();
    roundRectPath(ctx, -w * 0.05, -h * 0.34, w * 0.55, h * 0.44, h * 0.16);
    ctx.fill();
    roundRectPath(ctx, -w * 0.14, h * 0.12, w * 0.5, h * 0.28, h * 0.12);
    ctx.fillStyle = c.dark;
    ctx.fill();
    if (!c.detail) return;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let x = -w * 0.02; x < w * 0.42; x += w * 0.09) {
      ctx.moveTo(x, h * 0.1);
      ctx.lineTo(x + w * 0.045, h * 0.22);
      ctx.lineTo(x + w * 0.09, h * 0.1);
    }
    ctx.fill();
    circle(ctx, -w * 0.12, -h * 0.17, h * 0.14, '#ffffff');
    circle(ctx, -w * 0.08, -h * 0.16, h * 0.075, '#212121');
    circle(ctx, -w * 0.1, -h * 0.2, h * 0.03, '#ffffff');
    circle(ctx, w * 0.4, -h * 0.22, 4, c.dark);
  },
  plates(ctx, w, h, c) {
    const n = 5;
    const step = w / n;
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + i * step;
      ctx.moveTo(x0, h / 2);
      ctx.lineTo(x0 + step / 2, -h / 2 + Math.abs(i - 2) * h * 0.18);
      ctx.lineTo(x0 + step, h / 2);
      ctx.closePath();
    }
    ctx.fill();
  },
  arm(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h * 0.32, w * 0.78, h * 0.5, h * 0.22);
    ctx.fillStyle = c.main;
    ctx.fill();
    ctx.fillStyle = own(c, '#fff8e1');
    ctx.beginPath();
    for (const cy of [-h * 0.3, h * 0.05]) {
      ctx.moveTo(w * 0.22, cy);
      ctx.lineTo(w / 2, cy + h * 0.14);
      ctx.lineTo(w * 0.22, cy + h * 0.26);
      ctx.closePath();
    }
    ctx.fill();
  },
  // ---------- Policía ----------
  policebody(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 12);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      const sq = 18;
      for (let x = -w / 2, i = 0; x < w / 2; x += sq, i++) {
        ctx.fillStyle = i % 2 ? '#ffffff' : '#212121';
        ctx.fillRect(x, h * 0.12, sq, sq);
        ctx.fillStyle = i % 2 ? '#212121' : '#ffffff';
        ctx.fillRect(x, h * 0.12 + sq, sq, sq);
      }
    });
    starPath(ctx, -w * 0.1, -h * 0.15, h * 0.24);
    ctx.fillStyle = '#ffca28';
    ctx.fill();
  },
  siren(ctx, w, h, c, rot) {
    roundRectPath(ctx, -w / 2, h * 0.1, w, h * 0.4, 6);
    ctx.fillStyle = c.steel;
    ctx.fill();
    const on = Math.floor(rot * 1.5) % 2 === 0; // las luces se turnan mientras el tren anda
    roundRectPath(ctx, -w * 0.47, -h / 2, w * 0.44, h * 0.7, 10);
    ctx.fillStyle = own(c, on ? '#ff1744' : '#b71c1c');
    ctx.fill();
    roundRectPath(ctx, w * 0.03, -h / 2, w * 0.44, h * 0.7, 10);
    ctx.fillStyle = own(c, on ? '#0d47a1' : '#2979ff');
    ctx.fill();
    if (c.detail) circle(ctx, on ? -w * 0.25 : w * 0.25, -h * 0.15, h * 0.6, on ? 'rgba(255, 23, 68, 0.3)' : 'rgba(41, 121, 255, 0.3)');
  },
  searchlight(ctx, w, h, c) {
    roundRectPath(ctx, -w * 0.3, h * 0.05, w * 0.6, h * 0.45, 6);
    ctx.fillStyle = c.steel;
    ctx.fill();
    roundRectPath(ctx, -w / 2, -h / 2, w * 0.82, h * 0.62, 12);
    ctx.fillStyle = c.dark;
    ctx.fill();
    circle(ctx, w * 0.3, -h * 0.19, h * 0.27, own(c, '#fff59d'));
  },
  bumper(ctx, w, h, c) {
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.closePath();
    ctx.fillStyle = c.steel;
    ctx.fill();
    if (!c.detail) return;
    ctx.strokeStyle = '#ffca28';
    ctx.lineWidth = 6;
    ctx.beginPath();
    for (const k of [0.25, 0.5, 0.75]) {
      ctx.moveTo(-w / 2 + 4, -h / 2 + h * k);
      ctx.lineTo(-w / 2 + w * k, h / 2 - 3);
    }
    ctx.stroke();
  },
  // ---------- Cohete ----------
  rocket(ctx, w, h, c) {
    const nose = h * 0.95;
    roundRectPath(ctx, -w / 2, -h / 2, w - nose + 20, h, h * 0.3);
    ctx.fillStyle = c.main;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w / 2 - nose, -h / 2);
    ctx.quadraticCurveTo(w / 2 - nose * 0.2, -h / 2, w / 2, 0);
    ctx.quadraticCurveTo(w / 2 - nose * 0.2, h / 2, w / 2 - nose, h / 2);
    ctx.closePath();
    ctx.fillStyle = c.accent;
    ctx.fill();
    if (!c.detail) return;
    for (const px of [-w * 0.3, -w * 0.1, w * 0.1]) {
      circle(ctx, px, -h * 0.08, h * 0.17, '#eceff1');
      circle(ctx, px, -h * 0.08, h * 0.11, c.window);
    }
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(-w / 2 + 14, -h / 2 + 10, w - nose - 10, h * 0.12);
  },
  fins(ctx, w, h, c) {
    ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2);
    ctx.lineTo(-w * 0.2, -h / 2);
    ctx.lineTo(w * 0.15, -h / 2);
    ctx.lineTo(w / 2, h / 2);
    ctx.closePath();
    ctx.fillStyle = c.accent;
    ctx.fill();
  },
  booster(ctx, w, h, c) {
    if (c.detail) {
      ctx.fillStyle = '#ffca28';
      ctx.beginPath();
      ctx.moveTo(-w * 0.3, -h * 0.3);
      ctx.lineTo(-w / 2, 0);
      ctx.lineTo(-w * 0.3, h * 0.3);
      ctx.fill();
    }
    roundRectPath(ctx, -w * 0.32, -h / 2, w * 0.66, h, h / 2);
    ctx.fillStyle = own(c, '#eceff1');
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(w * 0.28, -h / 2 + 3);
    ctx.lineTo(w / 2, 0);
    ctx.lineTo(w * 0.28, h / 2 - 3);
    ctx.closePath();
    ctx.fillStyle = c.accent;
    ctx.fill();
  },
  antenna(ctx, w, h, c) {
    ctx.fillStyle = c.steel;
    ctx.fillRect(-4, -h / 2 + w * 0.5, 8, h - w * 0.5);
    roundRectPath(ctx, -w / 2, h / 2 - 10, w, 10, 4);
    ctx.fill();
    circle(ctx, 0, -h / 2 + w * 0.36, w * 0.36, c.accent);
  },
  dish(ctx, w, h, c) {
    ctx.fillStyle = c.steel;
    ctx.fillRect(-5, -h * 0.05, 10, h * 0.55);
    roundRectPath(ctx, -w * 0.3, h / 2 - 8, w * 0.6, 8, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -h * 0.08, w / 2, h * 0.4, -0.35, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = own(c, '#eceff1');
    ctx.fill();
    circle(ctx, 4, -h * 0.02, 6, c.accent);
  },
  // ---------- Circo ----------
  circus(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 12);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.accent;
      for (let x = -w / 2 + 10; x < w / 2; x += 44) ctx.fillRect(x, -h / 2, 22, h);
    });
    circle(ctx, 0, 0, h * 0.32, '#ffffff');
    starPath(ctx, 0, 0, h * 0.24);
    ctx.fillStyle = c.main;
    ctx.fill();
  },
  flags(ctx, w, h, c) {
    ctx.fillStyle = c.steel;
    ctx.fillRect(-w / 2, -h / 2, 6, h);
    ctx.fillRect(w / 2 - 6, -h / 2, 6, h);
    ctx.strokeStyle = own(c, '#5d4037');
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 3, -h / 2 + 4);
    ctx.quadraticCurveTo(0, -h * 0.05, w / 2 - 3, -h / 2 + 4);
    ctx.stroke();
    const n = 6;
    for (let i = 0; i < n; i++) {
      const fx0 = -w / 2 + 14 + i * ((w - 28) / n);
      const k = (i + 0.5) / n;
      const fy = -h / 2 + 4 + Math.sin(k * Math.PI) * h * 0.22;
      ctx.fillStyle = own(c, PARTY[i % PARTY.length]);
      ctx.beginPath();
      ctx.moveTo(fx0, fy);
      ctx.lineTo(fx0 + (w - 28) / n - 4, fy);
      ctx.lineTo(fx0 + ((w - 28) / n - 4) / 2, h / 2);
      ctx.closePath();
      ctx.fill();
    }
  },
  trumpet(ctx, w, h, c) {
    const gold = own(c, '#ffca28');
    circle(ctx, -w / 2 + 6, 0, 7, gold);
    roundRectPath(ctx, -w / 2 + 4, -h * 0.12, w * 0.62, h * 0.24, 6);
    ctx.fillStyle = gold;
    ctx.fill();
    for (const vx of [-w * 0.2, -w * 0.07, w * 0.06]) {
      ctx.fillStyle = own(c, '#f9a825');
      ctx.fillRect(vx - 4, -h / 2 + 4, 8, h * 0.38);
    }
    ctx.fillStyle = gold;
    ctx.beginPath();
    ctx.moveTo(w * 0.1, -h * 0.14);
    ctx.lineTo(w / 2, -h / 2);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(w * 0.1, h * 0.14);
    ctx.closePath();
    ctx.fill();
  },
  balloons(ctx, w, h, c) {
    const r = w * 0.25;
    const list = [[-w * 0.24, -h * 0.12], [w * 0.24, -h * 0.16], [0, -h * 0.3]];
    ctx.strokeStyle = own(c, '#ffffff');
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (const [bx, by] of list) {
      ctx.moveTo(0, h / 2);
      ctx.lineTo(bx, by + r * 1.1);
    }
    ctx.stroke();
    list.forEach(([bx, by], i) => {
      ctx.fillStyle = own(c, ['#e53935', '#1e88e5', '#fdd835'][i]);
      ctx.beginPath();
      ctx.ellipse(bx, by, r, r * 1.18, 0, 0, Math.PI * 2);
      ctx.fill();
      if (c.detail) circle(ctx, bx - r * 0.35, by - r * 0.4, r * 0.18, 'rgba(255, 255, 255, 0.5)');
    });
  },
  bigstar(ctx, w, h, c) {
    starPath(ctx, 0, 0, w / 2);
    ctx.fillStyle = c.accent;
    ctx.fill();
    if (!c.detail) return;
    circle(ctx, -w * 0.08, -h * 0.04, 4, '#5d4037');
    circle(ctx, w * 0.08, -h * 0.04, 4, '#5d4037');
    ctx.strokeStyle = '#5d4037';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, h * 0.04, w * 0.1, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  },
  // ---------- Camión de bomberos ----------
  firetruck(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 10);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.accent;
      ctx.fillRect(-w / 2, h * 0.2, w, 14);
    });
    // Persianas de los armarios del material.
    const pw = (w - 40) / 3;
    const ph = h * 0.5;
    for (let i = 0; i < 3; i++) {
      const x0 = -w / 2 + 10 + i * (pw + 10);
      roundRectPath(ctx, x0, -h / 2 + 12, pw, ph, 6);
      ctx.fillStyle = c.dark;
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
      for (let y = -h / 2 + 20; y < -h / 2 + 8 + ph; y += 10) ctx.fillRect(x0 + 5, y, pw - 10, 3);
    }
  },
  aerial(ctx, w, h, c) {
    // Escalera extensible inclinada, con su cesta en la punta.
    const x0 = -w / 2 + 26;
    const y0 = h / 2 - 16;
    const x1 = w / 2 - 54;
    const y1 = -h / 2 + 26;
    roundRectPath(ctx, x0 - 26, h / 2 - 18, 64, 18, 6);
    ctx.fillStyle = c.steel;
    ctx.fill();
    ctx.save();
    ctx.translate(x0, y0);
    ctx.rotate(Math.atan2(y1 - y0, x1 - x0));
    const len = Math.hypot(x1 - x0, y1 - y0);
    const lh = 30;
    ctx.fillStyle = own(c, '#cfd8dc');
    ctx.fillRect(0, -lh / 2, len, 8);
    ctx.fillRect(0, lh / 2 - 8, len, 8);
    for (let x = 8; x < len - 4; x += 24) ctx.fillRect(x, -lh / 2, 6, lh);
    ctx.restore();
    roundRectPath(ctx, x1 - 4, y1 - 22, 58, 42, 6);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (c.detail) {
      ctx.fillStyle = c.accent;
      ctx.fillRect(x1 - 4, y1 - 22, 58, 8);
    }
  },
  hosereel(ctx, w, h, c) {
    const r = w / 2;
    circle(ctx, 0, 0, r, c.steel);
    circle(ctx, 0, 0, r * 0.82, own(c, '#f5f5f5'));
    if (c.detail) {
      ctx.strokeStyle = '#bdbdbd';
      ctx.lineWidth = 3;
      for (const k of [0.68, 0.54]) {
        ctx.beginPath();
        ctx.arc(0, 0, r * k, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    circle(ctx, 0, 0, r * 0.32, c.steel);
    circle(ctx, 0, 0, r * 0.13, c.detail ? '#ffd600' : c.main);
  },
  // ---------- Camión de la basura ----------
  garbage(ctx, w, h, c) {
    const rr = h * 0.45; // la parte de atrás es redondeada
    ctx.beginPath();
    ctx.moveTo(-w / 2 + rr, -h / 2);
    ctx.lineTo(w / 2 - 12, -h / 2);
    ctx.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + 12);
    ctx.lineTo(w / 2, h / 2);
    ctx.lineTo(-w / 2 + 10, h / 2);
    ctx.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - 10);
    ctx.lineTo(-w / 2, -h / 2 + rr);
    ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + rr, -h / 2);
    ctx.closePath();
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
      for (let x = -w / 2 + 70; x < w / 2; x += 46) ctx.fillRect(x, -h / 2, 8, h);
      ctx.fillStyle = c.accent;
      ctx.fillRect(-w / 2, h / 2 - 40, w, 16);
    });
    // Boca de atrás, donde se vacían los cubos.
    roundRectPath(ctx, -w / 2 + 10, -h * 0.12, 28, h * 0.42, 8);
    ctx.fillStyle = c.dark;
    ctx.fill();
    // Símbolo de reciclar.
    const rx = w * 0.12;
    const ry = -h * 0.12;
    const r = h * 0.2;
    circle(ctx, rx, ry, r + 8, '#ffffff');
    ctx.strokeStyle = c.dark;
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(rx, ry - r * 0.75);
    ctx.lineTo(rx + r * 0.7, ry + r * 0.5);
    ctx.lineTo(rx - r * 0.7, ry + r * 0.5);
    ctx.closePath();
    ctx.stroke();
  },
  bin(ctx, w, h, c) {
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -h * 0.3);
    ctx.lineTo(w * 0.42, -h * 0.3);
    ctx.lineTo(w * 0.34, h * 0.4);
    ctx.lineTo(-w * 0.34, h * 0.4);
    ctx.closePath();
    ctx.fillStyle = c.dark;
    ctx.fill();
    if (c.detail) {
      // Un plátano que asoma.
      ctx.strokeStyle = '#fdd835';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(w * 0.05, -h * 0.28, w * 0.28, Math.PI * 1.15, Math.PI * 1.75);
      ctx.stroke();
    }
    roundRectPath(ctx, -w / 2, -h / 2 + 10, w, h * 0.16, 6);
    ctx.fillStyle = c.main;
    ctx.fill();
    circle(ctx, -w * 0.26, h * 0.4, h * 0.1, c.detail ? '#212121' : c.main);
    circle(ctx, w * 0.26, h * 0.4, h * 0.1, c.detail ? '#212121' : c.main);
  },
  broom(ctx, w, h, c) {
    // Escoba apoyada en diagonal.
    const len = Math.hypot(w, h) - 18;
    ctx.save();
    ctx.translate(w / 2 - 9, -h / 2 + 9);
    ctx.rotate(Math.atan2(h - 18, -(w - 18)));
    ctx.fillStyle = own(c, '#8d6e63');
    roundRectPath(ctx, 0, -6, len * 0.66, 12, 6);
    ctx.fill();
    ctx.fillStyle = own(c, '#ffca28');
    ctx.beginPath();
    ctx.moveTo(len * 0.6, -14);
    ctx.lineTo(len, -30);
    ctx.lineTo(len, 30);
    ctx.lineTo(len * 0.6, 14);
    ctx.closePath();
    ctx.fill();
    if (c.detail) {
      ctx.strokeStyle = '#f9a825';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (const k of [-0.6, -0.2, 0.2, 0.6]) {
        ctx.moveTo(len * 0.66, k * 16);
        ctx.lineTo(len - 2, k * 30);
      }
      ctx.stroke();
    }
    ctx.restore();
  },
  // ---------- Excavadora ----------
  excavbody(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 14);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      // Franja de peligro amarilla y negra.
      const by = h / 2 - 28;
      ctx.fillStyle = '#212121';
      ctx.fillRect(-w / 2, by, w, 28);
      ctx.fillStyle = '#ffd600';
      for (let x = -w / 2 - 30; x < w / 2 + 10; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, h / 2);
        ctx.lineTo(x + 20, h / 2);
        ctx.lineTo(x + 48, by);
        ctx.lineTo(x + 28, by);
        ctx.closePath();
        ctx.fill();
      }
    });
    // Rejilla del motor.
    roundRectPath(ctx, -w * 0.42, -h * 0.34, w * 0.34, h * 0.36, 6);
    ctx.fillStyle = c.dark;
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    for (let x = -w * 0.42 + 10; x < -w * 0.08 - 6; x += 14) ctx.fillRect(x, -h * 0.3, 6, h * 0.28);
  },
  exhaust(ctx, w, h, c) {
    roundRectPath(ctx, -w * 0.3, -h / 2 + 8, w * 0.6, h - 8, 6);
    ctx.fillStyle = own(c, '#424242');
    ctx.fill();
    roundRectPath(ctx, -w / 2, -h / 2, w, 14, 5);
    ctx.fillStyle = own(c, '#212121');
    ctx.fill();
  },
  boom(ctx, w, h, c) {
    // Brazo de la excavadora: sube desde la cabina y baja hasta la pala.
    const base = [-w / 2 + 22, h / 2 - 22];
    const elbow = [w * 0.1, -h / 2 + 22];
    const tip = [w / 2 - 20, h / 2 - 26];
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (c.detail) {
      // Pistones.
      ctx.strokeStyle = c.steel;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(base[0] + 26, base[1] - 4);
      ctx.lineTo(elbow[0] - 6, elbow[1] + 44);
      ctx.moveTo(elbow[0] + 30, elbow[1] + 8);
      ctx.lineTo(tip[0] - 14, tip[1] - 46);
      ctx.stroke();
    }
    ctx.strokeStyle = c.main;
    ctx.lineWidth = 32;
    ctx.beginPath();
    ctx.moveTo(...base);
    ctx.lineTo(...elbow);
    ctx.lineTo(...tip);
    ctx.stroke();
    if (!c.detail) return;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(base[0] + 4, base[1] - 10);
    ctx.lineTo(elbow[0], elbow[1] - 8);
    ctx.stroke();
    for (const [px, py] of [base, elbow, tip]) {
      circle(ctx, px, py, 10, c.steel);
      circle(ctx, px, py, 4, '#eceff1');
    }
  },
  bucket(ctx, w, h, c) {
    if (c.detail) {
      // Tierra en la pala.
      for (const [dx, r] of [[-w * 0.05, 14], [w * 0.15, 16], [w * 0.32, 11]]) circle(ctx, dx, -h / 2 + 10, r, '#8d6e63');
    }
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, -h / 2 + 6);
    ctx.lineTo(w * 0.36, -h / 2 + 6);
    ctx.quadraticCurveTo(w / 2 + 4, h * 0.15, w * 0.12, h / 2 - 10);
    ctx.lineTo(-w / 2 + 14, h / 2 - 10);
    ctx.closePath();
    ctx.fillStyle = own(c, '#607d8b');
    ctx.fill();
    ctx.fillStyle = c.detail ? '#eceff1' : c.main;
    ctx.beginPath();
    for (const ty of [h / 2 - 10]) {
      for (let i = 0; i < 3; i++) {
        const tx = -w / 2 + 16 + i * 18;
        ctx.moveTo(tx, ty);
        ctx.lineTo(tx - 8, ty + 10);
        ctx.lineTo(tx + 8, ty);
      }
    }
    ctx.fill();
    circle(ctx, 0, -h / 2 + 10, 8, c.steel);
  },
  // ---------- Súper Gancho: morado y amarillo, con cabrestante y visor ----------
  hookbody(ctx, w, h, c) {
    // Cuerpo con el morro en cuña, a franjas en ángulo.
    const path = () => {
      ctx.beginPath();
      ctx.moveTo(-w / 2 + 16, -h / 2);
      ctx.lineTo(w / 2 - 34, -h / 2);
      ctx.quadraticCurveTo(w / 2, -h / 2, w / 2, -h * 0.1);
      ctx.lineTo(w / 2, h / 2);
      ctx.lineTo(-w / 2, h / 2);
      ctx.lineTo(-w / 2, -h / 2 + 16);
      ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + 16, -h / 2);
      ctx.closePath();
    };
    path();
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.dark;
      ctx.fillRect(-w / 2, h * 0.24, w, h * 0.3);
      ctx.fillStyle = c.accent;
      for (const fx0 of [-0.44, -0.33, 0.27, 0.38]) {
        ctx.beginPath();
        ctx.moveTo(fx0 * w, -h / 2);
        ctx.lineTo(fx0 * w + 16, -h / 2);
        ctx.lineTo(fx0 * w + 44, h * 0.24);
        ctx.lineTo(fx0 * w + 28, h * 0.24);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fillRect(-w / 2, -h / 2 + 10, w, h * 0.1);
    });
    // Escudo redondo con un gancho.
    circle(ctx, 0, -h * 0.06, h * 0.34, c.dark);
    circle(ctx, 0, -h * 0.06, h * 0.29, c.accent);
    hookPath(ctx, 0, -h * 0.06, h * 0.23);
    ctx.lineWidth = h * 0.075;
    ctx.strokeStyle = c.dark;
    ctx.stroke();
  },
  visorcabin(ctx, w, h, c) {
    // Un casco: cúpula redonda, cresta y un visor ancho que brilla.
    const dome = () => {
      ctx.beginPath();
      ctx.moveTo(-w / 2, h / 2);
      ctx.lineTo(-w / 2, -h * 0.12);
      ctx.bezierCurveTo(-w / 2, -h * 0.56, w / 2, -h * 0.56, w / 2, -h * 0.12);
      ctx.lineTo(w / 2, h / 2);
      ctx.closePath();
    };
    dome();
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.accent;
      ctx.fillRect(-w * 0.07, -h / 2, w * 0.14, h * 0.32);
      ctx.fillStyle = c.dark;
      ctx.fillRect(-w / 2, h * 0.3, w, h * 0.22);
    });
    roundRectPath(ctx, -w * 0.4, -h * 0.2, w * 0.84, h * 0.3, h * 0.13);
    ctx.fillStyle = c.dark;
    ctx.fill();
    roundRectPath(ctx, -w * 0.35, -h * 0.155, w * 0.74, h * 0.21, h * 0.1);
    ctx.fillStyle = '#4dd0e1';
    ctx.fill();
    clipped(ctx, () => {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.beginPath();
      ctx.moveTo(-w * 0.2, -h * 0.2);
      ctx.lineTo(-w * 0.08, -h * 0.2);
      ctx.lineTo(-w * 0.18, h * 0.1);
      ctx.lineTo(-w * 0.3, h * 0.1);
      ctx.fill();
    });
    ctx.fillStyle = c.accent;
    for (const gx of [-0.24, 0, 0.24]) ctx.fillRect(gx * w - 9, h * 0.36, 18, 8);
  },
  winch(ctx, w, h, c) {
    // Cabrestante: tambor de cuerda, brazo y el gancho colgando.
    const bx = -w * 0.24;
    ctx.fillStyle = own(c, c.dark);
    ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2);
    ctx.lineTo(-w * 0.36, -h * 0.05);
    ctx.lineTo(-w * 0.12, -h * 0.05);
    ctx.lineTo(0, h / 2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = own(c, c.accent);
    ctx.lineWidth = h * 0.17;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(bx, 0);
    ctx.lineTo(w * 0.16, -h * 0.4);
    ctx.lineTo(w * 0.36, -h * 0.4);
    ctx.stroke();
    circle(ctx, bx, 0, h * 0.34, c.detail ? c.dark : c.main);
    if (c.detail) {
      circle(ctx, bx, 0, h * 0.26, '#d7ccc8');
      circle(ctx, bx, 0, h * 0.13, '#a1887f');
      ctx.strokeStyle = '#d7ccc8';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(w * 0.36, -h * 0.36);
      ctx.lineTo(w * 0.36, -h * 0.08);
      ctx.stroke();
    }
    hookPath(ctx, w * 0.36, h * 0.18, h * 0.3);
    ctx.lineWidth = h * 0.12;
    ctx.strokeStyle = c.detail ? '#cfd8dc' : c.main;
    ctx.stroke();
  },
  // ---------- Súper Toro: marrón y crema, con cuernos, aro y guantes ----------
  bullbody(ctx, w, h, c) {
    const top = -h / 2 + 22;
    ctx.beginPath();
    ctx.moveTo(-w / 2, h / 2);
    ctx.lineTo(-w / 2, top + 26);
    ctx.quadraticCurveTo(-w * 0.44, top - 4, -w * 0.18, top + 6);
    ctx.quadraticCurveTo(w * 0.1, top + 10, w * 0.24, -h / 2 + 6);
    ctx.quadraticCurveTo(w * 0.46, -h / 2 - 2, w / 2, top + 34);
    ctx.lineTo(w / 2, h / 2);
    ctx.closePath();
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      // Tripa clara y cinturón de campeón.
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.ellipse(-w * 0.02, h * 0.62, w * 0.5, h * 0.42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c62828';
      ctx.fillRect(-w / 2, h * 0.08, w, h * 0.17);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.beginPath();
      ctx.ellipse(w * 0.26, -h * 0.28, w * 0.13, h * 0.08, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c.dark;
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(w * 0.12, -h * 0.02, h * 0.3, Math.PI * 1.25, Math.PI * 1.7);
      ctx.moveTo(-w * 0.3, -h * 0.12);
      ctx.quadraticCurveTo(-w * 0.24, -h * 0.02, -w * 0.16, -h * 0.08);
      ctx.stroke();
    });
    circle(ctx, -w * 0.02, h * 0.165, h * 0.2, '#ff8f00');
    circle(ctx, -w * 0.02, h * 0.165, h * 0.16, '#ffd54f');
    starPath(ctx, -w * 0.02, h * 0.165, h * 0.11);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  },
  bullcabin(ctx, w, h, c) {
    // La cabina es su cabeza: ojos simpáticos y hocico con aro.
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 34);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    for (const s of [-1, 1]) {
      circle(ctx, s * w * 0.2, -h * 0.16, w * 0.14, '#ffffff');
      circle(ctx, s * w * 0.2 + w * 0.03, -h * 0.13, w * 0.07, '#3e2723');
      circle(ctx, s * w * 0.2 + w * 0.05, -h * 0.16, w * 0.024, '#ffffff');
      // Cejas decididas
      ctx.strokeStyle = c.dark;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s * w * 0.34, -h * 0.34);
      ctx.lineTo(s * w * 0.09, -h * 0.29);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.ellipse(0, h * 0.23, w * 0.42, h * 0.23, 0, 0, Math.PI * 2);
    ctx.fillStyle = c.accent;
    ctx.fill();
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(s * w * 0.15, h * 0.17, w * 0.05, h * 0.045, 0, 0, Math.PI * 2);
      ctx.fillStyle = c.dark;
      ctx.fill();
    }
    ctx.strokeStyle = '#ffb300';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(0, h * 0.27, w * 0.12, 0.05 * Math.PI, 0.95 * Math.PI);
    ctx.stroke();
  },
  horns(ctx, w, h, c) {
    ctx.fillStyle = own(c, '#fff8e1');
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * w * 0.12, h * 0.5);
      ctx.quadraticCurveTo(s * w * 0.44, h * 0.46, s * w * 0.5, -h * 0.5);
      ctx.quadraticCurveTo(s * w * 0.32, h * 0.02, s * w * 0.1, h * 0.04);
      ctx.closePath();
      ctx.fill();
    }
    if (!c.detail) {
      ctx.fillRect(-w * 0.14, h * 0.05, w * 0.28, h * 0.45);
      return;
    }
    ctx.fillStyle = c.dark;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * w * 0.5, -h * 0.5);
      ctx.quadraticCurveTo(s * w * 0.47, -h * 0.12, s * w * 0.42, h * 0.02);
      ctx.quadraticCurveTo(s * w * 0.43, -h * 0.12, s * w * 0.5, -h * 0.5);
      ctx.fill();
    }
    // Flequillo
    ctx.beginPath();
    ctx.moveTo(-w * 0.16, h * 0.5);
    ctx.quadraticCurveTo(-w * 0.16, -h * 0.2, 0, -h * 0.12);
    ctx.quadraticCurveTo(w * 0.16, -h * 0.2, w * 0.16, h * 0.5);
    ctx.closePath();
    ctx.fill();
  },
  glove(ctx, w, h, c) {
    // Brazo levantado con guante de boxeo.
    roundRectPath(ctx, -w * 0.2, -h * 0.02, w * 0.4, h * 0.52, 12);
    ctx.fillStyle = c.main;
    ctx.fill();
    ctx.fillStyle = c.detail ? c.paint || '#e53935' : c.main;
    ctx.beginPath();
    ctx.ellipse(w * 0.02, -h * 0.24, w * 0.46, h * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(-w * 0.33, -h * 0.12, w * 0.17, h * 0.13, 0.5, 0, Math.PI * 2);
    ctx.fill();
    if (!c.detail) return;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(-w * 0.3, -h * 0.14, w * 0.18, -0.9, 0.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w * 0.16, -h * 0.36, w * 0.14, h * 0.05, 0.4, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.fill();
    roundRectPath(ctx, -w * 0.28, -h * 0.03, w * 0.56, h * 0.13, 7);
    ctx.fillStyle = c.accent;
    ctx.fill();
  },
  // ---------- Súper Cometa: azul noche y turquesa, con una estrella y su cola ----------
  cometbody(ctx, w, h, c) {
    SHAPES.nose(ctx, w, h, { ...c, detail: false });
    if (!c.detail) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2 + 10);
    ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + 10, -h / 2);
    ctx.lineTo(w / 2 - h, -h / 2);
    ctx.bezierCurveTo(w / 2 - h * 0.2, -h / 2, w / 2, h * 0.05, w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.closePath();
    ctx.clip();
    // Cielo con estrellitas
    for (const [sx, sy, r] of [[-0.42, -0.32, 4], [-0.3, -0.12, 3], [-0.36, 0.2, 4], [-0.12, -0.36, 3], [0.08, 0.3, 4], [0.24, 0.24, 3], [-0.2, 0.32, 3]]) circle(ctx, sx * w, sy * h, r, 'rgba(255, 255, 255, 0.85)');
    ctx.fillStyle = c.window;
    roundRectPath(ctx, w / 2 - h * 0.95, -h * 0.36, h * 0.6, h * 0.28, 10);
    ctx.fill();
    ctx.restore();
    cometPath(ctx, 0, 0, h * 0.36);
    ctx.fillStyle = c.accent;
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.moveTo(-h * 0.98, h * 0.05);
    ctx.quadraticCurveTo(-h * 0.4, -h * 0.02, 0, -h * 0.05);
    ctx.quadraticCurveTo(-h * 0.4, h * 0.08, -h * 0.98, h * 0.05);
    ctx.fill();
    starPath(ctx, h * 0.08, 0, h * 0.34);
    ctx.fillStyle = '#fff59d';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = c.dark;
    ctx.stroke();
  },
  comettail(ctx, w, h, c) {
    // Estrella en el techo, con la cola hacia atrás.
    ctx.save();
    ctx.translate(w * 0.2, h * 0.02);
    cometPath(ctx, 0, 0, h * 0.42, w * 0.7);
    ctx.fillStyle = own(c, c.accent);
    ctx.fill();
    starPath(ctx, 0, 0, h * 0.52);
    ctx.fillStyle = c.detail ? '#fff59d' : c.main;
    ctx.fill();
    ctx.restore();
    if (!c.detail) return;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(-w * 0.34, h * 0.0, w * 0.3, 5);
  },
  // ---------- Tren cafetero (regalo por apoyar el juego) ----------
  coffeebody(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, h * 0.4);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.accent;
      ctx.beginPath();
      ctx.moveTo(-w / 2, -h / 2);
      ctx.lineTo(w / 2, -h / 2);
      ctx.lineTo(w / 2, -h * 0.12);
      for (let i = 0; i < 6; i++) {
        const x0 = w / 2 - (i * w) / 6;
        ctx.quadraticCurveTo(x0 - w / 12, h * (i % 2 ? 0.02 : 0.16), x0 - w / 6, -h * 0.12);
      }
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
      ctx.fillRect(-w / 2, -h / 2 + 10, w, 10);
    });
    // Grano de café
    for (const [bx, by, a] of [[-w * 0.24, h * 0.18, 0.5], [0, h * 0.2, -0.4]]) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, 0, h * 0.2, h * 0.14, 0, 0, Math.PI * 2);
      ctx.fillStyle = c.dark;
      ctx.fill();
      ctx.strokeStyle = c.accent;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-h * 0.18, 0);
      ctx.quadraticCurveTo(-h * 0.05, -h * 0.07, 0, 0);
      ctx.quadraticCurveTo(h * 0.05, h * 0.07, h * 0.18, 0);
      ctx.stroke();
      ctx.restore();
    }
    circle(ctx, w / 2 - h * 0.3, 0, h * 0.26, c.dark);
    circle(ctx, w / 2 - h * 0.3, 0, h * 0.13, '#fff59d');
  },
  cupchimney(ctx, w, h, c) {
    // Taza de café con corazón y vapor.
    if (c.detail) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (const sx of [-0.18, 0.12]) {
        ctx.moveTo(sx * w, -h * 0.2);
        ctx.quadraticCurveTo(sx * w - 12, -h * 0.32, sx * w, -h * 0.4);
        ctx.quadraticCurveTo(sx * w + 10, -h * 0.46, sx * w + 2, -h * 0.5 + 4);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = own(c, '#ffffff');
    ctx.lineWidth = w * 0.12;
    ctx.beginPath();
    ctx.arc(w * 0.32, h * 0.12, w * 0.15, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-w * 0.42, -h * 0.12);
    ctx.lineTo(w * 0.34, -h * 0.12);
    ctx.quadraticCurveTo(w * 0.32, h / 2, w * 0.1, h / 2);
    ctx.lineTo(-w * 0.18, h / 2);
    ctx.quadraticCurveTo(-w * 0.4, h / 2, -w * 0.42, -h * 0.12);
    ctx.closePath();
    ctx.fillStyle = own(c, '#ffffff');
    ctx.fill();
    if (!c.detail) return;
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(-w * 0.38, -h * 0.12, w * 0.7, h * 0.07);
    ctx.save();
    ctx.translate(-w * 0.04, h * 0.2);
    ctx.scale(w * 0.0028, w * 0.0028);
    ctx.beginPath();
    ctx.moveTo(0, 34);
    ctx.bezierCurveTo(-54, -4, -30, -44, 0, -16);
    ctx.bezierCurveTo(30, -44, 54, -4, 0, 34);
    ctx.fillStyle = '#e53935';
    ctx.fill();
    ctx.restore();
  },
  wheel(ctx, w, h, c, rot) {
    const r = w / 2;
    circle(ctx, 0, 0, r, c.tire);
    if (!c.detail) return;
    ctx.save();
    ctx.rotate(rot);
    ctx.fillStyle = c.tread;
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      roundRectPath(ctx, -r * 0.12, -r + 2, r * 0.24, r * 0.2, 4);
      ctx.fill();
    }
    circle(ctx, 0, 0, r * 0.58, c.rim);
    circle(ctx, 0, 0, r * 0.26, c.accent);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      circle(ctx, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.07, c.steel);
    }
    ctx.restore();
  },
  // Vagón completo en una sola pieza: carga, caja, chasis, enganche y 2 ruedas gigantes.
  wagon(ctx, w, h, c, rot, piece) {
    const r = piece.r;
    const barC = h / 2 - 2 * r - 6; // el chasis queda a la altura del de la locomotora
    const bodyTop = -h / 2 + 26;
    const bodyBottom = barC - 17;
    const cargo = piece.cargo;

    // Enganche hacia la locomotora (sobresale un poco por la derecha).
    ctx.fillStyle = c.steel;
    ctx.fillRect(w / 2 - 6, barC - 6, 20, 12);

    if (cargo === 'windows') {
      // Coche de pasajeros.
      roundRectPath(ctx, -w / 2 + 6, -h / 2, w - 12, bodyBottom + h / 2, 26);
      ctx.fillStyle = c.main;
      ctx.fill();
      if (c.detail) {
        clipped(ctx, () => {
          ctx.fillStyle = c.accent;
          ctx.fillRect(-w / 2, bodyBottom - 34, w, 14);
        });
        ctx.fillStyle = c.window;
        for (let x = -w / 2 + 30; x < w / 2 - 50; x += 64) {
          roundRectPath(ctx, x, -h / 2 + 34, 44, 50, 8);
          ctx.fill();
        }
      }
    } else if (cargo === 'stars') {
      // Vagón espacial cerrado, con estrellas y un planeta.
      roundRectPath(ctx, -w / 2 + 6, -h / 2 + 10, w - 12, bodyBottom + h / 2 - 10, 22);
      ctx.fillStyle = c.dark;
      ctx.fill();
      if (c.detail) {
        circle(ctx, w * 0.2, -h / 2 + 70, 30, '#ffb74d');
        ctx.strokeStyle = '#fff3e0';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.ellipse(w * 0.2, -h / 2 + 70, 46, 12, -0.3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#fff59d';
        for (const [sx, sy, r] of [[-w * 0.3, -h / 2 + 50, 14], [-w * 0.12, -h / 2 + 95, 10], [-w * 0.32, -h / 2 + 115, 8]]) {
          starPath(ctx, sx, sy, r);
          ctx.fill();
        }
        ctx.fillStyle = c.accent;
        ctx.fillRect(-w / 2 + 6, bodyBottom - 26, w - 12, 10);
      }
    } else if (cargo === 'cage') {
      // Jaula de circo con un león dentro.
      roundRectPath(ctx, -w / 2 + 6, -h / 2 + 4, w - 12, bodyBottom + h / 2 - 4, 14);
      ctx.fillStyle = c.main;
      ctx.fill();
      const iy = -h / 2 + 24;
      const ih = bodyBottom - iy - 18;
      roundRectPath(ctx, -w / 2 + 22, iy, w - 44, ih, 8);
      ctx.fillStyle = c.detail ? '#4e342e' : c.main;
      ctx.fill();
      if (c.detail) {
        const lx = 0;
        const ly = iy + ih * 0.55;
        for (let i = 0; i < 10; i++) {
          const a = (i * Math.PI * 2) / 10;
          circle(ctx, lx + Math.cos(a) * 34, ly + Math.sin(a) * 30, 18, '#ef6c00');
        }
        circle(ctx, lx, ly, 32, '#ffca28');
        circle(ctx, lx - 11, ly - 6, 5, '#3e2723');
        circle(ctx, lx + 11, ly - 6, 5, '#3e2723');
        circle(ctx, lx, ly + 8, 7, '#5d4037');
        ctx.fillStyle = c.accent;
        for (let x = -w / 2 + 34; x < w / 2 - 24; x += 30) ctx.fillRect(x, iy, 7, ih);
      }
    } else if (cargo === 'firegear') {
      // Vagón de material de bomberos, con persianas.
      roundRectPath(ctx, -w / 2 + 6, -h / 2 + 10, w - 12, bodyBottom + h / 2 - 10, 14);
      ctx.fillStyle = c.main;
      ctx.fill();
      if (c.detail) {
        const top = -h / 2 + 26;
        const ph = bodyBottom - top - 40;
        for (const x0 of [-w / 2 + 20, 8]) {
          roundRectPath(ctx, x0, top, w / 2 - 30, ph, 6);
          ctx.fillStyle = c.dark;
          ctx.fill();
          ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
          for (let y = top + 8; y < top + ph - 4; y += 11) ctx.fillRect(x0 + 5, y, w / 2 - 40, 3);
        }
        ctx.fillStyle = c.accent;
        ctx.fillRect(-w / 2 + 6, bodyBottom - 28, w - 12, 12);
      }
    } else if (cargo === 'ropes') {
      // Vagón con rollos de cuerda y ganchos.
      roundRectPath(ctx, -w / 2 + 6, -h / 2 + 10, w - 12, bodyBottom + h / 2 - 10, 18);
      ctx.fillStyle = c.main;
      ctx.fill();
      if (c.detail) {
        const my = (-h / 2 + 10 + bodyBottom) / 2;
        clipped(ctx, () => {
          ctx.fillStyle = c.accent;
          ctx.fillRect(-w / 2, bodyBottom - 22, w, 10);
          ctx.fillStyle = c.dark;
          ctx.fillRect(-w / 2, bodyBottom - 12, w, 20);
        });
        for (const rx of [-w * 0.25, w * 0.25]) {
          circle(ctx, rx, my - 6, 38, c.dark);
          for (const [r, col] of [[33, '#d7ccc8'], [24, '#a1887f'], [16, '#d7ccc8'], [7, '#5d4037']]) circle(ctx, rx, my - 6, r, col);
        }
        hookPath(ctx, 0, my - 4, 26);
        ctx.lineWidth = 9;
        ctx.strokeStyle = c.accent;
        ctx.stroke();
      }
    } else if (cargo === 'comets') {
      // Vagón de noche con un cometa que lo cruza.
      roundRectPath(ctx, -w / 2 + 6, -h / 2 + 10, w - 12, bodyBottom + h / 2 - 10, 18);
      ctx.fillStyle = c.main;
      ctx.fill();
      if (c.detail) {
        const my = (-h / 2 + 10 + bodyBottom) / 2 - 6;
        clipped(ctx, () => {
          for (const [sx, sy, r] of [[-0.38, -30, 3], [-0.2, -38, 4], [0.05, -34, 3], [0.38, -30, 4], [-0.32, 34, 4], [0.02, 38, 3], [0.3, 36, 3]]) circle(ctx, sx * w, my + sy, r, 'rgba(255, 255, 255, 0.85)');
          ctx.fillStyle = c.accent;
          ctx.fillRect(-w / 2, bodyBottom - 20, w, 8);
        });
        cometPath(ctx, w * 0.12, my, 28, 110);
        ctx.fillStyle = c.accent;
        ctx.fill();
        starPath(ctx, w * 0.16, my, 32);
        ctx.fillStyle = '#fff59d';
        ctx.fill();
      }
    } else if (cargo === 'cakes') {
      // Vagón de la merienda: vitrina con dónuts.
      roundRectPath(ctx, -w / 2 + 6, -h / 2 + 10, w - 12, bodyBottom + h / 2 - 10, 18);
      ctx.fillStyle = c.main;
      ctx.fill();
      if (c.detail) {
        const top = -h / 2 + 28;
        const ph = bodyBottom - top - 30;
        roundRectPath(ctx, -w / 2 + 22, top, w - 44, ph, 10);
        ctx.fillStyle = '#fff8e1';
        ctx.fill();
        for (const [k, col] of [[-1, '#f06292'], [0, '#6d4c41'], [1, '#4fc3f7']]) {
          const dx = k * w * 0.26;
          const dy = top + ph * 0.56;
          circle(ctx, dx, dy, 27, '#d9984a');
          circle(ctx, dx, dy - 2, 23, col);
          circle(ctx, dx, dy, 8, '#fff8e1');
          for (let i = 0; i < 6; i++) circle(ctx, dx + Math.cos(i * 1.05) * 15, dy - 2 + Math.sin(i * 1.05) * 15, 2.5, '#ffffff');
        }
        // Toldo a rayas
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = i % 2 ? '#ffffff' : c.accent;
          ctx.fillRect(-w / 2 + 6 + (i * (w - 12)) / 8, -h / 2 + 10, (w - 12) / 8, 20);
        }
      }
    } else if (cargo === 'water') {
      // Cisterna de agua.
      const th = bodyBottom - bodyTop + 10;
      roundRectPath(ctx, -w / 2 + 6, bodyTop - 10, w - 12, th, th / 2);
      ctx.fillStyle = c.main;
      ctx.fill();
      if (c.detail) {
        clipped(ctx, () => {
          ctx.fillStyle = c.accent;
          ctx.fillRect(-w / 2, bodyTop - 10 + th * 0.42, w, th * 0.16);
        });
        const dx = 0;
        const dy = bodyTop - 10 + th * 0.5;
        ctx.fillStyle = '#29b6f6';
        ctx.beginPath();
        ctx.moveTo(dx, dy - 30);
        ctx.quadraticCurveTo(dx + 22, dy, dx, dy + 22);
        ctx.quadraticCurveTo(dx - 22, dy, dx, dy - 30);
        ctx.fill();
      }
    } else {
      // Vagón abierto con la carga asomando por arriba.
      if (cargo === 'boulders') {
        for (const [bx, by, br] of [[-w * 0.26, 8, 34], [w * 0.22, 6, 36], [-w * 0.02, -16, 30]]) {
          circle(ctx, bx, bodyTop + by, br, c.detail ? '#9e9e9e' : c.main);
          if (c.detail) {
            circle(ctx, bx - br * 0.3, bodyTop + by - br * 0.3, br * 0.25, 'rgba(255, 255, 255, 0.35)');
            ctx.strokeStyle = '#616161';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(bx + br * 0.1, bodyTop + by - br * 0.6);
            ctx.lineTo(bx - br * 0.1, bodyTop + by - br * 0.1);
            ctx.lineTo(bx + br * 0.25, bodyTop + by + br * 0.2);
            ctx.stroke();
          }
        }
      } else if (cargo === 'coal') {
        for (let x = -w / 2 + 34; x <= w / 2 - 30; x += 36) circle(ctx, x, bodyTop + 6, 22, c.detail ? '#263238' : c.main);
      } else if (cargo === 'logs') {
        for (let i = 0; i < 2; i++) {
          const ly = bodyTop - 12 + i * 22;
          roundRectPath(ctx, -w / 2 + 14, ly, w - 28, 22, 11);
          ctx.fillStyle = c.detail ? '#8d6e63' : c.main;
          ctx.fill();
          if (c.detail) {
            circle(ctx, -w / 2 + 25, ly + 11, 9, '#d7ccc8');
            circle(ctx, w / 2 - 25, ly + 11, 9, '#d7ccc8');
          }
        }
      } else if (cargo === 'trash') {
        // Bolsas de basura atadas, con una raspa de pescado.
        for (const [bx, r] of [[-w * 0.28, 32], [0, 36], [w * 0.27, 30]]) {
          const by = bodyTop + 10;
          ctx.fillStyle = c.detail ? '#455a64' : c.main;
          ctx.beginPath();
          ctx.ellipse(bx, by, r * 1.1, r * 0.9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(bx - 9, by - r * 0.8);
          ctx.lineTo(bx, by - r * 0.8 - 12);
          ctx.lineTo(bx + 9, by - r * 0.8);
          ctx.fill();
          if (c.detail) {
            for (const s of [-1, 1]) {
              ctx.beginPath();
              ctx.ellipse(bx + s * 8, by - r * 0.8 - 14, 8, 5, s * 0.6, 0, Math.PI * 2);
              ctx.fill();
            }
            circle(ctx, bx - r * 0.4, by - r * 0.35, r * 0.2, 'rgba(255, 255, 255, 0.22)');
          }
        }
        if (c.detail) {
          ctx.strokeStyle = '#eceff1';
          ctx.lineWidth = 4;
          ctx.lineCap = 'round';
          const fx0 = w * 0.1;
          const fy = bodyTop - 26;
          ctx.beginPath();
          ctx.moveTo(fx0, fy);
          ctx.lineTo(fx0 + 50, fy - 6);
          for (let i = 1; i <= 3; i++) {
            ctx.moveTo(fx0 + i * 12, fy - 1 - i * 1.5);
            ctx.lineTo(fx0 + i * 12 - 4, fy - 12);
            ctx.moveTo(fx0 + i * 12, fy - 1 - i * 1.5);
            ctx.lineTo(fx0 + i * 12 - 4, fy + 10);
          }
          ctx.stroke();
          ctx.fillStyle = '#eceff1';
          ctx.beginPath();
          ctx.moveTo(fx0, fy);
          ctx.lineTo(fx0 - 14, fy - 10);
          ctx.lineTo(fx0 - 14, fy + 10);
          ctx.fill();
        }
      } else if (cargo === 'sand') {
        // Montón de arena con piedras.
        ctx.beginPath();
        ctx.moveTo(-w / 2 + 14, bodyTop + 18);
        ctx.quadraticCurveTo(-w * 0.12, bodyTop - 52, w * 0.08, bodyTop - 22);
        ctx.quadraticCurveTo(w * 0.28, bodyTop - 46, w / 2 - 14, bodyTop + 18);
        ctx.closePath();
        ctx.fillStyle = c.detail ? '#d7a86e' : c.main;
        ctx.fill();
        if (c.detail) {
          circle(ctx, w * 0.22, bodyTop - 8, 12, '#8d6e63');
          circle(ctx, -w * 0.24, bodyTop - 4, 9, '#a1887f');
          ctx.fillStyle = 'rgba(141, 110, 99, 0.5)';
          for (const [dx, dy] of [[-60, -12], [-20, -30], [10, -8], [50, -20], [-90, 2]]) circle(ctx, dx, bodyTop + dy, 3, ctx.fillStyle);
        }
      } else if (cargo === 'bones') {
        for (const [bx, a] of [[-w * 0.25, -0.5], [0, 0.35], [w * 0.24, -0.2]]) {
          ctx.save();
          ctx.translate(bx, bodyTop + 4);
          ctx.rotate(a);
          ctx.fillStyle = c.detail ? '#fff8e1' : c.main;
          ctx.fillRect(-30, -7, 60, 14);
          for (const ex of [-30, 30]) {
            circle(ctx, ex, -8, 10, ctx.fillStyle);
            circle(ctx, ex, 8, 10, ctx.fillStyle);
          }
          ctx.restore();
        }
      } else if (cargo === 'eggs') {
        for (const ex of [-w * 0.28, 0, w * 0.28]) {
          ctx.beginPath();
          ctx.ellipse(ex, bodyTop + 9, 30, 30, 0, 0, Math.PI * 2);
          ctx.fillStyle = c.detail ? '#fff8e1' : c.main;
          ctx.fill();
          if (c.detail) {
            circle(ctx, ex - 9, bodyTop - 2, 6, c.main);
            circle(ctx, ex + 10, bodyTop + 6, 5, c.main);
          }
        }
      }
      roundRectPath(ctx, -w / 2 + 6, bodyTop + 14, w - 12, bodyBottom - bodyTop - 14, 10);
      ctx.fillStyle = c.main;
      ctx.fill();
      if (c.detail) {
        clipped(ctx, () => {
          ctx.fillStyle = c.accent;
          ctx.fillRect(-w / 2, bodyTop + 14, w, 10);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
          for (let x = -w / 2 + 30; x < w / 2; x += 40) ctx.fillRect(x, bodyTop + 24, 8, bodyBottom - bodyTop);
        });
      }
    }

    // Chasis y ruedas.
    roundRectPath(ctx, -w / 2, barC - 17, w, 34, 8);
    ctx.fillStyle = c.steel;
    ctx.fill();
    if (rot === null) return; // las ruedas se dibujan aparte (ver drawTrain)
    for (const wx of [-(w / 2 - r - 4), w / 2 - r - 4]) {
      ctx.save();
      ctx.translate(wx, h / 2 - r);
      SHAPES.wheel(ctx, 2 * r, 2 * r, c, rot);
      ctx.restore();
    }
  },
};

export const SHAPE_NAMES = Object.keys(SHAPES);

// Dibuja una pieza con su centro en (x, y) de pantalla, con contorno de cómic.
// opts: flat (un solo color, sin detalles y sin contorno), rot (inclinación), wheelRot (giro de la rueda),
//       ink: false (sin contorno).
export function drawPiece(ctx, train, piece, x, y, scale, opts = {}) {
  if ((opts.flat && !opts.ink) || opts.ink === false) {
    drawPieceRaw(ctx, train, piece, x, y, scale, opts);
    return;
  }
  // La pieza se guarda dibujada derecha y a tamaño de diseño; el giro y la escala van al pegarla.
  const wheel = piece.shape === 'wheel';
  const bx = piece.w / 2 + 34;
  const by = piece.h / 2 + 34;
  const w = Math.round((inkW(scale) / scale) * 2) / 2;
  const still = !opts.wheelRot || wheel;
  const draw = (c) => drawPieceRaw(c, train, piece, 0, 0, 1, { flat: opts.flat, paint: opts.paint, wheelRot: still ? 0 : opts.wheelRot });
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((opts.rot || 0) + (wheel ? opts.wheelRot || 0 : 0));
  ctx.scale(scale, scale);
  if (still) stamp(ctx, `pieza|${train.id}|${piece.id}|${opts.flat || ''}|${opts.paint || ''}|${w}`, 0, 0, [-bx, -by, bx, by], draw, { w, loose: true });
  else inked(ctx, -bx, -by, bx, by, draw, { w });
  ctx.restore();
}

function drawPieceRaw(ctx, train, piece, x, y, scale, opts) {
  ctx.save();
  ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.scale(scale, scale);
  SHAPES[piece.shape](ctx, piece.w, piece.h, palette(train, opts.flat, opts.paint, piece.type), opts.wheelRot === null ? null : opts.wheelRot || 0, piece);
  ctx.restore();
}

// Grosor del contorno de cómic según el tamaño del tren (los pequeños, más fino).
const inkW = (scale) => Math.max(2.5, Math.min(7, scale * 10));

const boundsCache = new WeakMap();
function boundsOf(train) {
  let b = boundsCache.get(train);
  if (!b) {
    b = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
    for (const p of train.pieces) {
      b.minX = Math.min(b.minX, p.x - p.w / 2);
      b.maxX = Math.max(b.maxX, p.x + p.w / 2);
      b.minY = Math.min(b.minY, p.y - p.h / 2);
      b.maxY = Math.max(b.maxY, p.y + p.h / 2);
    }
    b.h = b.maxY - b.minY;
    boundsCache.set(train, b);
  }
  return b;
}

const SHINY = new Set(['body', 'cabin', 'wagon', 'chassis']);

// Rayita redondeada que se añade al trazado actual (brillo).
function pill(c, x, y, w, h) {
  const r = h / 2;
  c.moveTo(x + r, y);
  c.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  c.arc(x + r, y + r, r, Math.PI / 2, (Math.PI * 3) / 2);
  c.closePath();
}

// Dibuja el tren completo con estilo cómic (contorno negro, sombra plana con trama abajo y
// brillos blancos). (x, y) es el punto del suelo bajo el centro de la locomotora.
// opts: flat, wheelRot, bounce (la carrocería sube sobre las ruedas), spots (manchas de barro),
//       custom (colores y pegatinas del taller), skip (tipos de pieza que no se dibujan),
//       hat (gorro del cofre sorpresa), ink (false: sin contorno; con flat solo si es true).
export function drawTrain(ctx, train, x, y, scale, opts = {}) {
  if (opts.ink === false || (opts.flat && !opts.ink)) {
    drawTrainRaw(ctx, train, x, y, scale, opts);
    return;
  }
  const b = boundsOf(train);
  const lift = opts.bounce || 0;
  const w = Math.round((inkW(scale) / scale) * 2) / 2;
  const rot = opts.wheelRot || 0;
  const custom = opts.flat ? null : opts.custom;
  const skip = opts.skip || [];
  const look = `${train.id}|${opts.flat || ''}|${custom ? JSON.stringify(custom) : ''}|${opts.hat || ''}|${skip.join()}|${w}`;
  const box = [b.minX - 40, b.minY - (opts.hat ? 150 : 40), b.maxX + 40, b.maxY + 10];
  const shadeY = b.maxY - b.h * 0.34;
  const wheelsOf = (p) => {
    if (p.type === 'wheel') return [{ x: p.x, y: p.y, r: p.w / 2, paint: custom ? custom.colors[p.id] : undefined }];
    if (p.type !== 'wagon') return [];
    const c = p.w / 2 - p.r - 4;
    const paint = custom ? custom.colors[p.id] : undefined;
    return [-c, c].map((dx) => ({ x: p.x + dx, y: p.y + p.h / 2 - p.r, r: p.r, paint, wagon: true }));
  };

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  // El tren va por capas ya dibujadas: vagones, locomotora (que bota) y ruedas (que giran).
  for (const layer of layersOf(train)) {
    if (layer.wheels) {
      for (const p of layer.pieces) if (!skip.includes(p.type)) for (const q of wheelsOf(p)) drawWheelStamp(ctx, train, q, rot, w, opts.flat);
      continue;
    }
    if (layer.pieces.every((p) => skip.includes(p.type))) continue;
    const up = layer.lift ? -lift : 0;
    stamp(ctx, `tren|${look}|${layer.key}`, 0, up, box, (c) => drawLayer(c, train, layer, custom, opts), {
      w,
      after: opts.flat ? null : (c) => {
        flatShade(c, box[0], shadeY, box[2], box[3], 20);
        shine(c, layer.pieces.filter((p) => !skip.includes(p.type)));
      },
    });
    for (const p of layer.pieces) if (p.type === 'wagon' && !skip.includes('wagon')) for (const q of wheelsOf(p)) drawWheelStamp(ctx, train, q, rot, w, opts.flat);
  }
  // Pegatinas puestas en las ruedas y manchas de barro: encima de todo.
  if (custom) {
    for (const st of custom.stickers) {
      const p = train.pieces.find((q) => q.id === st.piece);
      if (p && p.type === 'wheel') drawSticker(ctx, st.kind, p.x + st.x, p.y + st.y, STICKER_SIZE);
    }
  }
  if (opts.spots && opts.spots.length) {
    ctx.translate(0, -lift);
    ctx.globalAlpha *= 0.9;
    ctx.fillStyle = opts.spotColor || MUD;
    ctx.beginPath();
    for (const st of opts.spots) blobPath(ctx, st);
    ctx.fill();
  }
  ctx.restore();
}

// Capas de un tren: tramos seguidos de piezas que se mueven igual. Las ruedas van sueltas.
const layerCache = new WeakMap();
function layersOf(train) {
  let list = layerCache.get(train);
  if (list) return list;
  list = [];
  for (const p of train.pieces) {
    const kind = p.type === 'wheel' ? 'wheels' : p.type === 'wagon' ? 'wagon' : 'body';
    let cur = list[list.length - 1];
    if (!cur || cur.kind !== kind) {
      cur = { kind, key: list.length, pieces: [], wheels: kind === 'wheels', lift: kind === 'body' };
      list.push(cur);
    }
    cur.pieces.push(p);
  }
  layerCache.set(train, list);
  return list;
}

function drawLayer(c, train, layer, custom, opts) {
  for (const p of layer.pieces) {
    if (opts.skip && opts.skip.includes(p.type)) continue;
    drawPieceRaw(c, train, p, p.x, p.y, 1, { flat: opts.flat, wheelRot: null, paint: custom ? custom.colors[p.id] : undefined });
  }
  if (custom) {
    for (const st of custom.stickers) {
      const p = layer.pieces.find((q) => q.id === st.piece);
      if (p) drawSticker(c, st.kind, p.x + st.x, p.y + st.y, STICKER_SIZE);
    }
  }
  if (opts.hat) {
    // Gorro del cofre sorpresa, encima de la cabina.
    const cab = layer.pieces.find((p) => p.type === 'cabin');
    if (cab) drawHat(c, opts.hat, cab.x, cab.y - cab.h / 2 + 6, cab.w * 0.8);
  }
}

// Brillos blancos de cómic en la carrocería.
function shine(c, pieces) {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = 'rgba(255, 255, 255, 0.72)';
  c.beginPath();
  for (const p of pieces) {
    if (!SHINY.has(p.type)) continue;
    const hh = Math.max(3, p.h * 0.075);
    const py = p.y - p.h * 0.36;
    pill(c, p.x - p.w * 0.36, py, p.w * 0.38, hh);
    pill(c, p.x + p.w * 0.07, py, p.w * 0.09, hh);
  }
  c.fill();
  c.restore();
}

// Una rueda: la pegatina gira y la sombra de abajo se queda quieta.
function drawWheelStamp(ctx, train, q, rot, w, flat) {
  const r = q.r;
  const c = palette(train, flat, q.wagon ? undefined : q.paint, 'wheel');
  if (q.wagon && q.paint) Object.assign(c, palette(train, flat, q.paint, 'wagon'));
  ctx.save();
  ctx.translate(q.x, q.y);
  ctx.save();
  ctx.rotate(rot);
  stamp(ctx, `rueda|${c.accent}|${c.rim}|${c.main}|${c.tire}|${r}|${w}`, 0, 0, [-r - 8, -r - 8, r + 8, r + 8], (k) => SHAPES.wheel(k, r * 2, r * 2, c, 0), { w });
  ctx.restore();
  if (!flat) {
    stamp(ctx, `sombra-rueda|${r}`, 0, 0, [-r, -r, r, r], (k) => {
      circle(k, 0, 0, r, '#000000');
      k.globalCompositeOperation = 'source-in';
      k.fillStyle = 'rgba(30, 10, 70, 0.3)';
      k.fillRect(-r, r * 0.1, r * 2, r);
      k.clearRect(-r, -r, r * 2, r * 1.1);
      k.globalCompositeOperation = 'source-over';
    }, { w: 0 });
  }
  ctx.restore();
}

function drawTrainRaw(ctx, train, x, y, scale, opts) {
  const lift = opts.bounce || 0;
  const custom = opts.flat ? null : opts.custom;
  const liftOf = (p) => (p.type === 'wheel' || p.type === 'wagon' ? 0 : -lift); // ruedas y vagón no botan
  for (const p of train.pieces) {
    if (opts.skip && opts.skip.includes(p.type)) continue;
    const paint = custom ? custom.colors[p.id] : undefined;
    drawPieceRaw(ctx, train, p, x + p.x * scale, y + (p.y + liftOf(p)) * scale, scale, { flat: opts.flat, wheelRot: opts.wheelRot, paint });
  }
  if (custom) {
    for (const st of custom.stickers) {
      const p = train.pieces.find((q) => q.id === st.piece);
      if (p) drawSticker(ctx, st.kind, x + (p.x + st.x) * scale, y + (p.y + st.y + liftOf(p)) * scale, STICKER_SIZE * scale);
    }
  }
  if (opts.hat) {
    // Gorro del cofre sorpresa, encima de la cabina.
    const cab = train.pieces.find((p) => p.type === 'cabin');
    if (cab) drawHat(ctx, opts.hat, x + cab.x * scale, y + (cab.y - cab.h / 2 + liftOf(cab) + 6) * scale, cab.w * 0.8 * scale);
  }
  if (opts.spots && opts.spots.length) {
    ctx.save();
    ctx.translate(x, y - lift * scale);
    ctx.scale(scale, scale);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = opts.spotColor || MUD;
    ctx.beginPath();
    for (const s of opts.spots) blobPath(ctx, s);
    ctx.fill();
    ctx.restore();
  }
}

// Hueco del puzzle: la forma de la pieza en gris con borde claro (amarillo si es la pista).
export function drawSlot(ctx, train, piece, x, y, scale, glow = 0) {
  const border = glow > 0 ? `rgba(255, 235, 59, ${0.5 + 0.5 * glow})` : 'rgba(255, 255, 255, 0.6)';
  drawPiece(ctx, train, piece, x, y, scale, { flat: border, ink: true });
  const sx = Math.max(0.5, 1 - 12 / (piece.w * scale));
  const sy = Math.max(0.5, 1 - 12 / (piece.h * scale));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  drawPiece(ctx, train, piece, 0, 0, scale, { flat: '#546e7a' });
  ctx.restore();
}

// ---------- Pegatinas del taller ----------
// Con borde blanco, como una pegatina de verdad.
function stick(ctx, r, color, gold = false) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = r * 0.24;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.fillStyle = gold ? '#ffc107' : color;
  ctx.fill();
  if (!gold) return;
  clipped(ctx, () => {
    ctx.fillStyle = '#fff59d';
    for (const k of [-0.55, 0.25]) {
      ctx.beginPath();
      ctx.moveTo(r * k, -r * 1.1);
      ctx.lineTo(r * (k + 0.3), -r * 1.1);
      ctx.lineTo(r * (k - 0.35), r * 1.1);
      ctx.lineTo(r * (k - 0.65), r * 1.1);
      ctx.fill();
    }
  });
  ctx.fillStyle = '#ffffff';
  for (const [sx, sy, q] of [[0.62, -0.62, 0.3], [-0.62, 0.5, 0.22]]) {
    // Destellos de cuatro puntas
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const d = r * q * (i % 2 ? 0.28 : 1);
      ctx.lineTo(sx * r + Math.cos(a) * d, sy * r + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
  }
}

function flamePath(ctx, r) {
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.95, -r * 0.05, r * 0.62, r * 0.5);
  ctx.quadraticCurveTo(r * 0.38, r, 0, r);
  ctx.quadraticCurveTo(-r * 0.38, r, -r * 0.62, r * 0.5);
  ctx.quadraticCurveTo(-r * 0.85, 0, -r * 0.2, -r * 0.45);
  ctx.quadraticCurveTo(-r * 0.05, -r * 0.7, 0, -r);
  ctx.closePath();
}

// Gorro con la base centrada en (x, y) y w de ancho.
export function drawHat(ctx, id, x, y, w) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(w / 100, w / 100);
  ctx.lineJoin = 'round';
  if (id === 'fiesta') {
    // Cucurucho de fiesta a rayas con pompón.
    ctx.rotate(-0.15);
    ctx.beginPath();
    ctx.moveTo(-32, 0);
    ctx.lineTo(32, 0);
    ctx.lineTo(0, -90);
    ctx.closePath();
    ctx.fillStyle = '#ec407a';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#fdd835';
    for (let i = 0; i < 4; i++) ctx.fillRect(-40, -18 - i * 24, 80, 9);
    ctx.restore();
    circle(ctx, 0, -92, 12, '#29b6f6');
  } else if (id === 'corona') {
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.lineTo(-44, -48);
    ctx.lineTo(-22, -26);
    ctx.lineTo(0, -58);
    ctx.lineTo(22, -26);
    ctx.lineTo(44, -48);
    ctx.lineTo(40, 0);
    ctx.closePath();
    ctx.fillStyle = '#ffca28';
    ctx.fill();
    ctx.strokeStyle = '#ff8f00';
    ctx.lineWidth = 4;
    ctx.stroke();
    for (const [gx, gy] of [[-44, -48], [0, -58], [44, -48]]) circle(ctx, gx, gy, 7, '#ffca28');
    circle(ctx, -20, -12, 7, '#e53935');
    circle(ctx, 0, -12, 7, '#1e88e5');
    circle(ctx, 20, -12, 7, '#43a047');
  } else if (id === 'oro') {
    // Chistera de oro (gracias por apoyar el juego).
    ctx.fillStyle = '#ff8f00';
    ctx.beginPath();
    ctx.ellipse(0, -6, 56, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffca28';
    ctx.beginPath();
    ctx.moveTo(-34, -10);
    ctx.lineTo(-38, -72);
    ctx.quadraticCurveTo(0, -84, 38, -72);
    ctx.lineTo(34, -10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e53935';
    ctx.fillRect(-36, -28, 72, 14);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fillRect(-24, -70, 9, 38);
    starPath(ctx, 12, -50, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  } else if (id === 'vaquero') {
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.ellipse(0, -6, 62, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-30, -8);
    ctx.quadraticCurveTo(-34, -54, -14, -50);
    ctx.quadraticCurveTo(0, -40, 14, -50);
    ctx.quadraticCurveTo(34, -54, 30, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-31, -20, 62, 10);
  } else if (id === 'pirata') {
    ctx.fillStyle = '#212121';
    ctx.beginPath();
    ctx.moveTo(-58, -4);
    ctx.quadraticCurveTo(-50, -60, 0, -56);
    ctx.quadraticCurveTo(50, -60, 58, -4);
    ctx.quadraticCurveTo(0, -20, -58, -4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffca28';
    ctx.lineWidth = 4;
    ctx.stroke();
    // Calavera simpática.
    circle(ctx, 0, -34, 11, '#ffffff');
    ctx.fillRect(-6, -27, 12, 8);
    circle(ctx, -4, -35, 3, '#212121');
    circle(ctx, 4, -35, 3, '#212121');
  } else if (id === 'mago') {
    ctx.fillStyle = '#5e35b1';
    ctx.beginPath();
    ctx.ellipse(0, -5, 58, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-28, -8);
    ctx.lineTo(28, -8);
    ctx.quadraticCurveTo(10, -60, 30, -96);
    ctx.quadraticCurveTo(-6, -70, -28, -8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd600';
    starPath(ctx, -4, -34, 9);
    ctx.fill();
    starPath(ctx, 12, -62, 7);
    ctx.fill();
    circle(ctx, -14, -18, 4, '#ffd600');
  } else if (id === 'bombero') {
    ctx.fillStyle = '#c62828';
    ctx.beginPath();
    ctx.ellipse(6, -4, 60, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e53935';
    ctx.beginPath();
    ctx.ellipse(0, -8, 36, 40, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffca28';
    ctx.beginPath();
    ctx.moveTo(-14, -28);
    ctx.lineTo(0, -40);
    ctx.lineTo(14, -28);
    ctx.lineTo(0, -12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.fillRect(-4, -46, 8, 34);
  }
  ctx.restore();
}

export function drawSticker(ctx, kind, x, y, size, gold = false) {
  const r = size / 2;
  ctx.save();
  ctx.translate(x, y);
  if (kind.startsWith('oro_')) {
    // Brillantes: la misma forma en oro, con destellos.
    ctx.restore();
    drawSticker(ctx, kind.slice(4), x, y, size, true);
    return;
  }
  if (kind === 'star') {
    starPath(ctx, 0, 0, r);
    stick(ctx, r, '#ffd600', gold);
  } else if (kind === 'rayo') {
    ctx.beginPath();
    for (const [px, py] of [[0.3, -1], [-0.55, 0.12], [-0.05, 0.12], [-0.3, 1], [0.58, -0.22], [0.08, -0.22]]) ctx.lineTo(px * r, py * r);
    ctx.closePath();
    stick(ctx, r, '#ffab00', gold);
  } else if (kind === 'corazon') {
    ctx.beginPath();
    ctx.moveTo(0, r * 0.85);
    ctx.bezierCurveTo(-r * 1.3, -r * 0.1, -r * 0.55, -r * 1.1, 0, -r * 0.45);
    ctx.bezierCurveTo(r * 0.55, -r * 1.1, r * 1.3, -r * 0.1, 0, r * 0.85);
    ctx.closePath();
    stick(ctx, r, '#e53935', gold);
    circle(ctx, -r * 0.38, -r * 0.4, r * 0.14, 'rgba(255, 255, 255, 0.6)');
  } else if (kind === 'llama') {
    flamePath(ctx, r);
    stick(ctx, r, '#ff6d00');
    ctx.translate(0, r * 0.3);
    flamePath(ctx, r * 0.55);
    ctx.fillStyle = '#ffd600';
    ctx.fill();
  } else if (kind === 'ojos') {
    for (const ex of [-r * 0.46, r * 0.46]) {
      ctx.beginPath();
      ctx.arc(ex, 0, r * 0.44, 0, Math.PI * 2);
      ctx.lineWidth = r * 0.1;
      ctx.strokeStyle = '#212121';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      circle(ctx, ex + r * 0.14, r * 0.04, r * 0.2, '#212121');
      circle(ctx, ex + r * 0.2, -r * 0.04, r * 0.07, '#ffffff');
    }
  } else if (kind === 'sonrisa') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.9, -r * 0.3);
    ctx.quadraticCurveTo(0, r * 1.25, r * 0.9, -r * 0.3);
    ctx.quadraticCurveTo(0, -r * 0.05, -r * 0.9, -r * 0.3);
    ctx.closePath();
    stick(ctx, r, '#b71c1c');
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r, -r * 0.4, r * 2, r * 0.38);
    circle(ctx, 0, r * 0.62, r * 0.36, '#f06292');
    ctx.restore();
  } else if (kind === 'arcoiris') {
    const bands = ['#e53935', '#fb8c00', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'];
    ctx.lineCap = 'butt';
    bands.forEach((c, i) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = r * 0.14;
      ctx.beginPath();
      ctx.arc(0, r * 0.45, r * (0.95 - i * 0.13), Math.PI, 0);
      ctx.stroke();
    });
    circle(ctx, -r * 0.82, r * 0.5, r * 0.26, '#ffffff');
    circle(ctx, r * 0.82, r * 0.5, r * 0.26, '#ffffff');
  } else if (kind === 'helado') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, -r * 0.05);
    ctx.lineTo(r * 0.42, -r * 0.05);
    ctx.lineTo(0, r);
    ctx.closePath();
    stick(ctx, r, '#ffb74d');
    circle(ctx, -r * 0.22, -r * 0.3, r * 0.36, '#f48fb1');
    circle(ctx, r * 0.22, -r * 0.3, r * 0.36, '#fff59d');
    circle(ctx, 0, -r * 0.62, r * 0.34, '#a1887f');
    circle(ctx, 0, -r * 0.98, r * 0.1, '#e53935');
  } else if (kind === 'pez') {
    ctx.beginPath();
    ctx.ellipse(r * 0.1, 0, r * 0.7, r * 0.45, 0, 0, Math.PI * 2);
    ctx.moveTo(-r * 0.5, 0);
    ctx.lineTo(-r, -r * 0.45);
    ctx.lineTo(-r, r * 0.45);
    ctx.closePath();
    stick(ctx, r, '#ff7043');
    circle(ctx, r * 0.45, -r * 0.08, r * 0.12, '#212121');
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.fillRect(-r * 0.15, -r * 0.4, r * 0.1, r * 0.8);
  } else if (kind === 'cohete') {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.45, -r * 0.5, r * 0.32, r * 0.55);
    ctx.lineTo(-r * 0.32, r * 0.55);
    ctx.quadraticCurveTo(-r * 0.45, -r * 0.5, 0, -r);
    ctx.closePath();
    stick(ctx, r, '#eceff1');
    circle(ctx, 0, -r * 0.25, r * 0.17, '#29b6f6');
    ctx.fillStyle = '#e53935';
    for (const d of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(d * r * 0.3, r * 0.1);
      ctx.lineTo(d * r * 0.65, r * 0.7);
      ctx.lineTo(d * r * 0.3, r * 0.55);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ff9800';
    ctx.beginPath();
    ctx.moveTo(-r * 0.2, r * 0.58);
    ctx.lineTo(0, r);
    ctx.lineTo(r * 0.2, r * 0.58);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}
