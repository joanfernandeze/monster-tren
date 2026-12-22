// Los ejemplos animados de los carteles de «cómo se juega»: una mano enseña qué hacer.
// Cada uno: (ctx, w, h, t, params) y dibuja dentro de una viñeta de w × h.
import { drawScenery, drawButton, drawHand, drawBox } from './draw.js';
import { drawAnimal } from './animals.js';
import { drawTrain } from './drawTrain.js';
import { getTrain, trainBounds } from './trains.js';
import { worldById } from './worlds.js';
import { drawCookie, drawMonster, drawCookieBoard, BODIES } from './drawCookies.js';
import { makeRound, COLORS, MODES } from './cookies.js';
import { createRng } from './rng.js';
import { drawBoard, drawNumStone, boardSize } from './drawNumbers.js';
import { COUNT_THINGS } from './counting.js';
import { drawRail, drawRailTile, drawGap, drawTurntable, drawBoardGround, drawTopTrain } from './drawRails.js';
import { RAIL_WORLDS } from './rails.js';

const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

// Mano que va de un sitio a otro y toca. k: 0..1 del viaje; press: hundida.
function hand(ctx, a, b, k, press) {
  const e = ease(k);
  drawHand(ctx, a.x + (b.x - a.x) * e, a.y + (b.y - a.y) * e + (press ? 10 : 0), 1);
}

export function demoRun(game) {
  return (ctx, w, h, t) => {
    const T = 5;
    const p = t % T;
    const world = worldById('campo');
    const base = h - 62;
    const train = getTrain(game.store.state.selected);
    const b = trainBounds(train);
    const s = 210 / b.w;
    const scroll = t * 190;
    drawScenery(ctx, w, h, base, scroll, world, t);
    // Primera mitad: una caja y salto. Segunda: una vaca y bocina.
    const jumpK = Math.max(0, Math.min(1, (p - 0.95) / 0.95));
    const jump = Math.sin(jumpK * Math.PI) * 135;
    const tx = w * 0.3;
    const boxX = tx + 60 + (1.42 - p) * 190;
    if (p < 2.6) drawBox(ctx, boxX, base, 0, { w: 62, h: 62 });
    const cowX = tx + 190 + (3.75 - Math.min(p, 3.75)) * 190;
    const flee = Math.max(0, p - 3.75);
    if (p > 2.3) drawAnimal(ctx, 'vaca', cowX - flee * 60, base - flee * flee * 330, { t, walk: true, scale: 0.7, rot: flee * 1.2, alpha: Math.max(0, 1 - flee * 0.9) });
    drawTrain(ctx, train, tx - ((b.minX + b.maxX) / 2) * s, base - jump, s, { wheelRot: t * 5, bounce: jump ? 0 : Math.abs(Math.sin(t * 14)) * 2, custom: game.store.state.custom[train.id] });
    const up = { x: w - 78, y: h - 84, r: 54, color: '#fb8c00', icon: 'up', pressed: p > 0.9 && p < 1.3 };
    const horn = { x: w - 206, y: h - 84, r: 54, color: '#fdd835', icon: 'horn', pressed: p > 3.55 && p < 4.1 };
    drawButton(ctx, up, t);
    drawButton(ctx, horn, t);
    const upP = { x: up.x + 14, y: up.y + 10 };
    const hp = { x: horn.x + 14, y: horn.y + 10 };
    if (p < 2.2) hand(ctx, { x: w - 130, y: h - 190 }, upP, (p - 0.3) / 0.5, up.pressed);
    else hand(ctx, upP, hp, (p - 2.6) / 0.7, horn.pressed);
  };
}

// La muestra usa una ronda de verdad del reto de ese mundo.
export function demoCookie(modeOf) {
  let key = null;
  let r = null;
  return (ctx, w, h, t) => {
    const mode = modeOf();
    if (key !== mode) {
      key = mode;
      r = makeRound(createRng(11), mode, { i: 0, w: 0 });
    }
    const base = h - 34;
    drawScenery(ctx, w, h, base, 0, worldById('campo'), t);
    const T = 4.2;
    const p = t % T;
    const board = r.mode === 'mix' || r.mode === 'pattern';
    const R = board ? 62 : 76;
    const xs = [0.46, 0.67, 0.88].map((k) => k * w);
    const right = r.monsters.findIndex((m) => m.right);
    const byColor = ['color', 'shapecolor', 'mix', 'pattern'].includes(mode);
    const fly = Math.max(0, Math.min(1, (p - 1.7) / 0.55));
    r.monsters.forEach((m, i) => {
      const ate = i === right && p > 2.25;
      drawMonster(ctx, xs[i], base, R, m, {
        look: i + 1, body: byColor ? COLORS[m.color].hex : mode === 'count' ? COLORS[m.body].hex : BODIES[0], t: t + i, mouth: ate ? 'chew' : 'open',
        jump: ate && p > 3 ? Math.abs(Math.sin((p - 3) * 8)) * 26 : 0, glow: i === right && p > 1 && p < 1.7 ? 0.8 : 0,
      });
    });
    const cr = board ? 46 : 58;
    const a = { x: w * 0.17, y: h * (board ? 0.68 : 0.56) };
    const b = { x: xs[right], y: base - R * 0.78 };
    if (fly < 1) drawCookie(ctx, a.x + (b.x - a.x) * fly, a.y + (b.y - a.y) * fly - Math.sin(fly * Math.PI) * 60, cr, r.cookie, { rot: fly * 5, k: 1, hidden: board && fly === 0 });
    if (board) drawCookieBoard(ctx, r, w / 2, 10, t, w * 0.7);
    if (p < 3.4) hand(ctx, { x: w * 0.3, y: h * 0.9 }, { x: b.x + 16, y: b.y + 30 }, (p - 0.5) / 0.8, p > 1.35 && p < 1.75);
  };
}

export function demoNumbers() {
  const q = { type: 'count', answer: 3, thing: COUNT_THINGS[0], options: [2, 3, 5] };
  return (ctx, w, h, t) => {
    drawScenery(ctx, w, h, h - 26, t * 20, worldById('campo'), t);
    const p = t % 4;
    const size = boardSize(q);
    drawBoard(ctx, q, w / 2, 14, t, { help: p < 1.4 ? { upto: Math.floor(p / 0.42) } : null, maxW: Math.min(size.w, w * 0.8) });
    const y = h - 78;
    const xs = [0.28, 0.5, 0.72].map((k) => k * w);
    const ok = p > 2.4;
    q.options.forEach((n, i) => {
      const good = n === q.answer;
      drawNumStone(ctx, xs[i], y + Math.sin(t * 2.2 + i * 2) * 4 - (ok && good ? Math.abs(Math.sin((p - 2.4) * 7)) * 22 : 0), 52, n, { glow: ok && good ? 1 : 0, alpha: ok && !good ? 0.45 : 1 });
    });
    hand(ctx, { x: w * 0.85, y: h - 20 }, { x: xs[1] + 18, y: y + 16 }, (p - 1.5) / 0.7, ok && p < 2.8);
  };
}

export function demoRails(levelOf, game) {
  return (ctx, w, h, t) => {
    const lv = levelOf();
    const world = worldById(lv.world);
    const specs = RAIL_WORLDS[lv.w];
    const both = specs.some((s) => s.put) && specs.some((s) => s.turn);
    const T = 4.6;
    const cycle = Math.floor(t / T);
    const turn = both ? cycle % 2 === 1 : specs.some((s) => s.turn);
    const p = t % T;
    drawScenery(ctx, w, h, h - 20, 0, world, t);
    const S = Math.min(118, (w - 60) / (turn ? 4.4 : 5.9));
    const cols = 4;
    const ox = turn ? (w - cols * S) / 2 : 24;
    const oy = h / 2 - S * 0.5;
    drawBoardGround(ctx, ox, oy, cols, 1, S, world);
    const X = (c) => ox + (c + 0.5) * S;
    const y = oy + S / 2;
    const done = p > 2.3;
    for (const c of [0, 1, 3]) drawRail(ctx, '02', X(c), y, S, world);
    const tray = { x: ox + cols * S + S * 0.95, y };
    const k = ease((p - 0.9) / 1.2);
    if (turn) {
      drawTurntable(ctx, X(2), y, S, t, done);
      const r = Math.max(0, Math.min(1, (p - 2.05) / 0.25));
      drawRail(ctx, '02', X(2), y, S, world, { rot: (r - 1) * (Math.PI / 2), k: done ? 1 : 0.86 });
    } else {
      if (done) drawRail(ctx, '02', X(2), y, S, world);
      else drawGap(ctx, X(2), y, S, t, p > 1.6);
      if (!done) drawRailTile(ctx, '02', tray.x + (X(2) - tray.x) * k, tray.y + (y - tray.y) * k - Math.sin(k * Math.PI) * 40, S, world, { k: 0.95, lift: p > 0.8 ? 1 : 0 });
    }
    const go = Math.max(0, p - 2.8);
    const colors = getTrain(game.store.state.selected).colors;
    drawTopTrain(ctx, 'engine', X(0) + go * go * S * 1.6, y, 0, S, colors);
    if (turn) {
      if (p < 2.9) hand(ctx, { x: w * 0.85, y: h * 0.85 }, { x: X(2) + 14, y: y + 10 }, (p - 0.8) / 0.9, p > 1.95 && p < 2.35);
    } else if (p < 2.8) hand(ctx, tray, { x: X(2) + 10, y: y + 8 }, (p - 0.9) / 1.2, false);
  };
}

export const cookieMode = (w) => MODES[w];
