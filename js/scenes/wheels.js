// Minijuego: cambio de ruedas. Un gato levanta el tren, las ruedas viejas (pinchadas) se van rodando
// y hay que arrastrar las nuevas a su sitio. Cada una se atornilla sola (¡rrrr!). Con todas puestas,
// el gato baja y el tren se va pitando.
import { createPurse } from '../mission.js';
import { MINI } from '../config.js';
import { getTrain, trainBounds } from '../trains.js';
import { findSnapSlot, isComplete } from '../snap.js';
import { drawSky, drawCoinCounter, fillRoundRect, circle, drawHand, starPath } from '../draw.js';
import { drawTrain, drawPiece } from '../drawTrain.js';
import { createFx } from '../fx.js';
import { INK, inked, fillDots, inkStroke } from '../comic.js';

const LIFT = 70; // cuánto sube el tren con el gato (px)

export function createWheels(game) {
  const { view } = game;
  const purse = createPurse(game);
  let train, bb, scale, ox, fx, t;
  let slots, tires, old, dropped, drag, state, stateT, lift, idle, driveX, wheelRot;

  const groundY = () => view.H - 130;
  const trainY = () => groundY() - lift;
  const custom = () => game.store.state.custom[train.id];
  const wheelPieces = () => train.pieces.filter((p) => p.type === 'wheel');

  function layout() {
    const left = view.safe.left + 30;
    const rackW = Math.max(220, view.W * 0.2);
    const right = view.W - view.safe.right - rackW - 30;
    scale = Math.min((right - left) / bb.w, (groundY() - LIFT - 150) / bb.h, 0.85);
    ox = (left + right) / 2 - ((bb.minX + bb.maxX) / 2) * scale;
    // Estantería de ruedas nuevas a la derecha, en dos columnas.
    const rx = view.W - view.safe.right - rackW / 2 - 20;
    tires.forEach((tr, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const gap = Math.max(tr.piece.w * scale + 20, 100);
      tr.homeX = rx + (col - 0.5) * gap;
      tr.homeY = 160 + row * (tr.piece.h * scale + 50);
      if (!tr.slot && !tr.anim && (!drag || drag.tr !== tr)) {
        tr.x = tr.homeX;
        tr.y = tr.homeY;
      }
    });
    placeSlots();
  }

  // Los huecos de las ruedas van con el tren (que sube y baja con el gato).
  function placeSlots() {
    for (const s of slots) {
      s.x = ox + s.piece.x * scale;
      s.y = trainY() + s.piece.y * scale;
    }
    for (const tr of tires) {
      if (tr.slot && !tr.anim) {
        tr.x = tr.slot.x;
        tr.y = tr.slot.y;
      }
    }
  }

  function grabbable(tr, p) {
    const r = Math.max((tr.piece.w * scale) / 2, 50) + 15;
    return Math.hypot(p.x - tr.x, p.y - tr.y) <= r;
  }

  function drawJack(ctx, x) {
    // Gato hidráulico: base, columna que sube y plato.
    const top = trainY() - 4;
    fillRoundRect(ctx, x - 50, groundY() - 22, 100, 26, 8, '#c62828');
    ctx.fillStyle = '#b0bec5';
    ctx.fillRect(x - 12, top, 24, groundY() - 22 - top);
    fillRoundRect(ctx, x - 36, top - 10, 72, 16, 6, '#e53935');
    fillRoundRect(ctx, x + 30, groundY() - 50, 70, 12, 6, '#455a64');
  }

  function drawSlotRing(ctx, s, glow) {
    const r = (s.piece.w * scale) / 2;
    ctx.save();
    ctx.setLineDash([14, 12]);
    ctx.lineWidth = 7;
    ctx.strokeStyle = glow ? '#ffd600' : 'rgba(255, 255, 255, 0.9)';
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    circle(ctx, s.x, s.y, r * 0.2, '#78909c');
  }

  function finish() {
    state = 'down';
    stateT = 0;
    game.sound('pssst');
  }

  return {
    enter({ trainId, ...won } = {}) {
      game.music('mini');
      train = getTrain(trainId);
      bb = trainBounds(train);
      purse.start(won);
      fx = createFx();
      t = 0;
      lift = 0;
      slots = wheelPieces().map((p) => ({ piece: p, type: 'wheel', filled: false, x: 0, y: 0 }));
      tires = wheelPieces().map((p) => ({ piece: p, x: 0, y: 0, homeX: 0, homeY: 0, slot: null, anim: null, screw: 0 }));
      old = [];
      dropped = false;
      drag = null;
      state = 'up'; // up (el gato sube) → fit (poner ruedas) → down (el gato baja) → go (se va) → done
      stateT = 0;
      idle = 0;
      driveX = 0;
      wheelRot = 0;
      layout();
      game.sound('drill');
    },
    exit() {
      purse.bank();
      drag = null;
    },
    resize: layout,
    debug: () => ({ state, slots, tires, lift, coins: purse.total() }),
    update(dt) {
      t += dt;
      stateT += dt;
      fx.update(dt);
      if (state === 'up') {
        lift = Math.min(LIFT, lift + dt * LIFT * 1.6);
        if (lift >= LIFT && !dropped) {
          dropped = true;
          // ¡Las ruedas pinchadas se caen y se van rodando!
          game.sound('pssst');
          old = slots.map((s, i) => ({ piece: s.piece, x: s.x, y: s.y, vy: 0, vx: -480 - i * 70, rot: 0, delay: i * 0.12 }));
        }
        if (dropped && stateT > 2.2) {
          state = 'fit';
          stateT = 0;
          idle = 0;
        }
      } else if (state === 'down') {
        lift = Math.max(0, lift - dt * LIFT * 1.8);
        if (lift <= 0 && stateT > 0.8) {
          state = 'go';
          stateT = 0;
          purse.loose += MINI.wheelsCoins;
          purse.bank();
          game.horn();
          fx.text(view.W / 2, 160, `+${MINI.wheelsCoins}`, { color: '#f9a825', size: 56 });
          fx.confetti(view.W, 60);
        }
      } else if (state === 'go') {
        // Arranca y se va por la derecha con las ruedas nuevas.
        if (stateT > 0.6) {
          driveX += dt * Math.min(900, (stateT - 0.6) * 1400);
          wheelRot += dt * 12;
        }
        if (stateT > 1.2 && stateT - dt <= 1.2) game.sound('fanfare');
        if (stateT > 3) game.go('chest', { trainId: train.id, earned: purse.bank() });
      }
      for (const o of old) {
        o.delay -= dt;
        if (o.delay > 0) continue;
        o.vy += 1800 * dt;
        o.y += o.vy * dt;
        const floor = groundY() - (o.piece.h * scale) / 2 * 0.8;
        if (o.y > floor) {
          o.y = floor;
          o.vy = o.vy > 300 ? -o.vy * 0.35 : 0;
          if (Math.abs(o.vy) > 50) game.sound('boing');
        }
        o.x += o.vx * dt;
        o.rot += (o.vx * dt) / ((o.piece.w * scale) / 2);
      }
      old = old.filter((o) => o.x > -200);
      placeSlots();
      // Ruedas que vuelan a su sitio o a la estantería.
      for (const tr of tires) {
        if (tr.anim) {
          const a = tr.anim;
          a.t += dt;
          const k = Math.min(1, a.t / a.dur);
          const e = 1 - Math.pow(1 - k, 3);
          const toX = tr.slot ? tr.slot.x : tr.homeX;
          const toY = tr.slot ? tr.slot.y : tr.homeY;
          tr.x = a.fromX + (toX - a.fromX) * e;
          tr.y = a.fromY + (toY - a.fromY) * e;
          if (k >= 1) tr.anim = null;
        }
        if (tr.slot && !tr.anim && tr.screw < 1) {
          // ¡Rrrr! La llave la atornilla sola.
          tr.screw = Math.min(1, tr.screw + dt / 0.6);
          if (Math.random() < dt * 14) {
            fx.burst(tr.x, tr.y, { count: 1, colors: ['#fff59d', '#ffffff'], speed: 260, gravity: 500, life: 0.4, size: 10, shape: 'spark' });
          }
          if (tr.screw >= 1) {
            game.sound('pop');
            fx.burst(tr.x, tr.y, { count: 8, colors: ['#ffd600', '#ffffff'], speed: 240, gravity: 200, life: 0.6, size: 16, shape: 'star' });
          }
        }
      }
      if (state === 'fit') {
        if (!drag) idle += dt;
        if (isComplete(slots) && tires.every((tr) => tr.screw >= 1)) finish();
      }
    },
    draw(ctx) {
      drawSky(ctx, view.W, view.H);
      // Taller: pared, suelo y una estantería.
      ctx.fillStyle = '#eceff1';
      ctx.fillRect(0, groundY() - 330, view.W, 330);
      fillDots(ctx, 0, groundY() - 330, view.W, 330, 'rgba(96, 125, 139, 0.16)', 14, 0.45);
      ctx.fillStyle = '#b0bec5';
      for (let x = 0; x < view.W; x += 160) ctx.fillRect(x, groundY() - 330, 6, 330);
      ctx.fillStyle = INK;
      ctx.fillRect(0, groundY() - 334, view.W, 5);
      ctx.fillStyle = '#607d8b';
      ctx.fillRect(0, groundY(), view.W, view.H - groundY());
      fillDots(ctx, 0, groundY() + 24, view.W, view.H - groundY(), 'rgba(0, 0, 0, 0.14)', 12, 0.45);
      ctx.fillStyle = '#fdd835';
      for (let x = 0; x < view.W; x += 90) {
        ctx.beginPath();
        ctx.moveTo(x, groundY());
        ctx.lineTo(x + 45, groundY());
        ctx.lineTo(x + 25, groundY() + 18);
        ctx.lineTo(x - 20, groundY() + 18);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = INK;
      ctx.fillRect(0, groundY() + 18, view.W, 5);
      ctx.fillRect(0, groundY() - 3, view.W, 5);
      // Una balda bajo cada fila de ruedas nuevas.
      const rackX = Math.min(...tires.map((tr) => tr.homeX)) - 90;
      const rackR = Math.max(...tires.map((tr) => tr.homeX)) + 90;
      for (const y of new Set(tires.map((tr) => tr.homeY + (tr.piece.h * scale) / 2))) {
        fillRoundRect(ctx, rackX, y, rackR - rackX, 16, 6, '#8d6e63');
        ctx.beginPath();
        ctx.rect(rackX, y, rackR - rackX, 16);
        inkStroke(ctx, 3);
      }

      const x = ox + driveX;
      if (state !== 'go' || driveX < 40) {
        for (const jx of [ox + (bb.minX + 150) * scale + 20, ox]) {
          inked(ctx, jx - 60, trainY() - 30, jx + 110, groundY() + 10, (c) => drawJack(c, jx), { w: 4 });
        }
      }
      const happy = state === 'go' ? Math.abs(Math.sin(t * 10)) * 8 : 0;
      drawTrain(ctx, train, x, trainY(), scale, { skip: ['wheel'], custom: custom(), bounce: happy, hat: game.store.state.hat });
      if (state === 'fit' || state === 'up') {
        const target = drag ? findSnapSlot('wheel', slots, drag.tr.x, drag.tr.y, 130) : null;
        for (const s of slots) if (!s.filled) drawSlotRing(ctx, s, s === target);
      }
      for (const o of old) {
        ctx.save();
        ctx.translate(o.x, o.y);
        ctx.scale(1, 0.8); // pinchada
        drawPiece(ctx, train, o.piece, 0, 0, scale, { flat: '#616161', wheelRot: o.rot, ink: true });
        ctx.restore();
      }
      const draggingTr = drag ? drag.tr : null;
      for (const tr of tires) {
        if (tr === draggingTr) continue;
        const rot = tr.slot ? tr.screw * Math.PI * 4 + (state === 'go' ? wheelRot : 0) : 0;
        drawPiece(ctx, train, tr.piece, tr.x + (tr.slot ? driveX : 0), tr.y, scale, { wheelRot: rot });
        if (tr.slot && tr.screw < 1) {
          // Llave de tuercas girando sobre la rueda.
          ctx.save();
          ctx.translate(tr.x, tr.y);
          ctx.rotate(t * 30);
          fillRoundRect(ctx, -8, -60, 16, 60, 6, '#90a4ae');
          circle(ctx, 0, 0, 14, '#546e7a');
          ctx.restore();
        }
      }
      if (draggingTr) {
        drawPiece(ctx, train, draggingTr.piece, draggingTr.x, draggingTr.y, scale * 1.1);
      }
      fx.draw(ctx);
      // Pista: una mano lleva una rueda nueva a su hueco.
      if (state === 'fit' && idle > MINI.hint) {
        const tr = tires.find((q) => !q.slot && !q.anim);
        const s = slots.find((q) => !q.filled);
        if (tr && s) {
          const k = Math.min(1, ((idle - MINI.hint) % 2.2) / 1.6);
          drawHand(ctx, tr.homeX + (s.x - tr.homeX) * k, tr.homeY + (s.y - tr.homeY) * k - Math.sin(k * Math.PI) * 90, 1.1);
        }
      }
      if (state === 'go' && stateT > 0.3 && stateT < 2) {
        ctx.save();
        ctx.fillStyle = '#ffd600';
        starPath(ctx, view.W / 2, 90, 40 + Math.sin(t * 8) * 4);
        ctx.fill();
        ctx.restore();
      }
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins + purse.loose);
    },
    down(p) {
      if (state !== 'fit' || drag) return;
      idle = 0;
      const tr = [...tires].reverse().find((q) => !q.slot && !q.anim && grabbable(q, p));
      if (tr) {
        drag = { tr, id: p.id, dx: tr.x - p.x, dy: tr.y - p.y };
        game.sound('pop');
      }
    },
    move(p) {
      if (drag && drag.id === p.id) {
        drag.tr.x = p.x + drag.dx;
        drag.tr.y = p.y + drag.dy;
      }
    },
    up(p) {
      if (!drag || drag.id !== p.id) return;
      const tr = drag.tr;
      drag = null;
      idle = 0;
      const s = findSnapSlot('wheel', slots, tr.x, tr.y, 130);
      if (s) {
        s.filled = true;
        tr.slot = s;
        tr.anim = { fromX: tr.x, fromY: tr.y, t: 0, dur: 0.15 };
        game.sound('clac');
        game.sound('drill');
      } else {
        tr.anim = { fromX: tr.x, fromY: tr.y, t: 0, dur: 0.3 };
        game.sound('boing');
      }
    },
  };
}
