// Mapa: un camino de paradas por los 8 mundos. Se arrastra a los lados; tocando una parada abierta
// se juega (cada una lleva el dibujo de su pantalla: tren, galleta, números o vías). Al volver de una partida, las estrellas nuevas vuelan a su
// estación, se abre la siguiente y el tren avanza hasta ella.
import {
  LEVELS, MAP_WORLDS, PER_WORLD, WORLD_NAMES, totalStars, firstOpen, isUnlocked, trophy, newInLevel,
} from '../levels.js';
import { worldById } from '../worlds.js';
import {
  FONT, drawHills, drawButton, hitButton, drawCoinCounter, drawLock, drawHand, circle, starPath,
} from '../draw.js';
import { drawLevelStars, drawTrophy, drawNewThing } from '../drawExtras.js';
import { drawAnimal } from '../animals.js';
import { drawTrain } from '../drawTrain.js';
import { TRAINS, getTrain, trainBounds } from '../trains.js';
import { createFx } from '../fx.js';
import { INK, panel, inkFill, comicWord, burstPath } from '../comic.js';
import { drawCookie } from '../drawCookies.js';
import { drawDigits } from '../drawNumbers.js';
import { drawRail } from '../drawRails.js';
import { drawPill, caption, drawLabelButton, drawCanBuy } from '../ui.js';
import { canBuyAny } from '../save.js';
import { tr } from '../i18n.js';

const RW = 900; // ancho de cada mundo en el mapa
const NODE_R = 68;
const LEFT = 150; // sitio antes de la primera estación

export function createMap(game) {
  const { view } = game;
  const back = { x: 0, y: 0, r: 56, color: '#1e88e5', icon: 'home', pressed: false };
  const garage = { x: 0, y: 0, r: 50, color: '#8e24aa', icon: 'garage', label: 'Trenes', pressed: false };
  const canBuy = () => canBuyAny(game.store.state, TRAINS);
  let camX, camTarget, drag, t, fx, idleT;
  let shownStars; // estrellas que se ven (durante la animación van por detrás de las guardadas)
  let marker; // dónde está el tren: { i, from, k }
  let banner; // cartel de mundo nuevo
  let anim; // pasos de la animación de vuelta de una partida
  let shakeNode;
  let shownReach; // hasta dónde estaba abierto con el mapa antiguo
  let tipT; // cartela con lo que hay que hacer

  const totalW = () => LEFT * 2 + MAP_WORLDS.length * RW;
  const nodeX = (i) => LEFT + Math.floor(i / PER_WORLD) * RW + RW * ((i % PER_WORLD) + 0.5) / PER_WORLD;
  const nodeY = (i) => view.H * 0.56 + Math.sin(i * 1.3 + 0.4) * 105;
  const clampCam = (c) => Math.max(0, Math.min(totalW() - view.W, c));
  // Parada que toca ahora: la primera sin terminar de las que ya están abiertas.
  const nextStop = (stars) => {
    const a = firstOpen(stars);
    if (a >= LEVELS.length) {
      // Todas hechas: brilla la primera a la que le falte alguna estrella.
      const i = LEVELS.findIndex((_, k) => (stars[k] || 0) !== 7);
      return i < 0 ? LEVELS.length : i;
    }
    if (a >= shownReach) return a;
    for (let i = shownReach; i < LEVELS.length; i++) if (!((stars[i] || 0) & 1)) return i;
    return a;
  };
  const focus = (i) => clampCam(nodeX(Math.min(i, LEVELS.length - 1)) - view.W / 2);

  function layout() {
    back.x = view.safe.left + 80;
    back.y = 80;
    garage.x = back.x;
    garage.y = 212;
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
    const next = nextStop(stars);
    const all = firstOpen(stars) >= LEVELS.length; // campaña entera: ya no se abre ninguna
    if (!(res.before & 1) && !all && next === res.level + 1) steps.push({ kind: 'open', i: next, world: next % PER_WORLD === 0 && next > (res.openBefore ?? 0) ? LEVELS[next].world : null });
    if (!(res.before & 1) && all) steps.push({ kind: 'end' });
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
    } else if (step.kind === 'end') {
      // ¡La campaña entera! Y se enseña dónde queda algo por conseguir.
      shownStars = { ...game.store.state.stars };
      game.sound('fanfare');
      fx.confetti(view.W, 140);
      banner = { t: 0, text: '¡Todas las paradas!', end: true };
      game.speak('¡Lo has conseguido!', { queue: true });
      camTarget = focus(nextStop(shownStars));
    } else if (step.kind === 'open') {
      shownStars = { ...game.store.state.stars };
      fx.burst(nodeX(step.i), nodeY(step.i), { count: 24, colors: ['#ffca28', '#ffffff', '#8d6e63'], speed: 380, gravity: 600, life: 0.9, size: 16 });
      game.sound('pop');
      marker = { i: step.i, from: marker.i, k: 0 };
      camTarget = focus(step.i);
      if (step.world) {
        game.sound('fanfare');
        fx.confetti(view.W, 80);
        banner = { t: 0, text: WORLD_NAMES[step.world] };
        game.speak(['¡Mundo nuevo!', WORLD_NAMES[step.world]]);
      }
    }
  }

  // Con prisa por jugar: lo que quedaba por enseñar (estrellas, parada nueva) se da por visto.
  function finishAnim() {
    anim = null;
    banner = null;
    shownStars = { ...game.store.state.stars };
    marker = { i: Math.min(nextStop(shownStars), LEVELS.length - 1), from: 0, k: 1 };
    marker.from = marker.i;
  }

  const nodeAt = (p) => LEVELS.findIndex((_, i) => Math.hypot(p.x - (nodeX(i) - camX), p.y - nodeY(i)) <= NODE_R * 1.25);

  function play(i) {
    game.sound('click');
    game.level = i;
    const kind = LEVELS[i].kind;
    if (kind === 'run') game.go('build', { trainId: game.store.state.selected });
    else game.go(kind);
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
      shownReach = game.store.state.reach;
      banner = null;
      tipT = 0;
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
        marker = { i: Math.min(nextStop(stars), LEVELS.length - 1), from: 0, k: 1 };
        marker.from = marker.i;
        anim = null;
        // Las primeras veces, se explica qué hacer.
        if ((game.store.state.seen.map || 0) < 4) {
          game.store.sawHelp('map');
          tipT = 6;
          game.speak('¡Toca la parada que brilla!');
        }
      }
      camX = focus(marker.i);
      camTarget = camX;
    },
    resize() {
      layout();
      camX = clampCam(camX);
      camTarget = clampCam(camTarget);
    },
    debug: () => ({ canBuy: canBuy(), next: nextStop(game.store.state.stars), garage, camX, marker, anim, shownStars, nodes: LEVELS.map((_, i) => ({ x: nodeX(i) - camX, y: nodeY(i) })) }),
    update(dt) {
      t += dt;
      idleT += dt;
      tipT = Math.max(0, tipT - dt);
      if (banner) {
        banner.t += dt;
        if (banner.t > 3.2) banner = null;
      }
      fx.update(dt);
      if (anim) {
        anim.wait -= dt;
        if (anim.wait <= 0) {
          const step = anim.steps.shift();
          if (step) {
            runStep(step);
            anim.wait = step.kind === 'trophy' ? 1.6 : step.kind === 'open' ? 1.4 : step.kind === 'end' ? 3.2 : 0.55;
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
        drawPill(ctx, `${w + 1}. ${tr(WORLD_NAMES[id]).replace(/[¡!]/g, '')}`, cx, H - 34, 27, '#fffde7');
      });

      // La vía que une las estaciones (hasta la abierta, en color; después, apagada).
      const open = Math.min(Math.max(firstOpen(shownStars), shownReach), LEVELS.length - 1);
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

      // Paradas.
      const stop = nextStop(shownStars);
      LEVELS.forEach((lv, i) => {
        const p = pts[i];
        if (p.x < -NODE_R * 2 || p.x > view.W + NODE_R * 2) return;
        const bits = shownStars[i] || 0;
        const unlocked = isUnlocked(shownStars, i, shownReach);
        const current = i === stop;
        const shake = shakeNode && shakeNode.i === i ? Math.sin(shakeNode.t * 50) * 8 : 0;
        const pulse = current ? 1 + Math.sin(t * 5) * 0.06 : 1;
        const r = NODE_R * pulse;
        const x = p.x + shake;
        if (current) {
          // Un halo que late: «aquí».
          const g = 0.5 + 0.5 * Math.sin(t * 5);
          circle(ctx, x, p.y, r + 16 + g * 12, `rgba(255, 235, 59, ${0.55 - g * 0.3})`);
        }
        circle(ctx, x + 6, p.y + 9, r + 3, INK);
        ctx.beginPath();
        ctx.arc(x, p.y, r, 0, Math.PI * 2);
        inkFill(ctx, !unlocked ? '#90a4ae' : current ? '#ffb300' : bits & 1 ? '#66bb6a' : '#29b6f6', 3);
        ctx.lineWidth = 8;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(x, p.y, r - 6, 0, Math.PI * 2);
        ctx.stroke();
        ctx.save();
        ctx.translate(x, p.y);
        ctx.scale(pulse, pulse);
        if (!unlocked) ctx.globalAlpha *= 0.4;
        kindIcon(ctx, lv, t);
        ctx.restore();
        if (!unlocked) drawLock(ctx, x + 34, p.y + 30, 44);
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
      if (!anim && idleT > 2.5 && nextStop(shownStars) < LEVELS.length) {
        const i = nextStop(shownStars);
        const k = Math.abs(Math.sin(t * 3));
        drawHand(ctx, nodeX(i) - camX + 30, nodeY(i) + 10 + k * 14, 0.9);
      }

      // Marcadores de arriba.
      drawButton(ctx, back, t);
      garage.pulse = canBuy();
      drawLabelButton(ctx, garage, t);
      if (garage.pulse) drawCanBuy(ctx, garage, t);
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
      if (tipT > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, tipT * 2);
        caption(ctx, '¡Toca la parada que brilla!', view.W / 2, 108);
        ctx.restore();
      }
      if (banner) {
        const k = Math.min(1, banner.t / 0.3);
        ctx.save();
        ctx.globalAlpha = Math.min(1, (3.2 - banner.t) * 3);
        ctx.translate(view.W / 2, view.H * 0.42);
        ctx.rotate(-0.04);
        ctx.scale(2 - k, 2 - k);
        burstPath(ctx, 470, 215, 20, 3);
        inkFill(ctx, '#e53935', 7);
        ctx.translate(0, -36);
        comicWord(ctx, tr(banner.end ? '¡Lo has conseguido!' : '¡Mundo nuevo!').toUpperCase(), 54, '#ffffff', 560);
        ctx.translate(0, 82);
        comicWord(ctx, tr(banner.text).toUpperCase(), 66, '#ffeb3b', 600);
        ctx.restore();
      }
    },
    down(p) {
      idleT = 0;
      if (hitButton(back, p)) {
        back.pressed = true;
        return;
      }
      if (hitButton(garage, p)) {
        garage.pressed = true;
        return;
      }
      drag = { id: p.id, x0: p.x, last: p.x, cam0: camX, moved: false, node: nodeAt(p) };
    },
    move(p) {
      if (!drag || drag.id !== p.id) return;
      // Un dedo pequeño resbala: hasta aquí sigue siendo un toque, y el mapa no se mueve.
      if (Math.abs(p.x - drag.x0) > 45) drag.moved = true;
      drag.last = p.x;
      if (!drag.moved) return;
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
      if (garage.pressed) {
        garage.pressed = false;
        if (hitButton(garage, p)) {
          game.sound('click');
          game.go('garage', { from: 'map' });
        }
        return;
      }
      if (!drag || drag.id !== p.id) return;
      const { moved, node: i } = drag;
      drag = null;
      if (moved) return;
      if (anim && i < 0) {
        anim.wait = 0; // un toque pasa a lo siguiente
        return;
      }
      if (anim) finishAnim();
      if (i >= 0) {
        if (isUnlocked(game.store.state.stars, i, game.store.state.reach)) play(i);
        else {
          shakeNode = { i, t: 0.4 };
          game.sound('bonk');
          game.speak('¡Uy! Primero termina la parada de antes.');
          camTarget = focus(nextStop(game.store.state.stars));
        }
      }
    },
    key(code, isDown) {
      if (!isDown) return;
      if (code === 'Escape') game.go('home');
      if (code === 'Enter' || code === 'Space') play(Math.min(nextStop(game.store.state.stars), LEVELS.length - 1));
      if (code === 'ArrowRight') camTarget = clampCam(camTarget + 400);
      if (code === 'ArrowLeft') camTarget = clampCam(camTarget - 400);
    },
  };
}

// Dibujo de cada tipo de parada, centrado en (0, 0).
function kindIcon(ctx, lv, t) {
  if (lv.kind === 'cookie') {
    drawCookie(ctx, 0, 0, 40, { color: ['rojo', 'azul', 'verde', 'amarillo'][lv.w % 4], shape: ['circulo', 'estrella', 'corazon', 'cuadrado'][lv.w % 4] });
  } else if (lv.kind === 'numbers') {
    drawDigits(ctx, '123', 0, 0, 50, '#ffffff');
  } else if (lv.kind === 'rails') {
    drawRail(ctx, ['01', '02', '12', '02'][lv.w % 4], 0, 0, 74, worldById(lv.world));
  } else {
    const train = getTrain('vapor');
    const b = trainBounds(train);
    const s = 104 / b.w;
    drawTrain(ctx, train, -((b.minX + b.maxX) / 2) * s, 26, s, {});
  }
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
