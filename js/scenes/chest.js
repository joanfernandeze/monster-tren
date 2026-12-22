// Cofre sorpresa (al final de cada partida, antes de la hucha): se toca tres veces y se abre.
// Dentro hay un regalo que aún no se tiene: un gorro, una bocina o una pegatina. Si ya se
// tienen todos, trae monedas.
import { createPurse } from '../mission.js';
import { getTrain, trainBounds } from '../trains.js';
import { GIFT_COINS, giftKind, pickGift } from '../gifts.js';
import { createRng } from '../rng.js';
import {
  drawSky, drawHills, drawCoinCounter, drawCoin, fillRoundRect, circle, drawHand, drawIcon, FONT,
} from '../draw.js';
import { drawTrain, drawHat, drawSticker } from '../drawTrain.js';
import { createFx } from '../fx.js';
import { tr } from '../i18n.js';
import { inked } from '../comic.js';

const TAPS = 3;
const TITLES = { hat: '¡GORRO NUEVO!', horn: '¡BOCINA NUEVA!', sticker: '¡PEGATINA NUEVA!', coins: '¡{n} MONEDAS!' };
const SAY = {
  hat: '¡Un gorro nuevo para tu tren!',
  horn: '¡Una bocina nueva!',
  sticker: '¡Una pegatina nueva! Pégala en el taller.',
  coins: '¡Monedas!',
};

export function createChest(game) {
  const { view } = game;
  const purse = createPurse(game);
  let train, bb, fx, t, taps, wobble, openT, gift, kind, idle, doneT, hornT;

  const groundY = () => view.H - 120;
  const chestPos = () => ({ x: view.W / 2 + 60, y: groundY() });

  function open() {
    const owned = game.store.state.gifts;
    const last = owned.length ? giftKind(owned[owned.length - 1]) : null;
    gift = pickGift(createRng(Date.now() >>> 0), owned, last);
    if (gift) {
      kind = giftKind(gift);
      game.store.addGift(gift); // los gorros y bocinas se ponen solos
    } else {
      kind = 'coins';
      purse.loose += GIFT_COINS;
      purse.bank();
    }
    openT = 0;
    hornT = kind === 'horn' ? 0.9 : -1;
    const c = chestPos();
    game.sound('fanfare');
    fx.confetti(view.W, 90);
    fx.burst(c.x, c.y - 160, { count: 30, colors: ['#ffd600', '#ffffff', '#ff4081', '#00e5ff'], speed: 520, gravity: 400, life: 1.2, size: 22, shape: 'star' });
    game.speak(SAY[kind]);
  }

  function drawChest(ctx, x, base, lidOpen) {
    const w = 260;
    const h = 150;
    const sq = wobble > 0 ? Math.sin(wobble * 30) * wobble * 0.12 : 0;
    ctx.save();
    ctx.translate(x, base);
    ctx.scale(1 + sq, 1 - sq);
    ctx.beginPath();
    ctx.ellipse(0, 4, w * 0.6, 16, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.fill();
    // Caja.
    fillRoundRect(ctx, -w / 2, -h, w, h, 14, '#8d5a2b');
    ctx.fillStyle = '#6d4320';
    for (let i = 1; i < 4; i++) ctx.fillRect(-w / 2, -h + i * (h / 4), w, 4);
    ctx.fillStyle = '#ffca28';
    ctx.fillRect(-w / 2 + 26, -h, 22, h);
    ctx.fillRect(w / 2 - 48, -h, 22, h);
    // Tapa (se abre girando hacia atrás).
    ctx.save();
    ctx.translate(0, -h);
    ctx.scale(1, 1 - 1.8 * lidOpen);
    ctx.fillStyle = '#a1662f';
    ctx.beginPath();
    ctx.moveTo(-w / 2, 0);
    ctx.lineTo(-w / 2, -40);
    ctx.quadraticCurveTo(0, -110, w / 2, -40);
    ctx.lineTo(w / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffca28';
    ctx.fillRect(-w / 2 + 26, -72, 22, 72);
    ctx.fillRect(w / 2 - 48, -72, 22, 72);
    ctx.restore();
    // Cerradura.
    if (lidOpen < 0.2) {
      fillRoundRect(ctx, -22, -h - 20, 44, 50, 10, '#ffca28');
      circle(ctx, 0, -h + 2, 8, '#5d4037');
    }
    ctx.restore();
  }

  // Luz que sale de dentro (aparte del cofre: el contorno de tinta la convertía en una mancha).
  function drawGlow(ctx, x, y, k) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(x, y, 10, x, y, 220);
    g.addColorStop(0, `rgba(255, 241, 118, ${0.45 * k})`);
    g.addColorStop(1, 'rgba(255, 241, 118, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 220, y - 220, 440, 240);
    ctx.restore();
  }

  function drawRays(ctx, x, y, k) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(t * 0.4);
    ctx.globalAlpha = 0.35 * k;
    ctx.fillStyle = '#fff59d';
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-40, -420);
      ctx.lineTo(40, -420);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGift(ctx, x, y, size) {
    if (kind === 'hat') drawHat(ctx, gift, x, y + size * 0.4, size * 1.1);
    else if (kind === 'sticker') drawSticker(ctx, gift, x, y, size);
    else if (kind === 'horn') {
      circle(ctx, x, y, size * 0.55, '#fdd835');
      ctx.save();
      ctx.translate(x, y);
      drawIcon(ctx, 'horn', size * 0.55);
      ctx.restore();
    } else {
      drawCoin(ctx, x, y, size * 0.45, t * 4);
    }
  }

  return {
    enter({ trainId, ...won } = {}) {
      game.music('mini');
      train = getTrain(trainId);
      bb = trainBounds(train);
      purse.start(won);
      fx = createFx();
      t = 0;
      taps = 0;
      wobble = 0;
      openT = -1;
      gift = null;
      kind = null;
      idle = 0;
      doneT = 0;
      hornT = -1;
    },
    exit() {
      purse.bank();
    },
    // «Repetir» con el cofre ya abierto no da otro regalo: se sigue adelante.
    retry(params) {
      if (openT >= 0) game.go('reward', { earned: purse.bank() });
      else game.go('chest', params);
    },
    tipOver: () => openT >= 0, // al abrirse, la cartela deja ver el premio
    debug: () => ({ taps, gift, kind, openT, coins: purse.total(), chest: chestPos() }),
    update(dt) {
      t += dt;
      fx.update(dt);
      wobble = Math.max(0, wobble - dt * 2);
      if (openT < 0) {
        idle += dt;
        return;
      }
      openT += dt;
      if (hornT >= 0 && openT >= hornT) {
        // La bocina nueva suena tres veces.
        game.sound(`horn_${gift}`);
        hornT = openT < 3 ? openT + 1.1 : -1;
      }
      if (openT > 4.5) game.go('reward', { earned: purse.bank() });
    },
    draw(ctx) {
      drawSky(ctx, view.W, view.H);
      drawHills(ctx, view.W, groundY(), 0);
      ctx.fillStyle = '#7cb342';
      ctx.fillRect(0, groundY(), view.W, view.H - groundY());
      const c = chestPos();
      const lid = openT < 0 ? 0 : Math.min(1, openT / 0.4);
      if (openT >= 0) drawRays(ctx, c.x, c.y - 260, lid);
      // El tren mira el cofre (con su gorro, si tiene).
      const sc = Math.min(0.42, (c.x - 170 - view.safe.left - 30) / bb.w);
      const tx = c.x - 170 - bb.maxX * sc;
      const happy = openT >= 0 ? Math.abs(Math.sin(t * 8)) * 10 : 0;
      drawTrain(ctx, train, tx, groundY(), sc, { custom: game.store.state.custom[train.id], hat: game.store.state.hat, bounce: happy });
      const cy2 = c.y - (wobble > 0 ? Math.abs(Math.sin(wobble * 12)) * 30 * wobble : 0);
      inked(ctx, c.x - 220, cy2 - 330, c.x + 220, cy2 + 30, (cc) => drawChest(cc, c.x, cy2, lid), { w: 6 });
      if (openT >= 0) drawGlow(ctx, c.x, cy2 - 150, lid);
      if (openT >= 0) {
        // El regalo sube del cofre y se hace grande.
        const k = Math.min(1, openT / 0.8);
        const e = 1 - Math.pow(1 - k, 3);
        const gy = c.y - 150 - e * 190 + Math.sin(t * 3) * 8;
        drawGift(ctx, c.x, gy, 70 + e * 90);
        if (openT > 0.5) {
          ctx.save();
          ctx.font = `900 54px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 10;
          ctx.strokeStyle = '#ffffff';
          ctx.fillStyle = '#e65100';
          ctx.strokeText(tr(TITLES[kind], { n: GIFT_COINS }), view.W / 2, 90);
          ctx.fillText(tr(TITLES[kind], { n: GIFT_COINS }), view.W / 2, 90);
          ctx.restore();
        }
      } else if (idle > 2.5) {
        drawHand(ctx, c.x + 40, c.y - 120 + Math.abs(Math.sin(t * 4)) * 20, 1.2);
      }
      // Toques que faltan: tres puntitos sobre el cofre.
      if (openT < 0) {
        for (let i = 0; i < TAPS; i++) circle(ctx, c.x - 40 + i * 40, c.y - 300, 13, i < taps ? '#ffd600' : 'rgba(255, 255, 255, 0.7)');
      }
      fx.draw(ctx);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins + purse.loose);
    },
    down(p) {
      const c = chestPos();
      if (openT >= 0) {
        if (openT > 1.5) game.go('reward', { earned: purse.bank() }); // ya visto: a la hucha
        return;
      }
      if (Math.abs(p.x - c.x) > 220 || p.y < c.y - 360 || p.y > c.y + 60) return;
      taps += 1;
      idle = 0;
      wobble = 1;
      game.sound(taps < TAPS ? 'clac' : 'boing');
      fx.burst(c.x, c.y - 170, { count: 10, colors: ['#ffd600', '#ffffff'], speed: 320, gravity: 500, life: 0.6, size: 18, shape: 'star' });
      fx.text(c.x + 160, c.y - 220, ['¡TOC!', '¡TOC, TOC!', '¡AAAH!'][taps - 1], { color: '#5d4037', size: 38 });
      if (taps >= TAPS) open();
    },
  };
}
