// Dibujos de las misiones, sorpresas y desvíos de la vía (los usa run.js).
import { SIZES } from './config.js';
import {
  FONT, fillRoundRect, circle, roundRectPath, drawBox, drawCar, drawCoin, drawFence, drawIcon,
} from './draw.js';
import { drawAnimal } from './animals.js';

export const GEM_COLORS = ['#e040fb', '#00e5ff', '#76ff03', '#ffea00', '#ff4081'];

// ---------- Misión ----------
// Dibujo de lo que pide la misión, centrado en (x, y) y de unos `size` px de alto.
export function drawMissionIcon(ctx, id, x, y, size, world) {
  ctx.save();
  ctx.translate(x, y);
  const k = size / 100;
  ctx.scale(k, k);
  if (id === 'cajas') {
    drawBox(ctx, -45, 45, 0, { w: 90, h: 90 });
  } else if (id === 'saltos') {
    drawAnimal(ctx, world.animals[0], 0, 45, { scale: 0.75 });
  } else if (id === 'coches') {
    drawCar(ctx, -60, 35, 120, 70, '#e53935');
  } else if (id === 'vallas') {
    drawFence(ctx, -42, 50, 84, 100);
  } else if (id === 'monedas') {
    drawCoin(ctx, 0, 0, 40, 0);
  } else {
    circle(ctx, 0, 0, 46, '#fdd835');
    drawIcon(ctx, 'horn', 46);
  }
  ctx.restore();
}

// Marcador pequeño de arriba a la izquierda: el dibujo y puntos (o una barra si son muchos).
export function drawMissionHud(ctx, m, x, y, world, t) {
  const many = m.goal > 6;
  const w = many ? 250 : 96 + m.goal * 34;
  const glow = m.complete ? 0.5 + 0.5 * Math.sin(t * 6) : 0;
  fillRoundRect(ctx, x, y, w, 76, 38, m.complete ? `rgba(67, 160, 71, ${0.75 + glow * 0.25})` : 'rgba(255, 255, 255, 0.85)');
  drawMissionIcon(ctx, m.id, x + 40, y + 38, 54, world);
  if (many) {
    const bx = x + 80;
    fillRoundRect(ctx, bx, y + 28, w - 100, 20, 10, '#cfd8dc');
    fillRoundRect(ctx, bx, y + 28, Math.max(20, (w - 100) * (m.done / m.goal)), 20, 10, '#fdd835');
  } else {
    for (let i = 0; i < m.goal; i++) {
      const cx = x + 92 + i * 34;
      circle(ctx, cx, y + 38, 13, i < m.done ? '#fdd835' : '#cfd8dc');
      if (i < m.done) circle(ctx, cx - 4, y + 34, 4, 'rgba(255, 255, 255, 0.7)');
    }
  }
  if (m.complete) {
    // Visto bueno.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + w - 46, y + 38);
    ctx.lineTo(x + w - 34, y + 50);
    ctx.lineTo(x + w - 14, y + 24);
    ctx.stroke();
  }
}

// Tarjeta grande del principio con la misión (k: 0 → 1 aparece; luego vuela al marcador).
export function drawMissionCard(ctx, m, cx, cy, world, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  fillRoundRect(ctx, -300, -120, 600, 240, 40, 'rgba(0, 0, 0, 0.2)');
  fillRoundRect(ctx, -300, -128, 600, 240, 40, '#ffffff');
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#fdd835';
  roundRectPath(ctx, -300, -128, 600, 240, 40);
  ctx.stroke();
  ctx.fillStyle = '#ff6f00';
  ctx.font = `900 36px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('¡MISIÓN!', 0, -88);
  drawMissionIcon(ctx, m.id, -150, 10, 120, world);
  ctx.fillStyle = '#37474f';
  ctx.font = `900 72px ${FONT}`;
  ctx.fillText(`× ${m.goal}`, 90, 14);
  ctx.restore();
}

// ---------- Dinosaurio gigante ----------
export function drawGiantDino(ctx, x, base, t, opts = {}) {
  const { running = true, alpha = 1 } = opts;
  const bob = running ? Math.abs(Math.sin(t * 9)) * 18 : 0;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.beginPath();
  ctx.ellipse(x, base + 4, 170, 22, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
  ctx.fill();
  ctx.restore();
  drawAnimal(ctx, 'dino', x, base - bob, { scale: 2.5, flip: true, walk: running, t, alpha });
}

// ---------- Oscuridad (noche y cueva) con los faros del tren ----------
// amount: 0 (nada) → 1 (noche cerrada). light: { x, y } faro; glow: { x, y, r } halo alrededor del tren.
export function createDarkness() {
  let canvas = null;
  let dctx = null;
  return {
    draw(ctx, W, H, amount, light, glow, t) {
      if (amount <= 0.01) return;
      const cw = Math.ceil(W / 2);
      const ch = Math.ceil(H / 2);
      if (!canvas) {
        canvas = document.createElement('canvas');
        dctx = canvas.getContext('2d');
      }
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
      }
      dctx.setTransform(0.5, 0, 0, 0.5, 0, 0);
      dctx.globalCompositeOperation = 'source-over';
      dctx.clearRect(0, 0, W, H);
      dctx.fillStyle = `rgba(10, 12, 45, ${0.82 * amount})`;
      dctx.fillRect(0, 0, W, H);
      dctx.globalCompositeOperation = 'destination-out';
      // Halo alrededor del tren.
      const g = dctx.createRadialGradient(glow.x, glow.y, glow.r * 0.3, glow.x, glow.y, glow.r);
      g.addColorStop(0, 'rgba(0, 0, 0, 0.9)');
      g.addColorStop(1, 'rgba(0, 0, 0, 0)');
      dctx.fillStyle = g;
      dctx.fillRect(glow.x - glow.r, glow.y - glow.r, glow.r * 2, glow.r * 2);
      // Haz de los faros hacia delante.
      const len = 1000;
      const beam = dctx.createLinearGradient(light.x, 0, light.x + len, 0);
      beam.addColorStop(0, 'rgba(0, 0, 0, 1)');
      beam.addColorStop(0.7, 'rgba(0, 0, 0, 0.8)');
      beam.addColorStop(1, 'rgba(0, 0, 0, 0)');
      dctx.fillStyle = beam;
      dctx.beginPath();
      dctx.moveTo(light.x, light.y - 20);
      dctx.lineTo(light.x + len, light.y - 330);
      dctx.lineTo(light.x + len, light.y + 260);
      dctx.lineTo(light.x, light.y + 20);
      dctx.closePath();
      dctx.fill();
      ctx.drawImage(canvas, 0, 0, W, H);
      // Un poco de luz amarilla en el haz, y estrellas arriba.
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 236, 150, ${0.14 * amount})`;
      ctx.beginPath();
      ctx.moveTo(light.x, light.y - 20);
      ctx.lineTo(light.x + len, light.y - 330);
      ctx.lineTo(light.x + len, light.y + 260);
      ctx.lineTo(light.x, light.y + 20);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      circle(ctx, light.x, light.y, 12, `rgba(255, 249, 196, ${amount})`);
    },
  };
}

export function drawNightSky(ctx, W, H, amount, t) {
  if (amount <= 0.01) return;
  ctx.save();
  for (let i = 0; i < 40; i++) {
    const sx = (i * 397) % W;
    const sy = 20 + ((i * 211) % Math.floor(H * 0.45));
    ctx.globalAlpha = amount * (0.5 + 0.5 * Math.sin(t * 3 + i));
    circle(ctx, sx, sy, i % 5 === 0 ? 4 : 2.5, '#ffffff');
  }
  // La luna.
  ctx.globalAlpha = amount;
  circle(ctx, W * 0.8, 120, 46, '#fff9c4');
  circle(ctx, W * 0.8 + 18, 108, 40, `rgba(10, 12, 45, ${0.82})`);
  ctx.restore();
}

// ---------- Desvío ----------
// Dibujos pequeños de las dos opciones (para el cartel y los botones), centrados en (0, 0), radio r.
export function drawRouteIcon(ctx, route, r) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.clip();
  if (route === 'puente') {
    ctx.fillStyle = '#81d4fa';
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.fillStyle = '#1e88e5';
    ctx.fillRect(-r, r * 0.35, 2 * r, r);
    ctx.fillStyle = '#795548';
    ctx.fillRect(-r, -r * 0.05, 2 * r, r * 0.2);
    ctx.strokeStyle = '#795548';
    ctx.lineWidth = r * 0.1;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * r * 0.4, r * 0.15);
      ctx.lineTo(i * r * 0.4 + r * 0.4, r * 0.6);
      ctx.moveTo(i * r * 0.4 + r * 0.4, r * 0.15);
      ctx.lineTo(i * r * 0.4, r * 0.6);
      ctx.stroke();
    }
  } else {
    ctx.fillStyle = '#81d4fa';
    ctx.fillRect(-r, -r, 2 * r, 2 * r);
    ctx.fillStyle = '#8d6e63';
    ctx.beginPath();
    ctx.moveTo(-r, r);
    ctx.lineTo(-r * 0.7, -r * 0.3);
    ctx.lineTo(-r * 0.1, -r * 0.8);
    ctx.lineTo(r * 0.6, -r * 0.4);
    ctx.lineTo(r, r);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a1033';
    ctx.beginPath();
    ctx.moveTo(-r * 0.45, r);
    ctx.lineTo(-r * 0.45, r * 0.1);
    ctx.arc(0, r * 0.1, r * 0.45, Math.PI, 0);
    ctx.lineTo(r * 0.45, r);
    ctx.closePath();
    ctx.fill();
    for (let i = 0; i < 3; i++) circle(ctx, -r * 0.2 + i * r * 0.2, r * 0.55 - (i % 2) * r * 0.2, r * 0.08, GEM_COLORS[i]);
  }
  ctx.restore();
}

export function drawRouteButton(ctx, b, route, t) {
  const s = b.pressed ? 0.9 : 1 + Math.sin(t * 4 + (route === 'cueva' ? 1.5 : 0)) * 0.06;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(s, s);
  circle(ctx, 0, 8, b.r, 'rgba(0, 0, 0, 0.25)');
  drawRouteIcon(ctx, route, b.r);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 0, b.r - 4, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// Cartel del desvío: un poste con dos flechas.
export function drawForkSign(ctx, x, base, t) {
  ctx.fillStyle = '#6d4c41';
  ctx.fillRect(x - 8, base - 300, 16, 300);
  const sway = Math.sin(t * 2) * 0.03;
  [['puente', -250], ['cueva', -150]].forEach(([route, dy], i) => {
    ctx.save();
    ctx.translate(x, base + dy);
    ctx.rotate(sway * (i ? -1 : 1));
    ctx.fillStyle = i ? '#8d6e63' : '#1e88e5';
    ctx.beginPath();
    ctx.moveTo(-20, -34);
    ctx.lineTo(110, -34);
    ctx.lineTo(150, 0);
    ctx.lineTo(110, 34);
    ctx.lineTo(-20, 34);
    ctx.closePath();
    ctx.fill();
    ctx.translate(55, 0);
    drawRouteIcon(ctx, route, 28);
    ctx.restore();
  });
}

// Puente: un barranco con río y un puente de madera por donde pasa la vía. (x0, x1) en pantalla.
export function drawBridgeZone(ctx, x0, x1, base, H, t) {
  const top = base + 18;
  const a = x0 + 90;
  const b = x1 - 90;
  // Barranco.
  const g = ctx.createLinearGradient(0, top, 0, H);
  g.addColorStop(0, '#80deea');
  g.addColorStop(1, '#0277bd');
  ctx.fillStyle = g;
  ctx.fillRect(a, top, b - a, H - top);
  // Río con olas (abajo del todo de la pantalla).
  const river = Math.max(top + 50, H - 48);
  ctx.fillStyle = '#1565c0';
  ctx.fillRect(a, river, b - a, H - river);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  for (let wx = a + ((t * 60) % 80); wx < b - 20; wx += 80) ctx.fillRect(wx, river + 6, 30, 5);
  // Peces que saltan del río.
  for (let i = 0; i < 3; i++) {
    const ph = (t * 0.6 + i * 0.37) % 1;
    if (ph > 0.5) continue;
    const k = ph / 0.5;
    const fx0 = a + ((i * 523) % Math.max(1, b - a - 100)) + 50 + k * 120;
    const fy = river - Math.sin(k * Math.PI) * 110;
    ctx.save();
    ctx.translate(fx0, fy);
    ctx.rotate((k - 0.5) * 2);
    ctx.fillStyle = ['#ff7043', '#ffca28', '#ec407a'][i];
    ctx.beginPath();
    ctx.ellipse(0, 0, 22, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(-34, -12);
    ctx.lineTo(-34, 12);
    ctx.fill();
    circle(ctx, 10, -3, 3, '#212121');
    ctx.restore();
  }
  // Paredes del barranco.
  ctx.fillStyle = '#6d4c41';
  for (const [ex, dir] of [[a, 1], [b, -1]]) {
    ctx.beginPath();
    ctx.moveTo(ex, top);
    for (let y = top; y <= H; y += 40) ctx.lineTo(ex + dir * (14 + ((y * 7) % 23)), y);
    ctx.lineTo(ex - dir * 40, H);
    ctx.lineTo(ex - dir * 40, top);
    ctx.closePath();
    ctx.fill();
  }
  // Puente: tablero y celosía de madera, con pilares hasta el río.
  ctx.fillStyle = '#795548';
  ctx.fillRect(x0 + 40, top - 2, x1 - x0 - 80, 22);
  ctx.strokeStyle = '#8d6e63';
  ctx.lineWidth = 9;
  const step = 110;
  const low = Math.min(top + 120, river - 6);
  for (let px = a; px < b; px += step) {
    ctx.beginPath();
    ctx.moveTo(px, top + 20);
    ctx.lineTo(px + step, low);
    ctx.moveTo(px + step, top + 20);
    ctx.lineTo(px, low);
    ctx.stroke();
  }
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(a, low - 6, b - a, 12);
  for (let px = a + 220; px < b - 100; px += 440) ctx.fillRect(px - 14, low, 28, river - low);
}

// Cueva por dentro (detrás del tren): pared de roca oscura con estalactitas.
export function drawCaveBack(ctx, x0, x1, base) {
  ctx.fillStyle = '#3e2723';
  ctx.fillRect(x0, 0, x1 - x0, base);
  ctx.fillStyle = '#4e342e';
  for (let i = 0; x0 + i * 170 < x1; i++) {
    const cx = x0 + i * 170 + 60;
    ctx.beginPath();
    ctx.ellipse(cx, base * (0.35 + ((i * 37) % 40) / 100), 70, 40, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#5d4037';
  for (let sx = x0 + 30; sx < x1 - 30; sx += 90) {
    const len = 50 + ((sx * 13) % 60);
    ctx.beginPath();
    ctx.moveTo(sx - 22, 0);
    ctx.lineTo(sx + 22, 0);
    ctx.lineTo(sx, len);
    ctx.closePath();
    ctx.fill();
  }
}

// Boca de la cueva (delante del tren): una montaña de roca en la entrada y otra en la salida.
export function drawCaveMouths(ctx, x0, x1, base) {
  for (const [ex, dir] of [[x0, 1], [x1, -1]]) {
    ctx.fillStyle = '#795548';
    ctx.beginPath();
    ctx.moveTo(ex - dir * 160, base);
    ctx.lineTo(ex - dir * 120, base * 0.45);
    ctx.lineTo(ex - dir * 40, base * 0.15);
    ctx.lineTo(ex + dir * 40, -10);
    ctx.lineTo(ex + dir * 90, -10);
    ctx.lineTo(ex + dir * 90, base * 0.32);
    ctx.quadraticCurveTo(ex + dir * 10, base * 0.36, ex + dir * 20, base);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8d6e63';
    circle(ctx, ex - dir * 70, base * 0.55, 30, '#8d6e63');
    circle(ctx, ex - dir * 30, base * 0.3, 22, '#8d6e63');
  }
}

// Gema que brilla (en la cueva vale 2 monedas).
export function drawGem(ctx, x, y, r, t, color) {
  ctx.save();
  ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 5 + x);
  circle(ctx, x, y, r * 2, color);
  ctx.restore();
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 3 + x) * 5);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.85, -r * 0.3);
  ctx.lineTo(0, r);
  ctx.lineTo(-r * 0.85, -r * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.lineTo(r * 0.3, -r * 0.3);
  ctx.lineTo(-r * 0.3, -r * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export const GEM_R = SIZES.coinR + 6;
