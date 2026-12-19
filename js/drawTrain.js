// Dibujo de trenes a partir de sus datos (ver trains.js).
// Cada forma se dibuja centrada en (0, 0) en unidades de diseño; quien llama traslada y escala.
import { roundRectPath, circle, blobPath, MUD } from './draw.js';

const TIRE = '#212121';
const TREAD = '#424242';
const RIM = '#b0bec5';
const STEEL = '#455a64';
const WINDOW = '#b3e5fc';

function palette(train, flat) {
  if (flat) {
    return { main: flat, accent: flat, dark: flat, tire: flat, tread: flat, rim: flat, steel: flat, window: flat, detail: false };
  }
  return { ...train.colors, tire: TIRE, tread: TREAD, rim: RIM, steel: STEEL, window: WINDOW, detail: true };
}

// Recorta al trazado actual, dibuja los detalles y quita el recorte.
function clipped(ctx, fn) {
  ctx.save();
  ctx.clip();
  fn();
  ctx.restore();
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
    ctx.fillStyle = c.detail ? '#ff6d00' : c.main;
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
    ctx.fillStyle = c.detail ? '#cfd8dc' : c.main;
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
      if (cargo === 'coal') {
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
    for (const wx of [-(w / 2 - r - 4), w / 2 - r - 4]) {
      ctx.save();
      ctx.translate(wx, h / 2 - r);
      SHAPES.wheel(ctx, 2 * r, 2 * r, c, rot);
      ctx.restore();
    }
  },
};

export const SHAPE_NAMES = Object.keys(SHAPES);

// Dibuja una pieza con su centro en (x, y) de pantalla.
// opts: flat (un solo color, sin detalles), rot (inclinación), wheelRot (giro de la rueda).
export function drawPiece(ctx, train, piece, x, y, scale, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.scale(scale, scale);
  SHAPES[piece.shape](ctx, piece.w, piece.h, palette(train, opts.flat), opts.wheelRot || 0, piece);
  ctx.restore();
}

// Dibuja el tren completo. (x, y) es el punto del suelo bajo el centro de la locomotora.
// opts: flat, wheelRot, bounce (la carrocería sube sobre las ruedas), spots (manchas de barro).
export function drawTrain(ctx, train, x, y, scale, opts = {}) {
  const lift = opts.bounce || 0;
  for (const p of train.pieces) {
    const dy = p.type === 'wheel' || p.type === 'wagon' ? 0 : -lift; // ruedas y vagón no botan
    drawPiece(ctx, train, p, x + p.x * scale, y + (p.y + dy) * scale, scale, { flat: opts.flat, wheelRot: opts.wheelRot });
  }
  if (opts.spots && opts.spots.length) {
    ctx.save();
    ctx.translate(x, y - lift * scale);
    ctx.scale(scale, scale);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = MUD;
    ctx.beginPath();
    for (const s of opts.spots) blobPath(ctx, s);
    ctx.fill();
    ctx.restore();
  }
}

// Hueco del puzzle: la forma de la pieza en gris con borde claro (amarillo si es la pista).
export function drawSlot(ctx, train, piece, x, y, scale, glow = 0) {
  const border = glow > 0 ? `rgba(255, 235, 59, ${0.5 + 0.5 * glow})` : 'rgba(255, 255, 255, 0.6)';
  drawPiece(ctx, train, piece, x, y, scale, { flat: border });
  const sx = Math.max(0.5, 1 - 12 / (piece.w * scale));
  const sy = Math.max(0.5, 1 - 12 / (piece.h * scale));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  drawPiece(ctx, train, piece, 0, 0, scale, { flat: '#546e7a' });
  ctx.restore();
}
