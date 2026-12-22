// Fase C: túnel de lavado. Un cepillo giratorio cuelga de un raíl y se mueve a izquierda y derecha
// con las flechas (o arrastrando el dedo por la pantalla). Por donde pasa frota el barro y saca espuma;
// no hace falta apuntar: limpia el tren de arriba abajo.
import { createPurse } from '../mission.js';
import { minigameAt } from '../minigames.js';
import { WASH, ECONOMY, DIRT } from '../config.js';
import { getTrain, trainBounds } from '../trains.js';
import { addSpots, dirtAmount, cleanFraction } from '../dirt.js';
import { createRng } from '../rng.js';
import {
  blobPath, MUD, drawCoinCounter, drawButton, hitButton, drawBrush, fillRoundRect, starPath, roundRectPath,
} from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';
import { INK, fillDots, inkFill, } from '../comic.js';

const RES = 0.5; // la capa de suciedad va a media resolución: más rápida de medir
const RAIL_Y = 96;
const FOAM = ['#ffffff', '#e1f5fe', '#b3e5fc'];
// Se frota a golpes de este tiempo, no en cada fotograma: con borrados tan pequeños el canvas
// (8 bits) redondea a cero y el barro se quedaría a medias, sobre todo en pantallas de 120 Hz.
const SCRUB_STEP = 0.08;

export function createWash(game) {
  const { view } = game;
  const purse = createPurse(game);
  const leftBtn = { x: 0, y: 0, r: 96, color: '#1e88e5', icon: 'left', pressed: false };
  const rightBtn = { x: 0, y: 0, r: 96, color: '#1e88e5', icon: 'right', pressed: false };
  const leftIds = new Set();
  const rightIds = new Set();
  let keyL = false;
  let keyR = false;
  let dragId = null;
  let dragX = 0;

  let train, bb, scale, origin, spots, layer, lctx, region, initial, lastDirty;
  let brush, moving, idle, checkT, soundT, clean, done, doneT, t, fx, scrubT, scrubFrom;

  const brushTop = () => RAIL_Y + 34;
  const brushBottom = () => origin.y + 8;
  const trainLeft = () => origin.x + bb.minX * scale;
  const trainRight = () => origin.x + bb.maxX * scale;
  const trainTop = () => origin.y + bb.minY * scale;

  function layout() {
    const y = view.H - view.safe.bottom - 100;
    leftBtn.x = view.safe.left + 120;
    leftBtn.y = y;
    rightBtn.x = view.W - view.safe.right - 120;
    rightBtn.y = y;
  }

  function makeCanvas() {
    const c = document.createElement('canvas');
    c.width = Math.ceil(view.W * RES);
    c.height = Math.ceil(view.H * RES);
    return c;
  }

  function measure() {
    return dirtAmount(lctx.getImageData(region.x, region.y, region.w, region.h).data);
  }

  function buildDirtLayer() {
    layer = makeCanvas();
    lctx = layer.getContext('2d', { willReadFrequently: true });
    lctx.setTransform(RES, 0, 0, RES, 0, 0);

    // Manchas de barro, con motas más claras encima.
    lctx.save();
    lctx.translate(origin.x, origin.y);
    lctx.scale(scale, scale);
    lctx.fillStyle = MUD;
    lctx.beginPath();
    for (const sp of spots) blobPath(lctx, sp);
    lctx.fill();
    lctx.fillStyle = '#8d6e4a';
    lctx.beginPath();
    for (const sp of spots) blobPath(lctx, { x: sp.x + sp.r * 0.25, y: sp.y - sp.r * 0.25, r: sp.r * 0.4, seed: sp.seed + 7 });
    lctx.fill();
    lctx.restore();

    // Recortar la suciedad a la silueta del tren (máscara aplicada de una vez).
    const mask = makeCanvas();
    const mctx = mask.getContext('2d');
    mctx.setTransform(RES, 0, 0, RES, 0, 0);
    drawTrain(mctx, train, origin.x, origin.y, scale, { flat: '#000000', ink: false });
    lctx.save();
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'destination-in';
    lctx.drawImage(mask, 0, 0);
    lctx.restore();

    // Zona que se mide: la caja del tren, en píxeles de la capa.
    const x0 = Math.max(0, Math.floor(trainLeft() * RES));
    const y0 = Math.max(0, Math.floor(trainTop() * RES));
    const x1 = Math.min(layer.width, Math.ceil(trainRight() * RES));
    const y1 = Math.min(layer.height, Math.ceil((origin.y + bb.maxY * scale) * RES));
    region = { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
    initial = measure();
    lastDirty = initial;
  }

  // El cepillo frota todo lo que tiene debajo, de arriba abajo: la franja que ha barrido desde el
  // último golpe, con la fuerza repartida (cada punto estuvo debajo solo parte del tiempo).
  function scrubUnderBrush(dt) {
    scrubT += dt;
    if (scrubT < SCRUB_STEP) return;
    const w = WASH.brushWidth;
    const x0 = Math.min(scrubFrom, brush.x) - w / 2;
    const x1 = Math.max(scrubFrom, brush.x) + w / 2;
    lctx.save();
    lctx.globalCompositeOperation = 'destination-out';
    lctx.globalAlpha = 1 - Math.exp(-WASH.brushPower * scrubT * (w / (x1 - x0)));
    lctx.fillRect(x0, brushTop(), x1 - x0, brushBottom() - brushTop());
    lctx.restore();
    scrubT = 0;
    scrubFrom = brush.x;
  }

  const overTrain = () => brush.x + WASH.brushWidth / 2 > trainLeft() && brush.x - WASH.brushWidth / 2 < trainRight();

  function foam(n, colors = FOAM) {
    for (let i = 0; i < n; i++) {
      const fx0 = brush.x + (Math.random() - 0.5) * WASH.brushWidth;
      const fy0 = trainTop() + Math.random() * (origin.y - trainTop());
      fx.burst(fx0, fy0, { count: 1, colors, speed: 110, gravity: 60, life: 1.1, size: 24 });
    }
  }

  function finish() {
    done = true;
    doneT = 0;
    clean = 1;
    purse.loose += ECONOMY.washBonus;
    purse.bank();
    game.sound('fanfare');
    fx.text(view.W / 2, trainTop() - 20, '¡QUÉ LIMPIO!', { color: '#0277bd', size: 52, life: 2 });
  }

  function drawWashBay(ctx) {
    // Azulejos, suelo con desagüe y el pórtico del túnel con sus luces.
    ctx.fillStyle = '#e1f5fe';
    ctx.fillRect(0, 0, view.W, view.H);
    fillDots(ctx, 0, RAIL_Y, view.W, origin.y - RAIL_Y, 'rgba(41, 182, 246, 0.2)', 14, 0.45);
    ctx.strokeStyle = 'rgba(1, 87, 155, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let gx = 0; gx < view.W; gx += 80) {
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, origin.y);
    }
    for (let gy = 0; gy < origin.y; gy += 80) {
      ctx.moveTo(0, gy);
      ctx.lineTo(view.W, gy);
    }
    ctx.stroke();
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(0, origin.y, view.W, view.H - origin.y);
    fillDots(ctx, 0, origin.y + 10, view.W, view.H - origin.y, 'rgba(0, 0, 0, 0.12)', 12, 0.45);
    ctx.fillStyle = INK;
    ctx.fillRect(0, origin.y - 2, view.W, 5);
    roundRectPath(ctx, view.W / 2 - 90, origin.y + 40, 180, 22, 8);
    inkFill(ctx, '#78909c', 2.5);
    ctx.fillStyle = '#607d8b';
    for (let x = view.W / 2 - 80; x < view.W / 2 + 80; x += 16) ctx.fillRect(x, origin.y + 44, 6, 14);

    ctx.fillStyle = '#37474f';
    ctx.fillRect(0, 0, view.W, RAIL_Y - 30);
    ctx.fillStyle = '#ffd600';
    ctx.fillRect(0, RAIL_Y - 34, view.W, 8);
    ctx.fillStyle = INK;
    ctx.fillRect(0, RAIL_Y - 37, view.W, 3);
    ctx.fillRect(0, RAIL_Y - 26, view.W, 3);
    for (let x = 60, i = 0; x < view.W; x += 140, i++) {
      const on = Math.floor(t * 3 + i) % 2 === 0;
      ctx.beginPath();
      ctx.arc(x, (RAIL_Y - 30) / 2, 12, 0, Math.PI * 2);
      inkFill(ctx, on ? '#76ff03' : '#33691e', 2);
    }
    ctx.fillStyle = INK;
    ctx.fillRect(0, RAIL_Y - 11, view.W, 20);
    ctx.fillStyle = '#546e7a';
    ctx.fillRect(0, RAIL_Y - 8, view.W, 14);
  }

  // Medidor de limpieza: se llena de agua y la estrella se enciende al terminar.
  function drawMeter(ctx) {
    const w = Math.min(420, view.W * 0.32);
    const x0 = view.W / 2 - w / 2;
    const y = (RAIL_Y - 30) / 2;
    const frac = Math.min(1, clean / WASH.cleanTarget);
    roundRectPath(ctx, x0, y - 11, w, 22, 11);
    inkFill(ctx, 'rgba(255, 255, 255, 0.55)', 2.5);
    fillRoundRect(ctx, x0, y - 11, Math.max(22, w * frac), 22, 11, '#29b6f6');
    starPath(ctx, x0 + w + 30, y, 22);
    inkFill(ctx, frac >= 1 ? '#ffd600' : 'rgba(255, 255, 255, 0.7)', 2.5);
  }

  function drawRinse(ctx) {
    // Al terminar, una cortina de agua aclara el tren.
    if (doneT < 0.2 || doneT > 1.6) return;
    const a = Math.min(1, (doneT - 0.2) / 0.2) * Math.min(1, (1.6 - doneT) / 0.3);
    const top = RAIL_Y;
    const bottom = origin.y;
    ctx.save();
    ctx.globalAlpha = 0.55 * a;
    ctx.strokeStyle = '#4fc3f7';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = trainLeft() - 20, i = 0; x < trainRight() + 20; x += 24, i++) {
      for (let k = 0; k < 3; k++) {
        const y = top + ((t * 900 + i * 53 + k * 150) % (bottom - top));
        ctx.moveTo(x, y);
        ctx.lineTo(x, Math.min(bottom, y + 50));
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  return {
    enter({ trainId, spots: sp = [], ...won } = {}) {
      game.music('mini');
      train = getTrain(trainId);
      bb = trainBounds(train);
      purse.start(won);
      spots = sp.length ? sp : addSpots([], DIRT.base, createRng(Date.now() >>> 0), train);
      scale = Math.min((view.W * 0.62) / bb.w, (view.H * 0.52) / bb.h);
      origin = { x: view.W / 2 - ((bb.minX + bb.maxX) / 2) * scale, y: view.H * 0.7 };
      // El cepillo entra deslizándose desde la izquierda, para que se vea que se mueve.
      const min = Math.max(view.safe.left + WASH.brushWidth / 2 + 10, trainLeft() - 30);
      const max = Math.min(view.W - view.safe.right - WASH.brushWidth / 2 - 10, trainRight() + 30);
      brush = { x: min - 320, min, max, spin: 0 };
      scrubT = 0;
      scrubFrom = brush.x;
      moving = false;
      idle = 0;
      checkT = 0;
      soundT = 0;
      clean = 0;
      done = false;
      doneT = 0;
      t = 0;
      fx = createFx();
      leftIds.clear();
      rightIds.clear();
      keyL = false;
      keyR = false;
      dragId = null;
      layout();
      buildDirtLayer();
      if (initial === 0) finish();
    },
    exit() {
      purse.bank();
      leftIds.clear();
      rightIds.clear();
      keyL = false;
      keyR = false;
      dragId = null;
    },
    resize: layout,
    // Para las pruebas en el ordenador (ver main.js).
    debug: () => ({ brush, clean, done, initial, leftBtn, rightBtn }),
    update(dt) {
      t += dt;
      fx.update(dt);
      brush.spin += dt * (moving ? 900 : 420);
      if (done) {
        doneT += dt;
        if (doneT > 0.8 && Math.random() < 0.5) {
          fx.burst(trainLeft() + Math.random() * (trainRight() - trainLeft()), trainTop() + Math.random() * (origin.y - trainTop()), {
            count: 1, colors: ['#ffffff', '#fff59d'], speed: 40, gravity: 0, life: 0.7, size: 30, shape: 'star',
          });
        }
        // Y ahora, un minijuego distinto cada partida.
        if (doneT > 2.8) game.go(minigameAt(game.store.state.world), { trainId: train.id, earned: purse.bank() });
        return;
      }

      const dir = (rightIds.size > 0 || keyR ? 1 : 0) - (leftIds.size > 0 || keyL ? 1 : 0);
      const steering = dir !== 0 || dragId !== null;
      let nx = brush.x;
      if (dragId !== null) nx += (dragX - nx) * Math.min(1, dt * 12);
      else if (dir !== 0) nx += dir * WASH.brushSpeed * dt;
      else if (nx < brush.min) nx += (brush.min - nx) * Math.min(1, dt * 4); // entrada
      // Mientras entra puede estar a la izquierda del tope: desde ahí no salta, solo no va más allá.
      nx = Math.min(brush.max, steering ? Math.max(Math.min(brush.min, brush.x), nx) : nx);
      moving = Math.abs(nx - brush.x) > 0.5;
      brush.x = nx;
      idle = moving ? 0 : idle + dt;

      scrubUnderBrush(dt);
      if (overTrain()) {
        if (moving || Math.random() < 0.3) foam(1);
        soundT -= dt;
        if (moving && soundT <= 0) {
          game.sound('scrub');
          soundT = 0.22;
        }
      }

      checkT += dt;
      if (checkT >= WASH.checkEvery) {
        checkT = 0;
        const now = measure();
        clean = cleanFraction(initial, now);
        // Si se está quitando barro, sale espuma marrón.
        if (lastDirty - now > initial * 0.01) {
          foam(4, ['#d7ccc8', '#bcaaa4', '#ffffff']);
          game.sound('water');
        }
        lastDirty = now;
        if (clean >= WASH.cleanTarget) finish();
      }
    },
    draw(ctx) {
      drawWashBay(ctx);
      drawTrain(ctx, train, origin.x, origin.y, scale, { custom: game.store.state.custom[train.id], hat: game.store.state.hat });
      ctx.save();
      if (done) ctx.globalAlpha = Math.max(0, 1 - doneT / 0.6);
      ctx.drawImage(layer, 0, 0, layer.width / RES, layer.height / RES);
      ctx.restore();

      // Al terminar, el cepillo sube y se va.
      const lift = done ? Math.min(1, doneT / 0.6) ** 2 * view.H : 0;
      ctx.save();
      ctx.globalAlpha = 0.9;
      drawBrush(ctx, brush.x, brushTop() - lift, brushBottom() - lift, WASH.brushWidth, brush.spin);
      ctx.restore();
      if (done) drawRinse(ctx);
      fx.draw(ctx);

      if (!done) {
        const hint = idle > WASH.idleHint;
        leftBtn.pressed = leftIds.size > 0;
        rightBtn.pressed = rightIds.size > 0;
        leftBtn.pulse = hint && brush.x > brush.min + 5;
        rightBtn.pulse = hint && brush.x < brush.max - 5;
        drawButton(ctx, leftBtn, t);
        drawButton(ctx, rightBtn, t);
      }
      drawMeter(ctx);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins + purse.loose);
    },
    down(p) {
      if (done) return;
      if (hitButton(leftBtn, p)) leftIds.add(p.id);
      else if (hitButton(rightBtn, p)) rightIds.add(p.id);
      else if (dragId === null) {
        // Arrastrando el dedo, el cepillo lo sigue.
        dragId = p.id;
        dragX = p.x;
      }
    },
    move(p) {
      if (p.id === dragId) dragX = p.x;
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
