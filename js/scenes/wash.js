// Fase C: limpiar el tren con la pistola de agua.
import { WASH, ECONOMY, DIRT } from '../config.js';
import { getTrain, trainBounds } from '../trains.js';
import { addSpots, countDirty, cleanFraction } from '../dirt.js';
import { createRng } from '../rng.js';
import { blobPath, MUD, drawCoinCounter, drawWaterGun, waterGunTip } from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';

const RES = 0.5; // la capa de suciedad va a media resolución: más rápida de medir

export function createWash(game) {
  const { view } = game;
  let train, scale, origin, spots, coins, layer, lctx, region, initial;
  let aim, spraying, sprayId, checkT, waterT, done, doneT, t, fx;

  const gun = () => ({ x: view.W / 2, y: view.H - 20 });

  function makeCanvas() {
    const c = document.createElement('canvas');
    c.width = Math.ceil(view.W * RES);
    c.height = Math.ceil(view.H * RES);
    return c;
  }

  function measure() {
    return countDirty(lctx.getImageData(region.x, region.y, region.w, region.h).data);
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
    drawTrain(mctx, train, origin.x, origin.y, scale, { flat: '#000000' });
    lctx.save();
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'destination-in';
    lctx.drawImage(mask, 0, 0);
    lctx.restore();

    // Zona que se mide: la caja del tren, en píxeles de la capa.
    const b = trainBounds(train);
    const x0 = Math.max(0, Math.floor((origin.x + b.minX * scale) * RES));
    const y0 = Math.max(0, Math.floor((origin.y + b.minY * scale) * RES));
    const x1 = Math.min(layer.width, Math.ceil((origin.x + b.maxX * scale) * RES));
    const y1 = Math.min(layer.height, Math.ceil((origin.y + b.maxY * scale) * RES));
    region = { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
    initial = measure();
  }

  function sprayAt(px, py) {
    lctx.save();
    lctx.globalCompositeOperation = 'destination-out';
    lctx.beginPath();
    lctx.arc(px, py, WASH.radius, 0, Math.PI * 2);
    lctx.fill();
    lctx.restore();
  }

  function finish() {
    done = true;
    doneT = 0;
    spraying = false;
    coins += ECONOMY.washBonus;
    game.sound('fanfare');
  }

  return {
    enter({ trainId, coins: c = 0, spots: sp = [] } = {}) {
      train = getTrain(trainId);
      coins = c;
      spots = sp.length ? sp : addSpots([], DIRT.base, createRng(Date.now() >>> 0), train);
      const b = trainBounds(train);
      scale = Math.min((view.W * 0.62) / b.w, (view.H * 0.58) / b.h);
      origin = { x: view.W / 2 - ((b.minX + b.maxX) / 2) * scale, y: view.H * 0.7 };
      aim = { x: view.W / 2, y: origin.y + (b.minY * scale) / 2 };
      spraying = false;
      sprayId = null;
      checkT = 0;
      waterT = 0;
      done = false;
      doneT = 0;
      t = 0;
      fx = createFx();
      buildDirtLayer();
      if (initial === 0) finish();
    },
    update(dt) {
      t += dt;
      fx.update(dt);
      if (done) {
        doneT += dt;
        if (Math.random() < 0.5) {
          const b = trainBounds(train);
          fx.burst(origin.x + (b.minX + Math.random() * b.w) * scale, origin.y + (b.minY + Math.random() * b.h) * scale, {
            count: 1, colors: ['#ffffff', '#fff59d'], speed: 40, gravity: 0, life: 0.7, size: 30, shape: 'star',
          });
        }
        if (doneT > 2.4) game.go('reward', { coins });
        return;
      }
      if (spraying) {
        sprayAt(aim.x, aim.y);
        waterT -= dt;
        if (waterT <= 0) {
          game.sound('water');
          waterT = 0.15;
        }
        fx.burst(aim.x, aim.y, { count: 2, colors: ['#81d4fa', '#e1f5fe', '#4fc3f7'], speed: 220, gravity: 900, life: 0.5, size: 12 });
      }
      checkT += dt;
      if (checkT >= WASH.checkEvery) {
        checkT = 0;
        if (cleanFraction(initial, measure()) >= WASH.cleanTarget) finish();
      }
    },
    draw(ctx) {
      // Lavadero: azulejos y suelo.
      ctx.fillStyle = '#e1f5fe';
      ctx.fillRect(0, 0, view.W, view.H);
      ctx.strokeStyle = 'rgba(79, 195, 247, 0.35)';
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

      drawTrain(ctx, train, origin.x, origin.y, scale, { custom: game.store.state.custom[train.id] });
      ctx.save();
      if (done) ctx.globalAlpha = Math.max(0, 1 - doneT / 0.5);
      ctx.drawImage(layer, 0, 0, layer.width / RES, layer.height / RES);
      ctx.restore();

      const g = gun();
      const angle = Math.atan2(aim.y - g.y, aim.x - g.x);
      if (spraying) {
        const tip = waterGunTip(g.x, g.y, angle);
        const mx = (tip.x + aim.x) / 2 + Math.sin(t * 25) * 8;
        const my = (tip.y + aim.y) / 2 + Math.cos(t * 25) * 8;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(79, 195, 247, 0.85)';
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.quadraticCurveTo(mx, my, aim.x, aim.y);
        ctx.stroke();
        ctx.strokeStyle = '#e1f5fe';
        ctx.lineWidth = 8;
        ctx.stroke();
      }
      drawWaterGun(ctx, g.x, g.y, angle);
      fx.draw(ctx);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins + coins);
    },
    down(p) {
      if (done) return;
      spraying = true;
      sprayId = p.id;
      aim = { x: p.x, y: p.y };
    },
    move(p) {
      if (spraying && p.id === sprayId) aim = { x: p.x, y: p.y };
    },
    up(p) {
      if (p.id === sprayId) {
        spraying = false;
        sprayId = null;
      }
    },
  };
}
