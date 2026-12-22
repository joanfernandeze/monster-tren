// Garaje: ver, elegir y desbloquear trenes con monedas.
import { TRAINS, trainBounds } from '../trains.js';
import { canBuy } from '../save.js';
import {
  drawSky, drawButton, hitButton, drawCoinCounter, roundRectPath, drawLock, drawCoin, circle, FONT, drawIcon,
} from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';
import { INK, comicWord, panel } from '../comic.js';
import { fitFont } from '../ui.js';
import { tr } from '../i18n.js';
import { supportGifts } from '../support.js';
import { powerOf, drawPowerIcon } from '../powers.js';

export function createGarage(game) {
  const { view } = game;
  const back = { x: 0, y: 0, r: 62, color: '#1e88e5', icon: 'home', pressed: false };
  let cards = [];
  let trains = TRAINS;
  let pressedCard = null;
  let from = 'home'; // a dónde se vuelve: la portada o el mapa
  let shake = { id: null, t: 0 };
  let fx = createFx();
  let t = 0;

  // Tarjetas centradas: dos filas hasta 12 trenes; con más, tres filas.
  function layout() {
    // El Tren cafetero (regalo por apoyar el juego) solo se ve si se tiene.
    trains = TRAINS.filter((tr2) => !tr2.gift || supportGifts(game.store.state.support).train);
    const left = view.safe.left + 40;
    const right = view.W - view.safe.right - 40;
    const gap = 20;
    const perRow = Math.ceil(trains.length / (trains.length > 12 ? 3 : 2));
    const top = 150;
    const bottom = view.H - 24;
    const rows = Math.ceil(trains.length / perRow);
    const w = Math.min(300, (right - left - gap * (perRow - 1)) / perRow);
    const h = Math.min(w, (bottom - top - gap * (rows - 1)) / rows);
    cards = trains.map((train, i) => {
      const row = Math.floor(i / perRow);
      const inRow = Math.min(perRow, trains.length - row * perRow);
      const x0 = (left + right) / 2 - (w * inRow + gap * (inRow - 1)) / 2;
      return { train, x: x0 + (i % perRow) * (w + gap), y: top + row * (h + gap), w, h };
    });
    back.x = view.safe.left + 90;
    back.y = 90;
  }

  const inside = (c, p) => p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h;

  function tapCard(c) {
    const id = c.train.id;
    const cx = c.x + c.w / 2;
    const cy = c.y + c.h / 2;
    if (game.store.state.selected === id) {
      // El que ya lleva: a pintarlo.
      game.sound('click');
      game.go('paint', { trainId: id, from: 'garage', back: from });
    } else if (game.store.state.unlocked.includes(id)) {
      game.store.select(id);
      game.sound('pop');
      game.speak(c.train.name);
      fx.burst(cx, cy, { count: 12, colors: ['#43a047', '#ffeb3b', '#ffffff'], speed: 280, gravity: 300, shape: 'star', size: 20 });
    } else if (game.store.buy(c.train)) {
      game.sound('fanfare');
      game.speak(['¡Tren nuevo!', c.train.name]);
      fx.confetti(view.W, 120);
      fx.burst(cx, cy, { count: 30, colors: ['#ffeb3b', '#ff9800', '#ffffff'], speed: 520, gravity: 400, shape: 'star', size: 26 });
    } else {
      game.sound('no');
      game.speak('¡Uy! Te faltan monedas.');
      shake = { id, t: 0.4 };
    }
  }

  function drawCard(ctx, c) {
    const st = game.store.state;
    const unlocked = st.unlocked.includes(c.train.id);
    const selected = st.selected === c.train.id;
    const affordable = canBuy(st, c.train);
    let rot = 0;
    let s = 1;
    let dx = 0;
    if (affordable) {
      rot = Math.sin(t * 6) * 0.03;
      s = 1 + Math.sin(t * 4) * 0.03;
    }
    if (shake.id === c.train.id && shake.t > 0) dx = Math.sin(shake.t * 60) * 14 * (shake.t / 0.4);
    if (pressedCard === c) s *= 0.95;

    ctx.save();
    ctx.translate(c.x + c.w / 2 + dx, c.y + c.h / 2);
    ctx.rotate(rot);
    ctx.scale(s, s);
    if (affordable) {
      ctx.shadowColor = '#ffeb3b';
      ctx.shadowBlur = 30 + Math.sin(t * 4) * 12;
    }
    panel(ctx, -c.w / 2, -c.h / 2, c.w, c.h, 24, unlocked ? '#ffffff' : '#cfd8dc', { shadow: affordable ? 0 : 7 });
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    if (selected) {
      roundRectPath(ctx, -c.w / 2, -c.h / 2, c.w, c.h, 24);
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#43a047';
      ctx.stroke();
    }
    const b = trainBounds(c.train);
    const sc = Math.min((c.w - 24) / b.w, (c.h * 0.56) / b.h);
    const groundY = c.h * 0.2;
    drawTrain(ctx, c.train, -((b.minX + b.maxX) / 2) * sc, groundY, sc, unlocked ? { custom: game.store.state.custom[c.train.id] } : { flat: '#90a4ae', ink: true });
    if (!unlocked) {
      drawLock(ctx, 0, groundY - (b.h * sc) / 2, c.w * 0.26);
      ctx.font = `bold 38px ${FONT}`;
      const label = String(c.train.price);
      const total = 48 + 8 + ctx.measureText(label).width;
      drawCoin(ctx, -total / 2 + 24, c.h * 0.36, 21);
      ctx.fillStyle = '#37474f';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, -total / 2 + 56, c.h * 0.36 + 2);
    } else {
      const name = tr(c.train.name);
      fitFont(ctx, name, 27, c.w - (selected ? 62 : 28), 800);
      ctx.fillStyle = INK;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(name, selected ? -14 : 0, c.h * 0.37);
    }
    // Su superpoder, para ver que cada tren es distinto.
    const pw = powerOf(c.train.id);
    circle(ctx, -c.w / 2 + 34, -c.h / 2 + 34, 27, INK);
    circle(ctx, -c.w / 2 + 34, -c.h / 2 + 34, 24, pw.color);
    ctx.save();
    ctx.translate(-c.w / 2 + 34, -c.h / 2 + 34);
    drawPowerIcon(ctx, pw.style, 15, 0);
    ctx.restore();
    if (selected) {
      // Tocándolo otra vez se pinta.
      const k = 1 + Math.sin(t * 5) * 0.08;
      ctx.save();
      ctx.translate(c.w / 2 - 6, c.h / 2 - 16); // asoma por la esquina, sin tapar el nombre
      ctx.scale(k, k);
      circle(ctx, 0, 0, 31, INK);
      circle(ctx, 0, 0, 28, '#fb8c00');
      drawIcon(ctx, 'paint', 30);
      ctx.restore();
      circle(ctx, c.w / 2 - 34, -c.h / 2 + 34, 26, '#43a047');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.w / 2 - 46, -c.h / 2 + 34);
      ctx.lineTo(c.w / 2 - 37, -c.h / 2 + 44);
      ctx.lineTo(c.w / 2 - 21, -c.h / 2 + 24);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    enter(p = {}) {
      game.music('menu');
      t = 0;
      from = p.from === 'map' ? 'map' : 'home';
      back.icon = from;
      pressedCard = null;
      shake = { id: null, t: 0 };
      fx = createFx();
      layout();
      if ((game.store.state.seen.garage || 0) < 4) {
        game.store.sawHelp('garage');
        game.speak('¡Elige tu tren!');
      }
    },
    resize: layout,
    debug: () => ({ cards }),
    update(dt) {
      t += dt;
      shake.t = Math.max(0, shake.t - dt);
      fx.update(dt);
    },
    draw(ctx) {
      drawSky(ctx, view.W, view.H);
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(0, view.H * 0.86, view.W, view.H * 0.14);
      for (const c of cards) drawCard(ctx, c);
      drawButton(ctx, back, t);
      ctx.save();
      ctx.translate(view.W / 2, 78);
      ctx.rotate(-0.02);
      comicWord(ctx, tr('¡Elige tu tren!'), 62, '#ffeb3b', view.W * 0.5);
      ctx.restore();
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins);
      fx.draw(ctx);
    },
    down(p) {
      if (hitButton(back, p)) back.pressed = true;
      else pressedCard = cards.find((c) => inside(c, p)) || null;
    },
    up(p) {
      if (back.pressed && hitButton(back, p)) {
        game.sound('click');
        game.go(from);
      } else if (pressedCard && inside(pressedCard, p)) {
        tapCard(pressedCard);
      }
      back.pressed = false;
      pressedCard = null;
    },
    key(code, isDown) {
      if (isDown && code === 'Escape') game.go(from);
    },
  };
}
