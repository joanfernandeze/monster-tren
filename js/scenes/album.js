// Álbum de cromos (ver album.js). Se abre desde el inicio o, al acabar una partida con cromos
// nuevos, para pegarlos con fiesta. Tocando un cromo se ve en grande y se dice qué hay que hacer.
import { STICKERS, stickerProgress } from '../album.js';
import { SIZES } from '../config.js';
import {
  FONT, drawSky, drawButton, hitButton, circle, fillRoundRect, starPath, drawCar, drawBox, drawFence,
} from '../draw.js';
import { drawAnimal } from '../animals.js';
import { drawEgg, drawTrophy, drawNewThing } from '../drawExtras.js';
import { drawPowerStar } from '../powers.js';
import { drawTrain, drawHat } from '../drawTrain.js';
import { getTrain, trainBounds } from '../trains.js';
import { createBoss } from '../boss.js';
import { drawBossFigure } from '../drawBosses.js';
import { drawNumStone } from '../drawNumbers.js';
import { drawCookie } from '../drawCookies.js';
import { drawRail } from '../drawRails.js';
import { worldById } from '../worlds.js';
import { drawLabelButton } from '../ui.js';
import { createFx } from '../fx.js';
import { tr } from '../i18n.js';
import { INK, panel, } from '../comic.js';

const COLS = 5;

export function createAlbum(game) {
  const { view } = game;
  const back = { x: 0, y: 0, r: 52, color: '#1e88e5', icon: 'home', pressed: false };
  const next = { x: 0, y: 0, r: 70, color: '#43a047', icon: 'play', pulse: true, pressed: false };
  const nums = { x: 0, y: 0, r: 50, color: '#1e88e5', icon: '123', pressed: false, label: 'Números', labelSize: 24 };
  let t, fx, grid, queue, show, after, idleT;

  function layout() {
    back.x = view.safe.left + 76;
    back.y = 70;
    nums.x = view.W - view.safe.right - 84;
    nums.y = 78;
    next.x = view.W - view.safe.right - 100;
    next.y = view.H - 100;
    const top = 130;
    const cw = Math.min(210, (view.W - view.safe.left - view.safe.right - 220) / COLS);
    const ch = Math.min(118, (view.H - top - 14) / Math.ceil(STICKERS.length / COLS));
    const x0 = view.W / 2 - (cw * COLS) / 2;
    grid = STICKERS.map((st, i) => ({ st, x: x0 + (i % COLS) * cw + 6, y: top + Math.floor(i / COLS) * ch + 6, w: cw - 12, h: ch - 12 }));
  }

  // Muestra un cromo en grande (fresh: recién ganado, con fiesta).
  function open(st, fresh) {
    show = { st, fresh, t: 0, fly: 0 };
    const state = game.store.state;
    const have = state.album.includes(st.id);
    if (fresh) {
      game.sound('fanfare');
      fx.confetti(view.W, 90);
      game.speak(['¡Cromo nuevo!', st.say, '¡Conseguido!']);
    } else if (have) {
      game.sound('yay');
      game.speak([st.say, '¡Conseguido!']);
    } else {
      game.sound('pop');
      game.speak(st.say);
    }
  }

  function nextFresh() {
    const id = queue.shift();
    if (id) open(STICKERS.find((s) => s.id === id), true);
    else show = null;
  }

  function leave() {
    game.sound('click');
    game.go(after);
  }

  return {
    enter({ fresh = [], after: back2 = null } = {}) {
      game.music('menu');
      layout();
      t = 0;
      idleT = 0;
      fx = createFx();
      show = null;
      queue = [...fresh];
      after = back2 || (fresh.length ? 'map' : 'home');
      if (queue.length) nextFresh();
      else if ((game.store.state.seen.album || 0) < 3) {
        game.store.sawHelp('album');
        game.speak('Este es tu álbum de cromos.');
      }
    },
    resize: layout,
    debug: () => ({ show: show && show.st.id, queue: [...queue], grid }),
    update(dt) {
      t += dt;
      idleT += dt;
      fx.update(dt);
      if (show) {
        show.t += dt;
        if (show.fly > 0) {
          show.fly += dt / 0.5;
          if (show.fly >= 1) {
            const cell = grid.find((g) => g.st.id === show.st.id);
            fx.burst(cell.x + cell.w / 2, cell.y + cell.h / 2, { count: 20, colors: ['#ffeb3b', '#ffffff', '#ff9800'], speed: 300, gravity: 300, life: 0.8, size: 18, shape: 'star' });
            game.sound('coin');
            nextFresh();
          }
        } else if (show.fresh && show.t > 2.8) {
          show.fly = 0.001; // vuela a su sitio del álbum
        }
      }
    },
    draw(ctx) {
      drawSky(ctx, view.W, view.H);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(0, 110, view.W, view.H);
      // Título: libro y cuántos cromos hay.
      const have = game.store.state.album;
      const pending = show && show.fresh ? new Set([show.st.id, ...queue]) : new Set(queue);
      const text = `${have.filter((id) => !pending.has(id)).length} / ${STICKERS.length}`;
      ctx.font = `bold 46px ${FONT}`;
      const w = 120 + ctx.measureText(text).width;
      panel(ctx, view.W / 2 - w / 2, 26, w, 70, 35, '#fff59d', { shadow: 6 });
      ctx.save();
      ctx.translate(view.W / 2 - w / 2 + 48, 61);
      drawSticker(ctx, { icon: 'star' }, 0, 0, 44, t, true);
      ctx.restore();
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, view.W / 2 - w / 2 + 92, 63);

      const flying = show && show.fly > 0 ? show.st.id : null;
      for (const g of grid) {
        const got = have.includes(g.st.id) && !pending.has(g.st.id);
        if (got) panel(ctx, g.x, g.y, g.w, g.h, 16, g.st.gold ? '#fff8e1' : '#ffffff', { shadow: 5, ink: 2.5 });
        else panel(ctx, g.x, g.y, g.w, g.h, 16, 'rgba(255, 255, 255, 0.45)', { shadow: 0, ink: 1.5 });
        if (g.st.id === flying) continue;
        drawSticker(ctx, g.st, g.x + g.w / 2, g.y + g.h / 2 - 4, Math.min(g.w, g.h) * 0.68, t, got);
        if (!got && g.st.goal > 1) {
          const n = stickerProgress(game.store.state, g.st);
          if (n > 0) {
            fillRoundRect(ctx, g.x + 14, g.y + g.h - 18, g.w - 28, 10, 5, 'rgba(0, 0, 0, 0.2)');
            fillRoundRect(ctx, g.x + 14, g.y + g.h - 18, Math.max(10, (g.w - 28) * (n / g.st.goal)), 10, 5, '#43a047');
          }
        }
      }

      if (after === 'home') {
        drawButton(ctx, back, t);
        drawLabelButton(ctx, nums, t);
      }
      else if (!show) drawButton(ctx, next, t);

      if (show) {
        // Cromo en grande (y, si es nuevo, volando a su sitio al final).
        const cell = grid.find((g) => g.st.id === show.st.id);
        const k = Math.min(1, show.fly);
        const e = k * k;
        const size = 300 * (1 - e) + Math.min(cell.w, cell.h) * e;
        const cx = view.W / 2 + (cell.x + cell.w / 2 - view.W / 2) * e;
        const cy = view.H / 2 + 20 + (cell.y + cell.h / 2 - view.H / 2 - 20) * e;
        if (k === 0) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
          ctx.fillRect(0, 0, view.W, view.H);
        }
        const pop = Math.min(1, show.t / 0.25);
        const s = (0.5 + 0.5 * pop) * (1 + (show.fresh && k === 0 ? Math.sin(show.t * 5) * 0.03 : 0));
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(s, s);
        const have2 = game.store.state.album.includes(show.st.id);
        if (show.fresh && k === 0) {
          ctx.save();
          ctx.rotate(show.t * 0.8);
          ctx.fillStyle = 'rgba(255, 235, 59, 0.4)';
          for (let i = 0; i < 12; i++) {
            ctx.rotate((Math.PI * 2) / 12);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(-30, -size * 1.1);
            ctx.lineTo(30, -size * 1.1);
            ctx.fill();
          }
          ctx.restore();
        }
        fillRoundRect(ctx, -size / 2, -size / 2, size, size, size * 0.1, have2 ? '#ffffff' : '#eceff1');
        ctx.lineWidth = size * 0.03;
        ctx.strokeStyle = have2 ? '#ffb300' : '#b0bec5';
        ctx.strokeRect(-size / 2 + size * 0.04, -size / 2 + size * 0.04, size * 0.92, size * 0.92);
        const counting = k === 0 && !have2 && show.st.goal > 1;
        if (counting) drawSticker(ctx, show.st, 0, -size * 0.12, size * 0.5, t, have2);
        else drawSticker(ctx, show.st, 0, -size * 0.04, size * 0.66, t, have2);
        if (counting) {
          const n = stickerProgress(game.store.state, show.st);
          fillRoundRect(ctx, -size * 0.38, size * 0.34, size * 0.76, 18, 9, 'rgba(0, 0, 0, 0.15)');
          fillRoundRect(ctx, -size * 0.38, size * 0.34, Math.max(18, size * 0.76 * (n / show.st.goal)), 18, 9, '#43a047');
          ctx.fillStyle = '#37474f';
          ctx.font = `bold 30px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillText(`${n} / ${show.st.goal}`, 0, size * 0.27);
        }
        ctx.restore();
        if (show.fresh && k === 0) {
          ctx.font = `bold 54px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 10;
          ctx.strokeStyle = 'rgba(0, 0, 0, 0.4)';
          ctx.strokeText(tr('¡CROMO NUEVO!'), view.W / 2, 90);
          ctx.fillStyle = '#ffeb3b';
          ctx.fillText(tr('¡CROMO NUEVO!'), view.W / 2, 90);
        }
        if (k === 0) {
          // Lo que hay que hacer, en pequeño (para los mayores).
          ctx.font = `bold 30px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.fillStyle = '#ffffff';
          ctx.fillText(tr(show.st.say), view.W / 2, view.H / 2 + 20 + 300 * 0.5 * s + 40);
        }
      }
      fx.draw(ctx);
    },
    down(p) {
      idleT = 0;
      if (show) {
        if (show.fresh && show.fly === 0 && show.t > 0.8) show.fly = 0.001;
        else if (!show.fresh && show.t > 0.3) show = null;
        return;
      }
      if (after === 'home' && hitButton(back, p)) {
        back.pressed = true;
        return;
      }
      if (after === 'home' && hitButton(nums, p)) {
        nums.pressed = true;
        return;
      }
      if (after !== 'home' && hitButton(next, p)) {
        next.pressed = true;
        return;
      }
      const g = grid.find((c) => p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h);
      if (g) open(g.st, false);
    },
    up() {
      if (back.pressed) {
        back.pressed = false;
        leave();
      }
      if (nums.pressed) {
        nums.pressed = false;
        game.sound('click');
        game.go('numhome');
      }
      if (next.pressed) {
        next.pressed = false;
        leave();
      }
    },
    key(code, isDown) {
      if (!isDown) return;
      if (show) show = show.fresh ? (show.fly === 0 ? Object.assign(show, { fly: 0.001 }) : show) : null;
      else if (code === 'Escape' || code === 'Enter' || code === 'Space') leave();
    },
  };
}

// Dibujo de cada cromo, centrado en (cx, cy) y de tamaño size. got=false: en sombra.
function drawSticker(ctx, st, cx, cy, size, t, got) {
  ctx.save();
  if (!got) ctx.globalAlpha = 0.22;
  const s = size / 100;
  switch (st.icon) {
    case 'flag':
    case 'race': {
      ctx.fillStyle = '#5d4037';
      ctx.fillRect(cx - 30 * s, cy - 45 * s, 7 * s, 90 * s);
      const c = 13 * s;
      for (let r = 0; r < 4; r++) {
        for (let k = 0; k < 4; k++) {
          ctx.fillStyle = (r + k) % 2 ? '#212121' : '#ffffff';
          ctx.fillRect(cx - 23 * s + k * c, cy - 45 * s + r * c, c, c);
        }
      }
      ctx.strokeStyle = '#212121';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 23 * s, cy - 45 * s, c * 4, c * 4);
      if (st.icon === 'race') drawTrophy(ctx, cx + 24 * s, cy + 20 * s, 0.36 * s, st.gold ? 'gold' : 'silver', t);
      break;
    }
    case 'car':
      drawCar(ctx, cx - 50 * s, cy + 30 * s, 100 * s, 55 * s, st.gold ? '#ffb300' : '#e53935', false);
      if (st.gold) drawCar(ctx, cx - 40 * s, cy + 45 * s, 80 * s, 44 * s, '#1e88e5', true);
      break;
    case 'box': {
      const b = SIZES.boxes[0];
      ctx.save();
      ctx.translate(cx, cy + 40 * s);
      ctx.scale(s * 0.85, s * 0.85);
      drawBox(ctx, -b.w / 2, 0, 0, b);
      ctx.restore();
      break;
    }
    case 'animal':
      drawAnimal(ctx, 'vaca', cx, cy + 38 * s, { scale: 0.75 * s, t });
      break;
    case 'fence':
      ctx.save();
      ctx.translate(cx, cy + 48 * s);
      ctx.scale(s * 0.45, s * 0.45);
      drawFence(ctx, -SIZES.fence.w / 2, 0, SIZES.fence.w, SIZES.fence.h, 1, 0, t);
      ctx.restore();
      break;
    case 'egg':
      drawEgg(ctx, cx, cy, 30 * s, got ? t : 0, true);
      break;
    case 'eggs':
      drawEgg(ctx, cx - 26 * s, cy + 8 * s, 20 * s, 0, true);
      drawEgg(ctx, cx + 26 * s, cy + 8 * s, 20 * s, 0, true);
      drawEgg(ctx, cx, cy - 12 * s, 24 * s, got ? t : 0, true);
      break;
    case 'boss': {
      const b = createBoss(0, st.boss);
      b.lift = 0;
      b.guard = false;
      b.t = got ? t : 0;
      const k = s * (st.boss === 'snowman' ? 0.5 : 0.36);
      ctx.save();
      ctx.translate(cx, cy + 46 * s);
      ctx.scale(k, k);
      drawBossFigure(ctx, b, -b.w / 2, 0);
      ctx.restore();
      break;
    }
    case 'worlds':
      circle(ctx, cx, cy, 42 * s, '#29b6f6');
      ctx.fillStyle = '#66bb6a';
      ctx.beginPath();
      ctx.ellipse(cx - 12 * s, cy - 10 * s, 18 * s, 13 * s, 0.4, 0, Math.PI * 2);
      ctx.ellipse(cx + 18 * s, cy + 14 * s, 14 * s, 10 * s, -0.3, 0, Math.PI * 2);
      ctx.fill();
      circle(ctx, cx - 14 * s, cy - 16 * s, 8 * s, 'rgba(255, 255, 255, 0.5)');
      break;
    case 'power':
      drawPowerStar(ctx, cx, cy, 38 * s, t);
      break;
    case 'cannon':
      drawNewThing(ctx, 'cannon', cx, cy + 6 * s, 44 * s, t);
      break;
    case 'train': {
      const tr = getTrain('vapor');
      const bb = trainBounds(tr);
      const k = (95 * s) / bb.w;
      drawTrain(ctx, tr, cx - ((bb.minX + bb.maxX) / 2) * k, cy + (bb.h * k) / 2, k, { wheelRot: got ? t * 2 : 0 });
      break;
    }
    case 'hat':
      drawHat(ctx, 'corona', cx, cy + 25 * s, 80 * s);
      break;
    case 'silvercup':
      drawTrophy(ctx, cx, cy + 4 * s, 0.85 * s, 'silver', t);
      break;
    case 'cookie':
      drawCookie(ctx, cx, cy, 40 * s, st.gold ? { color: 'amarillo', shape: 'estrella' } : { color: 'rojo', shape: 'circulo' });
      break;
    case 'rails':
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, 42 * s, 0, Math.PI * 2);
      ctx.clip();
      drawRail(ctx, st.gold ? '01' : '02', cx, cy, 84 * s, worldById(st.gold ? 'espacio' : 'campo'));
      ctx.restore();
      break;
    case 'cup':
      drawTrophy(ctx, cx, cy + 4 * s, 0.85 * s, 'gold', t);
      break;
    case 'nums':
      if (st.nums.length === 1) drawNumStone(ctx, cx, cy, 40 * s, st.nums[0], { star: true });
      else st.nums.forEach((n, i) => drawNumStone(ctx, cx + (i - 1) * 30 * s, cy + (i === 1 ? -14 : 10) * s, 22 * s, n));
      break;
    case 'streak':
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.5;
        starPath(ctx, cx + Math.cos(a) * 46 * s, cy + 6 * s + Math.sin(a) * 46 * s, 10 * s);
        ctx.fillStyle = '#ffeb3b';
        ctx.fill();
      }
      drawNumStone(ctx, cx, cy + 8 * s, 32 * s, 10);
      break;
    default:
      starPath(ctx, cx, cy, 44 * s);
      ctx.fillStyle = '#ffeb3b';
      ctx.fill();
      ctx.lineWidth = 4 * s;
      ctx.strokeStyle = '#f57f17';
      ctx.stroke();
  }
  ctx.restore();
}
