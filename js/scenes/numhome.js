// Mis números: la puerta del Tren de los Números. Se ven los números del 1 al 20 (los aprendidos,
// en color con estrella). Tocando uno se oye su nombre y se ven sus puntos. El botón verde
// empieza el viaje. Al volver de un viaje, los números recién aprendidos saltan con fiesta.
import { MAX_NUM, isLearned, levelOf, NUM_LEVELS, numColor } from '../counting.js';
import { numberPhrases as P } from '../phrases.js';
import { drawScenery, drawButton, hitButton, drawCoinCounter, starPath, FONT } from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { getTrain, trainBounds } from '../trains.js';
import { drawNumStone, drawDots, drawDigits } from '../drawNumbers.js';
import { createFx } from '../fx.js';
import { INK, panel, inkFill } from '../comic.js';

export function createNumHome(game) {
  const { view } = game;
  const back = { x: 0, y: 0, r: 52, color: '#1e88e5', icon: 'album', pressed: false };
  const play = { x: 0, y: 0, r: 96, color: '#43a047', icon: 'play', pulse: true, pressed: false };
  let t, fx, cells, show, fresh, freshT, groundY;

  function layout() {
    back.x = view.safe.left + 70;
    back.y = 66;
    play.x = view.W - view.safe.right - 150;
    play.y = view.H - 150;
    groundY = view.H - 70;
    const left = view.safe.left + 40;
    const right = view.W - view.safe.right - 40;
    const cw = Math.min(118, (right - left) / 10);
    const r = Math.min(46, cw * 0.42);
    const x0 = (left + right) / 2 - cw * 5 + cw / 2;
    cells = [];
    for (let n = 1; n <= MAX_NUM; n++) {
      const i = n - 1;
      cells.push({ n, x: x0 + (i % 10) * cw, y: 190 + Math.floor(i / 10) * (r * 2 + 34), r });
    }
  }

  function tapNumber(c) {
    show = { n: c.n, t: 0 };
    game.sound('pop');
    game.speak(P.name(c.n));
  }

  return {
    enter({ learned = [] } = {}) {
      game.music('menu');
      layout();
      t = 0;
      fx = createFx();
      show = null;
      fresh = [...learned];
      freshT = 0.6;
      if (!fresh.length) game.speak('¡El tren de los números!');
    },
    resize: layout,
    debug: () => ({ cells, show, fresh }),
    update(dt) {
      t += dt;
      fx.update(dt);
      if (show) {
        show.t += dt;
        if (show.t > 3.2) show = null;
      }
      if (fresh.length) {
        freshT -= dt;
        if (freshT <= 0) {
          const n = fresh.shift();
          const c = cells[n - 1];
          c.popT = t;
          fx.burst(c.x, c.y, { count: 24, colors: ['#ffeb3b', '#ffffff', numColor(n)], speed: 420, gravity: 300, life: 1, size: 20, shape: 'star' });
          fx.confetti(view.W, 30);
          game.sound('fanfare');
          game.speak(P.learned(n));
          freshT = 2.2;
        }
      }
    },
    draw(ctx) {
      drawScenery(ctx, view.W, view.H, groundY, t * 30);
      const c = game.store.state.count;
      const top = NUM_LEVELS[levelOf(c.skill)].max;
      // Cuántos números sabe
      const known = cells.filter((cl) => isLearned(c.nums, cl.n)).length;
      const text = `${known} / ${MAX_NUM}`;
      ctx.font = `bold 44px ${FONT}`;
      const w = 110 + ctx.measureText(text).width;
      panel(ctx, view.W / 2 - w / 2, 34, w, 66, 33, '#fff59d', { shadow: 6 });
      starPath(ctx, view.W / 2 - w / 2 + 44, 67, 22);
      inkFill(ctx, '#ffeb3b', 2);
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, view.W / 2 - w / 2 + 80, 69);
      // Tablero de números
      const last = cells[cells.length - 1];
      panel(ctx, cells[0].x - cells[0].r - 22, cells[0].y - cells[0].r - 22, last.x - cells[0].x + 2 * (cells[0].r + 22), last.y - cells[0].y + 2 * (cells[0].r + 22), 30, 'rgba(255, 255, 255, 0.6)', { shadow: 0, ink: 3 });
      for (const cl of cells) {
        const learned = isLearned(c.nums, cl.n);
        const pop = cl.popT ? Math.max(0, 1 - (t - cl.popT) / 0.6) : 0;
        const pending = fresh.includes(cl.n);
        drawNumStone(ctx, cl.x, cl.y - pop * 20, cl.r * (1 + pop * 0.4), cl.n, {
          dim: (!learned && cl.n > top) || pending,
          star: learned && !pending,
          alpha: !learned && cl.n > top ? 0.7 : 1,
        });
      }
      // El tren esperando y el botón de empezar
      const train = getTrain(game.store.state.selected);
      const b = trainBounds(train);
      const sc = Math.min(330 / b.w, 170 / b.h);
      drawTrain(ctx, train, view.safe.left + 60 - b.minX * sc, groundY, sc, {
        bounce: Math.abs(Math.sin(t * 3)) * 4, wheelRot: 0, custom: game.store.state.custom[train.id], hat: game.store.state.hat,
      });
      drawButton(ctx, play, t);
      drawButton(ctx, back, t);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins);
      if (show) {
        // El número en grande con sus puntos.
        const k = Math.min(1, show.t / 0.2);
        const pw = 520;
        const ph = 300;
        ctx.save();
        ctx.translate(view.W / 2, view.H / 2 + 40);
        ctx.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k);
        panel(ctx, -pw / 2, -ph / 2, pw, ph, 36, '#fffde7', { shadow: 12, ink: 4 });
        drawDigits(ctx, show.n, -pw / 2 + 120, 0, 170, numColor(show.n), 'rgba(0, 0, 0, 0.25)');
        drawDots(ctx, show.n, 80, 0, show.n > 10 ? 34 : 40, numColor(show.n));
        ctx.restore();
      }
      fx.draw(ctx);
    },
    down(p) {
      if (show) {
        show = null;
        return;
      }
      if (hitButton(back, p)) back.pressed = true;
      else if (hitButton(play, p)) play.pressed = true;
      else {
        const cl = cells.find((c) => Math.hypot(p.x - c.x, p.y - c.y) < c.r * 1.25);
        if (cl) tapNumber(cl);
      }
    },
    up(p) {
      if (back.pressed && hitButton(back, p)) {
        game.sound('click');
        game.go('album');
      }
      if (play.pressed && hitButton(play, p)) {
        game.sound('click');
        game.go('numbers', { free: true });
      }
      back.pressed = false;
      play.pressed = false;
    },
    key(code, isDown) {
      if (!isDown) return;
      if (code === 'Enter' || code === 'Space') game.go('numbers', { free: true });
      if (code === 'Escape') game.go('album');
    },
  };
}
