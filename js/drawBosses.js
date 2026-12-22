// Dibujo de los jefes finales (ver boss.js). (x, base): esquina inferior izquierda del jefe en la
// vía. Todos miran a la izquierda, hacia el tren.
import { BOSS } from './config.js';
import { bossHeight, BOSS_TRICKS } from './boss.js';
import { circle, fillRoundRect, starPath } from './draw.js';
import { inkify } from './comic.js';

function eyes(ctx, list, r, stomped, look = -0.4) {
  for (const [ex, ey] of list) {
    circle(ctx, ex, ey, r, '#ffffff');
    if (stomped) {
      ctx.strokeStyle = '#212121';
      ctx.lineWidth = r * 0.35;
      ctx.beginPath();
      ctx.moveTo(ex - r * 0.6, ey - r * 0.6);
      ctx.lineTo(ex + r * 0.6, ey + r * 0.6);
      ctx.moveTo(ex + r * 0.6, ey - r * 0.6);
      ctx.lineTo(ex - r * 0.6, ey + r * 0.6);
      ctx.stroke();
    } else {
      circle(ctx, ex + r * look, ey + r * 0.1, r * 0.55, '#212121');
      circle(ctx, ex + r * look - r * 0.2, ey - r * 0.15, r * 0.18, '#ffffff');
    }
  }
}

function mouth(ctx, x, y, w, open, color = '#3e2723', teeth = true) {
  fillRoundRect(ctx, x, y, w, Math.max(6, open), Math.min(10, open / 2), color);
  if (!teeth) return;
  ctx.fillStyle = '#ffffff';
  const n = Math.max(2, Math.round(w / 22));
  for (let i = 0; i < n; i++) {
    const tx = x + (i * w) / n;
    ctx.beginPath();
    ctx.moveTo(tx, y);
    ctx.lineTo(tx + w / n / 2, y + Math.min(14, open * 0.6));
    ctx.lineTo(tx + w / n, y);
    ctx.fill();
  }
}

// Camión monstruo morado (el de siempre).
function drawTruck(ctx, boss, w, h, stomped, laughing) {
  const r = h * 0.3;
  for (const wx of [-w * 0.3, w * 0.3]) {
    circle(ctx, wx, -r, r, '#212121');
    circle(ctx, wx, -r, r * 0.55, '#e040fb');
    circle(ctx, wx, -r, r * 0.22, '#212121');
  }
  ctx.translate(0, -r * 1.2);
  fillRoundRect(ctx, -w / 2, -h * 0.42, w, h * 0.42, 26, '#7b1fa2');
  fillRoundRect(ctx, -w * 0.05, -h * 0.75, w * 0.45, h * 0.38, 20, '#7b1fa2');
  fillRoundRect(ctx, w * 0.03, -h * 0.68, w * 0.3, h * 0.22, 10, '#e1f5fe');
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const fx0 = w * 0.05 + i * w * 0.1;
    ctx.moveTo(fx0, -h * 0.08);
    ctx.quadraticCurveTo(fx0 + w * 0.06, -h * 0.2, fx0 + w * 0.02, -h * 0.34);
    ctx.quadraticCurveTo(fx0 + w * 0.1, -h * 0.2, fx0 + w * 0.09, -h * 0.08);
  }
  ctx.fill();
  eyes(ctx, [[-w * 0.42, -h * 0.28], [-w * 0.24, -h * 0.28]], h * 0.1, stomped);
  mouth(ctx, -w * 0.48, -h * 0.13, w * 0.3, laughing ? h * 0.13 : h * 0.07, '#311b92');
}

// Oso gigante: tapado con las patas hasta que suena la bocina.
function drawBear(ctx, boss, w, h, stomped, laughing) {
  const brown = '#795548';
  const dark = '#5d4037';
  // Patas de atrás y cuerpo
  circle(ctx, w * 0.32, -h * 0.12, h * 0.16, dark);
  circle(ctx, -w * 0.05, -h * 0.12, h * 0.16, dark);
  ctx.beginPath();
  ctx.ellipse(w * 0.12, -h * 0.42, w * 0.38, h * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = brown;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w * 0.05, -h * 0.36, w * 0.2, h * 0.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#a1887f';
  ctx.fill();
  // Cabeza
  const hx = -w * 0.28;
  const hy = -h * 0.68;
  circle(ctx, hx - h * 0.2, hy - h * 0.22, h * 0.1, brown);
  circle(ctx, hx + h * 0.2, hy - h * 0.22, h * 0.1, brown);
  circle(ctx, hx - h * 0.2, hy - h * 0.22, h * 0.05, '#d7ccc8');
  circle(ctx, hx + h * 0.2, hy - h * 0.22, h * 0.05, '#d7ccc8');
  circle(ctx, hx, hy, h * 0.27, brown);
  ctx.beginPath();
  ctx.ellipse(hx - h * 0.08, hy + h * 0.08, h * 0.15, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#d7ccc8';
  ctx.fill();
  circle(ctx, hx - h * 0.16, hy + h * 0.03, h * 0.05, '#212121');
  mouth(ctx, hx - h * 0.16, hy + h * 0.12, h * 0.18, laughing ? h * 0.1 : h * 0.04, '#3e2723', false);
  if (boss.guard && !stomped) {
    // Patas delante de los ojos.
    for (const px of [hx - h * 0.14, hx + h * 0.12]) {
      circle(ctx, px, hy - h * 0.06, h * 0.12, dark);
      for (let i = 0; i < 3; i++) circle(ctx, px - h * 0.07 + i * h * 0.07, hy - h * 0.16, h * 0.035, '#3e2723');
    }
  } else {
    eyes(ctx, [[hx - h * 0.14, hy - h * 0.07], [hx + h * 0.06, hy - h * 0.07]], h * 0.065, stomped);
    // Patas abajo, sorprendido.
    circle(ctx, -w * 0.3, -h * 0.18, h * 0.12, dark);
    circle(ctx, -w * 0.08, -h * 0.18, h * 0.12, dark);
  }
}

// Cactus con pinchos que salen y se esconden.
function drawCactus(ctx, boss, w, h, stomped, laughing) {
  const green = '#43a047';
  const dark = '#2e7d32';
  // Maceta
  fillRoundRect(ctx, -w * 0.25, -h * 0.22, w * 0.5, h * 0.22, 10, '#e65100');
  fillRoundRect(ctx, -w * 0.29, -h * 0.26, w * 0.58, h * 0.08, 8, '#ff8a65');
  // Brazos
  fillRoundRect(ctx, -w * 0.46, -h * 0.78, w * 0.13, h * 0.4, 20, green);
  fillRoundRect(ctx, -w * 0.46, -h * 0.46, w * 0.3, h * 0.12, 18, green);
  fillRoundRect(ctx, w * 0.34, -h * 0.92, w * 0.13, h * 0.45, 20, green);
  fillRoundRect(ctx, w * 0.16, -h * 0.55, w * 0.3, h * 0.12, 18, green);
  // Tronco
  fillRoundRect(ctx, -w * 0.18, -h * 1.05, w * 0.36, h * 0.85, w * 0.18, green);
  ctx.strokeStyle = dark;
  ctx.lineWidth = 4;
  for (const lx of [-w * 0.07, w * 0.07]) {
    ctx.beginPath();
    ctx.moveTo(lx, -h * 0.98);
    ctx.lineTo(lx, -h * 0.3);
    ctx.stroke();
  }
  // Pinchos
  const out = boss.guard ? 1 : 0.25;
  ctx.strokeStyle = boss.guard ? '#fff176' : '#c5e1a5';
  ctx.lineWidth = boss.guard ? 5 : 3;
  ctx.beginPath();
  const spike = (sx, sy, a) => {
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(a) * 26 * out, sy + Math.sin(a) * 26 * out);
  };
  for (let i = 0; i < 7; i++) {
    const sy = -h * 0.35 - i * h * 0.1;
    spike(-w * 0.18, sy, Math.PI + 0.3);
    spike(w * 0.18, sy, -0.3);
  }
  for (let i = 0; i < 5; i++) spike(-w * 0.12 + i * w * 0.06, -h * 1.04, -Math.PI / 2 + (i - 2) * 0.3);
  spike(-w * 0.4, -h * 0.78, -Math.PI / 2);
  spike(w * 0.4, -h * 0.92, -Math.PI / 2);
  ctx.stroke();
  // Flor rosa arriba
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    circle(ctx, Math.cos(a) * 12, -h * 1.07 + Math.sin(a) * 12, 10, '#f06292');
  }
  circle(ctx, 0, -h * 1.07, 8, '#ffeb3b');
  eyes(ctx, [[-w * 0.1, -h * 0.78], [w * 0.04, -h * 0.78]], h * 0.065, stomped);
  mouth(ctx, -w * 0.11, -h * 0.64, w * 0.16, laughing || boss.guard ? h * 0.08 : h * 0.03, '#1b5e20', false);
}

// Gorila que tira cocos.
function drawGorilla(ctx, boss, w, h, stomped, laughing) {
  const fur = '#455a64';
  const skin = '#8d6e63';
  circle(ctx, w * 0.25, -h * 0.13, h * 0.15, fur);
  circle(ctx, -w * 0.02, -h * 0.13, h * 0.15, fur);
  ctx.beginPath();
  ctx.ellipse(w * 0.12, -h * 0.48, w * 0.34, h * 0.38, -0.15, 0, Math.PI * 2);
  ctx.fillStyle = fur;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(w * 0.02, -h * 0.42, w * 0.17, h * 0.22, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#78909c';
  ctx.fill();
  // Brazo que tira (arriba al lanzar)
  const up = boss.throwT > 0 ? 1 : 0;
  ctx.save();
  ctx.translate(-w * 0.12, -h * 0.62);
  ctx.rotate(up ? -2.2 : -0.4);
  fillRoundRect(ctx, -16, 0, 32, h * 0.5, 16, fur);
  circle(ctx, 0, h * 0.52, 20, skin);
  if (!up && !stomped) circle(ctx, 0, h * 0.62, BOSS_TRICKS.shotR, '#6d4c41'); // coco en la mano
  ctx.restore();
  // Cabeza
  const hx = -w * 0.22;
  const hy = -h * 0.8;
  circle(ctx, hx, hy, h * 0.22, fur);
  ctx.beginPath();
  ctx.ellipse(hx - h * 0.04, hy + h * 0.06, h * 0.16, h * 0.13, 0, 0, Math.PI * 2);
  ctx.fillStyle = skin;
  ctx.fill();
  eyes(ctx, [[hx - h * 0.1, hy - h * 0.05], [hx + h * 0.05, hy - h * 0.05]], h * 0.05, stomped);
  mouth(ctx, hx - h * 0.12, hy + h * 0.08, h * 0.16, laughing ? h * 0.08 : h * 0.03, '#3e2723', false);
  // Pecho que golpea
  if (laughing) {
    circle(ctx, w * 0.0, -h * 0.5, 18, fur);
    circle(ctx, w * 0.16, -h * 0.5, 18, fur);
  }
}

// Cangrejo gigante que anda de lado.
function drawCrab(ctx, boss, w, h, stomped, laughing) {
  const red = '#e53935';
  const t = boss.t;
  // Patas
  ctx.strokeStyle = '#c62828';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = Math.sin(t * 8 + i) * 0.25;
    for (const side of [-1, 1]) {
      const lx = side * w * (0.18 + i * 0.08);
      ctx.beginPath();
      ctx.moveTo(lx, -h * 0.3);
      ctx.lineTo(lx + side * 26, -h * 0.18 + a * 20);
      ctx.lineTo(lx + side * 36, 0);
      ctx.stroke();
    }
  }
  // Cuerpo
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.38, w * 0.4, h * 0.24, 0, 0, Math.PI * 2);
  ctx.fillStyle = red;
  ctx.fill();
  for (let i = 0; i < 5; i++) circle(ctx, -w * 0.2 + i * w * 0.1, -h * 0.5, 7, '#ff8a80');
  // Pinzas (se abren y se cierran)
  const snap = Math.abs(Math.sin(t * 5)) * 0.5;
  for (const side of [-1, 1]) {
    const cx = side * w * 0.46;
    const cy = -h * 0.78;
    ctx.strokeStyle = red;
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(side * w * 0.3, -h * 0.45);
    ctx.lineTo(cx, cy + 30);
    ctx.stroke();
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = red;
    ctx.beginPath();
    ctx.arc(0, 0, 34, Math.PI * 0.5 + snap, Math.PI * 2.5 - snap);
    ctx.lineTo(0, 0);
    ctx.fill();
    ctx.restore();
  }
  // Ojos en palitos
  ctx.strokeStyle = '#c62828';
  ctx.lineWidth = 8;
  for (const ex of [-w * 0.12, w * 0.02]) {
    ctx.beginPath();
    ctx.moveTo(ex, -h * 0.55);
    ctx.lineTo(ex, -h * 0.75);
    ctx.stroke();
  }
  eyes(ctx, [[-w * 0.12, -h * 0.78], [w * 0.02, -h * 0.78]], h * 0.08, stomped);
  mouth(ctx, -w * 0.12, -h * 0.36, w * 0.14, laughing ? h * 0.08 : h * 0.03, '#b71c1c', false);
}

// Muñeco de nieve: más pequeño con cada pisotón.
function drawSnowman(ctx, boss, w, h, stomped, laughing) {
  const hh = bossHeight(boss);
  const r1 = hh * 0.24;
  const r2 = hh * 0.17;
  const r3 = hh * 0.13;
  const y1 = -r1;
  const y2 = y1 - r1 - r2 * 0.7;
  const y3 = y2 - r2 - r3 * 0.7;
  for (const [y, r] of [[y1, r1], [y2, r2], [y3, r3]]) circle(ctx, 0, y, r + 4, '#90caf9'); // borde azulado
  for (const [y, r] of [[y1, r1], [y2, r2], [y3, r3]]) {
    circle(ctx, 0, y, r, '#ffffff');
    circle(ctx, r * 0.25, y + r * 0.1, r * 0.85, '#eceff1');
    circle(ctx, -r * 0.1, y - r * 0.1, r * 0.75, '#ffffff');
  }
  for (let i = 0; i < 3; i++) circle(ctx, -r2 * 0.4, y2 - r2 * 0.4 + i * r2 * 0.4, 6, '#37474f');
  // Brazos de palo (uno levantado al tirar)
  ctx.strokeStyle = '#6d4c41';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-r2 * 0.8, y2);
  const up = boss.throwT > 0;
  ctx.lineTo(-r2 * 2, up ? y2 - r2 * 1.6 : y2 - r2 * 0.4);
  ctx.moveTo(r2 * 0.8, y2);
  ctx.lineTo(r2 * 2, y2 - r2 * 0.8);
  ctx.stroke();
  if (!up && !stomped) circle(ctx, -r2 * 2.1, y2 - r2 * 0.5, 18, '#e3f2fd'); // bola en la mano
  // Cara
  eyes(ctx, [[-r3 * 0.55, y3 - r3 * 0.2], [r3 * 0.05, y3 - r3 * 0.2]], r3 * 0.2, stomped);
  ctx.fillStyle = '#ff7043';
  ctx.beginPath();
  ctx.moveTo(-r3 * 0.25, y3 + r3 * 0.05);
  ctx.lineTo(-r3 * 1.3, y3 + r3 * 0.2);
  ctx.lineTo(-r3 * 0.25, y3 + r3 * 0.3);
  ctx.fill();
  for (let i = 0; i < 4; i++) circle(ctx, -r3 * 0.6 + i * r3 * 0.25, y3 + r3 * (laughing ? 0.6 : 0.5) + Math.sin(i) * 2, 4, '#37474f');
  // Sombrero
  fillRoundRect(ctx, -r3 * 1.1, y3 - r3 * 0.95, r3 * 2.2, r3 * 0.25, 5, '#263238');
  fillRoundRect(ctx, -r3 * 0.7, y3 - r3 * 1.9, r3 * 1.4, r3 * 1.05, 6, '#263238');
  ctx.fillStyle = '#e53935';
  ctx.fillRect(-r3 * 0.7, y3 - r3 * 1.15, r3 * 1.4, r3 * 0.22);
  // Bufanda
  fillRoundRect(ctx, -r2 * 0.9, y2 - r2 * 0.85, r2 * 1.8, r2 * 0.3, 8, '#1e88e5');
  fillRoundRect(ctx, r2 * 0.3, y2 - r2 * 0.7, r2 * 0.3, r2 * 0.9, 6, '#1e88e5');
}

// Gominola gigante que bota.
function drawJelly(ctx, boss, w, h, stomped, laughing) {
  const squash = boss.lift < 8 && boss.state === 'wait' ? 0.12 : 0;
  ctx.scale(1 + squash, 1 - squash);
  ctx.globalAlpha = 0.92;
  const body = '#ec407a';
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.4, w * 0.36, h * 0.4, 0, 0, Math.PI * 2);
  ctx.fillStyle = body;
  ctx.fill();
  circle(ctx, -w * 0.25, -h * 0.82, h * 0.13, body);
  circle(ctx, w * 0.25, -h * 0.82, h * 0.13, body);
  circle(ctx, -w * 0.33, -h * 0.25, h * 0.12, body);
  circle(ctx, w * 0.33, -h * 0.25, h * 0.12, body);
  ctx.globalAlpha = 1;
  circle(ctx, -w * 0.15, -h * 0.62, h * 0.1, 'rgba(255, 255, 255, 0.55)');
  circle(ctx, -w * 0.08, -h * 0.5, h * 0.04, 'rgba(255, 255, 255, 0.6)');
  eyes(ctx, [[-w * 0.16, -h * 0.5], [w * 0.04, -h * 0.5]], h * 0.08, stomped);
  mouth(ctx, -w * 0.12, -h * 0.34, w * 0.16, laughing ? h * 0.1 : h * 0.04, '#880e4f', false);
  // Pepitas de azúcar
  ctx.fillStyle = '#fff59d';
  for (let i = 0; i < 6; i++) ctx.fillRect(-w * 0.25 + i * w * 0.09, -h * 0.15 - (i % 2) * h * 0.12, 8, 4);
}

// Platillo volante con su rayo.
function drawUfo(ctx, boss, w, h, stomped, laughing) {
  const t = boss.t;
  // Rayo hasta la vía (por eso no se puede pasar por debajo)
  const g = ctx.createLinearGradient(0, -h * 0.35, 0, boss.lift);
  g.addColorStop(0, 'rgba(255, 241, 118, 0.65)');
  g.addColorStop(1, 'rgba(255, 241, 118, 0.15)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, -h * 0.3);
  ctx.lineTo(w * 0.2, -h * 0.3);
  ctx.lineTo(w * 0.45, boss.lift);
  ctx.lineTo(-w * 0.45, boss.lift);
  ctx.fill();
  // Cúpula con el marciano
  ctx.beginPath();
  ctx.arc(0, -h * 0.5, w * 0.22, Math.PI, 0);
  ctx.fillStyle = 'rgba(178, 235, 242, 0.85)';
  ctx.fill();
  circle(ctx, 0, -h * 0.55, w * 0.11, '#76ff03');
  ctx.strokeStyle = '#76ff03';
  ctx.lineWidth = 5;
  for (const ax of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(ax * w * 0.05, -h * 0.63);
    ctx.lineTo(ax * w * 0.09, -h * 0.75);
    ctx.stroke();
    circle(ctx, ax * w * 0.09, -h * 0.76, 6, '#ffeb3b');
  }
  eyes(ctx, [[-w * 0.06, -h * 0.57], [w * 0.03, -h * 0.57]], h * 0.045, stomped);
  mouth(ctx, -w * 0.04, -h * 0.5, w * 0.07, laughing ? h * 0.05 : h * 0.02, '#1b5e20', false);
  // Platillo
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.42, w * 0.5, h * 0.14, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#90a4ae';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.46, w * 0.5, h * 0.08, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#cfd8dc';
  ctx.fill();
  for (let i = 0; i < 7; i++) {
    const on = Math.sin(t * 8 + i) > 0;
    circle(ctx, -w * 0.4 + i * w * 0.133, -h * 0.38, 9, on ? ['#ff1744', '#ffea00', '#00e5ff'][i % 3] : '#546e7a');
  }
}

const DRAW = { truck: drawTruck, bear: drawBear, cactus: drawCactus, gorilla: drawGorilla, crab: drawCrab, snowman: drawSnowman, jelly: drawJelly, ufo: drawUfo };

// Solo el jefe (sin las estrellas de encima): para el álbum de cromos.
function drawBossFigureRaw(ctx, boss, x, base) {
  ctx.save();
  ctx.translate(x + boss.w / 2, base - boss.lift);
  (DRAW[boss.kind] || drawTruck)(ctx, boss, boss.w, boss.h, false, false);
  ctx.restore();
}

function drawBossRaw(ctx, boss, x, base) {
  const { w, h, t } = boss;
  const stomped = boss.state === 'stomped';
  const squash = stomped ? Math.sin(boss.k * Math.PI) * 0.35 : 0;
  const laughing = boss.laugh > 0;
  const shakeX = laughing ? Math.sin(t * 40) * 4 : 0;
  const bounce = stomped || boss.kind === 'jelly' || boss.kind === 'ufo' ? 0 : Math.abs(Math.sin(t * 3)) * 6;
  const by = base - boss.lift;
  // Sombra en la vía si está en el aire.
  if (boss.lift > 5) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, base - 4, w * 0.4 * (1 - Math.min(0.5, boss.lift / 400)), 12, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.save();
  ctx.translate(x + w / 2 + shakeX, by - bounce);
  ctx.scale(1 + squash * 0.5, 1 - squash);
  (DRAW[boss.kind] || drawTruck)(ctx, boss, w, h, stomped, laughing);
  ctx.restore();

  // Estrellas encima: los pisotones que le quedan. Mareado: estrellitas girando.
  const tall = { cactus: 1.15, snowman: 1.3 }[boss.kind] || 1;
  const top = by - bossHeight(boss) * tall - bounce - 40;
  for (let i = 0; i < BOSS.hitsToWin; i++) {
    const sx = x + w / 2 + (i - 1) * 46;
    starPath(ctx, sx, top - 30, 18);
    ctx.fillStyle = i < BOSS.hitsToWin - boss.hits ? '#ffeb3b' : 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
  }
  if (stomped) {
    for (let i = 0; i < 3; i++) {
      const a = t * 8 + (i * Math.PI * 2) / 3;
      starPath(ctx, x + w * 0.35 + Math.cos(a) * 60, top + 50 + Math.sin(a) * 16, 12);
      ctx.fillStyle = '#fff59d';
      ctx.fill();
    }
  }
}

// Cocos y bolas de nieve. (x, y): centro en pantalla.
function drawShotRaw(ctx, sh, x, y) {
  const r = BOSS_TRICKS.shotR;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(sh.rot);
  if (sh.kind === 'coconut') {
    circle(ctx, 0, 0, r, '#6d4c41');
    circle(ctx, -r * 0.3, -r * 0.3, r * 0.35, '#8d6e63');
    for (const [cx, cy] of [[r * 0.25, -r * 0.1], [r * 0.05, r * 0.3], [r * 0.45, r * 0.25]]) circle(ctx, cx, cy, r * 0.12, '#3e2723');
  } else {
    circle(ctx, 0, 0, r, '#ffffff');
    circle(ctx, r * 0.2, r * 0.2, r * 0.7, '#e3f2fd');
    circle(ctx, -r * 0.3, -r * 0.3, r * 0.3, '#ffffff');
  }
  ctx.restore();
}

// ---------- Con contorno de cómic ----------
const bossBox = (boss, x, base) => {
  const top = base - boss.lift - bossHeight(boss) * 1.4 - 160;
  return [x - 90, top, x + boss.w + 90, base + 20];
};
export const drawBossFigure = inkify(drawBossFigureRaw, bossBox, { shade: true, live: true });
export const drawBoss = inkify(drawBossRaw, bossBox, { shade: true, live: true });
export const drawShot = inkify(drawShotRaw, (sh, x, y) => {
  const r = BOSS_TRICKS.shotR * 1.5 + 12;
  return [x - r, y - r, x + r, y + r, 4];
}, { live: true });
