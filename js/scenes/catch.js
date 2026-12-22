// Minijuego: carga el vagón. Una tolva va soltando cosas desde arriba y hay que ponerse debajo con
// el tren (flechas o arrastrando el dedo) para que caigan dentro del vagón. Lo que cae fuera no pasa
// nada; lo que da en la locomotora rebota (y aún puede caer en el vagón).
import { createPurse } from '../mission.js';
import { MINI } from '../config.js';
import { getTrain, trainBounds } from '../trains.js';
import {
  drawSky, drawHills, drawButton, hitButton, drawCoinCounter, fillRoundRect, circle, starPath, drawHand,
} from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';
import { INK, inked, stamp, fillDots } from '../comic.js';

// Cosas que caen: valor en monedas y peso para elegirlas al azar.
const KINDS = [
  { id: 'carbon', coins: 1, weight: 5, r: 24 },
  { id: 'manzana', coins: 1, weight: 4, r: 24 },
  { id: 'pelota', coins: 1, weight: 4, r: 26 },
  { id: 'osito', coins: 1, weight: 3, r: 28 },
  { id: 'regalo', coins: 2, weight: 2, r: 28 },
  { id: 'estrella', coins: 3, weight: 1, r: 30 },
];
const TOTAL_WEIGHT = KINDS.reduce((s, k) => s + k.weight, 0);
const BALL_COLORS = ['#e53935', '#1e88e5', '#fdd835', '#43a047'];

function randomKind() {
  let r = Math.random() * TOTAL_WEIGHT;
  for (const k of KINDS) {
    r -= k.weight;
    if (r < 0) return k;
  }
  return KINDS[0];
}

function drawThingRaw(ctx, id, x, y, r, rot = 0, seed = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  if (id === 'carbon') {
    ctx.fillStyle = '#263238';
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const rr = r * (0.8 + ((i * 37 + seed) % 5) * 0.06);
      ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.fill();
    circle(ctx, -r * 0.3, -r * 0.3, r * 0.2, 'rgba(255, 255, 255, 0.25)');
  } else if (id === 'manzana') {
    circle(ctx, -r * 0.3, 0, r * 0.75, '#e53935');
    circle(ctx, r * 0.3, 0, r * 0.75, '#e53935');
    ctx.fillStyle = '#5d4037';
    ctx.fillRect(-2, -r * 1.05, 4, r * 0.45);
    ctx.fillStyle = '#43a047';
    ctx.beginPath();
    ctx.ellipse(r * 0.3, -r * 0.85, r * 0.3, r * 0.14, -0.5, 0, Math.PI * 2);
    ctx.fill();
    circle(ctx, -r * 0.45, -r * 0.3, r * 0.18, 'rgba(255, 255, 255, 0.5)');
  } else if (id === 'pelota') {
    circle(ctx, 0, 0, r, BALL_COLORS[seed % BALL_COLORS.length]);
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-r, -r * 0.2, r * 2, r * 0.4);
    ctx.restore();
    circle(ctx, -r * 0.4, -r * 0.4, r * 0.2, 'rgba(255, 255, 255, 0.6)');
  } else if (id === 'osito') {
    circle(ctx, -r * 0.62, -r * 0.62, r * 0.35, '#a1887f');
    circle(ctx, r * 0.62, -r * 0.62, r * 0.35, '#a1887f');
    circle(ctx, 0, 0, r * 0.85, '#a1887f');
    circle(ctx, 0, r * 0.25, r * 0.35, '#d7ccc8');
    circle(ctx, 0, r * 0.12, r * 0.12, '#3e2723');
    circle(ctx, -r * 0.3, -r * 0.18, r * 0.1, '#3e2723');
    circle(ctx, r * 0.3, -r * 0.18, r * 0.1, '#3e2723');
  } else if (id === 'regalo') {
    fillRoundRect(ctx, -r * 0.8, -r * 0.7, r * 1.6, r * 1.5, 6, '#8e24aa');
    ctx.fillStyle = '#ffd600';
    ctx.fillRect(-r * 0.14, -r * 0.7, r * 0.28, r * 1.5);
    ctx.fillRect(-r * 0.8, -r * 0.1, r * 1.6, r * 0.24);
    circle(ctx, -r * 0.22, -r * 0.82, r * 0.22, '#ffd600');
    circle(ctx, r * 0.22, -r * 0.82, r * 0.22, '#ffd600');
  } else {
    starPath(ctx, 0, 0, r);
    ctx.fillStyle = '#ffd600';
    ctx.fill();
    ctx.strokeStyle = '#ff8f00';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.restore();
}

export function createCatch(game) {
  const { view } = game;
  const purse = createPurse(game);
  const leftBtn = { x: 0, y: 0, r: 90, color: '#1e88e5', icon: 'left', pressed: false };
  const rightBtn = { x: 0, y: 0, r: 90, color: '#1e88e5', icon: 'right', pressed: false };
  const leftIds = new Set();
  const rightIds = new Set();
  let keyL = false;
  let keyR = false;
  let dragId = null;
  let dragX = 0;
  let dragFrom = null; // dónde empezó el dedo y dónde estaba el tren: se mueve lo mismo que el dedo
  let train, bb, scale, ox, fx, t, things, spawned, spawnT, hopperX, piles, done, doneT, idle, moved;

  const groundY = () => view.H - 210;
  const wagons = () => train.pieces.filter((p) => p.type === 'wagon');
  const minOx = () => view.safe.left + 20 - bb.minX * scale;
  const maxOx = () => view.W - view.safe.right - 20 - bb.maxX * scale;

  // Boca de cada vagón (donde caen las cosas), en pantalla.
  function mouths() {
    return wagons().map((pc) => ({
      pc,
      x0: ox + (pc.x - pc.w / 2 + 18) * scale,
      x1: ox + (pc.x + pc.w / 2 - 18) * scale,
      y: groundY() + (pc.y - pc.h / 2 + 30) * scale,
    }));
  }

  // La locomotora (todo menos los vagones): ahí rebotan las cosas.
  function locoRect() {
    const ps = train.pieces.filter((p) => p.type !== 'wagon');
    const x0 = Math.min(...ps.map((p) => p.x - p.w / 2));
    const x1 = Math.max(...ps.map((p) => p.x + p.w / 2));
    const y0 = Math.min(...ps.map((p) => p.y - p.h / 2));
    return { x0: ox + x0 * scale, x1: ox + x1 * scale, y: groundY() + y0 * scale };
  }

  function layout() {
    const y = view.H - view.safe.bottom - 100;
    leftBtn.x = view.safe.left + 115;
    leftBtn.y = y;
    rightBtn.x = view.W - view.safe.right - 115;
    rightBtn.y = y;
    if (ox !== undefined) ox = Math.max(minOx(), Math.min(maxOx(), ox));
  }

  function finish() {
    done = true;
    doneT = 0;
    game.sound('fanfare');
    fx.confetti(view.W, 80);
    fx.text(view.W / 2, 200, '¡VAGÓN LLENO!', { color: '#2e7d32', size: 54, life: 2 });
  }

  function catchThing(th, m) {
    th.state = 'caught';
    piles[wagons().indexOf(m.pc)].push({ id: th.kind.id, seed: th.seed, rot: th.rot });
    purse.loose += th.kind.coins;
    game.sound(th.kind.coins > 1 ? 'yay' : 'pop');
    game.sound('coin');
    fx.burst(th.x, th.y, { count: 10, colors: ['#fff59d', '#ffffff', '#ffeb3b'], speed: 260, gravity: 300, life: 0.7, size: 18, shape: 'star' });
    if (th.kind.coins > 1) fx.text(th.x, th.y - 60, `+${th.kind.coins}`, { color: '#f9a825', size: 40 });
  }

  // Alrededor de x = 0: se guarda ya dibujada.
  function drawHopper(ctx) {
    const x = 0;
    ctx.fillStyle = '#fdd835';
    ctx.beginPath();
    ctx.moveTo(x - 80, 50);
    ctx.lineTo(x + 80, 50);
    ctx.lineTo(x + 30, 140);
    ctx.lineTo(x - 30, 140);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f9a825';
    ctx.fillRect(x - 30, 136, 60, 16);
    ctx.fillStyle = '#212121';
    for (let i = 0; i < 4; i++) ctx.fillRect(x - 66 + i * 36, 60, 18, 8);
    circle(ctx, x - 40, 40, 10, '#37474f');
    circle(ctx, x + 40, 40, 10, '#37474f');
  }

  function drawPiles(ctx) {
    mouths().forEach((m, wi) => {
      const pile = piles[wi];
      const cell = 34 * Math.max(0.7, scale / 0.5);
      const cols = Math.max(1, Math.floor((m.x1 - m.x0) / cell));
      pile.forEach((it, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const px = m.x0 + (col + 0.5) * ((m.x1 - m.x0) / cols) + (row % 2) * cell * 0.3;
        const py = m.y + 6 - row * cell * 0.55;
        drawThing(ctx, it.id, px, py, cell * 0.5, it.rot, it.seed);
      });
    });
  }

  return {
    enter({ trainId, ...won } = {}) {
      game.music('mini');
      train = getTrain(trainId);
      bb = trainBounds(train);
      scale = Math.min((view.W * 0.55) / bb.w, (groundY() - 250) / bb.h, 0.75);
      ox = undefined;
      layout();
      ox = (minOx() + maxOx()) / 2;
      purse.start(won);
      fx = createFx();
      t = 0;
      things = [];
      spawned = 0;
      spawnT = 1.2;
      hopperX = view.W / 2;
      piles = wagons().map(() => []);
      done = false;
      doneT = 0;
      idle = 0;
      moved = false;
      leftIds.clear();
      rightIds.clear();
      keyL = false;
      keyR = false;
      dragId = null;
    },
    exit() {
      purse.bank();
      leftIds.clear();
      rightIds.clear();
      dragId = null;
    },
    resize: layout,
    debug: () => ({ things, spawned, done, coins: purse.total(), ox, mouths: mouths(), piles }),
    update(dt) {
      t += dt;
      fx.update(dt);
      // La tolva va y viene por arriba.
      const span = (view.W - view.safe.left - view.safe.right) * 0.38;
      hopperX = view.W / 2 + Math.sin(t * 0.55) * span + Math.sin(t * 1.3) * span * 0.25;
      if (done) {
        doneT += dt;
        if (doneT > 2.6) game.go('chest', { trainId: train.id, earned: purse.bank() });
        return;
      }
      // Mover el tren.
      const dir = (rightIds.size > 0 || keyR ? 1 : 0) - (leftIds.size > 0 || keyL ? 1 : 0);
      const before = ox;
      if (dragId !== null) ox += (dragX - ox) * Math.min(1, dt * 10);
      else ox += dir * 520 * dt;
      ox = Math.max(minOx(), Math.min(maxOx(), ox));
      if (Math.abs(ox - before) > 0.5) {
        idle = 0;
        moved = true;
      } else {
        idle += dt;
      }
      // Soltar cosas.
      spawnT -= dt;
      if (spawned < MINI.catchItems && spawnT <= 0) {
        spawnT = MINI.catchEvery;
        spawned += 1;
        const kind = randomKind();
        things.push({ kind, x: hopperX, y: 150, vx: 0, vy: 40, rot: 0, vr: (Math.random() - 0.5) * 4, state: 'fall', seed: spawned * 7, k: 0 });
        game.sound('whoosh');
      }
      const ms = mouths();
      const loco = locoRect();
      for (const th of things) {
        if (th.state === 'fall') {
          const prevY = th.y;
          th.vy = Math.min(MINI.catchFall, th.vy + 700 * dt);
          th.x += th.vx * dt;
          th.y += th.vy * dt;
          th.rot += th.vr * dt;
          const r = th.kind.r;
          const m = ms.find((mm) => th.x > mm.x0 && th.x < mm.x1);
          if (m && th.vy > 0 && prevY + r * 0.3 < m.y && th.y + r * 0.3 >= m.y) {
            catchThing(th, m);
          } else if (th.vy > 0 && th.x > loco.x0 && th.x < loco.x1 && prevY + r < loco.y && th.y + r >= loco.y) {
            // Rebota en la locomotora.
            th.vy = -380;
            th.vx = (th.x < (loco.x0 + loco.x1) / 2 ? -1 : 1) * (160 + Math.random() * 80);
            game.sound('boing');
          } else if (th.y + r >= groundY()) {
            th.state = 'floor';
            th.y = groundY() - r;
            fx.burst(th.x, groundY(), { count: 6, colors: ['#bcaaa4', '#d7ccc8'], speed: 160, gravity: 600, life: 0.5, size: 10, up: 100 });
          }
        } else if (th.state === 'floor') {
          th.k += dt / 0.8;
          if (th.k >= 1) th.state = 'gone';
        }
      }
      things = things.filter((th) => th.state === 'fall' || th.state === 'floor');
      if (spawned >= MINI.catchItems && things.length === 0) finish();
    },
    draw(ctx) {
      drawSky(ctx, view.W, view.H);
      drawHills(ctx, view.W, groundY(), t * 10);
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(0, groundY(), view.W, view.H - groundY());
      fillDots(ctx, 0, groundY() + 24, view.W, view.H - groundY(), 'rgba(0, 0, 0, 0.13)', 12, 0.45);
      ctx.fillStyle = '#7cb342';
      ctx.fillRect(0, groundY() - 4, view.W, 14);
      ctx.fillStyle = INK;
      ctx.fillRect(0, groundY() - 7, view.W, 4);
      ctx.fillRect(0, groundY() + 10, view.W, 3);
      ctx.fillStyle = INK;
      ctx.fillRect(0, 30, view.W, 20);
      ctx.fillStyle = '#546e7a';
      ctx.fillRect(0, 34, view.W, 12);
      stamp(ctx, 'tolva', hopperX, 0, [-84, 26, 84, 156], drawHopper, { w: 4 });
      drawTrain(ctx, train, ox, groundY(), scale, { custom: game.store.state.custom[train.id], hat: game.store.state.hat });
      const ms = mouths();
      if (piles.some((pile) => pile.length)) inked(ctx, Math.min(...ms.map((m) => m.x0)) - 50, Math.min(...ms.map((m) => m.y)) - 280,
        Math.max(...ms.map((m) => m.x1)) + 50, Math.max(...ms.map((m) => m.y)) + 50, (c) => drawPiles(c), { w: 3 });
      for (const th of things) {
        ctx.save();
        if (th.state === 'floor') ctx.globalAlpha = 1 - th.k;
        drawThing(ctx, th.kind.id, th.x, th.y, th.kind.r, th.rot, th.seed);
        ctx.restore();
      }
      fx.draw(ctx);
      if (!done) {
        leftBtn.pressed = leftIds.size > 0;
        rightBtn.pressed = rightIds.size > 0;
        const hint = idle > MINI.hint;
        leftBtn.pulse = hint;
        rightBtn.pulse = hint;
        drawButton(ctx, leftBtn, t);
        drawButton(ctx, rightBtn, t);
        if (hint && !moved) {
          // Pista: una mano empuja el tren hacia donde va a caer lo siguiente.
          const k = (t % 1.6) / 1.6;
          drawHand(ctx, ox + (Math.sin(k * Math.PI * 2) * 80), groundY() - 40, 1.1);
        }
      }
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins + purse.loose);
    },
    down(p) {
      if (done) return;
      idle = 0;
      if (hitButton(leftBtn, p)) leftIds.add(p.id);
      else if (hitButton(rightBtn, p)) rightIds.add(p.id);
      else if (dragId === null) {
        dragId = p.id;
        dragX = ox;
        dragFrom = { px: p.x, ox };
      }
    },
    move(p) {
      if (p.id === dragId) dragX = dragFrom.ox + (p.x - dragFrom.px);
    },
    up(p) {
      leftIds.delete(p.id);
      rightIds.delete(p.id);
      if (p.id === dragId) dragId = null;
    },
    key(code, isDown) {
      if (code === 'ArrowLeft' || code === 'KeyA') keyL = isDown;
      if (code === 'ArrowRight' || code === 'KeyD') keyR = isDown;
    },
  };
}

// Con contorno de cómic, guardado como pegatina (el giro se aplica fuera, para reutilizarla).
export function drawThing(ctx, id, x, y, r, rot = 0, seed = 0) {
  const v = seed % 20; // los trozos y colores se repiten cada pocos
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  stamp(ctx, `cae|${id}|${Math.round(r)}|${v}`, 0, 0, [-r * 1.7, -r * 1.7, r * 1.7, r * 1.7], (c) => drawThingRaw(c, id, 0, 0, r, 0, v), { w: 3 });
  ctx.restore();
}
