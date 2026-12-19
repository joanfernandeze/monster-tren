// Jefe final: un monster truck gigante que corta la vía antes de la estación.
// Hay que saltarle encima 3 veces. La lógica es pura (para las pruebas); el dibujo va al final.
import { BOSS } from './config.js';
import { circle, fillRoundRect, starPath } from './draw.js';

export function createBoss(x) {
  return { x, w: BOSS.w, h: BOSS.h, hits: 0, state: 'wait', t: 0, k: 0, from: x, to: x, laugh: 0 };
}

// Qué pasa entre el tren y el jefe: 'none' | 'block' (le corta el paso) | 'stomp' (pisotón) | 'over' (lo ha sobrevolado).
export function bossContact(boss, { front, back, alt }) {
  if (boss.state === 'defeated') return 'none';
  if (back > boss.x + boss.w) return 'over';
  if (front < boss.x + 10 || boss.state === 'stomped') return 'none';
  return alt >= boss.h * BOSS.stompAlt ? 'stomp' : 'block';
}

export function stompBoss(boss) {
  boss.hits += 1;
  if (boss.hits >= BOSS.hitsToWin) {
    boss.state = 'defeated';
    return 'defeated';
  }
  boss.state = 'stomped';
  boss.from = boss.x;
  boss.to = boss.x + BOSS.retreat;
  boss.k = 0;
  return 'stomped';
}

export function updateBoss(boss, dt) {
  boss.t += dt;
  boss.laugh = Math.max(0, boss.laugh - dt);
  if (boss.state === 'stomped') {
    boss.k = Math.min(1, boss.k + dt / BOSS.retreatTime);
    const e = 1 - (1 - boss.k) ** 2;
    boss.x = boss.from + (boss.to - boss.from) * e;
    if (boss.k >= 1) {
      boss.x = boss.to;
      boss.state = 'wait';
    }
  }
}

// Si el tren lo ha saltado entero, se vuelve a poner delante (y se ríe).
export function jumpInFront(boss, front) {
  boss.x = front + 250;
  boss.laugh = 1;
}

// ---------- Dibujo ----------
// (x, base): esquina inferior izquierda. Mira a la izquierda, hacia el tren.
export function drawBoss(ctx, boss, x, base) {
  const { w, h, t } = boss;
  const stomped = boss.state === 'stomped';
  const squash = stomped ? Math.sin(boss.k * Math.PI) * 0.35 : 0;
  const laughing = boss.laugh > 0;
  const shakeX = laughing ? Math.sin(t * 40) * 4 : 0;
  const bounce = stomped ? 0 : Math.abs(Math.sin(t * 3)) * 8;
  const r = h * 0.3;

  ctx.save();
  ctx.translate(x + w / 2 + shakeX, base);
  // Ruedas gigantes (no se aplastan).
  for (const wx of [-w * 0.3, w * 0.3]) {
    circle(ctx, wx, -r, r, '#212121');
    circle(ctx, wx, -r, r * 0.55, '#e040fb');
    circle(ctx, wx, -r, r * 0.22, '#212121');
  }
  ctx.translate(0, -r * 1.2 - bounce);
  ctx.scale(1 + squash * 0.5, 1 - squash);
  // Carrocería
  fillRoundRect(ctx, -w / 2, -h * 0.42, w, h * 0.42, 26, '#7b1fa2');
  fillRoundRect(ctx, -w * 0.05, -h * 0.75, w * 0.45, h * 0.38, 20, '#7b1fa2');
  fillRoundRect(ctx, w * 0.03, -h * 0.68, w * 0.3, h * 0.22, 10, '#e1f5fe');
  // Llamas pintadas
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const fx0 = w * 0.05 + i * w * 0.1;
    ctx.moveTo(fx0, -h * 0.08);
    ctx.quadraticCurveTo(fx0 + w * 0.06, -h * 0.2, fx0 + w * 0.02, -h * 0.34);
    ctx.quadraticCurveTo(fx0 + w * 0.1, -h * 0.2, fx0 + w * 0.09, -h * 0.08);
  }
  ctx.fill();
  // Ojos (los faros) mirando al tren
  for (const ex of [-w * 0.42, -w * 0.24]) {
    circle(ctx, ex, -h * 0.28, h * 0.1, '#ffffff');
    if (stomped) {
      ctx.strokeStyle = '#212121';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(ex - 9, -h * 0.28 - 9);
      ctx.lineTo(ex + 9, -h * 0.28 + 9);
      ctx.moveTo(ex + 9, -h * 0.28 - 9);
      ctx.lineTo(ex - 9, -h * 0.28 + 9);
      ctx.stroke();
    } else {
      circle(ctx, ex - 5, -h * 0.27, h * 0.055, '#212121');
      circle(ctx, ex - 8, -h * 0.3, h * 0.02, '#ffffff');
    }
  }
  // Boca con dientes (se abre al reírse)
  const mouth = laughing ? h * 0.13 : h * 0.07;
  fillRoundRect(ctx, -w * 0.48, -h * 0.13, w * 0.3, mouth, 8, '#311b92');
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 4; i++) {
    const tx = -w * 0.46 + i * w * 0.07;
    ctx.beginPath();
    ctx.moveTo(tx, -h * 0.13);
    ctx.lineTo(tx + w * 0.035, -h * 0.13 + mouth * 0.6);
    ctx.lineTo(tx + w * 0.07, -h * 0.13);
    ctx.fill();
  }
  ctx.restore();

  // Estrellas encima: los pisotones que le quedan. Mareado: estrellitas girando.
  const top = base - r * 1.2 - h * 0.9 - bounce;
  for (let i = 0; i < BOSS.hitsToWin; i++) {
    const sx = x + w / 2 + (i - 1) * 46;
    starPath(ctx, sx, top - 30, 18);
    ctx.fillStyle = i < BOSS.hitsToWin - boss.hits ? '#ffeb3b' : 'rgba(255, 255, 255, 0.35)';
    ctx.fill();
  }
  if (stomped) {
    for (let i = 0; i < 3; i++) {
      const a = t * 8 + (i * Math.PI * 2) / 3;
      starPath(ctx, x + w * 0.35 + Math.cos(a) * 60, top + 30 + Math.sin(a) * 16, 12);
      ctx.fillStyle = '#fff59d';
      ctx.fill();
    }
  }
}
