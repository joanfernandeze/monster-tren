// Dibujos del cañón de galletas: galletas de colores y formas, monstruitos con la boca de cada forma,
// el cañón sobre su vagoneta y el panel de las series y mezclas.
import { circle, fillRoundRect, starPath, roundRectPath } from './draw.js';
import { INK, inkFill, inkStroke, panel, stamp, flatShade } from './comic.js';
import { drawDigits } from './drawNumbers.js';
import { COLORS, SIZES } from './cookies.js';

const BISCUIT = '#d9984a';
const BISCUIT_DARK = '#a86a28';

// Contorno de cada forma, centrada y de radio r más o menos.
export function shapePath(ctx, shape, r) {
  ctx.beginPath();
  if (shape === 'cuadrado') {
    const a = r * 0.86;
    roundRectPath(ctx, -a, -a, a * 2, a * 2, r * 0.18);
  } else if (shape === 'rombo') {
    ctx.moveTo(0, -r * 1.12);
    ctx.lineTo(r * 0.84, 0);
    ctx.lineTo(0, r * 1.12);
    ctx.lineTo(-r * 0.84, 0);
    ctx.closePath();
  } else if (shape === 'triangulo') {
    ctx.moveTo(0, -r * 1.02);
    ctx.lineTo(r * 1.08, r * 0.82);
    ctx.lineTo(-r * 1.08, r * 0.82);
    ctx.closePath();
  } else if (shape === 'estrella') {
    starPath(ctx, 0, r * 0.06, r * 1.16);
  } else if (shape === 'corazon') {
    ctx.moveTo(0, r * 0.98);
    ctx.bezierCurveTo(-r * 1.5, -r * 0.05, -r * 0.92, -r * 1.2, 0, -r * 0.46);
    ctx.bezierCurveTo(r * 0.92, -r * 1.2, r * 1.5, -r * 0.05, 0, r * 0.98);
    ctx.closePath();
  } else {
    ctx.arc(0, 0, r, 0, Math.PI * 2);
  }
}

// Cosas, para el reto de las sombras.
export function thingPath(ctx, id, r) {
  const m = (x, y) => ctx.moveTo(x * r, y * r);
  const l = (x, y) => ctx.lineTo(x * r, y * r);
  const q = (a, b, x, y) => ctx.quadraticCurveTo(a * r, b * r, x * r, y * r);
  const c = (a, b, d, e, x, y) => ctx.bezierCurveTo(a * r, b * r, d * r, e * r, x * r, y * r);
  const dot = (x, y, k) => {
    ctx.moveTo((x + k) * r, y * r);
    ctx.arc(x * r, y * r, k * r, 0, Math.PI * 2);
  };
  ctx.beginPath();
  if (id === 'pez') {
    m(-1, -0.02); q(-0.45, -0.86, 0.42, -0.14); l(1, -0.62); q(0.82, 0, 1, 0.62); l(0.42, 0.14); q(-0.45, 0.86, -1, -0.02);
  } else if (id === 'luna') {
    m(0.4, -0.95); c(-0.5, -0.7, -0.5, 0.7, 0.4, 0.95); c(-1.35, 1.05, -1.35, -1.05, 0.4, -0.95);
  } else if (id === 'flor') {
    for (let i = 0; i < 6; i++) dot(Math.cos((i * Math.PI) / 3) * 0.6, Math.sin((i * Math.PI) / 3) * 0.6, 0.4);
    dot(0, 0, 0.5);
  } else if (id === 'casa') {
    m(0, -1); l(1, -0.12); l(0.74, -0.12); l(0.74, 0.86); l(-0.74, 0.86); l(-0.74, -0.12); l(-1, -0.12);
  } else if (id === 'coche') {
    m(-1.05, 0.42); l(-1.05, -0.04); q(-1, -0.16, -0.66, -0.18); l(-0.42, -0.62); l(0.38, -0.62); l(0.66, -0.16); q(1.08, -0.1, 1.08, 0.1); l(1.08, 0.42);
    ctx.closePath();
    dot(-0.56, 0.46, 0.27); dot(0.56, 0.46, 0.27);
  } else if (id === 'arbol') {
    m(0, -1.05); l(0.62, -0.28); l(0.36, -0.28); l(0.84, 0.44); l(0.2, 0.44); l(0.2, 0.95); l(-0.2, 0.95); l(-0.2, 0.44); l(-0.84, 0.44); l(-0.36, -0.28); l(-0.62, -0.28);
  } else if (id === 'corona') {
    m(-0.95, 0.66); l(-0.95, -0.56); l(-0.46, 0); l(0, -0.86); l(0.46, 0); l(0.95, -0.56); l(0.95, 0.66);
  } else if (id === 'nube') {
    dot(-0.55, 0.16, 0.42); dot(0.02, -0.22, 0.55); dot(0.6, 0.12, 0.42); dot(0, 0.24, 0.42);
  } else if (id === 'mariposa') {
    m(0, -0.35); c(0.45, -1.15, 1.2, -0.75, 0.9, -0.12); c(0.8, 0.12, 0.55, 0.1, 0.42, 0.12); c(0.95, 0.35, 0.65, 0.98, 0.3, 0.8); c(0.12, 0.7, 0.05, 0.5, 0, 0.35);
    c(-0.05, 0.5, -0.12, 0.7, -0.3, 0.8); c(-0.65, 0.98, -0.95, 0.35, -0.42, 0.12); c(-0.55, 0.1, -0.8, 0.12, -0.9, -0.12); c(-1.2, -0.75, -0.45, -1.15, 0, -0.35);
  } else {
    // pera
    m(-0.08, -1); l(0.12, -1); l(0.1, -0.76); c(0.5, -0.62, 0.32, -0.2, 0.6, 0.12); c(0.95, 0.55, 0.55, 0.95, 0, 0.95); c(-0.55, 0.95, -0.95, 0.55, -0.6, 0.12); c(-0.32, -0.2, -0.5, -0.62, -0.08, -0.76);
  }
  ctx.closePath();
}

function pathOf(ctx, c, r) {
  if (c.thing) thingPath(ctx, c.thing, r);
  else shapePath(ctx, c.shape, r);
}

// Dónde van las pepitas (como en un dado, para contarlas bien).
const CHIPS = {
  1: [[0, 0]], 2: [[-0.35, 0], [0.35, 0]], 3: [[0, -0.36], [-0.36, 0.26], [0.36, 0.26]], 4: [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]],
  5: [[-0.4, -0.4], [0.4, -0.4], [0, 0], [-0.4, 0.4], [0.4, 0.4]], 6: [[-0.32, -0.46], [0.32, -0.46], [-0.32, 0], [0.32, 0], [-0.32, 0.46], [0.32, 0.46]],
  7: [[-0.32, -0.5], [0.32, -0.5], [-0.52, 0], [0, 0], [0.52, 0], [-0.32, 0.5], [0.32, 0.5]],
  8: [[-0.5, -0.36], [0, -0.52], [0.5, -0.36], [-0.28, 0.04], [0.28, 0.04], [-0.5, 0.42], [0, 0.52], [0.5, 0.42]],
  9: [[-0.44, -0.44], [0, -0.44], [0.44, -0.44], [-0.44, 0], [0, 0], [0.44, 0], [-0.44, 0.44], [0, 0.44], [0.44, 0.44]],
};

// Galleta. c: { color, shape, size, thing, chips }. o: rot, loose, hidden (con un «?»), gold.
export function drawCookie(ctx, x, y, r, c, o = {}) {
  const R = r * (c.size ? SIZES[c.size].k : 1);
  const key = `galleta|${c.thing || c.shape}|${c.color}|${Math.round(R)}|${c.chips || 0}|${o.hidden ? 1 : 0}|${o.gold ? 1 : 0}`;
  ctx.save();
  ctx.translate(x, y);
  if (o.rot) ctx.rotate(o.rot);
  if (o.k !== undefined) ctx.scale(o.k, o.k);
  stamp(ctx, key, 0, 0, [-R * 1.35, -R * 1.35, R * 1.35, R * 1.35], (g) => {
    const icing = o.hidden ? '#cfd8dc' : o.gold ? '#ffd600' : COLORS[c.color].hex;
    // Canto y galleta
    g.save();
    g.translate(R * 0.05, R * 0.09);
    pathOf(g, c, R);
    inkFill(g, BISCUIT_DARK, Math.max(2.5, R * 0.06));
    g.restore();
    pathOf(g, c, R);
    inkFill(g, BISCUIT, Math.max(2.5, R * 0.05));
    // Glaseado
    g.save();
    if (c.thing) g.scale(0.84, 0.84);
    pathOf(g, c, c.thing ? R : R * 0.8);
    g.fillStyle = icing;
    g.fill();
    g.clip();
    g.fillStyle = 'rgba(0, 0, 0, 0.12)';
    g.beginPath();
    g.ellipse(0, R * 1.05, R * 1.3, R * 0.75, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255, 255, 255, 0.55)';
    g.beginPath();
    g.ellipse(-R * 0.36, -R * 0.42, R * 0.24, R * 0.11, -0.7, 0, Math.PI * 2);
    g.fill();
    g.restore();
    if (c.chips) {
      for (const [cx, cy] of CHIPS[c.chips]) {
        g.beginPath();
        g.arc(cx * R * 0.92, cy * R * 0.92, R * 0.135, 0, Math.PI * 2);
        inkFill(g, '#5d2f12', 1.5);
        circle(g, cx * R * 0.92 - R * 0.04, cy * R * 0.92 - R * 0.05, R * 0.035, 'rgba(255,255,255,0.7)');
      }
    } else if (!o.hidden && !c.thing) {
      // Fideos de azúcar
      const cols = c.color === 'blanco' ? ['#f06292', '#4fc3f7'] : ['#ffffff', 'rgba(255,255,255,0.85)'];
      for (let i = 0; i < 7; i++) {
        const a = i * 2.4 + 0.6;
        const d = R * (0.16 + (i % 3) * 0.17);
        g.save();
        g.translate(Math.cos(a) * d, Math.sin(a) * d * 0.9 + R * 0.06);
        g.rotate(a * 1.7);
        fillRoundRect(g, -R * 0.075, -R * 0.026, R * 0.15, R * 0.052, R * 0.026, cols[i % 2]);
        g.restore();
      }
    }
    if (o.hidden) drawDigits(g, '?', 0, 0, R * 1.1, '#ff7043');
  }, { w: 0, loose: !!o.loose || o.k !== undefined });
  ctx.restore();
}

// Colores de cuerpo cuando el color no cuenta para el reto.
export const BODIES = ['#7e57c2', '#26a69a', '#ec407a', '#5c6bc0', '#8d6e63'];

// Monstruito. (x, base): centro de los pies. R: tamaño. m: { color, shape, size, thing, digit }.
// o: look (0..4, su aspecto), body (color), mouth ('open' | 'chew' | 'yuck' | 'shut'), t, jump, squash,
// glow, eye ({x, y} hacia donde mira).
export function drawMonster(ctx, x, base, R, m, o = {}) {
  const { look = 0, body = '#7e57c2', mouth = 'open', t = 0, jump = 0, squash = 0, glow = 0, eye = null, face = 1 } = o;
  const breathe = Math.sin(t * 3 + look) * 0.015;
  ctx.save();
  ctx.translate(x, base);
  // Sombra en el suelo
  ctx.beginPath();
  ctx.ellipse(0, 2, R * (0.95 - jump * 0.002), R * 0.14, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fill();
  ctx.translate(0, -jump);
  if (glow > 0) circle(ctx, 0, -R * 1.05, R * (1.35 + glow * 0.1), `rgba(255, 235, 59, ${0.5 * glow})`);
  ctx.scale(face * (1 + squash * 0.14 - breathe), 1 - squash * 0.16 + breathe);
  const chew = mouth === 'chew' ? Math.floor(t * 9) % 2 : 0;
  const hole = `${m.thing || m.shape || 'circulo'}|${m.size || 'grande'}|${m.digit || 0}`;
  stamp(ctx, `monstruo|${look}|${body}|${mouth}${chew}|${hole}|${Math.round(R)}`, 0, 0, [-R * 1.45, -R * 2.75, R * 1.45, R * 0.2], (g) => monsterFace(g, R, m, look, body, mouth, chew), {
    w: 5, loose: true, after: (g) => flatShade(g, -R * 1.4, -R * 0.42, R * 1.4, R * 0.2, 12),
  });
  // Pupilas, que siguen a la galleta.
  if (mouth !== 'yuck') {
    const ex = eye ? Math.max(-1, Math.min(1, (eye.x - x) / 300)) * face : Math.sin(t * 0.8 + look) * 0.4;
    const ey = eye ? Math.max(-1, Math.min(1, (eye.y - (base - R * 1.6)) / 250)) : 0.1;
    for (const e of eyesOf(look, R)) {
      circle(ctx, e.x + ex * e.r * 0.42, e.y + ey * e.r * 0.4, e.r * 0.5, INK);
      circle(ctx, e.x + ex * e.r * 0.42 - e.r * 0.16, e.y + ey * e.r * 0.4 - e.r * 0.18, e.r * 0.16, '#ffffff');
    }
  }
  ctx.restore();
}

function eyesOf(look, R) {
  if (look % 5 === 1) return [{ x: 0, y: -R * 1.72, r: R * 0.32 }];
  if (look % 5 === 3) return [{ x: -R * 0.46, y: -R * 1.66, r: R * 0.2 }, { x: 0, y: -R * 1.84, r: R * 0.22 }, { x: R * 0.46, y: -R * 1.66, r: R * 0.2 }];
  return [{ x: -R * 0.34, y: -R * 1.72, r: R * 0.25 }, { x: R * 0.34, y: -R * 1.72, r: R * 0.25 }];
}

function monsterFace(g, R, m, look, body, mouth, chew) {
  const k = look % 5;
  // Orejas, cuernos o antenas
  g.fillStyle = k === 0 ? '#ffca28' : body;
  if (k === 0 || k === 4) {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * R * 0.34, -R * 1.95);
      g.quadraticCurveTo(s * R * 0.62, -R * 2.2, s * R * 0.6, -R * 2.55);
      g.quadraticCurveTo(s * R * 0.92, -R * 2.2, s * R * 0.74, -R * 1.78);
      g.fill();
    }
  } else if (k === 1 || k === 3) {
    g.strokeStyle = body;
    g.lineWidth = R * 0.09;
    g.lineCap = 'round';
    for (const s of k === 1 ? [0] : [-1, 1]) {
      g.beginPath();
      g.moveTo(s * R * 0.3, -R * 2);
      g.quadraticCurveTo(s * R * 0.34, -R * 2.3, s * R * 0.52 + (s ? 0 : R * 0.12), -R * 2.42);
      g.stroke();
      circle(g, s * R * 0.52 + (s ? 0 : R * 0.12), -R * 2.46, R * 0.13, '#ffeb3b');
    }
  } else {
    for (const s of [-1, 1]) {
      g.beginPath();
      g.ellipse(s * R * 0.82, -R * 1.85, R * 0.26, R * 0.42, s * 0.6, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Brazos y pies
  g.strokeStyle = body;
  g.lineWidth = R * 0.24;
  g.lineCap = 'round';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(s * R * 0.9, -R * 0.95);
    g.quadraticCurveTo(s * R * 1.24, -R * 0.9, s * R * 1.2, -R * 0.52);
    g.stroke();
    g.beginPath();
    g.ellipse(s * R * 0.45, -R * 0.06, R * 0.34, R * 0.16, 0, 0, Math.PI * 2);
    g.fillStyle = body;
    g.fill();
  }
  // Cuerpo: una gota peluda
  g.beginPath();
  g.moveTo(-R * 0.98, -R * 0.12);
  g.bezierCurveTo(-R * 1.15, -R * 1.2, -R * 0.92, -R * 2.12, 0, -R * 2.12);
  g.bezierCurveTo(R * 0.92, -R * 2.12, R * 1.15, -R * 1.2, R * 0.98, -R * 0.12);
  const n = 7;
  for (let i = 0; i < n; i++) {
    const x0 = R * 0.98 - ((i + 0.5) * R * 1.96) / n;
    const x1 = R * 0.98 - ((i + 1) * R * 1.96) / n;
    g.quadraticCurveTo(x0, R * 0.12, x1, -R * 0.12);
  }
  g.closePath();
  g.fillStyle = body;
  g.fill();
  g.fillStyle = 'rgba(255, 255, 255, 0.22)';
  g.beginPath();
  g.ellipse(-R * 0.55, -R * 1.62, R * 0.16, R * 0.34, 0.45, 0, Math.PI * 2);
  g.fill();
  // Lunares
  if (k === 2 || k === 3) {
    g.fillStyle = 'rgba(0, 0, 0, 0.13)';
    for (const [px, py, pr] of [[0.72, -1.25, 0.12], [-0.8, -0.95, 0.1], [0.78, -0.55, 0.09], [-0.76, -0.45, 0.13]]) {
      g.beginPath();
      g.arc(px * R, py * R, pr * R, 0, Math.PI * 2);
      g.fill();
    }
  }
  // Ojos (el blanco; la pupila va aparte)
  for (const e of eyesOf(look, R)) {
    if (mouth === 'yuck') {
      g.strokeStyle = INK;
      g.lineWidth = R * 0.075;
      g.beginPath();
      g.moveTo(e.x - e.r * 0.7, e.y - e.r * 0.5);
      g.lineTo(e.x + e.r * 0.5, e.y);
      g.lineTo(e.x - e.r * 0.7, e.y + e.r * 0.5);
      g.stroke();
      continue;
    }
    g.beginPath();
    g.arc(e.x, e.y, e.r, 0, Math.PI * 2);
    inkFill(g, '#ffffff', 2.5);
  }
  // Boca
  g.save();
  g.translate(0, -R * 0.78);
  if (mouth === 'open') {
    const r = R * 0.56 * (m.size ? SIZES[m.size].k : 1);
    const c = { ...m, shape: m.shape || 'circulo' };
    pathOf(g, c, r * 1.16);
    inkFill(g, '#ffffff', 4);
    pathOf(g, c, r);
    g.fillStyle = '#3b0d2a';
    g.fill();
    if (!m.thing && !m.digit) {
      g.save();
      g.clip();
      g.fillStyle = '#e57373';
      g.beginPath();
      g.ellipse(0, r * 0.86, r * 0.62, r * 0.42, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    if (m.digit) drawDigits(g, m.digit, 0, 0, R * 0.82, '#ffeb3b');
  } else if (mouth === 'yuck') {
    g.beginPath();
    g.ellipse(0, 0, R * 0.42, R * 0.24, 0, 0, Math.PI * 2);
    inkFill(g, '#3b0d2a', 3);
    g.beginPath();
    g.ellipse(R * 0.04, R * 0.26, R * 0.2, R * 0.34, 0, 0, Math.PI * 2);
    inkFill(g, '#ef5350', 3);
  } else if (mouth === 'chew') {
    // Carrillos llenos
    for (const s of [-1, 1]) circle(g, s * R * 0.52, -R * 0.02 + chew * R * 0.05, R * 0.26, 'rgba(255, 138, 128, 0.75)');
    g.strokeStyle = INK;
    g.lineWidth = R * 0.08;
    g.lineCap = 'round';
    g.beginPath();
    if (chew) g.arc(0, -R * 0.06, R * 0.2, 0, Math.PI * 2);
    else {
      g.moveTo(-R * 0.3, 0);
      g.quadraticCurveTo(-R * 0.1, R * 0.14, 0, 0);
      g.quadraticCurveTo(R * 0.1, R * 0.14, R * 0.3, 0);
    }
    g.stroke();
  } else {
    g.strokeStyle = INK;
    g.lineWidth = R * 0.08;
    g.lineCap = 'round';
    g.beginPath();
    g.arc(0, -R * 0.2, R * 0.36, 0.35, Math.PI - 0.35);
    g.stroke();
  }
  g.restore();
}

// Vagoneta con el cañón. (x, base): centro de la vagoneta en la vía. angle: hacia dónde apunta
// (0 derecha, negativo hacia arriba). kick: 0..1, retroceso. Devuelve dónde queda la boca.
export const CANNON = { len: 165, pivotY: -122 };
export function cannonMuzzle(x, base, angle, kick = 0) {
  const d = CANNON.len + 34 - kick * 40;
  return { x: x + Math.cos(angle) * d, y: base + CANNON.pivotY + Math.sin(angle) * d };
}

export function drawCannonCar(ctx, x, base, angle, kick = 0, color = '#e53935', wheelRot = 0) {
  // Plataforma y ruedas
  stamp(ctx, 'vagoneta', x, base, [-130, -110, 130, 6], (g) => {
    fillRoundRect(g, -118, -78, 236, 30, 10, '#455a64');
    fillRoundRect(g, -100, -90, 200, 16, 6, '#8d6e63');
  }, { w: 5 });
  for (const wx of [-66, 66]) {
    ctx.save();
    ctx.translate(x + wx, base - 40);
    ctx.rotate(wheelRot);
    stamp(ctx, 'rueda-vagoneta', 0, 0, [-44, -44, 44, 44], (g) => {
      circle(g, 0, 0, 40, '#263238');
      circle(g, 0, 0, 24, '#ffca28');
      g.fillStyle = '#263238';
      for (let i = 0; i < 5; i++) {
        g.rotate((Math.PI * 2) / 5);
        g.fillRect(-3, -24, 6, 16);
      }
      circle(g, 0, 0, 8, '#263238');
    }, { w: 5 });
    ctx.restore();
  }
  // Tubo
  ctx.save();
  ctx.translate(x, base + CANNON.pivotY);
  ctx.rotate(angle);
  ctx.translate(-kick * 40, 0);
  stamp(ctx, `tubo|${color}`, 0, 0, [-90, -72, CANNON.len + 20, 72], (g) => {
    roundRectPath(g, -74, -52, CANNON.len + 74, 104, 46);
    g.fillStyle = color;
    g.fill();
    g.fillStyle = '#ffeb3b';
    for (const bx of [-18, 62, 122]) g.fillRect(bx, -52, 15, 104);
    g.fillStyle = 'rgba(255, 255, 255, 0.55)';
    roundRectPath(g, -50, -38, CANNON.len + 20, 12, 6);
    g.fill();
    g.fillStyle = 'rgba(0, 0, 0, 0.2)';
    g.fillRect(-70, 20, CANNON.len + 66, 32);
    fillRoundRect(g, CANNON.len - 22, -64, 34, 128, 14, '#ffca28');
  }, { w: 5 });
  ctx.restore();
  // Eje
  stamp(ctx, 'eje-canon', x, base + CANNON.pivotY, [-36, -36, 36, 70], (g) => {
    g.fillStyle = '#5d4037';
    g.beginPath();
    g.moveTo(-30, 60);
    g.lineTo(-20, 0);
    g.lineTo(20, 0);
    g.lineTo(30, 60);
    g.closePath();
    g.fill();
    circle(g, 0, 0, 24, '#6d4c41');
    circle(g, 0, 0, 10, '#ffca28');
  }, { w: 4 });
}

// Panel de arriba para mezclar colores o seguir una serie. Devuelve su caja.
export function drawCookieBoard(ctx, r, cx, top, t, maxW) {
  const items = r.mode === 'mix' ? 3 : r.seq.length + 1;
  const cell = Math.min(112, (maxW - 40) / items);
  const w = r.mode === 'mix' ? cell * 5 + 30 : cell * items + 40;
  const h = cell + 34;
  const x0 = cx - w / 2;
  const cy = top + h / 2;
  panel(ctx, x0, top, w, h, 26, '#fffde7', { shadow: 8, ink: 3.5 });
  const rr = cell * 0.4;
  if (r.mode === 'mix') {
    const at = (i) => x0 + 15 + cell * (i + 0.5);
    blob(ctx, at(0), cy, rr * 1.05, COLORS[r.mix.a].hex, t);
    drawDigits(ctx, '+', at(1), cy, cell * 0.62, '#ff7043');
    blob(ctx, at(2), cy, rr * 1.05, COLORS[r.mix.b].hex, t + 1);
    drawDigits(ctx, '=', at(3), cy, cell * 0.62, '#ff7043');
    drawDigits(ctx, '?', at(4), cy + Math.sin(t * 5) * 4, cell * 0.8, '#ff7043');
  } else {
    r.seq.forEach((c, i) => {
      const hop = Math.max(0, Math.sin(t * 3 - i * 0.7)) * 6;
      drawCookie(ctx, x0 + 20 + cell * (i + 0.5), cy - hop, rr, c);
    });
    const qx = x0 + 20 + cell * (items - 0.5);
    ctx.setLineDash([10, 8]);
    ctx.beginPath();
    ctx.arc(qx, cy, rr, 0, Math.PI * 2);
    inkStroke(ctx, 4);
    ctx.setLineDash([]);
    drawDigits(ctx, '?', qx, cy + Math.sin(t * 5) * 4, cell * 0.6, '#ff7043');
  }
  return { x: x0, y: top, w, h };
}

function blob(ctx, x, y, r, color, t) {
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const k = 1 + Math.sin(a * 3 + t * 2) * 0.07;
    ctx.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
  }
  ctx.closePath();
  inkFill(ctx, color, 3);
  circle(ctx, x - r * 0.32, y - r * 0.36, r * 0.18, 'rgba(255, 255, 255, 0.6)');
}
