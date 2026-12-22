// Dibujos del constructor de vías: el tablero visto desde arriba, los trozos de vía y el tren desde
// arriba. Medidas en casillas (S: tamaño de la casilla en píxeles lógicos).
import { circle, fillRoundRect, roundRectPath } from './draw.js';
import { INK, inkFill, inkStroke, panel, stamp } from './comic.js';
import { isStraight } from './rails.js';

const DEG = Math.PI / 2;

// Centro de la curva y ángulos según los lados que une.
const CURVE = {
  '01': { x: 1, y: 1, a: Math.PI }, 12: { x: 0, y: 1, a: -DEG }, 23: { x: 0, y: 0, a: 0 }, '03': { x: 1, y: 0, a: DEG },
};

// Trozo de vía dentro de una casilla de S × S con el centro en (0, 0).
function railFace(c, piece, S, world) {
  const bed = S * 0.62;
  const gauge = S * 0.17;
  const straight = isStraight(piece);
  const cu = CURVE[piece];
  if (straight && piece === '13') c.rotate(DEG);
  const line = (off) => {
    c.beginPath();
    if (straight) {
      c.moveTo(-S / 2, off);
      c.lineTo(S / 2, off);
    } else {
      c.arc((cu.x - 0.5) * S, (cu.y - 0.5) * S, S / 2 + off, cu.a, cu.a + DEG);
    }
  };
  // Lecho de piedras
  c.lineCap = 'butt';
  line(0);
  c.lineWidth = bed + 8;
  c.strokeStyle = INK;
  c.stroke();
  line(0);
  c.lineWidth = bed;
  c.strokeStyle = world.rail === 'neon' ? '#311b92' : world.rail === 'candy' ? '#fff3e0' : '#d7ccc8';
  c.stroke();
  // Traviesas
  const n = 5;
  for (let i = 0; i < n; i++) {
    const k = (i + 0.5) / n;
    c.save();
    if (straight) c.translate(-S / 2 + S * k, 0);
    else {
      const a = cu.a + DEG * k;
      c.translate((cu.x - 0.5) * S + (Math.cos(a) * S) / 2, (cu.y - 0.5) * S + (Math.sin(a) * S) / 2);
      c.rotate(a + DEG);
    }
    fillRoundRect(c, -S * 0.045, -bed * 0.42, S * 0.09, bed * 0.84, S * 0.02, world.rail === 'neon' ? '#7c4dff' : world.sleepers);
    c.restore();
  }
  // Raíles
  for (const off of [-gauge, gauge]) {
    line(off);
    c.lineWidth = S * 0.085;
    c.strokeStyle = INK;
    c.stroke();
    line(off);
    c.lineWidth = S * 0.045;
    c.strokeStyle = world.rail === 'neon' ? '#00e5ff' : world.rail === 'candy' ? '#f48fb1' : '#eceff1';
    c.stroke();
  }
}

export function drawRail(ctx, piece, cx, cy, S, world, o = {}) {
  ctx.save();
  ctx.translate(cx, cy);
  if (o.rot) ctx.rotate(o.rot);
  if (o.k !== undefined) ctx.scale(o.k, o.k);
  stamp(ctx, `via|${world.id}|${piece}|${Math.round(S)}`, 0, 0, [-S * 0.5, -S * 0.5, S * 0.5, S * 0.5], (c) => {
    c.save();
    c.beginPath();
    c.rect(-S / 2 - 0.5, -S / 2 - 0.5, S + 1, S + 1);
    c.clip();
    railFace(c, piece, S, world);
    c.restore();
  }, { w: 0, loose: o.k !== undefined });
  ctx.restore();
}

// Pieza suelta: el trozo sobre una ficha cuadrada (para verla y agarrarla bien).
export function drawRailTile(ctx, piece, cx, cy, S, world, o = {}) {
  const { lift = 0, rot = 0, k = 1, color = '#fffde7' } = o;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  ctx.scale(k, k);
  stamp(ctx, `ficha|${world.id}|${piece}|${Math.round(S)}|${color}|${lift ? 1 : 0}`, 0, 0, [-S * 0.56, -S * 0.56, S * 0.62, S * 0.66], (c) => {
    panel(c, -S * 0.5, -S * 0.5, S, S, S * 0.14, color, { shadow: lift ? S * 0.11 : S * 0.05, ink: 3 });
    c.save();
    roundRectPath(c, -S * 0.5 + 2, -S * 0.5 + 2, S - 4, S - 4, S * 0.13);
    c.clip();
    railFace(c, piece, S, world);
    c.restore();
    roundRectPath(c, -S * 0.5, -S * 0.5, S, S, S * 0.14);
    inkStroke(c, 4);
  }, { w: 0, loose: true });
  ctx.restore();
}

// Hueco donde falta un trozo.
export function drawGap(ctx, cx, cy, S, t, hot = false) {
  const k = 0.5 + 0.5 * Math.sin(t * 4);
  roundRectPath(ctx, cx - S * 0.45, cy - S * 0.45, S * 0.9, S * 0.9, S * 0.12);
  ctx.fillStyle = hot ? 'rgba(255, 235, 59, 0.85)' : `rgba(255, 255, 255, ${0.45 + k * 0.25})`;
  ctx.fill();
  ctx.setLineDash([S * 0.12, S * 0.08]);
  ctx.lineDashOffset = -t * 20;
  ctx.lineWidth = S * 0.045;
  ctx.strokeStyle = hot ? '#e65100' : INK;
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.lineDashOffset = 0;
}

// Plato giratorio debajo de una pieza que se puede girar.
export function drawTurntable(ctx, cx, cy, S, t, ok) {
  stamp(ctx, `plato|${Math.round(S)}|${ok ? 1 : 0}`, cx, cy, [-S * 0.56, -S * 0.56, S * 0.56, S * 0.6], (c) => {
    circle(c, 0, S * 0.04, S * 0.53, INK);
    c.beginPath();
    c.arc(0, 0, S * 0.5, 0, Math.PI * 2);
    inkFill(c, ok ? '#a5d6a7' : '#ffe082', 3);
  }, { w: 0 });
  if (!ok) {
    // Flechas que dan vueltas: «esto gira».
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(t * 1.2);
    ctx.strokeStyle = '#e65100';
    ctx.fillStyle = '#e65100';
    ctx.lineWidth = S * 0.035;
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i++) {
      ctx.rotate(DEG);
      ctx.beginPath();
      ctx.arc(0, 0, S * 0.44, -0.35, 0.25);
      ctx.stroke();
      ctx.save();
      ctx.rotate(0.32);
      ctx.beginPath();
      ctx.moveTo(S * 0.38, -S * 0.015);
      ctx.lineTo(S * 0.5, -S * 0.015);
      ctx.lineTo(S * 0.44, S * 0.075);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }
}

// Fondo del tablero: el suelo del mundo con cuadros suaves y marco de viñeta.
export function drawBoardGround(ctx, x, y, cols, rows, S, world) {
  const w = cols * S;
  const h = rows * S;
  stamp(ctx, `tablero|${world.id}|${cols}|${rows}|${Math.round(S)}`, x, y, [-14, -14, w + 22, h + 24], (c) => {
    panel(c, -10, -10, w + 20, h + 20, 16, world.top, { shadow: 9, ink: 4 });
    for (let r = 0; r < rows; r++) {
      for (let q = 0; q < cols; q++) {
        if ((r + q) % 2) continue;
        c.fillStyle = 'rgba(255, 255, 255, 0.13)';
        c.fillRect(q * S, r * S, S, S);
      }
    }
    // Briznas y piedrecitas
    c.fillStyle = 'rgba(0, 0, 0, 0.1)';
    for (let i = 0; i < cols * rows * 3; i++) {
      const px = ((i * 197) % 1000) / 1000;
      const py = ((i * 389 + 71) % 1000) / 1000;
      c.beginPath();
      c.ellipse(px * w, py * h, S * 0.03, S * 0.016, 0, 0, Math.PI * 2);
      c.fill();
    }
  }, { w: 0 });
}

// Tren desde arriba. kind: 'engine' | 'wagon'. S: casilla. Mira hacia la derecha.
export function drawTopTrain(ctx, kind, x, y, angle, S, colors) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const L = S * (kind === 'engine' ? 0.8 : 0.62);
  const W = S * 0.44;
  stamp(ctx, `arriba|${kind}|${Math.round(S)}|${colors.main}|${colors.accent}|${colors.dark}`, 0, 0, [-L / 2 - S * 0.1, -W * 0.72, L / 2 + S * 0.12, W * 0.72], (c) => {
    // Ruedas gigantes asomando
    for (const wx of kind === 'engine' ? [-0.3, 0.26] : [-0.27, 0.27]) {
      for (const s of [-1, 1]) fillRoundRect(c, wx * L - S * 0.12, s * W * 0.55 - S * 0.075, S * 0.24, S * 0.15, S * 0.05, '#263238');
    }
    if (kind === 'engine') {
      fillRoundRect(c, -L / 2, -W / 2, L, W, S * 0.1, colors.main);
      // Caldera, chimenea y faro
      fillRoundRect(c, -L * 0.08, -W * 0.32, L * 0.56, W * 0.64, W * 0.3, colors.dark);
      circle(c, L * 0.3, 0, W * 0.2, '#37474f');
      circle(c, L * 0.3, 0, W * 0.11, '#90a4ae');
      circle(c, L * 0.48, 0, W * 0.12, '#fff59d');
      // Techo de la cabina
      fillRoundRect(c, -L * 0.46, -W * 0.44, L * 0.36, W * 0.88, S * 0.05, colors.accent);
      c.fillStyle = 'rgba(255, 255, 255, 0.5)';
      c.fillRect(-L * 0.42, -W * 0.36, L * 0.28, W * 0.14);
    } else {
      fillRoundRect(c, -L / 2, -W / 2, L, W, S * 0.06, colors.main);
      fillRoundRect(c, -L * 0.4, -W * 0.36, L * 0.8, W * 0.72, S * 0.04, '#4e342e');
      for (let i = 0; i < 5; i++) circle(c, (-0.28 + i * 0.14) * L, (i % 2 ? 0.12 : -0.1) * W, W * 0.16, i % 2 ? '#ffd54f' : '#ffb300');
    }
  }, { w: 4 });
  ctx.restore();
}

// Salida y estación, a los lados del tablero.
export function drawDepot(ctx, x, y, S, kind, color) {
  stamp(ctx, `anden|${kind}|${Math.round(S)}|${color}`, x, y, [-S * 0.5, -S * 0.95, S * 0.5, S * 0.55], (c) => {
    if (kind === 'end') {
      // Casita de la estación
      fillRoundRect(c, -S * 0.32, -S * 0.42, S * 0.64, S * 0.5, S * 0.04, '#fff3e0');
      c.fillStyle = color;
      c.beginPath();
      c.moveTo(-S * 0.42, -S * 0.38);
      c.lineTo(0, -S * 0.78);
      c.lineTo(S * 0.42, -S * 0.38);
      c.closePath();
      c.fill();
      fillRoundRect(c, -S * 0.1, -S * 0.2, S * 0.2, S * 0.28, S * 0.03, '#6d4c41');
      circle(c, 0, -S * 0.5, S * 0.09, '#ffffff');
    } else {
      fillRoundRect(c, -S * 0.36, -S * 0.34, S * 0.72, S * 0.68, S * 0.08, '#8d6e63');
      fillRoundRect(c, -S * 0.28, -S * 0.26, S * 0.56, S * 0.52, S * 0.05, '#a1887f');
    }
  }, { w: 5 });
}
