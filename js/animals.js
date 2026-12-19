// Animales que cruzan la vía. Se dibujan mirando a la izquierda (hacia el tren),
// con las patas en y = 0 y centrados en x = 0. Nunca se les hace daño: solo se apartan.
import { circle } from './draw.js';

function eye(ctx, x, y, r, closed) {
  if (closed) {
    ctx.strokeStyle = '#212121';
    ctx.lineWidth = Math.max(2, r * 0.35);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y - r * 0.2, r * 0.7, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    return;
  }
  circle(ctx, x, y, r, '#ffffff');
  circle(ctx, x - r * 0.3, y, r * 0.55, '#212121');
  circle(ctx, x - r * 0.45, y - r * 0.25, r * 0.2, '#ffffff');
}

// Patas: rectángulos que giran desde la cadera; las de cada par se mueven al revés.
function legs(ctx, xs, hipY, len, w, color, hoof, swing) {
  xs.forEach((lx, i) => {
    ctx.save();
    ctx.translate(lx, hipY);
    ctx.rotate((i % 2 ? 1 : -1) * swing);
    ctx.fillStyle = color;
    ctx.fillRect(-w / 2, 0, w, len);
    if (hoof) {
      ctx.fillStyle = hoof;
      ctx.fillRect(-w / 2, len - 7, w, 7);
    }
    ctx.restore();
  });
}

function ellipse(ctx, x, y, rx, ry, color, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

const DRAW = {
  vaca(ctx, swing, closed) {
    legs(ctx, [-46, -26, 30, 50], -40, 40, 14, '#fafafa', '#5d4037', swing);
    ctx.strokeStyle = '#fafafa';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(60, -70);
    ctx.quadraticCurveTo(76, -60, 70, -40);
    ctx.stroke();
    circle(ctx, 70, -38, 7, '#212121');
    ellipse(ctx, 5, -60, 60, 31, '#fafafa');
    ellipse(ctx, 22, -68, 15, 11, '#212121');
    ellipse(ctx, -12, -50, 11, 8, '#212121');
    ellipse(ctx, 42, -52, 9, 7, '#212121');
    ellipse(ctx, 22, -31, 11, 7, '#f8bbd0');
    // Cabeza
    ctx.fillStyle = '#fff8e1';
    for (const hx of [-66, -46]) {
      ctx.beginPath();
      ctx.moveTo(hx - 5, -92);
      ctx.lineTo(hx, -108);
      ctx.lineTo(hx + 5, -92);
      ctx.closePath();
      ctx.fill();
    }
    ellipse(ctx, -80, -86, 12, 6, '#bdbdbd', -0.3);
    ellipse(ctx, -32, -86, 12, 6, '#bdbdbd', 0.3);
    ellipse(ctx, -56, -76, 24, 22, '#fafafa');
    ellipse(ctx, -64, -60, 20, 14, '#f8bbd0');
    circle(ctx, -71, -60, 3.5, '#ad1457');
    circle(ctx, -58, -60, 3.5, '#ad1457');
    eye(ctx, -62, -82, 6, closed);
    eye(ctx, -46, -82, 6, closed);
  },
  oveja(ctx, swing, closed) {
    legs(ctx, [-32, -16, 20, 36], -30, 30, 10, '#37474f', null, swing);
    for (const [wx, wy] of [[-30, -50], [-10, -64], [15, -64], [36, -50], [-20, -38], [5, -36], [28, -38], [2, -52], [46, -42]]) {
      circle(ctx, wx, wy, 21, '#fafafa');
    }
    ellipse(ctx, -64, -58, 12, 6, '#455a64', -0.4);
    ellipse(ctx, -34, -60, 12, 6, '#455a64', 0.4);
    ellipse(ctx, -50, -54, 16, 20, '#455a64');
    circle(ctx, -48, -74, 11, '#fafafa');
    circle(ctx, -40, -72, 8, '#fafafa');
    eye(ctx, -56, -56, 5.5, closed);
    eye(ctx, -43, -56, 5.5, closed);
    circle(ctx, -54, -42, 2.5, '#263238');
  },
  cerdo(ctx, swing, closed) {
    legs(ctx, [-30, -15, 18, 32], -24, 24, 13, '#f48fb1', null, swing);
    ctx.strokeStyle = '#f48fb1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(55, -52, 7, Math.PI, Math.PI * 2.6);
    ctx.stroke();
    ellipse(ctx, 4, -44, 50, 27, '#f8bbd0');
    ctx.fillStyle = '#f48fb1';
    for (const ex of [-52, -30]) {
      ctx.beginPath();
      ctx.moveTo(ex - 8, -64);
      ctx.lineTo(ex, -80);
      ctx.lineTo(ex + 8, -64);
      ctx.closePath();
      ctx.fill();
    }
    circle(ctx, -42, -50, 23, '#f8bbd0');
    ellipse(ctx, -63, -45, 10, 12, '#f48fb1');
    circle(ctx, -65, -49, 2.5, '#ad1457');
    circle(ctx, -65, -41, 2.5, '#ad1457');
    eye(ctx, -48, -58, 5, closed);
    eye(ctx, -35, -58, 5, closed);
  },
  pinguino(ctx, swing, closed) {
    ctx.rotate(swing * 0.4); // anda de lado a lado
    ellipse(ctx, -12, -4, 13, 6, '#ff9800');
    ellipse(ctx, 12, -4, 13, 6, '#ff9800');
    ellipse(ctx, 0, -46, 31, 43, '#263238');
    ellipse(ctx, -7, -40, 21, 32, '#fafafa');
    ellipse(ctx, 24, -48, 9, 24, '#263238', -0.25);
    ctx.fillStyle = '#ff9800';
    ctx.beginPath();
    ctx.moveTo(-18, -70);
    ctx.lineTo(-38, -64);
    ctx.lineTo(-18, -58);
    ctx.closePath();
    ctx.fill();
    eye(ctx, -14, -76, 6, closed);
    eye(ctx, 0, -76, 6, closed);
    circle(ctx, -22, -56, 5, 'rgba(244, 143, 177, 0.8)');
  },
  dino(ctx, swing, closed) {
    legs(ctx, [-34, -18, 28, 44], -36, 36, 18, '#388e3c', null, swing);
    ctx.fillStyle = '#66bb6a';
    ctx.beginPath();
    ctx.moveTo(50, -72);
    ctx.quadraticCurveTo(90, -60, 96, -30);
    ctx.quadraticCurveTo(70, -46, 46, -40);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ff9800';
    for (let i = 0; i < 5; i++) {
      const px = -22 + i * 18;
      ctx.beginPath();
      ctx.moveTo(px - 9, -78 + Math.abs(i - 2) * 3);
      ctx.lineTo(px, -98 + Math.abs(i - 2) * 5);
      ctx.lineTo(px + 9, -78 + Math.abs(i - 2) * 3);
      ctx.closePath();
      ctx.fill();
    }
    ellipse(ctx, 10, -58, 56, 30, '#66bb6a');
    ellipse(ctx, 8, -44, 36, 14, '#c5e1a5');
    ctx.fillStyle = '#66bb6a';
    ctx.beginPath();
    ctx.moveTo(-36, -76);
    ctx.lineTo(-56, -88);
    ctx.lineTo(-48, -56);
    ctx.lineTo(-28, -48);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, -62, -90, 28, 19, '#66bb6a');
    circle(ctx, -84, -94, 2.5, '#1b5e20');
    ctx.strokeStyle = '#1b5e20';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-70, -86, 12, 0.3 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
    eye(ctx, -62, -98, 7, closed);
  },
  marciano(ctx, swing, closed) {
    legs(ctx, [-12, 12], -20, 20, 10, '#7cb342', null, swing);
    ctx.strokeStyle = '#7cb342';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-10, -70);
    ctx.lineTo(-20, -96);
    ctx.moveTo(10, -70);
    ctx.lineTo(16, -96);
    ctx.stroke();
    circle(ctx, -20, -98, 7, '#ff4081');
    circle(ctx, 16, -98, 7, '#ff4081');
    ellipse(ctx, 0, -48, 32, 32, '#aeea00');
    ellipse(ctx, 0, -36, 20, 12, '#c6ff00');
    eye(ctx, -6, -54, 14, closed);
    ctx.strokeStyle = '#33691e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(-6, -34, 8, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  },
};

// w, h: tamaño en la vía; sound: nombre del sonido; word: lo que dice en el bocadillo.
export const SPECIES = {
  vaca: { w: 140, h: 100, sound: 'moo', word: '¡MUUU!' },
  oveja: { w: 120, h: 86, sound: 'baa', word: '¡BEEE!' },
  cerdo: { w: 110, h: 76, sound: 'oink', word: '¡OINK!' },
  pinguino: { w: 76, h: 92, sound: 'squeak', word: '¡CUA!' },
  dino: { w: 150, h: 100, sound: 'roar', word: '¡GRRR!' },
  marciano: { w: 76, h: 100, sound: 'beep', word: '¡BIP BIP!' },
};

export const SPECIES_IDS = Object.keys(SPECIES);

// Dibuja un animal con las patas en (x, y).
// opts: t (tiempo), walk (mueve las patas), duck (0..1, se agacha con los ojos cerrados),
// flip (mira a la derecha), scale, rot, alpha.
export function drawAnimal(ctx, id, x, y, opts = {}) {
  const { t = 0, walk = false, duck = 0, flip = false, scale = 1, rot = 0, alpha = 1 } = opts;
  const draw = DRAW[id] || DRAW.vaca;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(scale * (flip ? -1 : 1) * (1 + duck * 0.15), scale * (1 - duck * 0.4));
  draw(ctx, walk ? Math.sin(t * 12) * 0.45 : 0, duck > 0.5);
  ctx.restore();
}
