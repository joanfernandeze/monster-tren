// Fin de misión: las estrellas conseguidas (con lo que significa cada una), las monedas a la hucha y
// un botón grande para seguir. No sigue sola: es un buen sitio para parar de jugar.
import { drawScenery, drawPiggy, drawCoin, drawButton, hitButton, circle, starPath } from '../draw.js';
import { drawEgg } from '../drawExtras.js';
import { drawTrain } from '../drawTrain.js';
import { getTrain, trainBounds } from '../trains.js';
import { LEVELS } from '../levels.js';
import { worldById } from '../worlds.js';
import { createFx } from '../fx.js';
import { createToot } from '../toot.js';
import { INK, comicWord, inkFill, panel } from '../comic.js';
import { drawPill, fitFont } from '../ui.js';
import { tr } from '../i18n.js';

const STAR_AT = [0.5, 1.0, 1.5];
const LABELS = ['¡Terminada!', '¡Muy bien!', '¡Huevo dorado!'];

export function createReward(game) {
  const { view } = game;
  const go = { x: 0, y: 0, r: 88, color: '#43a047', icon: 'play', pulse: true, pressed: false };
  let earned, dropped, falling, shown, dropT, endT, squash, fx, t, celebrated, bits, stars, popped, world, said;

  const toot = createToot(game);
  let box = null;

  const piggy = () => ({ x: view.W / 2 - 40, y: view.H - 170, s: 0.92 });

  function layout() {
    go.x = view.W - view.safe.right - 130;
    go.y = view.H - 190;
  }

  function skip() {
    dropped = earned;
    falling = [];
    shown = game.store.state.coins;
  }

  // Al mapa; si hay cromos nuevos para el álbum, antes la fiesta de pegarlos.
  function toMap() {
    const fresh = game.store.checkAlbum();
    if (fresh.length) game.go('album', { fresh });
    else game.go('map');
  }

  return {
    // coins: monedas que faltan por guardar; earned: las que ya se guardaron durante la misión.
    enter({ coins = 0, earned: already = 0 } = {}) {
      layout();
      go.pressed = false;
      game.music('mini');
      earned = coins + already;
      shown = game.store.state.coins - already;
      game.store.addCoins(coins); // se guarda ya
      const res = game.lastResult;
      bits = res ? res.bits : 1;
      stars = [1, 2, 4].filter((b) => bits & b).length;
      world = worldById(res ? LEVELS[res.level].world : 'campo');
      popped = 0;
      said = false;
      dropped = 0;
      falling = [];
      dropT = 0;
      endT = 0;
      squash = 0;
      t = 0;
      celebrated = false;
      fx = createFx();
    },
    resize: layout,
    debug: () => ({ bits, dropped, earned, shown }),
    update(dt) {
      t += dt;
      toot.update(dt);
      fx.update(dt);
      squash = Math.max(0, squash - dt);
      while (popped < 3 && t >= STAR_AT[popped]) {
        const on = bits & (1 << popped);
        if (on) {
          game.sound(popped === 2 ? 'yay' : 'coin');
          fx.burst(starX(popped), starY(), { count: 18, colors: ['#ffeb3b', '#ffffff', '#ff9800'], speed: 360, gravity: 400, life: 0.9, size: 20, shape: 'star' });
        }
        popped += 1;
      }
      if (!said && t > 1.7) {
        said = true;
        game.speak(['¡Misión completada!', stars === 3 ? '¡Tres estrellas! ¡Perfecto!' : stars === 2 ? '¡Dos estrellas! ¡Muy bien!' : '¡Una estrella! ¡Bien!']);
      }
      if (t < 1.7) return;
      const pg = piggy();
      const slotY = pg.y - 85 * pg.s;
      dropT += dt;
      const interval = earned > 30 ? 0.06 : 0.12;
      if (dropped < earned && dropT >= interval) {
        dropT = 0;
        dropped += 1;
        falling.push({ x: pg.x + (Math.random() - 0.5) * 50, y: slotY - 190, vy: 0, in: false });
      }
      for (const c of falling) {
        c.vy += 2400 * dt;
        c.y += c.vy * dt;
        if (c.y >= slotY) {
          c.in = true;
          shown += 1;
          squash = 0.12;
          game.sound('coin');
        }
      }
      falling = falling.filter((c) => !c.in);
      if (dropped >= earned && falling.length === 0) {
        if (!celebrated) {
          celebrated = true;
          game.sound('fanfare');
          fx.confetti(view.W, 100);
        }
        endT += dt;
      }
    },
    draw(ctx) {
      const ground = view.H - 90;
      drawScenery(ctx, view.W, view.H, ground, 0, world, t);
      // Título
      ctx.save();
      ctx.translate(view.W / 2, 74);
      ctx.rotate(-0.02);
      const k = Math.min(1, t / 0.3);
      const s = 0.6 + 0.4 * (1 - (1 - k) ** 3);
      ctx.scale(s, s);
      comicWord(ctx, tr('¡MISIÓN COMPLETADA!'), 76, '#ffeb3b', view.W * 0.8);
      ctx.restore();
      // Las tres estrellas
      for (let i = 0; i < 3; i++) {
        const on = bits & (1 << i);
        const x = starX(i);
        const y = starY();
        const age = t - STAR_AT[i];
        const p = on ? Math.max(0, Math.min(1, age / 0.3)) : 0;
        starFace(ctx, i, x, y, 62, false, 0);
        if (p > 0) {
          ctx.save();
          ctx.translate(x, y);
          const z = p < 1 ? 1.9 - 0.9 * p : 1 + Math.sin(t * 3 + i) * 0.03;
          ctx.scale(z, z);
          starFace(ctx, i, 0, 0, 62, true, t);
          ctx.restore();
          drawPill(ctx, tr(LABELS[i]), x, y + 90, 26, '#ffffff');
        }
      }
      // Tren contento, hucha y contador
      const train = getTrain(game.store.state.selected);
      const b = trainBounds(train);
      const ts = Math.min(260 / b.w, 190 / b.h, (view.W * 0.26) / b.w);
      const hop = Math.abs(Math.sin(t * 5)) * (celebrated ? 26 : 8) + toot.hop();
      box = [view.safe.left + 40, ground - b.h * ts, view.safe.left + 40 + b.w * ts, ground];
      drawTrain(ctx, train, view.safe.left + 40 - b.minX * ts, ground - hop, ts, { wheelRot: t * 3, custom: game.store.state.custom[train.id], hat: game.store.state.hat });
      const pg = piggy();
      for (const c of falling) drawCoin(ctx, c.x, c.y, 22, t * 10 + c.x);
      drawPiggy(ctx, pg.x, pg.y, pg.s, squash);
      const text = String(shown);
      const tw = Math.max(170, 120 + fitFont(ctx, text, 50, 200));
      const cx = pg.x + 150;
      panel(ctx, cx, pg.y - 40, tw, 76, 38, '#fff59d', { shadow: 6 });
      drawCoin(ctx, cx + 42, pg.y - 2, 26, t * 2);
      fitFont(ctx, text, 50, 200);
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, cx + 80, pg.y + 1);
      if (celebrated) drawButton(ctx, go, t);
      fx.draw(ctx);
    },
    down(p) {
      if (celebrated && hitButton(go, p)) go.pressed = true;
      else if (box && toot.hit(p, ...box)) return;
      else if (t > 1.7 && !celebrated) skip();
    },
    up(p) {
      if (go.pressed && hitButton(go, p)) {
        game.sound('click');
        toMap();
      }
      go.pressed = false;
    },
    key(code, isDown) {
      if (!isDown) return;
      if (celebrated && ['Enter', 'Space', 'Escape'].includes(code)) toMap();
      else if (t > 1.7) skip();
    },
  };

  function starX(i) {
    return view.W / 2 + (i - 1) * Math.min(250, view.W * 0.17);
  }

  function starY() {
    return 208;
  }
}

function starFace(ctx, i, x, y, r, on, t) {
  if (i === 2) {
    drawEgg(ctx, x, y + 4, r * 0.8, t, on);
    return;
  }
  starPath(ctx, x, y, r);
  if (on) {
    inkFill(ctx, '#ffeb3b', 5);
    circle(ctx, x - r * 0.22, y - r * 0.3, r * 0.1, 'rgba(255, 255, 255, 0.9)');
  } else {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.stroke();
  }
}
