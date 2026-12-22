// Dibujos del Tren de los Números: piedras con números, los 12 huecos (con su animación), la
// tabla y el puente, el helicóptero que rescata al tren y el panel de la pregunta.
import { circle, fillRoundRect, starPath, drawBalloon } from './draw.js';

// Los números para aprender van en letra clara y redonda, no en la de cómic.
const FONT = '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif';
import { drawAnimal, SPECIES } from './animals.js';
import { numColor } from './counting.js';
import { INK, inkify, inkFill, panel } from './comic.js';

// Número grande con borde de tinta negra (en blanco sobre color, o del color del número).
// El borde siempre es negro (estilo cómic); el último parámetro se queda por compatibilidad.
export function drawDigits(ctx, n, x, y, size, fill = '#ffffff', _stroke = null) {
  const stroke = INK;
  ctx.font = `900 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(4, size * 0.12);
  ctx.strokeStyle = stroke;
  ctx.strokeText(String(n), x, y + size * 0.04);
  ctx.fillStyle = fill;
  ctx.fillText(String(n), x, y + size * 0.04);
}

// Piedra redonda con un número. opts: glow (0..1, brillo de "¡esta!"), dim (apagada), star
// (número aprendido), wobble (se mueve un poco para pedir que la toquen).
export function drawNumStone(ctx, x, y, r, n, opts = {}) {
  const { glow = 0, dim = false, star = false, wobble = 0, alpha = 1 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(Math.sin(wobble * 18) * 0.12 * Math.min(1, wobble));
  if (glow > 0) {
    ctx.globalAlpha *= 1;
    circle(ctx, 0, 0, r * (1.25 + glow * 0.15), `rgba(255, 235, 59, ${0.55 * glow})`);
  }
  circle(ctx, r * 0.07, r * 0.13, r * 1.04, INK);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  inkFill(ctx, dim ? '#b0bec5' : numColor(n), Math.max(1.5, r * 0.05));
  circle(ctx, -r * 0.28, -r * 0.32, r * 0.35, 'rgba(255, 255, 255, 0.22)');
  ctx.lineWidth = r * 0.12;
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2);
  ctx.stroke();
  drawDigits(ctx, n, 0, 0, r * (n >= 10 ? 0.95 : 1.15), '#ffffff');
  if (star) {
    starPath(ctx, r * 0.72, -r * 0.72, r * 0.34);
    inkFill(ctx, '#ffeb3b', Math.max(1.2, r * 0.035));
  }
  ctx.restore();
}

// Puntos en filas de cinco (como un marco de diez): para ver cuántos es un número.
export function drawDots(ctx, n, cx, cy, d, color) {
  const rows = Math.ceil(n / 5);
  for (let i = 0; i < n; i++) {
    const row = Math.floor(i / 5);
    const col = i % 5;
    const inRow = Math.min(5, n - row * 5);
    const x = cx + (col - (inRow - 1) / 2) * d * 1.25;
    const y = cy + (row - (rows - 1) / 2) * d * 1.25;
    ctx.beginPath();
    ctx.arc(x, y, d / 2, 0, Math.PI * 2);
    inkFill(ctx, color, Math.max(1.5, d * 0.06));
  }
}

// ---------- Huecos ----------
// x0..x1: el hueco en pantalla; base: arriba del suelo; H: abajo de la pantalla.
// st: estado de la animación { t, splash (0..1 cuando algo cae), jiggle, whale, spout }.
export const PIT_SURFACE = 120; // la "superficie" de lo que hay dentro, por debajo del suelo

function drawPitRaw(ctx, kind, x0, x1, base, H, t, st = {}) {
  const w = x1 - x0;
  const sy = base + PIT_SURFACE;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, base - 14, w, H - base + 14);
  ctx.clip();
  // Fondo: tierra oscura (o cielo en las nubes).
  if (kind === 'nubes') {
    const g = ctx.createLinearGradient(0, base, 0, H);
    g.addColorStop(0, '#81d4fa');
    g.addColorStop(1, '#e1f5fe');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = kind === 'volcan' ? '#3e2723' : '#4e342e';
  }
  ctx.fillRect(x0, base - 14, w, H - base + 14);
  const wave = (k, amp, speed = 2) => Math.sin(k * 0.05 + t * speed) * amp;
  const surface = (color, amp = 6, speed = 2, extra = 0) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x0, H);
    for (let x = x0; x <= x1 + 10; x += 10) ctx.lineTo(x, sy + extra + wave(x, amp, speed));
    ctx.lineTo(x1, H);
    ctx.closePath();
    ctx.fill();
  };
  const cx = (x0 + x1) / 2;
  const seeded = (i) => {
    const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  const splash = st.splash || 0;

  if (kind === 'volcan') {
    const glow = ctx.createRadialGradient(cx, sy, 10, cx, sy, w * 0.8);
    glow.addColorStop(0, 'rgba(255, 152, 0, 0.6)');
    glow.addColorStop(1, 'rgba(255, 87, 34, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x0, base - 14, w, H - base);
    surface('#ff5722', 7, 1.5);
    surface('#ff9800', 5, 2.2, 22);
    for (let i = 0; i < 6; i++) {
      const k = (t * 0.6 + seeded(i)) % 1;
      const bx = x0 + w * (0.1 + 0.8 * seeded(i + 9));
      circle(ctx, bx, sy + 30 - k * 20, 6 + k * 10, `rgba(255, 235, 59, ${1 - k})`);
    }
  } else if (kind === 'mar') {
    surface('#0288d1', 8, 1.6);
    surface('#29b6f6', 6, 2.4, 14);
    for (let i = 0; i < 3; i++) {
      const fx = x0 + ((t * 40 * (i + 1) + i * 150) % (w + 80)) - 40;
      const fy = sy + 60 + i * 28;
      ctx.fillStyle = ['#ffca28', '#ff7043', '#ab47bc'][i];
      ctx.beginPath();
      ctx.ellipse(fx, fy, 16, 9, 0, 0, Math.PI * 2);
      ctx.moveTo(fx - 14, fy);
      ctx.lineTo(fx - 26, fy - 8);
      ctx.lineTo(fx - 26, fy + 8);
      ctx.fill();
    }
    if (st.whale > 0) drawWhale(ctx, cx + 40, sy + 70 - st.whale * 60, st.spout || 0, t);
  } else if (kind === 'barro') {
    surface('#5d4037', 4, 1);
    surface('#795548', 3, 1.3, 18);
    for (let i = 0; i < 5; i++) {
      const k = (t * 0.5 + seeded(i)) % 1;
      circle(ctx, x0 + w * (0.1 + 0.8 * seeded(i + 3)), sy + 10 - k * 6, 5 + k * 6, `rgba(161, 136, 127, ${1 - k})`);
    }
  } else if (kind === 'nieve') {
    ctx.fillStyle = '#e3f2fd';
    ctx.beginPath();
    ctx.moveTo(x0, H);
    for (let x = x0; x <= x1 + 10; x += 10) ctx.lineTo(x, sy - Math.sin(((x - x0) / w) * Math.PI) * 30 + Math.sin(x * 0.11) * 4);
    ctx.lineTo(x1, H);
    ctx.fill();
    ctx.fillStyle = '#bbdefb';
    ctx.fillRect(x0, sy + 50, w, H);
    for (let i = 0; i < 10; i++) {
      const fy = base - 10 + ((t * 30 + seeded(i) * 200) % (PIT_SURFACE + 60));
      circle(ctx, x0 + w * seeded(i + 20) + Math.sin(t + i) * 8, fy, 4, '#ffffff');
    }
  } else if (kind === 'gelatina') {
    const j = st.jiggle || 0;
    ctx.globalAlpha = 0.9;
    surface('#43a047', 6 + j * 22, 3 + j * 6);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x0 + w * 0.25, sy + 30, 30, 10, -0.2, 0, Math.PI * 2);
    ctx.fill();
    // Fresas dentro
    for (let i = 0; i < 3; i++) circle(ctx, x0 + w * (0.25 + i * 0.25), sy + 80 + (i % 2) * 20 + Math.sin(t * 3 + i) * j * 10, 12, '#e53935');
  } else if (kind === 'nubes') {
    for (let i = 0; i < 4; i++) {
      const ny = sy + 20 + i * 30;
      const nx = x0 + ((seeded(i) * w + t * 20 * (i % 2 ? 1 : -1)) % w + w) % w;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(nx, ny, 26, 0, Math.PI * 2);
      ctx.arc(nx + 28, ny + 6, 20, 0, Math.PI * 2);
      ctx.arc(nx - 28, ny + 6, 20, 0, Math.PI * 2);
      ctx.fill();
    }
    // Un pájaro
    ctx.strokeStyle = '#37474f';
    ctx.lineWidth = 3;
    const bx = x0 + ((t * 50) % w);
    ctx.beginPath();
    ctx.moveTo(bx - 12, sy - 40);
    ctx.quadraticCurveTo(bx - 6, sy - 48 + Math.sin(t * 10) * 4, bx, sy - 40);
    ctx.quadraticCurveTo(bx + 6, sy - 48 + Math.sin(t * 10) * 4, bx + 12, sy - 40);
    ctx.stroke();
  } else if (kind === 'telarana') {
    const j = st.jiggle || 0;
    const wy = sy + Math.sin(t * 14) * j * 18;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= 8; i++) {
      ctx.beginPath();
      ctx.moveTo(cx, wy);
      const a = Math.PI + (i / 8) * Math.PI;
      ctx.lineTo(cx + Math.cos(a) * w * 0.7, wy + Math.sin(a) * PIT_SURFACE * 1.2);
      ctx.stroke();
    }
    for (let r = 40; r < w * 0.6; r += 45) {
      ctx.beginPath();
      ctx.ellipse(cx, wy, r, r * 0.55, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x0, wy - 10);
    ctx.quadraticCurveTo(cx, wy + 30, x1, wy - 10);
    ctx.stroke();
    // La araña, colgando de su hilo y saludando
    const sx = x1 - 60;
    const spy = base + 30 + Math.sin(t * 2) * 10;
    ctx.beginPath();
    ctx.moveTo(sx, base - 14);
    ctx.lineTo(sx, spy);
    ctx.stroke();
    drawSpider(ctx, sx, spy + 20, t);
  } else if (kind === 'pajar') {
    ctx.fillStyle = '#f9a825';
    ctx.beginPath();
    ctx.moveTo(x0, H);
    for (let x = x0; x <= x1 + 10; x += 10) ctx.lineTo(x, sy - Math.sin(((x - x0) / w) * Math.PI) * 40);
    ctx.lineTo(x1, H);
    ctx.fill();
    ctx.strokeStyle = '#fdd835';
    ctx.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const hx = x0 + w * seeded(i);
      const hy = sy + 10 + seeded(i + 40) * 80;
      const a = seeded(i + 80) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(hx, hy);
      ctx.lineTo(hx + Math.cos(a) * 22, hy + Math.sin(a) * 10);
      ctx.stroke();
    }
    drawChicken(ctx, x0 + 50, sy - 20 - Math.abs(Math.sin(t * 3)) * 6, t);
  } else if (kind === 'tarta') {
    fillRoundRect(ctx, x0 + 10, sy + 20, w - 20, H, 20, '#f48fb1');
    ctx.fillStyle = '#fce4ec';
    ctx.fillRect(x0 + 10, sy + 60, w - 20, 14);
    ctx.fillStyle = '#fffde7';
    ctx.beginPath();
    ctx.moveTo(x0 + 6, sy + 40);
    for (let x = x0 + 6; x <= x1 - 6; x += 20) {
      ctx.arc(x + 10, sy + 22, 12, Math.PI, 0);
    }
    ctx.lineTo(x1 - 6, sy + 40);
    for (let x = x1 - 26; x >= x0 + 6; x -= 40) ctx.arc(x + 10, sy + 40, 10, 0, Math.PI);
    ctx.fill();
    for (let i = 0; i < 4; i++) circle(ctx, x0 + w * (0.15 + i * 0.23), sy + 6, 10, '#d32f2f');
    // Velas
    for (let i = 0; i < 3; i++) {
      const vx = x0 + w * (0.28 + i * 0.22);
      ctx.fillStyle = ['#42a5f5', '#66bb6a', '#ffca28'][i];
      ctx.fillRect(vx - 5, sy - 30, 10, 34);
      ctx.fillStyle = '#ff9800';
      ctx.beginPath();
      ctx.ellipse(vx, sy - 38 + Math.sin(t * 9 + i) * 2, 6, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'bolas') {
    const colors = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#fb8c00'];
    for (let i = 0; i < 90; i++) {
      const bx = x0 + 10 + seeded(i) * (w - 20);
      const by = sy + 6 + seeded(i + 200) * 120 + Math.sin(t * 6 + i) * splash * 12;
      circle(ctx, bx, by, 17, colors[i % colors.length]);
      circle(ctx, bx - 5, by - 6, 5, 'rgba(255, 255, 255, 0.45)');
    }
  } else if (kind === 'miel') {
    surface('#ff8f00', 3, 0.8);
    surface('#ffb300', 2, 1, 16);
    // Gotas que caen del borde
    for (let i = 0; i < 3; i++) {
      const dx = x0 + 30 + i * (w - 60) / 2;
      const k = (t * 0.4 + i * 0.33) % 1;
      ctx.fillStyle = '#ffb300';
      ctx.beginPath();
      ctx.ellipse(dx, base + k * (PIT_SURFACE - 10), 6, 10 + k * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 4; i++) {
      const a = t * (1.5 + i * 0.3) + i * 2;
      drawBee(ctx, cx + Math.cos(a) * (w * 0.32), sy - 40 + Math.sin(a * 1.7) * 30, t + i);
    }
  } else if (kind === 'burbujas') {
    surface('#4fc3f7', 4, 1.4, 20);
    for (let i = 0; i < 22; i++) {
      const bx = x0 + 10 + seeded(i) * (w - 20);
      const by = sy + 8 + Math.sin(t * 2 + i) * 4 - seeded(i + 60) * 18;
      circle(ctx, bx, by, 16 + seeded(i + 30) * 14, 'rgba(255, 255, 255, 0.92)');
    }
    for (let i = 0; i < 6; i++) {
      const k = (t * 0.4 + seeded(i + 7)) % 1;
      const bx = x0 + w * seeded(i + 11) + Math.sin(t * 3 + i) * 10;
      ctx.strokeStyle = `rgba(255, 255, 255, ${1 - k})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, sy - k * 120, 8 + k * 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    drawDuck(ctx, x1 - 70, sy - 8 + Math.sin(t * 2) * 4, t);
  }
  ctx.restore();
  // Bordes del hueco: paredes de tierra y un poco de hierba.
  for (const [ex, dir] of [[x0, 1], [x1, -1]]) {
    ctx.fillStyle = '#3e2723';
    ctx.fillRect(dir > 0 ? ex : ex - 12, base - 4, 12, H - base);
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(dir > 0 ? ex : ex - 12, base - 4, 12, 18);
  }
}

function drawWhale(ctx, x, y, spout, t) {
  ctx.save();
  ctx.translate(x, y);
  if (spout > 0) {
    ctx.fillStyle = 'rgba(179, 229, 252, 0.9)';
    const h = spout * 260;
    ctx.beginPath();
    ctx.moveTo(-14, -50);
    ctx.quadraticCurveTo(-30, -50 - h * 0.6, -60 + Math.sin(t * 20) * 6, -50 - h);
    ctx.lineTo(60 + Math.sin(t * 20) * 6, -50 - h);
    ctx.quadraticCurveTo(30, -50 - h * 0.6, 14, -50);
    ctx.fill();
  }
  ctx.fillStyle = '#5c6bc0';
  ctx.beginPath();
  ctx.ellipse(0, 0, 110, 58, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-110, -2, 220, 30);
  ctx.fillStyle = '#c5cae9';
  ctx.beginPath();
  ctx.ellipse(10, 14, 80, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, -60, -18, 9, '#ffffff');
  circle(ctx, -58, -18, 5, '#212121');
  ctx.strokeStyle = '#283593';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(-78, 0, 16, 0.2, 1.2);
  ctx.stroke();
  ctx.restore();
}

function drawSpider(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#212121';
  ctx.lineWidth = 4;
  for (let i = 0; i < 4; i++) {
    for (const s of [-1, 1]) {
      const wave = i === 0 && s === 1 ? Math.sin(t * 8) * 0.6 : 0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(s * 26, -10 + i * 8, s * 34, 6 + i * 8 - (wave ? 30 : 0) + wave * 10);
      ctx.stroke();
    }
  }
  circle(ctx, 0, 0, 20, '#424242');
  circle(ctx, -7, -4, 6, '#ffffff');
  circle(ctx, 7, -4, 6, '#ffffff');
  circle(ctx, -6, -3, 3, '#212121');
  circle(ctx, 8, -3, 3, '#212121');
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 4, 7, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawChicken(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(0, 0, 22, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 14, -16, 11, '#ffffff');
  ctx.fillStyle = '#e53935';
  ctx.beginPath();
  ctx.arc(14, -28, 5, 0, Math.PI * 2);
  ctx.arc(19, -26, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  ctx.moveTo(24, -17);
  ctx.lineTo(32 + Math.abs(Math.sin(t * 8)) * 3, -14);
  ctx.lineTo(24, -11);
  ctx.fill();
  circle(ctx, 17, -18, 2.5, '#212121');
  ctx.restore();
}

function drawBee(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.beginPath();
  ctx.ellipse(-3, -10, 7, 10 * Math.abs(Math.sin(t * 30)) + 2, -0.4, 0, Math.PI * 2);
  ctx.ellipse(5, -10, 7, 10 * Math.abs(Math.sin(t * 30 + 1)) + 2, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fdd835';
  ctx.beginPath();
  ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#212121';
  ctx.fillRect(-4, -8, 4, 16);
  ctx.fillRect(4, -8, 3, 16);
  circle(ctx, 10, -2, 2, '#212121');
  ctx.restore();
}

function drawDuck(ctx, x, y, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 2) * 0.1);
  ctx.fillStyle = '#ffeb3b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 30, 18, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 18, -20, 15, '#ffeb3b');
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  ctx.ellipse(34, -18, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 22, -24, 3, '#212121');
  ctx.restore();
}

// Capa de delante del hueco (se dibuja encima del tren): así parece que se hunde en lo que hay.
function drawPitFrontRaw(ctx, kind, x0, x1, base, H, t, st = {}) {
  const w = x1 - x0;
  const sy = base + PIT_SURFACE + 24;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0 + 12, base, w - 24, H - base);
  ctx.clip();
  const layer = (color, alpha = 1, amp = 5, speed = 2) => {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x0, H);
    for (let x = x0; x <= x1 + 10; x += 10) ctx.lineTo(x, sy + Math.sin(x * 0.05 + t * speed) * amp);
    ctx.lineTo(x1, H);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  const seeded = (i) => {
    const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    return v - Math.floor(v);
  };
  if (kind === 'volcan') layer('#ff7043', 0.95, 6, 1.6);
  else if (kind === 'mar') layer('#29b6f6', 0.8, 7, 2);
  else if (kind === 'barro') layer('#795548', 1, 3, 1);
  else if (kind === 'nieve') layer('#f5f5f5', 1, 4, 0.5);
  else if (kind === 'gelatina') layer('#66bb6a', 0.55, 6 + (st.jiggle || 0) * 22, 3 + (st.jiggle || 0) * 6);
  else if (kind === 'pajar') {
    layer('#f9a825', 1, 3, 0.6);
    ctx.strokeStyle = '#fdd835';
    ctx.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      const hx = x0 + w * seeded(i + 5);
      ctx.beginPath();
      ctx.moveTo(hx, sy - 4 + seeded(i) * 20);
      ctx.lineTo(hx + 18, sy + 6 + seeded(i) * 20);
      ctx.stroke();
    }
  } else if (kind === 'tarta') layer('#fffde7', 1, 8, 1);
  else if (kind === 'bolas') {
    const colors = ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa', '#fb8c00'];
    for (let i = 0; i < 40; i++) {
      const bx = x0 + 10 + seeded(i + 300) * (w - 20);
      const by = sy - 6 + seeded(i + 500) * 70;
      circle(ctx, bx, by, 17, colors[i % colors.length]);
      circle(ctx, bx - 5, by - 6, 5, 'rgba(255, 255, 255, 0.45)');
    }
  } else if (kind === 'miel') layer('#ffb300', 0.9, 2, 0.8);
  else if (kind === 'burbujas') {
    layer('#4fc3f7', 0.7, 4, 1.4);
    for (let i = 0; i < 14; i++) {
      const bx = x0 + 10 + seeded(i + 90) * (w - 20);
      circle(ctx, bx, sy - 4 + Math.sin(t * 2 + i) * 4, 18 + seeded(i) * 10, 'rgba(255, 255, 255, 0.95)');
    }
  } else if (kind === 'telarana') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.lineWidth = 3;
    const cx = (x0 + x1) / 2;
    const wy = base + PIT_SURFACE + Math.sin(t * 14) * (st.jiggle || 0) * 18;
    for (let i = 1; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(x0 + (w * i) / 6, base - 10);
      ctx.quadraticCurveTo(cx, wy + 40, x0 + (w * (6 - i)) / 6, H);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Tabla con el número elegido (si es el falso, se raja: crack 0..1).
function drawPlankRaw(ctx, x0, x1, base, n, crack = 0, t = 0) {
  const mid = (x0 + x1) / 2;
  const sag = crack * 26 + Math.sin(t * 30) * crack * 3;
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(mid, base);
    ctx.rotate(side * crack * 0.5);
    const a = side < 0 ? x0 - mid : 0;
    const b = side < 0 ? 0 : x1 - mid;
    fillRoundRect(ctx, a + (side < 0 ? 0 : 4 * crack), -10 + sag * 0.3, b - a - 4 * crack, 22, 6, '#a1887f');
    ctx.fillStyle = '#8d6e63';
    for (let x = a + 30; x < b - 10; x += 60) ctx.fillRect(x, -10 + sag * 0.3, 4, 22);
    ctx.restore();
  }
  if (crack < 0.3) drawNumStone(ctx, mid, base - 6, 34, n);
}

// Puente bueno: tablas, barandilla y el número en el medio.
function drawBridgeRaw(ctx, x0, x1, base, n) {
  const w = x1 - x0;
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(x0 + 20, base, 16, 80);
  ctx.fillRect(x1 - 36, base, 16, 80);
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x0 + 10, base + 60);
  ctx.quadraticCurveTo(x0 + w / 2, base + 10, x1 - 10, base + 60);
  ctx.stroke();
  for (let x = x0; x < x1; x += 34) fillRoundRect(ctx, x, base - 8, 30, 20, 4, x % 68 < 34 ? '#a1887f' : '#8d6e63');
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(x0, base - 64, 8, 58);
  ctx.fillRect(x1 - 8, base - 64, 8, 58);
  ctx.fillRect(x0, base - 64, w, 7);
  for (let x = x0 + 40; x < x1 - 20; x += 50) ctx.fillRect(x, base - 60, 5, 52);
  drawNumStone(ctx, x0 + w / 2, base - 70, 38, n);
}

// Helicóptero de rescate con su cuerda y gancho (rope: largo de la cuerda).
function drawHeliRaw(ctx, x, y, t, rope = 0) {
  ctx.save();
  ctx.translate(x, y);
  if (rope > 0) {
    ctx.strokeStyle = '#37474f';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, 40);
    ctx.lineTo(0, 40 + rope);
    ctx.stroke();
    ctx.strokeStyle = '#78909c';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, 52 + rope, 12, -Math.PI * 0.1, Math.PI * 1.1, false);
    ctx.stroke();
  }
  ctx.fillStyle = '#546e7a';
  ctx.fillRect(-50, 44, 100, 7);
  ctx.fillRect(-30, 30, 6, 16);
  ctx.fillRect(24, 30, 6, 16);
  ctx.fillStyle = '#e53935';
  ctx.beginPath();
  ctx.moveTo(40, -6);
  ctx.lineTo(140, -14);
  ctx.lineTo(140, 2);
  ctx.lineTo(40, 14);
  ctx.fill();
  circle(ctx, 140, -6, 16, '#fdd835');
  ctx.fillStyle = '#e53935';
  ctx.beginPath();
  ctx.ellipse(0, 4, 62, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b3e5fc';
  ctx.beginPath();
  ctx.ellipse(-26, -2, 26, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(10, -2, 24, 12);
  ctx.fillRect(16, -8, 12, 24);
  ctx.fillStyle = '#37474f';
  ctx.fillRect(-4, -46, 8, 16);
  const span = 120 * Math.abs(Math.cos(t * 30));
  ctx.fillRect(-span, -50, span * 2, 7);
  ctx.restore();
}

// Globos que suben al tren del cielo (nubes).
export function drawBalloonBunch(ctx, x, y, t, k = 1) {
  const colors = ['#e53935', '#fdd835', '#1e88e5', '#43a047'];
  for (let i = 0; i < 4; i++) {
    const bx = x + (i - 1.5) * 40 * k;
    const by = y - 150 - (i % 2) * 34;
    ctx.strokeStyle = 'rgba(55, 71, 79, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(bx, by + 34);
    ctx.stroke();
    drawBalloon(ctx, bx, by, 34, colors[i], t + i);
  }
}

// ---------- Panel de la pregunta ----------
// Calcula el tamaño del panel (para poder colocarlo antes de dibujar).
const CELL = 84;
export function boardSize(q) {
  const groupW = (n) => Math.min(5, n) * CELL;
  const rows = (n) => Math.ceil(n / 5);
  if (q.type === 'find') return { w: 380, h: 170 };
  if (q.type === 'count') return { w: groupW(q.answer) + 140, h: 60 + rows(q.answer) * CELL };
  if (q.type === 'next') return { w: (q.seq.length + 1) * 112 + 120, h: 170 };
  return { w: groupW(q.a) + groupW(q.b) + 290, h: 96 + Math.max(rows(q.a), rows(q.b)) * CELL };
}

// Escala para que el panel quepa en maxW de ancho y maxH de alto.
export function boardScale(q, maxW, maxH = Infinity) {
  const { w, h } = boardSize(q);
  return Math.min(1, maxW / w, maxH / h);
}

// help: { upto } → los primeros "upto" objetos se marcan con su número (contar juntos).
// Devuelve dónde ha quedado (ya escalado), con el altavoz para repetir.
export function drawBoard(ctx, q, cx, top, t, { help = null, maxW = Infinity, maxH = Infinity, dots = false } = {}) {
  const { w, h } = boardSize(q);
  const sc = boardScale(q, maxW, maxH);
  ctx.save();
  ctx.translate(cx, top);
  ctx.scale(sc, sc);
  ctx.translate(-cx, -top);
  const box = drawBoardBody(ctx, q, cx, top, t, help, w, h, dots);
  ctx.restore();
  return {
    x: cx - (w * sc) / 2, y: top, w: w * sc, h: h * sc,
    speaker: { x: cx + (box.speaker.x - cx) * sc, y: top + (box.speaker.y - top) * sc, r: box.speaker.r * sc },
  };
}

function drawBoardBody(ctx, q, cx, top, t, help, w, h, dots) {
  const x0 = cx - w / 2;
  panel(ctx, x0, top, w, h, 28, '#fffde7', { shadow: 9, ink: 3.5 });
  // Altavoz para repetir (abajo a la derecha).
  const spk = { x: x0 + w - 4, y: top + h - 4, r: 32 };
  ctx.beginPath();
  ctx.arc(spk.x, spk.y, spk.r, 0, Math.PI * 2);
  inkFill(ctx, '#29b6f6', 3);
  drawSpeaker(ctx, spk.x - 4, spk.y, 0.7, t);
  const upto = help ? help.upto : 0;
  let k = 0;
  // Cada grupo: primero los discos, luego los animales (con un solo contorno para todos, que es
  // más rápido) y encima las piedras de los que ya se han contado.
  const group = (thing, n, gx, gy) => {
    const sp = SPECIES[thing.id];
    const sc = Math.min((CELL - 12) / sp.w, (CELL - 10) / sp.h);
    const spots = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / 5);
      const col = i % 5;
      spots.push({ x: gx + col * CELL + CELL / 2, y: gy + row * CELL + CELL - 8, k: k + i, lit: k + i < upto });
    }
    k += n;
    for (const p of spots) {
      ctx.beginPath();
      ctx.arc(p.x, p.y - (sp.h * sc) / 2, CELL * 0.46, 0, Math.PI * 2);
      ctx.fillStyle = p.lit ? 'rgba(255, 235, 59, 0.85)' : 'rgba(129, 212, 250, 0.45)';
      ctx.fill();
    }
    for (const p of spots) drawAnimal(ctx, thing.id, p.x, p.y, { scale: sc });
    for (const p of spots) if (p.lit) drawNumStone(ctx, p.x + CELL * 0.32, p.y - sp.h * sc, 15, p.k + 1);
  };
  if (q.type === 'find' && dots) {
    drawDots(ctx, q.answer, cx, top + h / 2, Math.min(34, (h - 40) / (Math.ceil(q.answer / 5) * 1.25)), '#ff7043');
  } else if (q.type === 'find') {
    drawSpeaker(ctx, cx - 60, top + h / 2, 2, t);
    drawDigits(ctx, '?', cx + 70, top + h / 2, 110, '#ff7043', 'rgba(0, 0, 0, 0.25)');
  } else if (q.type === 'count') {
    group(q.thing, q.answer, x0 + 40, top + 30);
  } else if (q.type === 'next') {
    const n = q.seq.length + 1;
    for (let i = 0; i < n; i++) {
      const wx = x0 + 50 + i * 112;
      const wy = top + 40;
      const last = i === n - 1;
      const lit = help && i < Math.min(upto, n);
      if (lit) fillRoundRect(ctx, wx - 9, wy - 9, 116, 92, 18, 'rgba(255, 235, 59, 0.9)');
      fillRoundRect(ctx, wx, wy, 98, 74, 12, last ? '#ffffff' : numColor(q.seq[i]));
      ctx.lineWidth = 4;
      ctx.strokeStyle = INK;
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(wx, wy, 98, 74, 12) : ctx.rect(wx, wy, 98, 74);
      ctx.stroke();
      circle(ctx, wx + 24, wy + 86, 14, INK);
      circle(ctx, wx + 74, wy + 86, 14, INK);
      circle(ctx, wx + 24, wy + 86, 6, '#b0bec5');
      circle(ctx, wx + 74, wy + 86, 6, '#b0bec5');
      if (i < n - 1) {
        ctx.fillStyle = INK;
        ctx.fillRect(wx + 98, wy + 50, 14, 6);
        drawDigits(ctx, q.seq[i], wx + 49, wy + 38, 52);
      } else {
        drawDigits(ctx, '?', wx + 49, wy + 38 + Math.sin(t * 5) * 3, 56, '#ff7043', 'rgba(0, 0, 0, 0.2)');
      }
    }
  } else {
    const gA = x0 + 40;
    group(q.thing, q.a, gA, top + 24);
    const plusX = gA + Math.min(5, q.a) * CELL + 34;
    drawDigits(ctx, '+', plusX, top + h / 2 - 6, 64, '#ff7043', 'rgba(0, 0, 0, 0.2)');
    const gB = plusX + 34;
    group(q.thing, q.b, gB, top + 24);
    drawDigits(ctx, '=', gB + Math.min(5, q.b) * CELL + 34, top + h / 2 - 6, 64, '#ff7043', 'rgba(0, 0, 0, 0.2)');
    drawDigits(ctx, '?', gB + Math.min(5, q.b) * CELL + 92, top + h / 2 - 6, 70, '#ff7043', 'rgba(0, 0, 0, 0.2)');
    // El número de cada grupo, debajo
    drawNumStone(ctx, gA + (Math.min(5, q.a) * CELL) / 2, top + h - 30, 26, q.a);
    drawNumStone(ctx, gB + (Math.min(5, q.b) * CELL) / 2, top + h - 30, 26, q.b);
  }
  return { x: x0, y: top, w, h, speaker: spk };
}

export function drawSpeaker(ctx, x, y, s, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#0277bd';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-18, -9);
  ctx.lineTo(-8, -9);
  ctx.lineTo(6, -22);
  ctx.lineTo(6, 22);
  ctx.lineTo(-8, 9);
  ctx.lineTo(-18, 9);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 2; i++) {
    const a = 0.3 + 0.2 * Math.sin(t * 6 - i);
    ctx.globalAlpha = 0.6 + a;
    ctx.beginPath();
    ctx.arc(8, 0, 12 + i * 10, -0.8, 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------- Con contorno de cómic (cajas holgadas: lo que se salga no se ve) ----------
// El hueco es un rectángulo y lo de dentro no se sale de él: con un marco de tinta detrás basta. (Es
// grande y se mueve siempre; perfilarlo como lo demás costaba más que el resto de la pantalla.)
export function drawPit(ctx, kind, x0, x1, base, H, t, st) {
  ctx.fillStyle = INK;
  ctx.fillRect(x0 - 4, base - 18, x1 - x0 + 8, H - base + 40);
  drawPitRaw(ctx, kind, x0, x1, base, H, t, st);
}
export const drawPitFront = inkify(drawPitFrontRaw, (kind, x0, x1, base, H) => [x0 - 20, base, x1 + 20, H + 20, 4], { live: true });
export const drawPlank = inkify(drawPlankRaw, (x0, x1, base) => [x0 - 40, base - 70, x1 + 40, base + 200, 4], { live: true });
export const drawBridge = inkify(drawBridgeRaw, (x0, x1, base) => [x0 - 20, base - 130, x1 + 20, base + 100, 4], { live: true });
export const drawHeli = inkify(drawHeliRaw, (x, y, t, rope = 0) => [x - 190, y - 80, x + 190, y + 90 + rope], { shade: false, live: true });
