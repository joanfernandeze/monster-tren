// Utilidades de dibujo compartidas. Todo en coordenadas lógicas (alto 720).
import { WORLDS } from './worlds.js';
import { INK, COMIC_FONT, inked, inkify, inkFill, inkStroke, fillDots, fillDotsRamp, stamp, frameOf } from './comic.js';

// Letra de cómic para todo el juego (los números para aprender usan otra más clara, ver drawNumbers.js).
export const FONT = COMIC_FONT;
export const MUD = '#6d4c2f';

// ---------- Formas básicas ----------
export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, color) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

export function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function starPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

// Una mancha de barro: un círculo con varios grumos alrededor. Añade al trazado actual.
export function blobPath(ctx, spot) {
  ctx.moveTo(spot.x + spot.r, spot.y);
  ctx.arc(spot.x, spot.y, spot.r, 0, Math.PI * 2);
  for (let i = 0; i < 5; i++) {
    const a = ((spot.seed % 360) * Math.PI) / 180 + i * 1.26;
    const rr = spot.r * (0.4 + ((spot.seed >> i) % 3) * 0.1);
    const cx = spot.x + Math.cos(a) * spot.r * 0.8;
    const cy = spot.y + Math.sin(a) * spot.r * 0.8;
    ctx.moveTo(cx + rr, cy);
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
  }
}

// ---------- Paisaje ----------
// Sin mundo se usa el campo (pantallas de menú). Ver worlds.js.
export function drawSky(ctx, W, H, world = WORLDS[0]) {
  const w = Math.ceil(W);
  stamp(ctx, `sky|${world.sky}|${w}|${H}`, 0, 0, [0, 0, w, H], (c) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, world.sky[0]);
    g.addColorStop(1, world.sky[1]);
    c.fillStyle = g;
    c.fillRect(-8, -8, w + 16, H + 16);
    // Trama de puntos blancos que crece hacia el horizonte, como en los tebeos.
    fillDotsRamp(c, 0, H * 0.28, w, H * 0.5, 'rgba(255, 255, 255, 0.3)', 14, 0, 0.75, 5);
  }, { w: 0 });
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x + 34 * s, y);
  ctx.arc(x, y, 34 * s, 0, Math.PI * 2);
  ctx.moveTo(x + 84 * s, y - 18 * s);
  ctx.arc(x + 40 * s, y - 18 * s, 44 * s, 0, Math.PI * 2);
  ctx.moveTo(x + 120 * s, y);
  ctx.arc(x + 88 * s, y, 32 * s, 0, Math.PI * 2);
  inkFill(ctx, '#ffffff', 3);
}

export function drawClouds(ctx, W, scroll) {
  const spacing = 480;
  const base = scroll * 0.15;
  const first = Math.floor(base / spacing) - 1;
  for (let k = first; k < first + W / spacing + 3; k++) {
    const m = ((k % 4) + 4) % 4;
    const cs = 0.8 + (m % 3) * 0.2;
    stamp(ctx, `cloud|${cs}`, k * spacing - base, 70 + m * 32, [-46 * cs, -72 * cs, 128 * cs, 42 * cs], (c) => cloud(c, 0, 0, cs), { w: 0 });
  }
}

function fish(ctx, x, y, s, color, flip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip ? -s : s, s);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 15, 0, 0, Math.PI * 2);
  ctx.moveTo(20, 0);
  ctx.lineTo(42, -14);
  ctx.lineTo(42, 14);
  ctx.closePath();
  inkFill(ctx, color, 2.5);
  circle(ctx, -12, -3, 5, '#ffffff');
  circle(ctx, -13, -3, 2.5, '#212121');
  ctx.restore();
}

function planet(ctx, x, y, r, color, ring) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  inkFill(ctx, color, 3);
  circle(ctx, x - r * 0.35, y - r * 0.3, r * 0.25, 'rgba(255, 255, 255, 0.25)');
  if (!ring) return;
  ctx.strokeStyle = ring;
  ctx.lineWidth = r * 0.16;
  ctx.beginPath();
  ctx.ellipse(x, y, r * 1.7, r * 0.42, -0.35, 0.1 * Math.PI, 0.9 * Math.PI, true);
  ctx.stroke();
}

// Sol (desierto), estrellas, planetas (espacio), rayos de luz y peces (mar).
function drawSkyExtras(ctx, W, H, scroll, world, t) {
  if (world.rays) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    for (let i = 0; i < 5; i++) {
      const x0 = ((i * 397 - scroll * 0.05 + Math.sin(t * 0.4 + i) * 40) % (W + 400) + W + 400) % (W + 400) - 200;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + 90, 0);
      ctx.lineTo(x0 + 260, H);
      ctx.lineTo(x0 + 120, H);
      ctx.closePath();
      ctx.fill();
    }
  }
  if (world.sun) {
    circle(ctx, W * 0.78, 130, 90, 'rgba(255, 241, 118, 0.4)');
    ctx.beginPath();
    ctx.arc(W * 0.78, 130, 64, 0, Math.PI * 2);
    inkFill(ctx, '#fff176', 3);
  }
  if (world.stars) {
    for (let i = 0; i < 60; i++) {
      const sx = (((i * 977) % 1000) / 1000) * W;
      const sy = (((i * 613) % 1000) / 1000) * H * 0.55;
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
      circle(ctx, sx, sy, 1.5 + (i % 3), `rgba(255, 255, 255, ${0.4 + tw * 0.6})`);
    }
  }
  if (world.planets) {
    const px = W * 0.78 - (scroll * 0.01) % 300;
    planet(ctx, px, 150, 60, '#ffb74d', '#fff3e0');
    planet(ctx, W * 0.32 - (scroll * 0.006) % 200, 95, 26, '#4dd0e1', null);
    planet(ctx, W * 0.55 - (scroll * 0.004) % 150, 230, 14, '#f06292', null);
    // Estrella fugaz de vez en cuando.
    const k = (t % 6) / 1.2;
    if (k < 1) {
      const sx = W * 0.2 + k * W * 0.4;
      const sy = 60 + k * 120;
      ctx.strokeStyle = `rgba(255, 255, 255, ${1 - k})`;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx - 90, sy - 27);
      ctx.stroke();
    }
  }
  if (world.fish) {
    const colors = ['#ffca28', '#ff7043', '#f06292', '#9ccc65', '#ffffff'];
    for (let i = 0; i < 7; i++) {
      const sp = 30 + (i % 3) * 18;
      const fx = ((i * 331 - t * sp - scroll * 0.25) % (W + 200) + W + 200) % (W + 200) - 100;
      const fy = 120 + ((i * 173) % 260) + Math.sin(t * 2 + i) * 10;
      fish(ctx, fx, fy, 0.7 + (i % 3) * 0.25, colors[i % colors.length], false);
    }
  }
  if (world.earth) {
    const ex = W * 0.8 - (scroll * 0.01) % 200;
    ctx.beginPath();
    ctx.arc(ex, 140, 56, 0, Math.PI * 2);
    inkFill(ctx, '#1e88e5', 3);
    ctx.fillStyle = '#43a047';
    ctx.beginPath();
    ctx.ellipse(ex - 16, 128, 22, 15, 0.5, 0, Math.PI * 2);
    ctx.ellipse(ex + 22, 158, 16, 11, -0.3, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, ex + 10, 112, 9, 'rgba(255, 255, 255, 0.8)');
  }
}

export function drawHills(ctx, W, groundY, scroll, colors = WORLDS[0].hills) {
  const layers = [
    { color: colors[0], f: 0.2, h: 150, a: 50 },
    { color: colors[1], f: 0.45, h: 90, a: 35 },
  ];
  // Cada capa se dibuja por tramos que se guardan: al avanzar solo se hace un tramo nuevo de vez en cuando.
  for (const L of layers) {
    const off = scroll * L.f;
    const top = L.h + L.a * 1.4 + 8;
    for (let i = Math.floor(off / HILL); i * HILL < off + W; i++) {
      stamp(ctx, `hill|${L.color}|${L.f}|${i}`, i * HILL - off, groundY, [-1, -top, HILL + 1, 0], (c) => hillPiece(c, L, i * HILL), { w: 0 });
    }
  }
}

const HILL = 480; // ancho de un tramo de colina (múltiplo de la trama de puntos)
function hillPiece(c, L, u0) {
  const line = () => {
    c.beginPath();
    for (let x = -20; x <= HILL + 20; x += 20) {
      const u = u0 + x;
      c.lineTo(x, -L.h - Math.sin(u / 190) * L.a - Math.sin(u / 83) * L.a * 0.4);
    }
  };
  line();
  c.lineTo(HILL + 20, 10);
  c.lineTo(-20, 10);
  c.closePath();
  c.fillStyle = L.color;
  c.fill();
  c.save();
  c.clip();
  fillDotsRamp(c, -12, -L.h - L.a * 1.4, HILL + 24, L.h + L.a * 1.4 + 10, 'rgba(0, 0, 0, 0.16)', 12, 0, 0.85, 4);
  c.restore();
  line();
  inkStroke(c, 5);
}

// Decorado de cada mundo, junto a la vía (se mueve algo más despacio que el tren).
const DECO = {
  tree(ctx, x, y, s) {
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(x - 8 * s, y - 60 * s, 16 * s, 60 * s);
    circle(ctx, x, y - 80 * s, 38 * s, '#43a047');
    circle(ctx, x - 26 * s, y - 62 * s, 26 * s, '#4caf50');
    circle(ctx, x + 26 * s, y - 62 * s, 26 * s, '#388e3c');
  },
  cactus(ctx, x, y, s) {
    fillRoundRect(ctx, x - 13 * s, y - 100 * s, 26 * s, 100 * s, 13 * s, '#43a047');
    fillRoundRect(ctx, x - 40 * s, y - 70 * s, 18 * s, 40 * s, 9 * s, '#43a047');
    fillRoundRect(ctx, x - 40 * s, y - 40 * s, 36 * s, 14 * s, 7 * s, '#43a047');
    fillRoundRect(ctx, x + 22 * s, y - 84 * s, 18 * s, 34 * s, 9 * s, '#388e3c');
    fillRoundRect(ctx, x + 4 * s, y - 56 * s, 36 * s, 14 * s, 7 * s, '#388e3c');
  },
  pine(ctx, x, y, s, k) {
    if (k % 4 === 0) {
      // Muñeco de nieve
      circle(ctx, x, y - 24 * s, 26 * s, '#ffffff');
      circle(ctx, x, y - 64 * s, 18 * s, '#ffffff');
      circle(ctx, x - 6 * s, y - 68 * s, 3 * s, '#212121');
      circle(ctx, x + 6 * s, y - 68 * s, 3 * s, '#212121');
      ctx.fillStyle = '#ff7043';
      ctx.beginPath();
      ctx.moveTo(x, y - 63 * s);
      ctx.lineTo(x - 16 * s, y - 60 * s);
      ctx.lineTo(x, y - 58 * s);
      ctx.fill();
      ctx.fillStyle = '#263238';
      ctx.fillRect(x - 14 * s, y - 84 * s, 28 * s, 6 * s);
      ctx.fillRect(x - 9 * s, y - 104 * s, 18 * s, 22 * s);
      return;
    }
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(x - 7 * s, y - 24 * s, 14 * s, 24 * s);
    for (let i = 0; i < 3; i++) {
      const ty = y - 20 * s - i * 32 * s;
      const tw = (52 - i * 12) * s;
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.moveTo(x - tw, ty);
      ctx.lineTo(x, ty - 50 * s);
      ctx.lineTo(x + tw, ty);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(x - tw * 0.4, ty - 30 * s);
      ctx.lineTo(x, ty - 50 * s);
      ctx.lineTo(x + tw * 0.4, ty - 30 * s);
      ctx.closePath();
      ctx.fill();
    }
  },
  palm(ctx, x, y, s) {
    ctx.strokeStyle = '#8d6e63';
    ctx.lineWidth = 14 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 10 * s, y - 70 * s, x + 30 * s, y - 120 * s);
    ctx.stroke();
    const tx = x + 30 * s;
    const ty = y - 120 * s;
    ctx.fillStyle = '#2e7d32';
    for (const a of [-2.6, -1.9, -1.2, -0.5, 0.2]) {
      ctx.beginPath();
      ctx.ellipse(tx + Math.cos(a) * 34 * s, ty + Math.sin(a) * 20 * s + 10 * s, 40 * s, 11 * s, a, 0, Math.PI * 2);
      ctx.fill();
    }
    circle(ctx, tx - 6 * s, ty + 8 * s, 7 * s, '#6d4c41');
    circle(ctx, tx + 8 * s, ty + 10 * s, 7 * s, '#795548');
  },
  seaweed(ctx, x, y, s, k, t) {
    if (k % 3 === 0) {
      // Coral rosa.
      ctx.strokeStyle = '#f06292';
      ctx.lineWidth = 12 * s;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y - 60 * s);
      ctx.moveTo(x, y - 30 * s);
      ctx.lineTo(x - 26 * s, y - 70 * s);
      ctx.moveTo(x, y - 40 * s);
      ctx.lineTo(x + 24 * s, y - 84 * s);
      ctx.stroke();
      circle(ctx, x - 40 * s, y - 10 * s, 16 * s, '#ffb74d');
      return;
    }
    ctx.strokeStyle = k % 2 ? '#2e7d32' : '#43a047';
    ctx.lineWidth = 11 * s;
    ctx.lineCap = 'round';
    for (const dx of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(x + dx * s, y);
      for (let i = 1; i <= 6; i++) {
        const sway = Math.sin(t * 1.6 + i * 0.8 + dx) * 9 * s * (i / 6);
        ctx.lineTo(x + dx * s + sway, y - i * (18 + (dx === 0 ? 6 : 0)) * s);
      }
      ctx.stroke();
    }
  },
  alienplant(ctx, x, y, s, k, t) {
    const glow = 0.6 + 0.4 * Math.sin(t * 3 + k);
    ctx.fillStyle = '#7e57c2';
    ctx.fillRect(x - 5 * s, y - 60 * s, 10 * s, 60 * s);
    circle(ctx, x, y - 70 * s, 30 * s, `rgba(0, 229, 255, ${0.25 * glow})`);
    ctx.fillStyle = k % 2 ? '#00e5ff' : '#e040fb';
    ctx.beginPath();
    ctx.ellipse(x, y - 66 * s, 26 * s, 16 * s, 0, Math.PI, 0);
    ctx.fill();
    circle(ctx, x - 9 * s, y - 72 * s, 4 * s, '#ffffff');
    circle(ctx, x + 8 * s, y - 75 * s, 3 * s, '#ffffff');
  },
  oak(ctx, x, y, s, k) {
    if (k % 3 === 0) {
      // Seta roja con lunares.
      fillRoundRect(ctx, x - 9 * s, y - 34 * s, 18 * s, 34 * s, 6 * s, '#fff8e1');
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.ellipse(x, y - 34 * s, 34 * s, 26 * s, 0, Math.PI, 0);
      ctx.fill();
      for (const [dx, dy, r] of [[-14, -46, 6], [8, -52, 5], [18, -40, 4]]) circle(ctx, x + dx * s, y + dy * s, r * s, '#ffffff');
      return;
    }
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(x - 12 * s, y - 90 * s, 24 * s, 90 * s);
    circle(ctx, x, y - 120 * s, 50 * s, '#2e7d32');
    circle(ctx, x - 36 * s, y - 96 * s, 34 * s, '#388e3c');
    circle(ctx, x + 36 * s, y - 96 * s, 34 * s, '#1b5e20');
    circle(ctx, x + 10 * s, y - 150 * s, 30 * s, '#43a047');
  },
  candy(ctx, x, y, s, k) {
    const m = k % 3;
    if (m === 0) {
      // Piruleta de espiral.
      ctx.fillStyle = '#fff3e0';
      ctx.fillRect(x - 4 * s, y - 90 * s, 8 * s, 90 * s);
      circle(ctx, x, y - 110 * s, 32 * s, '#ff80ab');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6 * s;
      ctx.beginPath();
      for (let a = 0; a < Math.PI * 6; a += 0.3) {
        const r = (a / (Math.PI * 6)) * 28 * s;
        const px = x + Math.cos(a) * r;
        const py = y - 110 * s + Math.sin(a) * r;
        if (a === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    } else if (m === 1) {
      // Bastón de caramelo.
      ctx.lineCap = 'round';
      ctx.lineWidth = 16 * s;
      const path = () => {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y - 90 * s);
        ctx.arc(x - 22 * s, y - 90 * s, 22 * s, 0, Math.PI, true);
      };
      ctx.strokeStyle = '#ffffff';
      path();
      ctx.stroke();
      ctx.strokeStyle = '#e53935';
      ctx.setLineDash([12 * s, 12 * s]);
      path();
      ctx.stroke();
      ctx.setLineDash([]);
    } else {
      // Magdalena con guinda.
      ctx.fillStyle = '#ffb74d';
      ctx.beginPath();
      ctx.moveTo(x - 30 * s, y - 40 * s);
      ctx.lineTo(x + 30 * s, y - 40 * s);
      ctx.lineTo(x + 22 * s, y);
      ctx.lineTo(x - 22 * s, y);
      ctx.closePath();
      ctx.fill();
      circle(ctx, x - 16 * s, y - 46 * s, 18 * s, '#f8bbd0');
      circle(ctx, x + 16 * s, y - 46 * s, 18 * s, '#f8bbd0');
      circle(ctx, x, y - 58 * s, 20 * s, '#f8bbd0');
      circle(ctx, x, y - 80 * s, 8 * s, '#d50000');
    }
  },
  crater(ctx, x, y, s) {
    ctx.fillStyle = '#8d8d8d';
    ctx.beginPath();
    ctx.ellipse(x, y - 6 * s, 64 * s, 18 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6d6d6d';
    ctx.beginPath();
    ctx.ellipse(x, y - 4 * s, 46 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  },
};

function drawDeco(ctx, W, groundY, scroll, kind, t) {
  const draw = DECO[kind];
  if (!draw) return;
  const spacing = 320;
  const base = scroll * 0.7;
  const first = Math.floor(base / spacing) - 1;
  for (let k = first; k < first + W / spacing + 3; k++) {
    const h = (((k * 9301 + 49297) % 233280) + 233280) % 233280;
    if (h % 3 === 0) continue; // huecos sueltos, para que no parezca una fila
    const s = 0.75 + (h % 5) * 0.1;
    // Variante del dibujo (muñeco de nieve o pino, seta o roble...) y fotograma, si se mueve.
    const info = DECO_INFO[kind];
    const v = (((k % 96) + 96) % 96) % info.variants;
    const f = info.period ? frameOf(t, info.period, info.frames) : 0;
    stamp(ctx, `deco|${kind}|${s}|${v}|${f}`, k * spacing - base + (h % 120), groundY - 6, [-88 * s, -196 * s, 88 * s, 16 * s], (c) => draw(c, 0, 0, s, v, f), { w: 5 });
  }
}

// Un adorno suelto (los del tablero de vías). v: variante.
export function drawDecoItem(ctx, kind, x, base, s, v = 0) {
  const info = DECO_INFO[kind];
  if (!info) return;
  const k = v % info.variants;
  stamp(ctx, `deco|${kind}|${s}|${k}|0`, x, base, [-88 * s, -196 * s, 88 * s, 16 * s], (c) => DECO[kind](c, 0, 0, s, k, 0), { w: 5, loose: true });
}

// variants: cuántos dibujos distintos salen según el sitio; period y frames: los que se mueven.
const DECO_INFO = {
  tree: { variants: 1 }, cactus: { variants: 1 }, pine: { variants: 4 }, palm: { variants: 1 },
  seaweed: { variants: 6, period: (Math.PI * 2) / 1.6, frames: 10 }, alienplant: { variants: 2, period: (Math.PI * 2) / 3, frames: 8 },
  oak: { variants: 3 }, candy: { variants: 3 }, crater: { variants: 1 },
};

function drawSnow(ctx, W, H, t) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  for (let i = 0; i < 50; i++) {
    const speed = 40 + (i % 4) * 18;
    const fx = ((i * 211 + Math.sin(t + i) * 30) % W + W) % W;
    const fy = ((i * 97 + t * speed) % (H + 20)) - 10;
    const r = 3 + (i % 3);
    ctx.moveTo(fx + r, fy);
    ctx.arc(fx, fy, r, 0, Math.PI * 2);
  }
  ctx.fill();
}

function drawBubbles(ctx, W, H, t) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 26; i++) {
    const speed = 40 + (i % 5) * 16;
    const bx = ((i * 263 + Math.sin(t * 2 + i) * 12) % W + W) % W;
    const by = H - ((i * 151 + t * speed) % (H + 40));
    const r = 4 + (i % 4) * 2;
    ctx.moveTo(bx + r, by);
    ctx.arc(bx, by, r, 0, Math.PI * 2);
  }
  ctx.stroke();
}

function drawLeaves(ctx, W, H, t) {
  const colors = ['#ff9800', '#fdd835', '#8bc34a', '#e65100'];
  for (let i = 0; i < 18; i++) {
    const speed = 35 + (i % 4) * 14;
    const lx = ((i * 233 + Math.sin(t + i) * 50 - t * 20) % W + W) % W;
    const ly = ((i * 113 + t * speed) % (H + 20)) - 10;
    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(t * 2 + i);
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.ellipse(0, 0, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

const SPRINKLES = ['#ffffff', '#ffeb3b', '#4fc3f7', '#76ff03', '#ff9100'];

// Suelo y vía. Cada mundo puede tener su estilo de traviesas y de raíles.
export function drawGround(ctx, W, H, groundY, scroll, world = WORLDS[0], t = 0) {
  ctx.fillStyle = world.ground;
  ctx.fillRect(0, groundY, W, Math.max(0, H - groundY));
  const neon = world.rail === 'neon';
  if (neon) {
    // Vía de neón que brilla y cambia de color.
    ctx.fillStyle = `hsla(${(t * 60) % 360}, 100%, 60%, 0.35)`;
    ctx.fillRect(0, groundY - 10, W, 28);
  }
  ctx.fillStyle = world.top;
  ctx.fillRect(0, groundY - 4, W, 16);
  // Traviesas, puntos y raíl: un tramo que se repite.
  for (let i = Math.floor(scroll / TIE); i * TIE < scroll + W; i++) {
    stamp(ctx, `ground|${world.id}`, i * TIE - scroll, groundY, [0, -6, TIE, GROUND_H], (c) => groundPiece(c, world), { w: 0 });
  }
  if (neon) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, groundY - 2, W, 7);
    ctx.fillStyle = `hsla(${(t * 60 + 180) % 360}, 100%, 70%, 0.6)`;
    ctx.fillRect(0, groundY - 5, W, 3);
  } else if (world.rail !== 'candy') {
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(0, groundY - 2, W, 7);
    ctx.fillStyle = INK;
    ctx.fillRect(0, groundY + 5, W, 2.5);
  }
  // Raya de tinta donde empieza el suelo.
  ctx.fillStyle = INK;
  ctx.fillRect(0, groundY - 7, W, 4);
}

const TIE = 672; // ancho del tramo de suelo que se repite: 12 traviesas de 56
const GROUND_H = 170; // hasta dónde llega la trama de puntos por debajo de la vía
function groundPiece(ctx, world) {
  const W = TIE;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, -12, W, GROUND_H + 12);
  ctx.clip();
  fillDots(ctx, 0, 24, W, GROUND_H - 24, 'rgba(0, 0, 0, 0.13)', 12, 0.45);
  if (world.sprinkles) {
    // Glaseado que gotea y fideos de colores.
    ctx.fillStyle = world.top;
    for (let x = -112; x < W + 112; x += 112) {
      ctx.beginPath();
      ctx.ellipse(x + 30, 14, 12, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 80, 10, 9, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i * 24 < W; i++) {
      ctx.fillStyle = SPRINKLES[(i * 3) % SPRINKLES.length];
      ctx.fillRect(i * 24 + 4, 2 + (i % 3) * 4, 8, 3);
    }
  }
  for (let x = 0; x < W; x += 56) {
    ctx.fillStyle = world.sleepers;
    if (world.sleeperStyle === 'log') {
      // Troncos redondos con sus anillos.
      ctx.beginPath();
      ctx.ellipse(x + 20, 9, 13, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x + 20, 9, 6, 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (world.sleeperStyle === 'choco') {
      // Tabletas de chocolate.
      fillRoundRect(ctx, x + 8, 2, 28, 15, 3, world.sleepers);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
      ctx.fillRect(x + 12, 5, 9, 4);
      ctx.fillRect(x + 23, 5, 9, 4);
    } else {
      ctx.fillRect(x + 10, 2, 22, 14);
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = INK;
      ctx.strokeRect(x + 10, 2, 22, 14);
    }
  }
  if (world.rail === 'candy') {
    // Raíl de bastón de caramelo, con rayas rojas y blancas.
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, -3, W, 9);
    ctx.fillStyle = '#e53935';
    for (let x = -28; x < W + 28; x += 28) {
      ctx.beginPath();
      ctx.moveTo(x, 6);
      ctx.lineTo(x + 10, 6);
      ctx.lineTo(x + 20, -3);
      ctx.lineTo(x + 10, -3);
      ctx.fill();
    }
  }
  ctx.restore();
}

export function drawScenery(ctx, W, H, groundY, scroll = 0, world = WORLDS[0], t = 0) {
  drawSky(ctx, W, H, world);
  drawSkyExtras(ctx, W, H, scroll, world, t);
  if (world.clouds) drawClouds(ctx, W, scroll);
  drawHills(ctx, W, groundY, scroll, world.hills);
  if (t > 0) drawDeco(ctx, W, groundY, scroll, world.deco, t); // solo en la vía
  drawGround(ctx, W, H, groundY, scroll, world, t);
  if (world.snow) drawSnow(ctx, W, H, t);
  if (world.bubbles) drawBubbles(ctx, W, H, t);
  if (world.leaves) drawLeaves(ctx, W, H, t);
}

// ---------- Monedas ----------
export function drawCoin(ctx, x, y, r, spin = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(spin)), 1);
  stamp(ctx, `coin|${r}`, 0, 0, [-r - 3, -r - 3, r + 3, r + 3], (c) => {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    inkFill(c, '#ffb300', Math.max(1.5, r * 0.08));
    circle(c, 0, 0, r * 0.78, '#ffca28');
    c.fillStyle = '#ffb300';
    c.fillRect(-r * 0.12, -r * 0.45, r * 0.24, r * 0.9);
    circle(c, -r * 0.35, -r * 0.35, r * 0.18, 'rgba(255, 255, 255, 0.8)');
  }, { w: 0 });
  ctx.restore();
}

function counterWidth(n) {
  return 96 + String(n).length * 26;
}

// Centro de la moneda del contador (destino de las monedas que vuelan).
export function coinCounterTarget(xRight, y, n) {
  return { x: xRight - counterWidth(n) + 36, y: y + 34 };
}

export function drawCoinCounter(ctx, xRight, y, n) {
  const w = counterWidth(n);
  // Cartela amarilla de cómic.
  roundRectPath(ctx, xRight - w + 5, y + 6, w, 68, 34);
  ctx.fillStyle = INK;
  ctx.fill();
  roundRectPath(ctx, xRight - w, y, w, 68, 34);
  inkFill(ctx, '#fff59d', 2.5);
  drawCoin(ctx, xRight - w + 36, y + 34, 24);
  ctx.fillStyle = INK;
  ctx.font = `bold 44px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n), xRight - w + 70, y + 36);
}

// ---------- Botones e iconos ----------
export function hitButton(b, p) {
  return Math.hypot(p.x - b.x, p.y - b.y) <= b.r * 1.2;
}

export function drawButton(ctx, b, t = 0) {
  const s = b.pressed ? 0.9 : 1 + (b.pulse ? Math.sin(t * 4) * 0.05 : 0);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(s, s);
  const r = b.r;
  stamp(ctx, `btn|${b.icon}|${b.color}|${r}`, 0, 0, [-r - 8, -r - 8, r + 14, r + 18], (c) => buttonFace(c, b), { w: 0, base: s });
  ctx.restore();
}

// Botón de cómic: sombra dura negra, sombra plana con trama abajo, aro blanco y tinta.
function buttonFace(ctx, b) {
  circle(ctx, 5, 9, b.r + 3, INK);
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fillStyle = b.color;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.fillRect(-b.r, b.r * 0.32, b.r * 2, b.r);
  fillDots(ctx, -b.r, b.r * 0.32, b.r * 2, b.r * 0.7, 'rgba(0, 0, 0, 0.22)', 9, 0.5);
  ctx.restore();
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, b.r - 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  inkStroke(ctx, 6);
  inked(ctx, -b.r * 0.75, -b.r * 0.75, b.r * 0.75, b.r * 0.75, (c) => drawIcon(c, b.icon, b.r), { w: Math.max(2.5, b.r * 0.055) });
}

export function drawIcon(ctx, icon, r) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  if (icon === 'play') {
    ctx.moveTo(-r * 0.28, -r * 0.42);
    ctx.lineTo(r * 0.48, 0);
    ctx.lineTo(-r * 0.28, r * 0.42);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'right' || icon === 'up' || icon === 'left') {
    ctx.save();
    if (icon === 'up') ctx.rotate(-Math.PI / 2);
    if (icon === 'left') ctx.rotate(Math.PI);
    ctx.rect(-r * 0.45, -r * 0.14, r * 0.5, r * 0.28);
    ctx.moveTo(r * 0.02, -r * 0.42);
    ctx.lineTo(r * 0.5, 0);
    ctx.lineTo(r * 0.02, r * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (icon === 'home') {
    ctx.moveTo(0, -r * 0.5);
    ctx.lineTo(r * 0.5, -r * 0.05);
    ctx.lineTo(r * 0.36, -r * 0.05);
    ctx.lineTo(r * 0.36, r * 0.45);
    ctx.lineTo(-r * 0.36, r * 0.45);
    ctx.lineTo(-r * 0.36, -r * 0.05);
    ctx.lineTo(-r * 0.5, -r * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(-r * 0.1, r * 0.1, r * 0.2, r * 0.35);
  } else if (icon === 'garage') {
    ctx.moveTo(-r * 0.55, -r * 0.1);
    ctx.lineTo(0, -r * 0.5);
    ctx.lineTo(r * 0.55, -r * 0.1);
    ctx.lineTo(r * 0.55, r * 0.5);
    ctx.lineTo(-r * 0.55, r * 0.5);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, r * 0.18, r * 0.3, '#212121');
    circle(ctx, 0, r * 0.18, r * 0.13, '#ffd54f');
  } else if (icon === 'paint') {
    // Un bote de pintura con su chorrete.
    fillRoundRect(ctx, -r * 0.45, -r * 0.3, r * 0.9, r * 0.8, r * 0.12, '#cfd8dc');
    ctx.fillStyle = '#ff5252';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.3, r * 0.45, r * 0.17, 0, 0, Math.PI * 2);
    ctx.fill();
    fillRoundRect(ctx, -r * 0.28, -r * 0.32, r * 0.2, r * 0.5, r * 0.1, '#ff5252');
    fillRoundRect(ctx, r * 0.02, -r * 0.32, r * 0.18, r * 0.34, r * 0.09, '#ff5252');
  } else if (icon === '123') {
    // Los números 1, 2 y 3 de colores.
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${r * 0.62}px ${FONT}`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = r * 0.08;
    ['#ffeb3b', '#ffffff', '#ff8a80'].forEach((c, i) => {
      const tx = (i - 1) * r * 0.42;
      const ty = (i === 1 ? -r * 0.08 : r * 0.06);
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.strokeText(String(i + 1), tx, ty);
      ctx.fillStyle = c;
      ctx.fillText(String(i + 1), tx, ty);
    });
  } else if (icon === 'album') {
    // Libro abierto con una estrella.
    ctx.moveTo(0, -r * 0.3);
    ctx.quadraticCurveTo(-r * 0.3, -r * 0.48, -r * 0.62, -r * 0.38);
    ctx.lineTo(-r * 0.62, r * 0.4);
    ctx.quadraticCurveTo(-r * 0.3, r * 0.3, 0, r * 0.48);
    ctx.quadraticCurveTo(r * 0.3, r * 0.3, r * 0.62, r * 0.4);
    ctx.lineTo(r * 0.62, -r * 0.38);
    ctx.quadraticCurveTo(r * 0.3, -r * 0.48, 0, -r * 0.3);
    ctx.fill();
    starPath(ctx, -r * 0.3, r * 0.02, r * 0.17);
    ctx.fillStyle = '#ffb300';
    ctx.fill();
    starPath(ctx, r * 0.3, r * 0.02, r * 0.17);
    ctx.fill();
  } else if (icon === 'drop') {
    // Gota de gasolina.
    ctx.moveTo(0, -r * 0.55);
    ctx.bezierCurveTo(r * 0.15, -r * 0.3, r * 0.45, 0, r * 0.42, r * 0.18);
    ctx.arc(0, r * 0.18, r * 0.42, 0, Math.PI);
    ctx.bezierCurveTo(-r * 0.45, 0, -r * 0.15, -r * 0.3, 0, -r * 0.55);
    ctx.fill();
  } else if (icon === 'music' || icon === 'musicoff') {
    // Dos corcheas unidas; tachadas si la música está apagada.
    const nx = [-r * 0.3, r * 0.3];
    const ny = [r * 0.3, r * 0.18];
    nx.forEach((x0, i) => {
      ctx.beginPath();
      ctx.ellipse(x0 - r * 0.1, ny[i], r * 0.18, r * 0.14, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(x0 + r * 0.03, -r * 0.4 + (i ? -r * 0.06 : 0), r * 0.08, ny[i] + r * 0.4);
    });
    ctx.beginPath();
    ctx.moveTo(nx[0] + r * 0.03, -r * 0.42);
    ctx.lineTo(nx[1] + r * 0.11, -r * 0.54);
    ctx.lineTo(nx[1] + r * 0.11, -r * 0.38);
    ctx.lineTo(nx[0] + r * 0.03, -r * 0.26);
    ctx.closePath();
    ctx.fill();
    if (icon === 'musicoff') {
      ctx.strokeStyle = '#d32f2f';
      ctx.lineWidth = r * 0.14;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-r * 0.55, -r * 0.55);
      ctx.lineTo(r * 0.55, r * 0.55);
      ctx.stroke();
    }
  } else if (icon === 'pause') {
    ctx.rect(-r * 0.36, -r * 0.42, r * 0.26, r * 0.84);
    ctx.rect(r * 0.1, -r * 0.42, r * 0.26, r * 0.84);
    ctx.fill();
  } else if (icon === 'help') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${r * 1.15}px ${FONT}`;
    ctx.fillText('?', 0, r * 0.06);
  } else if (icon === 'retry') {
    // Flecha que da la vuelta.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r * 0.18;
    ctx.lineCap = 'round';
    ctx.arc(0, r * 0.03, r * 0.36, -0.35, Math.PI * 1.45);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(r * 0.12, -r * 0.58);
    ctx.lineTo(r * 0.2, -r * 0.08);
    ctx.lineTo(-r * 0.26, -r * 0.28);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'map') {
    // Mapa plegado con un camino.
    ctx.moveTo(-r * 0.55, -r * 0.3);
    ctx.lineTo(-r * 0.18, -r * 0.44);
    ctx.lineTo(r * 0.18, -r * 0.3);
    ctx.lineTo(r * 0.55, -r * 0.44);
    ctx.lineTo(r * 0.55, r * 0.32);
    ctx.lineTo(r * 0.18, r * 0.46);
    ctx.lineTo(-r * 0.18, r * 0.32);
    ctx.lineTo(-r * 0.55, r * 0.46);
    ctx.closePath();
    ctx.fill();
    ctx.setLineDash([r * 0.12, r * 0.1]);
    ctx.strokeStyle = '#e53935';
    ctx.lineWidth = r * 0.09;
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, r * 0.18);
    ctx.quadraticCurveTo(-r * 0.05, -r * 0.3, r * 0.34, -r * 0.1);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (icon === 'parents') {
    // Una persona grande y una pequeña.
    ctx.arc(-r * 0.18, -r * 0.28, r * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-r * 0.18, r * 0.36, r * 0.36, Math.PI, 0);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.34, r * 0.02, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(r * 0.34, r * 0.42, r * 0.24, Math.PI, 0);
    ctx.fill();
  } else if (icon === 'speaker') {
    ctx.moveTo(-r * 0.5, -r * 0.16);
    ctx.lineTo(-r * 0.24, -r * 0.16);
    ctx.lineTo(r * 0.06, -r * 0.42);
    ctx.lineTo(r * 0.06, r * 0.42);
    ctx.lineTo(-r * 0.24, r * 0.16);
    ctx.lineTo(-r * 0.5, r * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r * 0.1;
    ctx.lineCap = 'round';
    for (const rr of [0.24, 0.44]) {
      ctx.beginPath();
      ctx.arc(r * 0.12, 0, r * rr, -0.8, 0.8);
      ctx.stroke();
    }
  } else if (icon === 'check') {
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r * 0.22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.moveTo(-r * 0.38, r * 0.02);
    ctx.lineTo(-r * 0.1, r * 0.3);
    ctx.lineTo(r * 0.42, -r * 0.3);
    ctx.stroke();
  } else if (icon === 'horn') {
    // Bocina: boquilla, tubo y campana, con ondas de sonido.
    ctx.moveTo(-r * 0.55, -r * 0.12);
    ctx.lineTo(-r * 0.1, -r * 0.1);
    ctx.lineTo(r * 0.22, -r * 0.4);
    ctx.lineTo(r * 0.22, r * 0.4);
    ctx.lineTo(-r * 0.1, r * 0.1);
    ctx.lineTo(-r * 0.55, r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = r * 0.09;
    ctx.lineCap = 'round';
    for (const rr of [0.2, 0.38]) {
      ctx.beginPath();
      ctx.arc(r * 0.24, 0, r * rr, -0.7, 0.7);
      ctx.stroke();
    }
  }
}

export function drawLock(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = s * 0.16;
  ctx.strokeStyle = '#546e7a';
  ctx.beginPath();
  ctx.arc(0, -s * 0.15, s * 0.3, Math.PI, 0);
  ctx.stroke();
  fillRoundRect(ctx, -s * 0.45, -s * 0.15, s * 0.9, s * 0.7, s * 0.12, '#ffb300');
  circle(ctx, 0, s * 0.15, s * 0.1, '#5d4037');
  ctx.restore();
}

// ---------- Hucha ----------
function drawPiggyRaw(ctx, x, y, s, squash = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (1 + squash), s * (1 - squash));
  ctx.fillStyle = '#f48fb1';
  for (const lx of [-55, -20, 25, 60]) ctx.fillRect(lx - 12, 50, 24, 40);
  ctx.beginPath();
  ctx.ellipse(0, 0, 120, 90, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-60, -70);
  ctx.lineTo(-35, -115);
  ctx.lineTo(-15, -80);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ec407a';
  ctx.beginPath();
  ctx.ellipse(118, 10, 26, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 112, 0, 6, '#880e4f');
  circle(ctx, 124, 20, 6, '#880e4f');
  circle(ctx, 62, -30, 11, '#212121');
  circle(ctx, 66, -34, 4, '#ffffff');
  fillRoundRect(ctx, -40, -92, 80, 14, 7, '#880e4f');
  ctx.restore();
}

// ---------- Objetos de la vía ----------
export const BOX_COLORS = [
  ['#a1887f', '#6d4c41'],
  ['#e53935', '#eeeeee'],
  ['#90caf9', '#1e88e5', '#212121'],
];

function drawBoxRaw(ctx, x, base, variant, size) {
  const { w, h } = size;
  if (variant === 0) {
    fillRoundRect(ctx, x, base - h, w, h, 6, '#a1887f');
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 8;
    ctx.strokeRect(x + 4, base - h + 4, w - 8, h - 8);
    ctx.beginPath();
    ctx.moveTo(x + 8, base - h + 8);
    ctx.lineTo(x + w - 8, base - 8);
    ctx.moveTo(x + w - 8, base - h + 8);
    ctx.lineTo(x + 8, base - 8);
    ctx.stroke();
  } else if (variant === 1) {
    fillRoundRect(ctx, x, base - h, w, h, 14, '#e53935');
    ctx.fillStyle = '#eeeeee';
    ctx.fillRect(x, base - h * 0.75, w, 10);
    ctx.fillRect(x, base - h * 0.3, w, 10);
  } else {
    fillRoundRect(ctx, x, base - h * 0.62, w, h * 0.45, 10, '#90caf9');
    fillRoundRect(ctx, x + w * 0.22, base - h, w * 0.5, h * 0.42, 10, '#64b5f6');
    fillRoundRect(ctx, x + w * 0.3, base - h * 0.92, w * 0.15, h * 0.26, 4, '#e3f2fd');
    fillRoundRect(ctx, x + w * 0.5, base - h * 0.92, w * 0.15, h * 0.26, 4, '#e3f2fd');
    circle(ctx, x + w * 0.22, base - h * 0.18, h * 0.18, '#212121');
    circle(ctx, x + w * 0.78, base - h * 0.18, h * 0.18, '#212121');
  }
}

// Barril rojo de pie (los que explotan). (x, base): esquina inferior izquierda.
function drawBarrelRaw(ctx, x, base, w, h) {
  fillRoundRect(ctx, x, base - h, w, h, 12, '#e53935');
  ctx.fillStyle = '#b71c1c';
  ctx.fillRect(x + w * 0.72, base - h + 6, w * 0.14, h - 12);
  ctx.fillStyle = '#eeeeee';
  ctx.fillRect(x, base - h * 0.82, w, 7);
  ctx.fillRect(x, base - h * 0.25, w, 7);
  // Llamita amarilla: este explota.
  const cx = x + w * 0.42;
  const cy = base - h * 0.52;
  circle(ctx, cx, cy, w * 0.2, '#ffeb3b');
  ctx.fillStyle = '#ff6d00';
  ctx.beginPath();
  ctx.moveTo(cx, cy - w * 0.15);
  ctx.quadraticCurveTo(cx + w * 0.12, cy, cx, cy + w * 0.12);
  ctx.quadraticCurveTo(cx - w * 0.12, cy, cx, cy - w * 0.15);
  ctx.fill();
}

// Grupo de barriles: fila de 2 o pirámide de 3.
export function drawBarrels(ctx, x, base, count, bw, bh) {
  drawBarrel(ctx, x, base, bw, bh);
  drawBarrel(ctx, x + bw + 8, base, bw, bh);
  if (count === 3) drawBarrel(ctx, x + bw / 2 + 4, base - bh + 4, bw, bh);
}

// Barril tumbado que rueda hacia el tren, visto por su tapa: (cx, cy) es su centro.
function drawRollBarrelRaw(ctx, cx, cy, r, rot) {
  // Rayas de velocidad detrás (a la derecha): viene rodando.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const [dy, len] of [[-r * 0.5, r * 0.9], [0, r * 1.3], [r * 0.5, r * 0.9]]) {
    ctx.moveTo(cx + r + 14, cy + dy);
    ctx.lineTo(cx + r + 14 + len, cy + dy);
  }
  ctx.stroke();
  circle(ctx, cx, cy, r, '#7f0000');
  circle(ctx, cx, cy, r * 0.84, '#e53935');
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rot);
  // Duelas de la tapa.
  ctx.strokeStyle = '#c62828';
  ctx.lineWidth = 4;
  ctx.beginPath();
  for (const k of [-0.42, 0, 0.42]) {
    ctx.moveTo(k * r, -r * 0.8);
    ctx.lineTo(k * r, r * 0.8);
  }
  ctx.stroke();
  circle(ctx, 0, 0, r * 0.36, '#ffeb3b');
  ctx.fillStyle = '#ff6d00';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.26);
  ctx.quadraticCurveTo(r * 0.2, 0, 0, r * 0.2);
  ctx.quadraticCurveTo(-r * 0.2, 0, 0, -r * 0.26);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#eeeeee';
  ctx.lineWidth = r * 0.12;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.9, 0, Math.PI * 2);
  ctx.stroke();
}

// Coche para aplastar, de lado y mirando al tren. flat: aplastado (queda como una tortita).
export const CAR_COLORS = ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa'];
function drawCarRaw(ctx, x, base, w, h, color, flat = false) {
  ctx.save();
  ctx.translate(x, base);
  if (flat) ctx.scale(1.08, 0.3);
  fillRoundRect(ctx, 0, -h * 0.62, w, h * 0.4, 10, color);
  fillRoundRect(ctx, w * 0.2, -h, w * 0.56, h * 0.44, 12, color);
  fillRoundRect(ctx, w * 0.27, -h * 0.92, w * 0.19, h * 0.3, 5, '#e3f2fd');
  fillRoundRect(ctx, w * 0.51, -h * 0.92, w * 0.19, h * 0.3, 5, '#e3f2fd');
  circle(ctx, w * 0.06, -h * 0.45, 6, '#fff59d');
  circle(ctx, w * 0.22, -h * 0.2, h * 0.2, '#212121');
  circle(ctx, w * 0.78, -h * 0.2, h * 0.2, '#212121');
  circle(ctx, w * 0.22, -h * 0.2, h * 0.08, '#b0bec5');
  circle(ctx, w * 0.78, -h * 0.2, h * 0.08, '#b0bec5');
  if (flat) {
    // Ojos en cruz: ¡chafado!
    ctx.strokeStyle = '#212121';
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (const ex of [w * 0.36, w * 0.6]) {
      ctx.moveTo(ex - 8, -h * 0.85);
      ctx.lineTo(ex + 8, -h * 0.65);
      ctx.moveTo(ex + 8, -h * 0.85);
      ctx.lineTo(ex - 8, -h * 0.65);
    }
    ctx.stroke();
  }
  ctx.restore();
}

// Rayo del turbo: una bola brillante con un rayo dentro. (x, y): centro.
export function drawTurbo(ctx, x, y, r, t = 0) {
  const s = 1 + Math.sin(t * 8) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  circle(ctx, 0, 0, r * 1.35, 'rgba(255, 235, 59, 0.35)');
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  inkFill(ctx, '#ff9800', 3.5);
  circle(ctx, 0, 0, r * 0.82, '#ffeb3b');
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(r * 0.15, -r * 0.7);
  ctx.lineTo(-r * 0.4, r * 0.1);
  ctx.lineTo(-r * 0.02, r * 0.1);
  ctx.lineTo(-r * 0.2, r * 0.7);
  ctx.lineTo(r * 0.42, -r * 0.12);
  ctx.lineTo(r * 0.04, -r * 0.12);
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#f57c00';
  ctx.stroke();
  ctx.restore();
}

// Globo de la fiesta: (x, y) es el centro del globo; la cuerda cuelga hacia abajo.
function drawBalloonRaw(ctx, x, y, r, color, t = 0) {
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.15);
  ctx.quadraticCurveTo(x + Math.sin(t * 3) * 14, y + r * 1.8, x, y + r * 2.5);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y + r * 1.05);
  ctx.lineTo(x - 9, y + r * 1.25);
  ctx.lineTo(x + 9, y + r * 1.25);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y, r * 0.88, r * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.32, y - r * 0.42, r * 0.18, r * 0.3, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawRockRaw(ctx, x, base, w, h, colors = ['#90a4ae', '#607d8b']) {
  ctx.fillStyle = colors[0];
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x + w * 0.08, base - h * 0.55);
  ctx.lineTo(x + w * 0.35, base - h);
  ctx.lineTo(x + w * 0.72, base - h * 0.88);
  ctx.lineTo(x + w, base - h * 0.3);
  ctx.lineTo(x + w, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = colors[1];
  ctx.beginPath();
  ctx.moveTo(x + w * 0.35, base - h);
  ctx.lineTo(x + w * 0.5, base);
  ctx.lineTo(x + w, base);
  ctx.lineTo(x + w, base - h * 0.3);
  ctx.lineTo(x + w * 0.72, base - h * 0.88);
  ctx.closePath();
  ctx.fill();
}

function drawRampRaw(ctx, x, base, w, h) {
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x + w, base - h);
  ctx.lineTo(x + w, base);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#ffeb3b';
  for (let i = 0; i < w; i += 44) ctx.fillRect(x + i, base - h, 20, h);
  ctx.restore();
}

// Valla de madera que corta la vía, con barra de rayas rojas y blancas.
// hits: golpes recibidos (con uno ya está rota y torcida); wobble: 0..1 tras un golpe.
export const FENCE_COLORS = ['#8d5a2b', '#c68642', '#e53935', '#ffffff'];
function drawFenceRaw(ctx, x, base, w, h, hits = 0, wobble = 0, t = 0) {
  ctx.save();
  ctx.translate(x + w / 2, base);
  const lean = hits > 0 ? 0.12 : 0;
  ctx.rotate(lean + Math.sin(t * 40) * 0.08 * wobble);
  const post = 22;
  for (const px of [-w / 2, w / 2 - post]) {
    fillRoundRect(ctx, px, -h, post, h, 6, '#6d4c41');
    ctx.fillStyle = '#6d4c41';
    ctx.beginPath();
    ctx.moveTo(px, -h);
    ctx.lineTo(px + post / 2, -h - 18);
    ctx.lineTo(px + post, -h);
    ctx.fill();
  }
  const planks = [0.25, 0.5, 0.75];
  planks.forEach((k, i) => {
    const py = -h * k;
    ctx.save();
    ctx.translate(0, py);
    if (hits > 0 && i === 1) ctx.rotate(-0.25); // la de en medio, descolgada
    fillRoundRect(ctx, -w / 2 - 6, -15, w + 12, 30, 6, i === 1 && hits > 0 ? '#b97a3d' : '#c68642');
    ctx.strokeStyle = 'rgba(93, 64, 55, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-w / 2, -4);
    ctx.lineTo(w / 2, -4);
    ctx.stroke();
    circle(ctx, -w / 2 + 11, 0, 4, '#4e342e');
    circle(ctx, w / 2 - 11, 0, 4, '#4e342e');
    ctx.restore();
  });
  // Barra de aviso arriba.
  ctx.save();
  ctx.translate(0, -h + 8);
  roundRectPath(ctx, -w / 2 - 14, -14, w + 28, 28, 8);
  ctx.clip();
  for (let i = -4; i < 8; i++) {
    ctx.fillStyle = i % 2 ? '#ffffff' : '#e53935';
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 14 + i * 24, 14);
    ctx.lineTo(-w / 2 - 14 + i * 24 + 24, 14);
    ctx.lineTo(-w / 2 - 14 + i * 24 + 44, -14);
    ctx.lineTo(-w / 2 - 14 + i * 24 + 20, -14);
    ctx.fill();
  }
  ctx.restore();
  if (hits > 0) {
    // Grietas.
    ctx.strokeStyle = '#3e2723';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -h * 0.25 - 14);
    ctx.lineTo(4, -h * 0.25);
    ctx.lineTo(-6, -h * 0.25 + 12);
    ctx.moveTo(18, -h * 0.75 - 12);
    ctx.lineTo(8, -h * 0.75 + 2);
    ctx.lineTo(20, -h * 0.75 + 14);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMudRaw(ctx, x, base, w) {
  ctx.fillStyle = '#5d4037';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, base + 6, w / 2, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#795548';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.4, base + 2, w * 0.18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawStationRaw(ctx, cx, base, t = 0) {
  fillRoundRect(ctx, cx - 170, base - 210, 340, 210, 10, '#ffe082');
  ctx.fillStyle = '#e64a19';
  ctx.beginPath();
  ctx.moveTo(cx - 200, base - 205);
  ctx.lineTo(cx, base - 300);
  ctx.lineTo(cx + 200, base - 205);
  ctx.closePath();
  ctx.fill();
  fillRoundRect(ctx, cx - 40, base - 120, 80, 120, 8, '#8d6e63');
  fillRoundRect(ctx, cx - 140, base - 170, 70, 60, 8, '#b3e5fc');
  fillRoundRect(ctx, cx + 70, base - 170, 70, 60, 8, '#b3e5fc');
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(cx - 4, base - 400, 8, 110);
  ctx.fillStyle = '#43a047';
  ctx.beginPath();
  ctx.moveTo(cx + 4, base - 400);
  ctx.lineTo(cx + 90, base - 380 + Math.sin(t * 6) * 8);
  ctx.lineTo(cx + 4, base - 355);
  ctx.closePath();
  ctx.fill();
}

// Andén de la estación de viajeros (mitad de vía), con su cartel de la huella.
function drawPlatformRaw(ctx, x0, x1, base, h = 30) {
  fillRoundRect(ctx, x0, base - h, x1 - x0, h + 6, 6, '#bcaaa4');
  ctx.fillStyle = '#fdd835';
  ctx.fillRect(x0 + 6, base - h, x1 - x0 - 12, 7);
  ctx.fillStyle = '#8d6e63';
  for (let x = x0 + 40; x < x1 - 20; x += 60) ctx.fillRect(x, base - h + 13, 3, h - 13);
  const sx = x1 - 30;
  const cy = base - h - 200;
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(sx - 5, cy, 10, 200);
  circle(ctx, sx, cy, 44, '#1e88e5');
  circle(ctx, sx, cy, 36, '#ffffff');
  circle(ctx, sx, cy + 8, 12, '#1e88e5');
  for (const [dx, dy] of [[-15, -8], [-6, -17], [6, -17], [15, -8]]) circle(ctx, sx + dx, cy + dy, 5.5, '#1e88e5');
}

// Mano que enseña qué hacer (pistas): la punta del dedo en (x, y).
export function drawHand(ctx, x, y, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.rotate(-0.35);
  ctx.fillStyle = '#ffe0b2';
  ctx.strokeStyle = '#5d4037';
  ctx.lineWidth = 5;
  roundRectPath(ctx, -11, 0, 22, 62, 11);
  ctx.fill();
  ctx.stroke();
  roundRectPath(ctx, -26, 44, 60, 64, 22);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

// Barra de progreso de la vía: un punto del color del tren avanza hacia la estación.
// mid: dónde está la estación de viajeros (0..1), si la hay.
export function drawProgress(ctx, cx, y, w, frac, color, mid = null) {
  const x0 = cx - w / 2;
  roundRectPath(ctx, x0, y - 9, w, 18, 9);
  inkFill(ctx, 'rgba(255, 255, 255, 0.7)', 2.5);
  fillRoundRect(ctx, x0, y - 9, Math.max(18, w * frac), 18, 9, '#ffffff');
  ctx.save();
  ctx.translate(x0 + w + 34, y);
  roundRectPath(ctx, -20, -8, 40, 30, 4);
  inkFill(ctx, '#ffe082', 2.5);
  ctx.beginPath();
  ctx.moveTo(-26, -6);
  ctx.lineTo(0, -28);
  ctx.lineTo(26, -6);
  ctx.closePath();
  inkFill(ctx, '#e64a19', 2.5);
  ctx.restore();
  const dot = (dx, r, c1, r2) => {
    ctx.beginPath();
    ctx.arc(dx, y, r, 0, Math.PI * 2);
    inkFill(ctx, c1, 2.5);
    circle(ctx, dx, y, r2, '#ffffff');
  };
  if (mid !== null) dot(x0 + w * mid, 14, '#1e88e5', 7);
  dot(x0 + w * frac, 18, color, 8);
}

// ---------- Túnel de lavado ----------
// Cepillo giratorio colgado de su carro en el raíl: (x) centro, de top a bottom.
// spin hace correr las tiras de cerdas para que parezca que gira.
function drawBrushRaw(ctx, x, top, bottom, w, spin) {
  const colors = ['#1e88e5', '#42a5f5', '#90caf9'];
  ctx.fillStyle = '#546e7a';
  ctx.fillRect(x - 7, top - 10, 14, bottom - top);
  fillRoundRect(ctx, x - 50, top - 44, 100, 34, 10, '#78909c');
  circle(ctx, x - 28, top - 46, 10, '#37474f');
  circle(ctx, x + 28, top - 46, 10, '#37474f');
  ctx.save();
  roundRectPath(ctx, x - w / 2, top, w, bottom - top, w * 0.3);
  ctx.clip();
  const stripe = 20;
  const off = spin % stripe;
  const shift = Math.floor(spin / stripe);
  const n = Math.ceil(w / stripe) + 2;
  for (let i = -1; i < n; i++) {
    ctx.fillStyle = colors[(((i - shift) % 3) + 3) % 3];
    ctx.fillRect(x - w / 2 + i * stripe + off - stripe, top, stripe + 1, bottom - top);
  }
  const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  g.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
  g.addColorStop(0.45, 'rgba(255, 255, 255, 0.2)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  ctx.fillStyle = g;
  ctx.fillRect(x - w / 2, top, w, bottom - top);
  ctx.restore();
  // Flecos de las cerdas por los lados.
  for (let y = top + 14; y < bottom - 8; y += 16) {
    const j = Math.sin(y * 0.3 + spin * 0.08) * 4;
    circle(ctx, x - w / 2 + j, y, 9, colors[(y >> 4) % 3]);
    circle(ctx, x + w / 2 - j, y, 9, colors[((y >> 4) + 1) % 3]);
  }
}

// ---------- Aviso de girar el móvil ----------
export function drawRotateHint(ctx, W, H, t) {
  ctx.fillStyle = '#263238';
  ctx.fillRect(0, 0, W, H);
  const k = (Math.sin(t * 2) + 1) / 2;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate((-k * Math.PI) / 2);
  fillRoundRect(ctx, -70, -120, 140, 240, 22, '#eceff1');
  fillRoundRect(ctx, -58, -100, 116, 200, 10, '#4fc3f7');
  ctx.restore();
}

// ---------- Versiones con contorno de cómic ----------
// Cada caja va holgada: lo que se salga no se vería.
export const drawPiggy = inkify(drawPiggyRaw, (x, y, s) => [x - 150 * s, y - 130 * s, x + 150 * s, y + 120 * s], { shade: true, norm: (s, q = 0) => [s, Math.round(q * 12) / 12] });
export const drawBox = inkify(drawBoxRaw, (x, base, variant, size) => [x - 12, base - size.h - 12, x + size.w + 12, base + 8], { shade: true });
export const drawBarrel = inkify(drawBarrelRaw, (x, base, w, h) => [x - 12, base - h - 40, x + w + 12, base + 8], { shade: true });
export const drawRollBarrel = inkify(drawRollBarrelRaw, (cx, cy, r) => [cx - r - 12, cy - r - 12, cx + r * 2.6 + 30, cy + r + 12], { norm: (r, rot) => [r, frameOf(rot, Math.PI * 2, 18)] });
export const drawCar = inkify(drawCarRaw, (x, base, w, h) => [x - 14, base - h - 14, x + w + 14, base + 10], { shade: true });
export const drawRock = inkify(drawRockRaw, (x, base, w, h) => [x - 12, base - h - 12, x + w + 12, base + 8], { shade: true });
export const drawRamp = inkify(drawRampRaw, (x, base, w, h) => [x - 12, base - h - 12, x + w + 12, base + 8]);
export const drawMud = inkify(drawMudRaw, (x, base, w) => [x - 12, base - 20, x + w + 12, base + 30], { w: 4 });
export const drawStation = inkify(drawStationRaw, (cx, base) => [cx - 220, base - 420, cx + 220, base + 8], { shade: true, norm: (t = 0) => [frameOf(t, Math.PI / 3, 8)] });
export const drawBrush = inkify(drawBrushRaw, (x, top, bottom, w) => [x - w / 2 - 34, top - 70, x + w / 2 + 34, bottom + 16], { live: true });

// El globo entero se mece un poco (así basta con una pegatina por color).
const balloonStamp = inkify(drawBalloonRaw, (x, y, r) => [x - r - 30, y - r * 1.2 - 12, x + r + 30, y + r * 2.6 + 6, 4], { norm: (r, color) => [Math.round(r), color, 0] });
export function drawBalloon(ctx, x, y, r, color, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 3) * 0.05);
  balloonStamp(ctx, 0, 0, r, color);
  ctx.restore();
}

// La valla se tambalea al recibir un golpe: se inclina la pegatina.
const fenceStamp = inkify(drawFenceRaw, (x, base, w, h) => [x - 60, base - h - 60, x + w + 60, base + 24], { norm: (w, h, hits) => [w, h, hits, 0, 0] });
export function drawFence(ctx, x, base, w, h, hits = 0, wobble = 0, t = 0) {
  ctx.save();
  ctx.translate(x + w / 2, base);
  if (wobble > 0) ctx.rotate(Math.sin(t * 40) * 0.08 * wobble);
  fenceStamp(ctx, -w / 2, 0, w, h, hits > 0 ? 1 : 0);
  ctx.restore();
}

const platformStamp = inkify((ctx, x, base, len, h) => drawPlatformRaw(ctx, x, x + len, base, h), (x, base, len, h) => [x - 12, base - h - 260, x + len + 30, base + 14]);
export function drawPlatform(ctx, x0, x1, base, h = 30) {
  platformStamp(ctx, x0, base, Math.round(x1 - x0), h);
}
