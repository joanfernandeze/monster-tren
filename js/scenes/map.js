// Mapa de vías: un camino de estaciones por los 8 mundos. Se arrastra a los lados; tocando una
// estación abierta se juega esa vía. Al volver de una partida, las estrellas nuevas vuelan a su
// estación, se abre la siguiente y el tren avanza hasta ella.
import {
  LEVELS, MAP_WORLDS, PER_WORLD, starCount, totalStars, firstOpen, isUnlocked, trophy, newInLevel,
} from '../levels.js';
import { worldById } from '../worlds.js';
import {
  FONT, drawHills, drawButton, hitButton, drawCoinCounter, drawLock, drawHand, circle, fillRoundRect, starPath,
} from '../draw.js';
import { drawLevelStars, drawTrophy, drawNewThing } from '../drawExtras.js';
import { drawAnimal } from '../animals.js';
import { drawTrain } from '../drawTrain.js';
import { getTrain, trainBounds } from '../trains.js';
import { createFx } from '../fx.js';
import { INK, panel, inkFill, inkStroke } from '../comic.js';

const RW = 640; // ancho de cada mundo en el mapa
const NODE_R = 60;
const LEFT = 150; // sitio antes de la primera estación

export function createMap(game) {
  const { view } = game;
  const back = { x: 0, y: 0, r: 56, color: '#1e88e5', icon: 'home', pressed: false };
  let camX, camTarget, drag, t, fx, idleT;
  let shownStars; // estrellas que se ven (durante la animación van por detrás de las guardadas)
  let marker; // dónde está el tren: { i, from, k }
  let anim; // pasos de la animación de vuelta de una partida
  let shakeNode;

  const totalW = () => LEFT * 2 + MAP_WORLDS.length * RW;
  const nodeX = (i) => LEFT + Math.floor(i / PER_WORLD) * RW + RW * ((i % PER_WORLD) + 0.5) / PER_WORLD;
  const nodeY = (i) => view.H * 0.56 + Math.sin(i * 1.3 + 0.4) * 105;
  const clampCam = (c) => Math.max(0, Math.min(totalW() - view.W, c));
  const focus = (i) => clampCam(nodeX(Math.min(i, LEVELS.length - 1)) - view.W / 2);

  function layout() {
    back.x = view.safe.left + 80;
    back.y = 80;
  }

  function markerPos() {
    const a = { x: nodeX(marker.from), y: nodeY(marker.from) };
    const b = { x: nodeX(marker.i), y: nodeY(marker.i) };
    const e = marker.k * marker.k * (3 - 2 * marker.k);
    return { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e - Math.sin(e * Math.PI) * 60 };
  }

  // Pasos al volver de una vía: estrellas nuevas, copa del mundo, abrir la siguiente.
  function planReturn(res) {
    const steps = [];
    for (let bit = 0; bit < 3; bit++) {
      const m = 1 << bit;
      if ((res.after & m) && !(res.before & m)) steps.push({ kind: 'star', i: res.level, m });
    }
    const w = Math.floor(res.level / PER_WORLD);
    const stars = game.store.state.stars;
    const before = { ...stars, [res.level]: res.before };
    if (trophy(stars, w) !== trophy(before, w)) steps.push({ kind: 'trophy', w, cup: trophy(stars, w) });
    const next = firstOpen(stars);
    if (!(res.before & 1) && next === res.level + 1 && next < LEVELS.length) steps.push({ kind: 'open', i: next });
    return steps;
  }

  function runStep(step) {
    if (step.kind === 'star') {
      shownStars = { ...shownStars, [step.i]: (shownStars[step.i] || 0) | step.m | 1 };
      const sx = nodeX(step.i) + ([1, 2, 4].indexOf(step.m) - 1) * 37;
      fx.burst(sx, nodeY(step.i) + NODE_R + 30, { count: 16, colors: ['#ffeb3b', '#ffffff', '#ff9800'], speed: 320, gravity: 400, life: 0.9, size: 18, shape: 'star' });
      game.sound(step.m === 4 ? 'yay' : 'coin');
    } else if (step.kind === 'trophy') {
      fx.burst(LEFT + step.w * RW + RW / 2, 175, { count: 40, colors: step.cup === 'gold' ? ['#ffeb3b', '#ff9800', '#ffffff'] : ['#eceff1', '#90a4ae', '#ffffff'], speed: 420, gravity: 300, life: 1.4, size: 20, shape: 'star' });
      game.sound('fanfare');
      game.speak(step.cup === 'gold' ? '¡Copa de oro!' : '¡Copa de plata!');
    } else if (step.kind === 'open') {
      shownStars = { ...game.store.state.stars };
      fx.burst(nodeX(step.i), nodeY(step.i), { count: 24, colors: ['#ffca28', '#ffffff', '#8d6e63'], speed: 380, gravity: 600, life: 0.9, size: 16 });
      game.sound('pop');
      marker = { i: step.i, from: marker.i, k: 0 };
      camTarget = focus(step.i);
    }
  }

  function play(i) {
    game.sound('click');
    game.level = i;
    game.go('build', { trainId: game.store.state.selected });
  }

  return {
    enter() {
      game.music('menu');
      layout();
      t = 0;
      idleT = 0;
      fx = createFx();
      drag = null;
      shakeNode = null;
      const stars = game.store.state.stars;
      const res = game.lastResult;
      game.lastResult = null;
      if (res) {
        // Lo de antes de la partida se ve primero; luego, poco a poco, lo nuevo.
        shownStars = { ...stars };
        if (res.before) shownStars[res.level] = res.before;
        else delete shownStars[res.level];
        marker = { i: res.level, from: res.level, k: 1 };
        anim = { steps: planReturn(res), wait: 0.9 };
        if (anim.steps.length === 0) shownStars = { ...stars };
      } else {
        shownStars = { ...stars };
        marker = { i: Math.min(firstOpen(stars), LEVELS.length - 1), from: 0, k: 1 };
        marker.from = marker.i;
        anim = null;
      }
      camX = focus(marker.i);
      camTarget = camX;
    },
    resize() {
      layout();
      camX = clampCam(camX);
      camTarget = clampCam(camTarget);
    },
    debug: () => ({ camX, marker, anim, shownStars, nodes: LEVELS.map((_, i) => ({ x: nodeX(i) - camX, y: nodeY(i) })) }),
    update(dt) {
      t += dt;
      idleT += dt;
      fx.update(dt);
      if (anim) {
        anim.wait -= dt;
        if (anim.wait <= 0) {
          const step = anim.steps.shift();
          if (step) {
            runStep(step);
            anim.wait = step.kind === 'trophy' ? 1.6 : step.kind === 'open' ? 1.4 : 0.55;
          } else {
            anim = null;
            shownStars = { ...game.store.state.stars };
          }
        }
      }
      if (marker.k < 1) marker.k = Math.min(1, marker.k + dt / 1.1);
      if (shakeNode) {
        shakeNode.t -= dt;
        if (shakeNode.t <= 0) shakeNode = null;
      }
      if (!drag) camX += (camTarget - camX) * Math.min(1, dt * 6);
    },
    draw(ctx) {
      const H = view.H;
      const groundY = H - 70;
      // Fondo de cada mundo.
      MAP_WORLDS.forEach((id, w) => {
        const world = worldById(id);
        const x0 = Math.round(LEFT + w * RW - camX - (w === 0 ? LEFT : 0));
        const x1 = Math.round(LEFT + (w + 1) * RW - camX + (w === MAP_WORLDS.length - 1 ? LEFT : 0));
        if (x1 < 0 || x0 > view.W) return;
        ctx.save();
        ctx.beginPath();
        ctx.rect(x0, 0, x1 - x0, H);
        ctx.clip();
        const g = ctx.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, world.sky[0]);
        g.addColorStop(1, world.sky[1]);
        ctx.fillStyle = g;
        ctx.fillRect(x0, 0, x1 - x0, H);
        ctx.translate(x0, 0);
        drawHills(ctx, x1 - x0, groundY, x0 + camX, world.hills);
        ctx.fillStyle = world.ground;
        ctx.fillRect(0, groundY, x1 - x0, H - groundY);
        ctx.fillStyle = world.top;
        ctx.fillRect(0, groundY - 6, x1 - x0, 16);
        ctx.restore();
        // Un animal del mundo y su copa.
        const cx = LEFT + w * RW + RW / 2 - camX;
        drawAnimal(ctx, world.animals[0], LEFT + w * RW + 70 - camX, groundY + 4, { t, scale: 0.75, flip: true, walk: false });
        drawTrophy(ctx, cx, 175, 0.85, trophy(shownStars, w), t);
      });

      // La vía que une las estaciones (hasta la abierta, en color; después, apagada).
      const open = Math.min(firstOpen(shownStars), LEVELS.length - 1);
      const pts = LEVELS.map((_, i) => ({ x: nodeX(i) - camX, y: nodeY(i) }));
      const rail = (from, to, alpha) => {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        const path = () => {
          ctx.beginPath();
          ctx.moveTo(pts[from].x, pts[from].y);
          for (let i = from + 1; i <= to; i++) {
            const a = pts[i - 1];
            const b = pts[i];
            ctx.bezierCurveTo(a.x + (b.x - a.x) * 0.5, a.y, a.x + (b.x - a.x) * 0.5, b.y, b.x, b.y);
          }
        };
        path();
        ctx.lineWidth = 36;
        ctx.strokeStyle = INK;
        ctx.stroke();
        path();
        ctx.setLineDash([12, 16]);
        ctx.lineWidth = 44;
        ctx.strokeStyle = '#5d4037';
        ctx.stroke();
        ctx.setLineDash([]);
        path();
        ctx.lineWidth = 28;
        ctx.strokeStyle = '#b0bec5';
        ctx.stroke();
        path();
        ctx.lineWidth = 16;
        ctx.strokeStyle = '#8d6e63';
        ctx.stroke();
        ctx.restore();
      };
      if (open > 0) rail(0, open, 1);
      if (open < LEVELS.length - 1) rail(open, LEVELS.length - 1, 0.4);

      // Estaciones.
      LEVELS.forEach((lv, i) => {
        const p = pts[i];
        if (p.x < -NODE_R * 2 || p.x > view.W + NODE_R * 2) return;
        const bits = shownStars[i] || 0;
        const unlocked = isUnlocked(shownStars, i);
        const current = unlocked && !(bits & 1);
        const shake = shakeNode && shakeNode.i === i ? Math.sin(shakeNode.t * 50) * 8 : 0;
        const pulse = current ? 1 + Math.sin(t * 5) * 0.06 : 1;
        const r = NODE_R * pulse;
        const x = p.x + shake;
        circle(ctx, x + 6, p.y + 9, r + 3, INK);
        ctx.beginPath();
        ctx.arc(x, p.y, r, 0, Math.PI * 2);
        inkFill(ctx, !unlocked ? '#90a4ae' : current ? '#fb8c00' : '#43a047', 3);
        ctx.lineWidth = 8;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(x, p.y, r - 6, 0, Math.PI * 2);
        ctx.stroke();
        if (!unlocked) {
          drawLock(ctx, x, p.y - 4, 62);
        } else {
          ctx.font = `bold 56px ${FONT}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineJoin = 'round';
          ctx.lineWidth = 9;
          ctx.strokeStyle = INK;
          ctx.strokeText(String(i + 1), x, p.y + 3);
          ctx.fillStyle = '#ffffff';
          ctx.fillText(String(i + 1), x, p.y + 3);
        }
        if (unlocked) drawLevelStars(ctx, x, p.y + NODE_R + 30, bits, 16, t);
        // Carrera contra el rival: banderita de cuadros.
        if (lv.race) drawFlag(ctx, x + r * 0.62, p.y - r * 0.62);
        // Algo nuevo en esta vía.
        const nw = newInLevel(i);
        if (nw && !(bits & 1)) {
          const bx = x - r * 0.75;
          const by = p.y - r * 0.8;
          starPath(ctx, bx, by, 38);
          ctx.fillStyle = '#ffeb3b';
          ctx.fill();
          ctx.lineWidth = 3;
          ctx.strokeStyle = '#f57f17';
          ctx.stroke();
          drawNewThing(ctx, nw, bx, by + 2, 26, t);
        }
      });

      // El tren elegido, encima de su estación.
      const train = getTrain(game.store.state.selected);
      const b = trainBounds(train);
      const ts = Math.min(150 / b.w, 80 / b.h);
      const mp = markerPos();
      const hop = marker.k < 1 ? 0 : Math.abs(Math.sin(t * 4)) * 6;
      drawTrain(ctx, train, mp.x - camX - ((b.minX + b.maxX) / 2) * ts, mp.y - NODE_R + 6 - hop, ts, {
        wheelRot: t * 3, custom: game.store.state.custom[train.id], hat: game.store.state.hat,
      });

      fx.draw(ctx, -camX, 0);

      // Una mano señala la estación que toca, si el niño no hace nada.
      if (!anim && idleT > 2.5 && firstOpen(shownStars) < LEVELS.length) {
        const i = firstOpen(shownStars);
        const k = Math.abs(Math.sin(t * 3));
        drawHand(ctx, nodeX(i) - camX + 30, nodeY(i) + 10 + k * 14, 0.9);
      }

      // Marcadores de arriba.
      drawButton(ctx, back, t);
      const total = totalStars(game.store.state.stars);
      const text = String(total);
      ctx.font = `bold 44px ${FONT}`;
      const w = 100 + ctx.measureText(text).width;
      const sx = view.W / 2 - w / 2;
      panel(ctx, sx, 24, w, 68, 34, '#fff59d', { shadow: 6 });
      starPath(ctx, sx + 40, 58, 26);
      inkFill(ctx, '#ffeb3b', 2);
      ctx.fillStyle = INK;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, sx + 76, 60);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins);
    },
    down(p) {
      idleT = 0;
      if (hitButton(back, p)) {
        back.pressed = true;
        return;
      }
      drag = { id: p.id, x0: p.x, last: p.x, cam0: camX, moved: false };
    },
    move(p) {
      if (!drag || drag.id !== p.id) return;
      if (Math.abs(p.x - drag.x0) > 18) drag.moved = true;
      drag.last = p.x;
      camX = clampCam(drag.cam0 - (p.x - drag.x0));
      camTarget = camX;
    },
    up(p) {
      if (back.pressed) {
        back.pressed = false;
        if (hitButton(back, p)) {
          game.sound('click');
          game.go('home');
        }
        return;
      }
      if (!drag || drag.id !== p.id) return;
      const moved = drag.moved;
      drag = null;
      if (moved || anim) return;
      for (let i = 0; i < LEVELS.length; i++) {
        if (Math.hypot(p.x - (nodeX(i) - camX), p.y - nodeY(i)) > NODE_R * 1.25) continue;
        if (isUnlocked(game.store.state.stars, i)) play(i);
        else {
          shakeNode = { i, t: 0.4 };
          game.sound('bonk');
        }
        return;
      }
    },
    key(code, isDown) {
      if (!isDown) return;
      if (code === 'Escape') game.go('home');
      if (code === 'Enter' || code === 'Space') play(Math.min(firstOpen(game.store.state.stars), LEVELS.length - 1));
      if (code === 'ArrowRight') camTarget = clampCam(camTarget + 400);
      if (code === 'ArrowLeft') camTarget = clampCam(camTarget - 400);
    },
  };
}

function drawFlag(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(-3, -6, 6, 50);
  const cw = 10;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 2 ? '#212121' : '#ffffff';
      ctx.fillRect(3 + c * cw, -6 + r * cw, cw, cw);
    }
  }
  ctx.strokeStyle = '#212121';
  ctx.lineWidth = 2;
  ctx.strokeRect(3, -6, cw * 4, cw * 3);
  ctx.restore();
}
