// Fase A: montar el tren arrastrando las piezas a su silueta.
import { BUILD, ECONOMY } from '../config.js';
import { getTrain, trainBounds } from '../trains.js';
import { findSnapSlot, isComplete } from '../snap.js';
import { createRng, shuffle } from '../rng.js';
import { drawScenery, drawHand, drawButton, hitButton } from '../draw.js';
import { drawPiece, drawSlot, drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';

const trayWidth = (view) => Math.max(200, view.W * 0.17);
// El botón de pausa va a la derecha de la bandeja izquierda: encima taparía la primera pieza.
export const buildPause = (view) => ({ x: Math.max(view.W / 2 - Math.min(420, view.W * 0.31) - 46, view.safe.left + 16 + trayWidth(view) * 0.925 + 50), y: 56 });

export function createBuild(game) {
  const { view } = game;
  let train;
  let scale;
  let origin;
  let slots = [];
  let pieces = [];
  let drag = null;
  let idle = 0;
  let hint = null;
  let hints = 0; // veces que ha salido la ayuda seguidas
  let done = false;
  let doneT = 0;
  let fx = createFx();
  let t = 0;
  let skipped = false;
  // Si la parada ya está hecha, se puede ir directo a jugar (el tren se monta solo, sin premio).
  const skip = { x: 0, y: 0, r: 46, color: '#43a047', icon: 'right' };
  const canSkip = () => !!((game.store.state.stars[game.level] || 0) & 1);

  // Colores del taller: las piezas sueltas ya salen pintadas.
  const customOf = () => game.store.state.custom[train.id];
  const paintOf = (piece) => customOf()?.colors[piece.id];

  function setup(trainId) {
    train = getTrain(trainId);
    const b = trainBounds(train);
    const groundY = view.H - 100;
    // Bandejas a los lados (hasta 6 piezas cada una) y el tren en medio, tan grande como quepa.
    const trayW = trayWidth(view);
    const leftEdge = view.safe.left + 16;
    const rightEdge = view.W - view.safe.right - 16;
    const areaW = rightEdge - leftEdge - 2 * trayW - 30;
    scale = Math.min(areaW / b.w, (groundY - 80) / b.h);
    origin = { x: (leftEdge + rightEdge) / 2 - ((b.minX + b.maxX) / 2) * scale, y: groundY };
    slots = train.pieces.map((p) => ({
      piece: p,
      type: p.type,
      filled: false,
      by: null,
      x: origin.x + p.x * scale,
      y: origin.y + p.y * scale,
    }));
    // El chasis viene ya puesto: es la base sobre la que se monta el tren.
    for (const s of slots) {
      if (BUILD.preplaced.includes(s.type)) {
        s.filled = true;
        s.by = { piece: s.piece, x: s.x, y: s.y, s: scale };
      }
    }

    // Bandejas a izquierda y derecha, con las piezas sueltas desordenadas.
    const loose = train.pieces.filter((p) => !BUILD.preplaced.includes(p.type));
    const order = shuffle(createRng(Date.now() >>> 0), loose);
    const perSide = Math.ceil(order.length / 2);
    const top = 30;
    const bottom = view.H - 20;
    const cellH = (bottom - top) / perSide;
    const sides = [
      [leftEdge, leftEdge + trayW],
      [rightEdge - trayW, rightEdge],
    ];
    pieces = order.map((p, i) => {
      const side = i < perSide ? 0 : 1;
      const row = side === 0 ? i : i - perSide;
      const [a, z] = sides[side];
      const cellW = z - a;
      const homeX = (a + z) / 2;
      const homeY = top + cellH * (row + 0.5);
      const trayScale = Math.min(scale, (cellW * 0.85) / p.w, (cellH * 0.8) / p.h);
      return { piece: p, type: p.type, homeX, homeY, x: homeX, y: homeY, s: trayScale, trayScale, placed: false, anim: null };
    });
    drag = null;
    idle = 0;
    hint = null;
    hints = 0;
    done = false;
    doneT = 0;
    skipped = false;
    skip.x = view.W / 2;
    skip.y = view.H - 52;
    fx = createFx();
  }

  function animateTo(pc, x, y, s, dur) {
    pc.anim = { fromX: pc.x, fromY: pc.y, fromS: pc.s, toX: x, toY: y, toS: s, t: 0, dur };
  }

  // Zona de agarre generosa: al menos 90 × 90 px alrededor del centro de la pieza.
  function grabbable(pc, p) {
    const hw = Math.max((pc.piece.w * pc.s) / 2, 45) + 15;
    const hh = Math.max((pc.piece.h * pc.s) / 2, 45) + 15;
    return Math.abs(p.x - pc.x) <= hw && Math.abs(p.y - pc.y) <= hh;
  }

  function finish() {
    done = true;
    doneT = 0;
    game.sound('whistle');
    fx.confetti(view.W, 70);
  }

  return {
    enter({ trainId } = {}) {
      game.music('menu');
      setup(trainId);
    },
    // Para las pruebas en el ordenador (ver main.js).
    debug: () => ({ pieces, slots, done, hint, skip }),
    update(dt) {
      t += dt;
      fx.update(dt);
      for (const pc of pieces) {
        if (pc.anim) {
          const a = pc.anim;
          a.t += dt;
          const k = Math.min(1, a.t / a.dur);
          const e = 1 - Math.pow(1 - k, 3);
          pc.x = a.fromX + (a.toX - a.fromX) * e;
          pc.y = a.fromY + (a.toY - a.fromY) * e;
          pc.s = a.fromS + (a.toS - a.fromS) * e;
          if (k >= 1) pc.anim = null;
        } else if (drag && drag.pc === pc) {
          pc.s += (scale - pc.s) * Math.min(1, dt * 12);
        }
      }
      if (done) {
        doneT += dt;
        if (doneT > 2) {
          const bonus = skipped ? 0 : ECONOMY.buildBonus;
          game.store.addCoins(bonus);
          game.go('paint', { trainId: train.id, earned: bonus });
        }
        return;
      }
      if (hint) {
        hint.t += dt;
        if (hint.t > 3) {
          hint = null;
          idle = 0;
        }
      } else if (!drag) {
        idle += dt;
        if (idle > BUILD.hintDelay) {
          const free = pieces.filter((pc) => !pc.placed && !pc.anim);
          if (free.length) {
            const pc = free[Math.floor(Math.random() * free.length)];
            hint = { pc, slot: slots.find((s) => !s.filled && s.type === pc.type), t: 0 };
            hints += 1;
            if (hints % 3 === 2) game.speak('¡Monta tu tren! Arrastra cada pieza a su sitio.');
          }
        }
      }
    },
    draw(ctx) {
      drawScenery(ctx, view.W, view.H, origin.y, 0);
      if (done) {
        drawTrain(ctx, train, origin.x, origin.y, scale, { bounce: Math.abs(Math.sin(doneT * 8)) * 12, wheelRot: doneT * 3, custom: customOf() });
      } else {
        for (const s of slots) {
          if (s.filled) continue;
          // Mientras se lleva una pieza, se iluminan los huecos donde encaja.
          const glow = drag && drag.pc.type === s.type ? 0.7 : hint && hint.slot === s ? Math.sin(hint.t * 10) * 0.5 + 0.5 : 0;
          drawSlot(ctx, train, s.piece, s.x, s.y, scale, glow);
        }
        for (const s of slots) {
          if (s.filled) drawPiece(ctx, train, s.by.piece, s.by.x, s.by.y, s.by.s, { paint: paintOf(s.by.piece) });
        }
        for (const pc of pieces) {
          if (pc.placed) continue;
          const rot = hint && hint.pc === pc ? Math.sin(hint.t * 14) * 0.15 : 0;
          drawPiece(ctx, train, pc.piece, pc.x, pc.y, pc.s, { rot, paint: paintOf(pc.piece) });
        }
      }
      if (canSkip() && !done) drawButton(ctx, skip, t);
      fx.draw(ctx);
      // La mano enseña el arrastre: de la pieza a su hueco.
      if (hint && hint.slot && !done) {
        const k = Math.min(1, (hint.t % 1.5) / 1.1);
        const e = k * k * (3 - 2 * k);
        drawHand(ctx, hint.pc.x + (hint.slot.x - hint.pc.x) * e, hint.pc.y + (hint.slot.y - hint.pc.y) * e - Math.sin(e * Math.PI) * 60, 1.1);
      }
    },
    down(p) {
      if (done || drag) return;
      if (canSkip() && hitButton(skip, p)) {
        skipped = true;
        finish();
        doneT = 1;
        return;
      }
      for (let i = pieces.length - 1; i >= 0; i--) {
        const pc = pieces[i];
        if (pc.placed || pc.anim || !grabbable(pc, p)) continue;
        drag = { pc, id: p.id, dx: pc.x - p.x, dy: pc.y - p.y };
        pieces.splice(i, 1);
        pieces.push(pc); // la pieza cogida se dibuja encima de las demás
        hint = null;
        hints = 0;
        idle = 0;
        game.sound('pop');
        return;
      }
    },
    move(p) {
      if (drag && p.id === drag.id) {
        drag.pc.x = p.x + drag.dx;
        drag.pc.y = p.y + drag.dy;
      }
    },
    up(p) {
      if (!drag || p.id !== drag.id) return;
      const pc = drag.pc;
      drag = null;
      const slot = findSnapSlot(pc.type, slots, pc.x, pc.y, BUILD.snapRadius);
      if (slot) {
        slot.filled = true;
        slot.by = pc;
        pc.placed = true;
        animateTo(pc, slot.x, slot.y, scale, 0.15);
        game.sound('click');
        fx.burst(slot.x, slot.y, { count: 14, colors: ['#fff59d', '#ffffff', '#ffeb3b'], speed: 260, gravity: 200, shape: 'star', size: 18 });
        idle = 0;
        if (isComplete(slots)) finish();
      } else {
        animateTo(pc, pc.homeX, pc.homeY, pc.trayScale, 0.35);
        game.sound('whoosh');
      }
    },
  };
}
