// Taller de pintura (entre montar y la vía): botes de pintura y pegatinas.
// Se toca un bote y luego una pieza; las pegatinas se arrastran encima del tren.
// Si ya han salido en el cofre sorpresa, también hay pegatinas nuevas y botones para cambiar
// de gorro y de bocina.
// El botón verde lleva a la vía, así que se puede saltar con un toque.
import { getTrain, trainBounds } from '../trains.js';
import { drawScenery, drawButton, hitButton, roundRectPath, fillRoundRect, circle, drawIcon, drawHand } from '../draw.js';
import { drawTrain, drawSticker, drawHat } from '../drawTrain.js';
import { ownedOf } from '../gifts.js';
import { hatsOf, stickersOf } from '../support.js';
import { createFx } from '../fx.js';
import { INK, inked, stamp, panel, inkFill } from '../comic.js';
import {
  PAINTS, STICKERS, STICKER_SIZE, emptyCustom, paintPiece, addSticker, removeSticker, pieceAt, stickerAt, shade,
} from '../custom.js';

const ERASER = PAINTS.length; // el último bote es la goma
// La cartela de ayuda, a la derecha de los botones de gorro y bocina (si hay sitio y ya los tiene).
export function paintTipFrom(game, view) {
  const st = game.store.state;
  const n = (hatsOf(st).length ? 1 : 0) + (ownedOf(st.gifts, 'horn').length ? 1 : 0);
  return view.safe.left + (n && view.W > 1200 ? 368 + n * 120 : 362);
}

const LIFT = 46; // la pegatina va un poco por encima del dedo, para verla

export function createPaint(game) {
  const { view } = game;
  const goBtn = { x: 0, y: 0, r: 92, color: '#43a047', icon: 'right', pulse: true, pressed: false };
  const hatBtn = { x: 0, y: 0, r: 50 };
  const hornBtn = { x: 0, y: 0, r: 50 };
  const owned = (kind) => (kind === 'hat' ? hatsOf(game.store.state) : kind === 'sticker' ? stickersOf(game.store.state) : ownedOf(game.store.state.gifts, kind));
  let train, bb, custom, earned, scale, origin, groundY;
  let pots = [];
  let tray = [];
  let selected = 0;
  let held = null;
  let fx = createFx();
  let t = 0;
  let idle = 0;
  let garage = null; // si se ha entrado desde el garaje: a dónde vuelve luego el garaje

  function layout() {
    const left = view.safe.left;
    const right = view.W - view.safe.right;
    groundY = view.H - view.safe.bottom - 150;
    goBtn.x = right - 120;
    goBtn.y = 130;

    // Botes abajo, en fila.
    const n = PAINTS.length + 1;
    const step = Math.min(118, (right - left - 60) / n);
    const potY = view.H - view.safe.bottom - 66;
    pots = Array.from({ length: n }, (_, i) => ({
      i, x: (left + right) / 2 + (i - (n - 1) / 2) * step, y: potY, r: Math.min(44, step * 0.42),
    }));

    // Pegatinas a la izquierda: en dos columnas, o en tres si ya hay pegatinas del cofre.
    const kinds = [...STICKERS, ...owned('sticker')];
    const cols = kinds.length > 6 ? 3 : 2;
    const cell = cols === 3 ? 78 : 112;
    const rowH = cols === 3 ? Math.min(96, 480 / Math.ceil(kinds.length / 3)) : 120;
    tray = kinds.map((kind, i) => ({
      kind, x: left + 72 + (i % cols) * cell - (cols === 3 ? 18 : 0), y: 130 + Math.floor(i / cols) * rowH, size: cols === 3 ? 66 : 84,
    }));

    // Botones de gorro y bocina (si ya hay alguno), arriba, encima del tren.
    const x0 = left + 250;
    const extras = owned('hat').length > 0 || owned('horn').length > 0;
    // A la derecha del botón de pausa, sin tocarlo.
    hatBtn.x = x0 + 170;
    hornBtn.x = x0 + (owned('hat').length ? 290 : 170);
    hatBtn.y = 74;
    hornBtn.y = 74;

    // El tren, tan grande como quepa: o al lado del botón verde, o por debajo de él.
    const fit = (x1, top) => ({ x1, top, s: Math.min((x1 - x0) / bb.w, (groundY - top) / bb.h) });
    const a = fit(goBtn.x - goBtn.r - 30, extras ? 150 : 60);
    const b = fit(right - 30, goBtn.y + goBtn.r + 30);
    const area = a.s >= b.s ? a : b;
    scale = area.s;
    origin = { x: (x0 + area.x1) / 2 - ((bb.minX + bb.maxX) / 2) * scale, y: groundY };
  }

  const toDesign = (x, y) => ({ x: (x - origin.x) / scale, y: (y - origin.y) / scale });

  function save(next) {
    custom = next;
    game.store.customize(train.id, custom);
  }

  // Pegatina ya puesta bajo el dedo (la de encima primero).
  function stickerUnder(p) {
    for (let i = custom.stickers.length - 1; i >= 0; i--) {
      const st = custom.stickers[i];
      const pc = train.pieces.find((q) => q.id === st.piece);
      if (!pc) continue;
      const sx = origin.x + (pc.x + st.x) * scale;
      const sy = origin.y + (pc.y + st.y) * scale;
      if (Math.hypot(p.x - sx, p.y - sy) <= Math.max(36, STICKER_SIZE * scale * 0.6)) return i;
    }
    return -1;
  }

  function paintAt(p) {
    const d = toDesign(p.x, p.y);
    const pc = pieceAt(train, d.x, d.y);
    if (!pc) return;
    if (selected === ERASER) {
      if (!custom.colors[pc.id]) return;
      save(paintPiece(custom, pc.id, null));
      fx.burst(p.x, p.y, { count: 14, colors: ['#ffffff', '#f8bbd0'], speed: 260, gravity: 200, life: 0.6, size: 18, shape: 'star' });
      game.sound('whoosh');
      return;
    }
    const color = PAINTS[selected];
    save(paintPiece(custom, pc.id, color));
    fx.burst(p.x, p.y, { count: 18, colors: [color, shade(color, -0.25), shade(color, 0.3)], speed: 420, gravity: 900, life: 0.7, size: 20 });
    game.sound('splash');
  }

  function dropHeld() {
    const d = toDesign(held.x, held.y - LIFT);
    const st = stickerAt(train, held.kind, d.x, d.y);
    if (st) {
      save(addSticker(custom, st));
      fx.burst(held.x, held.y - LIFT, { count: 10, colors: ['#ffffff', '#fff59d'], speed: 240, gravity: 300, life: 0.6, size: 16, shape: 'star' });
      game.sound('pop');
    } else {
      // Fuera del tren: la pegatina desaparece.
      fx.burst(held.x, held.y - LIFT, { count: 10, colors: ['#eceff1', '#b0bec5'], speed: 200, gravity: -100, life: 0.6, size: 22 });
      game.sound('whoosh');
    }
    held = null;
  }

  // Gorro: cada toque pasa al siguiente de los que tiene (y luego, sin gorro).
  function nextHat() {
    const list = [null, ...owned('hat')];
    const i = list.indexOf(game.store.state.hat);
    game.store.equip('hat', list[(i + 1) % list.length]);
    game.sound('pop');
    fx.burst(hatBtn.x, hatBtn.y, { count: 10, colors: ['#ffd600', '#ffffff'], speed: 240, gravity: 200, life: 0.6, size: 16, shape: 'star' });
  }

  function nextHorn() {
    const list = [null, ...owned('horn')];
    const i = list.indexOf(game.store.state.horn);
    game.store.equip('horn', list[(i + 1) % list.length]);
    game.horn();
  }

  function drawExtraButtons(ctx) {
    if (owned('hat').length) {
      circle(ctx, hatBtn.x + 5, hatBtn.y + 8, hatBtn.r + 3, INK);
      ctx.beginPath();
      ctx.arc(hatBtn.x, hatBtn.y, hatBtn.r, 0, Math.PI * 2);
      inkFill(ctx, '#ffffff', 3);
      const hat = game.store.state.hat;
      if (hat) inked(ctx, hatBtn.x - 60, hatBtn.y - 60, hatBtn.x + 60, hatBtn.y + 40, (c) => drawHat(c, hat, hatBtn.x, hatBtn.y + 24, 70), { w: 3 });
      else {
        // Sin gorro: un gorro gris tachado.
        drawHat(ctx, 'vaquero', hatBtn.x, hatBtn.y + 18, 70);
        ctx.strokeStyle = '#e53935';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(hatBtn.x - 30, hatBtn.y - 30);
        ctx.lineTo(hatBtn.x + 30, hatBtn.y + 30);
        ctx.stroke();
      }
    }
    if (owned('horn').length) {
      circle(ctx, hornBtn.x + 5, hornBtn.y + 8, hornBtn.r + 3, INK);
      const colors = { pato: '#ffb300', trompeta: '#ff7043', barco: '#1e88e5', payaso: '#ec407a' };
      ctx.beginPath();
      ctx.arc(hornBtn.x, hornBtn.y, hornBtn.r, 0, Math.PI * 2);
      inkFill(ctx, colors[game.store.state.horn] || '#fdd835', 3);
      ctx.save();
      ctx.translate(hornBtn.x, hornBtn.y);
      inked(ctx, -hornBtn.r, -hornBtn.r, hornBtn.r, hornBtn.r, (c) => drawIcon(c, 'horn', hornBtn.r), { w: 3 });
      ctx.restore();
    }
  }

  function goRun() {
    game.sound('click');
    if (garage) game.go('garage', garage);
    else game.go('run', { trainId: train.id, earned });
  }

  // Alrededor de (0, 0): se guarda ya dibujado.
  function drawPot(ctx, pot) {
    const r = pot.r;
    const x = 0;
    const y = 0;
    if (pot.i === ERASER) {
      // Goma: rosa con funda azul.
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.4);
      fillRoundRect(ctx, -r * 1.05, -r * 0.5, r * 2.1, r, r * 0.25, '#f48fb1');
      fillRoundRect(ctx, -r * 0.1, -r * 0.5, r * 1.15, r, r * 0.25, '#1e88e5');
      ctx.restore();
      return;
    }
    const color = PAINTS[pot.i];
    // Bote de pintura con la pintura asomando y un chorrete.
    fillRoundRect(ctx, x - r * 0.8, y - r * 0.55, r * 1.6, r * 1.3, r * 0.22, '#cfd8dc');
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.55, r * 0.8, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    roundRectPath(ctx, x - r * 0.45, y - r * 0.6, r * 0.28, r * 0.75, r * 0.14);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = color === '#ffffff' ? '#90a4ae' : shade(color, -0.3);
    ctx.beginPath();
    ctx.ellipse(x, y - r * 0.55, r * 0.8, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    fillRoundRect(ctx, x - r * 0.8, y + r * 0.1, r * 1.6, r * 0.26, 4, color);
  }

  return {
    enter({ trainId, earned: e = 0, from = null, back = 'home' } = {}) {
      garage = from === 'garage' ? { from: back } : null;
      goBtn.icon = garage ? 'garage' : 'right';
      game.music('menu');
      train = getTrain(trainId);
      bb = trainBounds(train);
      custom = game.store.state.custom[train.id] || emptyCustom();
      earned = e;
      // Empieza con un color que se note: ni el del tren ni el que ya tiene pintado.
      const now = [train.colors.main, custom.colors.cuerpo];
      selected = PAINTS.findIndex((c) => !now.includes(c));
      idle = 0;
      held = null;
      fx = createFx();
      t = 0;
      layout();
    },
    exit() {
      held = null;
    },
    resize: layout,
    // Para las pruebas en el ordenador (ver main.js).
    debug: () => ({ custom, origin, scale, pots, tray, goBtn, selected, hatBtn, hornBtn }),
    update(dt) {
      t += dt;
      if (!held) idle += dt;
      fx.update(dt);
    },
    draw(ctx) {
      drawScenery(ctx, view.W, view.H, groundY, 0);
      // Fondo de la bandeja de pegatinas, del tamaño que ocupen.
      const pad = tray[0].size * 0.72;
      const tx0 = Math.min(...tray.map((q) => q.x)) - pad;
      const ty0 = Math.min(...tray.map((q) => q.y)) - pad;
      const tx1 = Math.max(...tray.map((q) => q.x)) + pad;
      const ty1 = Math.max(...tray.map((q) => q.y)) + pad + (tray.length <= 6 ? 120 * (3 - Math.ceil(tray.length / 2)) : 0);
      panel(ctx, tx0, ty0, tx1 - tx0, ty1 - ty0, 28, 'rgba(255, 255, 255, 0.6)', { shadow: 0, ink: 3 });
      const trayKey = tray.map((q) => `${q.kind},${Math.round(q.x - tx0)},${Math.round(q.y - ty0)},${Math.round(q.size)}`).join('|');
      stamp(ctx, `bandeja|${trayKey}`, tx0, ty0, [0, 0, tx1 - tx0, ty1 - ty0], (c) => { for (const it of tray) drawSticker(c, it.kind, it.x - tx0, it.y - ty0, it.size); }, { w: 3 });
      drawTrain(ctx, train, origin.x, origin.y, scale, { custom, hat: game.store.state.hat });
      drawExtraButtons(ctx);
      for (const pot of pots) {
        if (pot.i === selected) circle(ctx, pot.x, pot.y + pot.r * 0.2, pot.r * 1.3, 'rgba(255, 255, 255, 0.55)');
        const r = pot.r * 1.3;
        const lift = pot.i === selected ? 16 + Math.sin(t * 6) * 3 : 0;
        stamp(ctx, `bote|${pot.i}|${pot.r.toFixed(1)}`, pot.x, pot.y - lift, [-r, -r, r, r], (c) => drawPot(c, pot), { w: 4 });
      }
      drawButton(ctx, goBtn, t);
      fx.draw(ctx);
      // Sin tocar un rato: una mano coge color del bote y lo lleva al tren.
      if (idle > 5 && !held) {
        const pot = pots[selected];
        const k = Math.min(1, ((idle - 5) % 2.4) / 1.6);
        const pc = train.pieces.find((q) => q.type === 'body');
        const tx = origin.x + pc.x * scale;
        const ty = origin.y + pc.y * scale;
        drawHand(ctx, pot.x + (tx - pot.x) * k, pot.y + (ty - pot.y) * k - Math.sin(k * Math.PI) * 60, 1.1);
      }
      if (held) drawSticker(ctx, held.kind, held.x, held.y - LIFT, Math.max(60, STICKER_SIZE * scale) * 1.15);
    },
    down(p) {
      if (held) return;
      idle = 0;
      if (hitButton(goBtn, p)) {
        goBtn.pressed = true;
        return;
      }
      if (owned('hat').length && hitButton(hatBtn, p)) {
        nextHat();
        return;
      }
      if (owned('horn').length && hitButton(hornBtn, p)) {
        nextHorn();
        return;
      }
      const pot = pots.find((q) => Math.hypot(p.x - q.x, p.y - q.y) <= q.r * 1.3);
      if (pot) {
        selected = pot.i;
        game.sound('pop');
        return;
      }
      const it = tray.find((q) => Math.hypot(p.x - q.x, p.y - q.y) <= q.size * 0.66);
      if (it) {
        held = { kind: it.kind, x: p.x, y: p.y, id: p.id };
        game.sound('pop');
        return;
      }
      const i = stickerUnder(p);
      if (i >= 0) {
        // Despegar una pegatina para moverla o quitarla.
        held = { kind: custom.stickers[i].kind, x: p.x, y: p.y, id: p.id };
        save(removeSticker(custom, i));
        return;
      }
      paintAt(p);
    },
    move(p) {
      if (held && held.id === p.id) {
        held.x = p.x;
        held.y = p.y;
      }
    },
    up(p) {
      if (held && held.id === p.id) dropHeld();
      if (goBtn.pressed && hitButton(goBtn, p)) goRun();
      goBtn.pressed = false;
    },
    key(code, isDown) {
      if (isDown && (code === 'Enter' || code === 'ArrowRight')) goRun();
    },
  };
}
