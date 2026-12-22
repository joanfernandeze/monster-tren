// Minijuego: la gasolinera. Se arrastra una manguera (cada una de un color) hasta el depósito del
// tren y se mantiene pulsado el botón rojo para llenarlo. Al llenarse, el tren eructa humo del
// color elegido. No hay prisa ni fallos.
import { createPurse } from '../mission.js';
import { MINI } from '../config.js';
import { getTrain, trainBounds } from '../trains.js';
import {
  drawSky, drawButton, hitButton, drawCoinCounter, fillRoundRect, roundRectPath, circle, drawHand,
} from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';
import { INK, inked, inkFill, fillDots } from '../comic.js';

const FUELS = ['#ec407a', '#29b6f6', '#66bb6a'];

export function createFuel(game) {
  const { view } = game;
  const purse = createPurse(game);
  const pumpBtn = { x: 0, y: 0, r: 64, color: '#e53935', icon: 'drop', pressed: false };
  const holdIds = new Set();
  let train, bb, scale, origin, fx, t;
  let nozzles, held, attached, level, state, stateT, idle, rings, glugT, chosen;

  const groundY = () => view.H - 140;
  const pumpX = () => view.W - view.safe.right - 190;
  const pumpTop = () => groundY() - 380;

  // Tapón del depósito: arriba del cuerpo del tren.
  function cap() {
    const body = train.pieces.find((p) => p.type === 'body');
    return { x: origin.x + (body.x - body.w * 0.2) * scale, y: origin.y + (body.y - body.h / 2 + 16) * scale };
  }

  // Punto de donde sale el humo al eructar: lo más alto del tren por delante.
  function topOfTrain() {
    const acc = train.pieces.find((p) => p.type === 'accessory') || train.pieces.find((p) => p.type === 'cabin');
    return { x: origin.x + acc.x * scale, y: origin.y + (acc.y - acc.h / 2) * scale };
  }

  function layout() {
    const left = view.safe.left + 30;
    const right = pumpX() - 250;
    scale = Math.min((right - left) / bb.w, (groundY() - 200) / bb.h, 0.9);
    origin = { x: (left + right) / 2 - ((bb.minX + bb.maxX) / 2) * scale, y: groundY() };
    pumpBtn.x = pumpX();
    pumpBtn.y = groundY() - 110;
    nozzles.forEach((nz, i) => {
      // (x, y) de una manguera es la punta del caño; el mango queda a la derecha, en su gancho.
      nz.homeX = pumpX() - 187;
      nz.homeY = pumpTop() + 120 + i * 95;
      nz.baseX = pumpX() - 92;
      nz.baseY = groundY() - 30 - i * 14;
      if (nz !== held && nz !== attached) {
        nz.x = nz.homeX;
        nz.y = nz.homeY;
      }
    });
    if (attached) {
      const c = cap();
      attached.x = c.x;
      attached.y = c.y;
    }
  }

  function finish() {
    state = 'done';
    stateT = 0;
    game.sound('fanfare');
    fx.confetti(view.W, 80);
  }

  function drawStation(ctx) {
    drawSky(ctx, view.W, view.H);
    const g = groundY();
    // Tejado de la gasolinera y columnas.
    const roofL = view.W * 0.5;
    for (const cx of [roofL + 20, view.W - view.safe.right - 46]) {
      ctx.beginPath();
      ctx.rect(cx, 90, 26, g - 90);
      inkFill(ctx, '#eceff1', 2.5);
    }
    roundRectPath(ctx, roofL, 40, view.W - roofL + 20, 70, 16);
    inkFill(ctx, '#e53935', 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(roofL, 92, view.W - roofL, 10);
    // Suelo.
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(0, g, view.W, view.H - g);
    fillDots(ctx, 0, g + 16, view.W, view.H - g, 'rgba(0, 0, 0, 0.12)', 12, 0.45);
    ctx.fillStyle = '#fdd835';
    for (let x = 20; x < view.W; x += 120) ctx.fillRect(x, g + 60, 60, 10);
    ctx.fillStyle = '#78909c';
    ctx.fillRect(0, g, view.W, 10);
    ctx.fillStyle = INK;
    ctx.fillRect(0, g - 3, view.W, 4);
  }

  function hosePoints(nz) {
    const mx = (nz.baseX + nz.x) / 2;
    const my = Math.max(nz.baseY, nz.y) + 110;
    return [nz.baseX, nz.baseY, mx, my, nz.x + 86, nz.y - 30];
  }

  function drawHose(ctx, nz) {
    const [x0, y0, cx, cy, x1, y1] = hosePoints(nz);
    ctx.strokeStyle = '#263238';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx, cy, x1, y1);
    ctx.stroke();
    if (nz === attached && holdIds.size > 0 && state === 'fill') {
      // Burbujas de gasolina corriendo por la manguera.
      for (let i = 0; i < 6; i++) {
        const k = (t * 1.6 + i / 6) % 1;
        const px = (1 - k) ** 2 * x0 + 2 * (1 - k) * k * cx + k * k * x1;
        const py = (1 - k) ** 2 * y0 + 2 * (1 - k) * k * cy + k * k * y1;
        circle(ctx, px, py, 6, nz.color);
      }
    }
  }

  function drawNozzle(ctx, nz) {
    ctx.save();
    ctx.translate(nz.x, nz.y);
    // Pistola: caño gris desde la punta hacia arriba a la derecha, y el mango del color de la gasolina.
    ctx.fillStyle = '#b0bec5';
    ctx.save();
    ctx.rotate(-0.6);
    ctx.fillRect(-2, -7, 54, 14);
    ctx.restore();
    fillRoundRect(ctx, 34, -48, 56, 34, 12, nz.color);
    fillRoundRect(ctx, 54, -20, 22, 30, 8, nz.color);
    circle(ctx, 76, -31, 6, 'rgba(255, 255, 255, 0.5)');
    ctx.restore();
  }

  function drawPump(ctx) {
    const px = pumpX();
    const top = pumpTop();
    const g = groundY();
    fillRoundRect(ctx, px - 95, top, 190, g - top, 26, '#fafafa');
    fillRoundRect(ctx, px - 95, top, 190, 60, 26, '#e53935');
    ctx.fillStyle = '#e53935';
    ctx.fillRect(px - 95, top + 34, 190, 26);
    // Columna de cristal donde se ve subir la gasolina.
    const gx = px - 34;
    const gy = top + 84;
    const gh = 140;
    fillRoundRect(ctx, gx, gy, 68, gh, 16, '#cfd8dc');
    if (level > 0) {
      const color = chosen || FUELS[0];
      ctx.save();
      roundRectPath(ctx, gx, gy, 68, gh, 16);
      ctx.clip();
      ctx.fillStyle = color;
      ctx.fillRect(gx, gy + gh * (1 - level), 68, gh * level);
      for (let i = 0; i < 4; i++) {
        const by = gy + gh - ((t * 50 + i * 37) % (gh * level + 1));
        circle(ctx, gx + 16 + i * 12, by, 4, 'rgba(255, 255, 255, 0.6)');
      }
      ctx.restore();
    }
    ctx.strokeStyle = '#90a4ae';
    ctx.lineWidth = 5;
    roundRectPath(ctx, gx, gy, 68, gh, 16);
    ctx.stroke();
    // Ganchos de las mangueras.
    for (const nz of nozzles) fillRoundRect(ctx, px - 104, nz.homeY - 37, 26, 12, 5, '#78909c');
  }

  function drawRings(ctx) {
    for (const r of rings) {
      if (r.t < 0) continue;
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - r.t / r.life);
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.6, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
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
      nozzles = FUELS.map((color) => ({ color, x: 0, y: 0, homeX: 0, homeY: 0, baseX: 0, baseY: 0, back: 0 }));
      held = null;
      attached = null;
      level = 0;
      state = 'choose'; // choose (coger una manguera) → fill (mantener el botón) → burp → done
      stateT = 0;
      idle = 0;
      rings = [];
      glugT = 0;
      chosen = null;
      holdIds.clear();
      layout();
    },
    exit() {
      purse.bank();
      holdIds.clear();
      held = null;
    },
    resize: layout,
    debug: () => ({ state, idle, level, nozzles, cap: cap(), pumpBtn, attached, coins: purse.total() }),
    update(dt) {
      t += dt;
      stateT += dt;
      fx.update(dt);
      idle += dt;
      for (const r of rings) {
        r.t += dt;
        if (r.t < 0) continue; // aún no ha salido
        r.r += dt * 60;
        r.y -= dt * 150;
        r.x -= dt * 40;
      }
      rings = rings.filter((r) => r.t < r.life);
      // Las mangueras que se sueltan lejos vuelven a su gancho.
      for (const nz of nozzles) {
        if (nz === held || nz === attached) continue;
        nz.x += (nz.homeX - nz.x) * Math.min(1, dt * 8);
        nz.y += (nz.homeY - nz.y) * Math.min(1, dt * 8);
      }
      if (state === 'fill' && holdIds.size > 0) {
        idle = 0;
        level = Math.min(1, level + dt / MINI.fuelTime);
        glugT -= dt;
        if (glugT <= 0) {
          game.sound('glug');
          glugT = 0.35;
          const c = cap();
          fx.burst(c.x, c.y, { count: 2, colors: [attached.color, '#ffffff'], speed: 120, gravity: 200, life: 0.6, size: 12 });
        }
        if (level >= 1) {
          state = 'burp';
          stateT = 0;
        }
      } else if (state === 'burp') {
        if (stateT > 0.5 && !rings.length && stateT < 0.7) {
          // ¡BUUURP! Anillos de humo del color de la gasolina.
          const top = topOfTrain();
          game.sound('burp');
          fx.text(top.x + 230, top.y - 40, '¡BUUURP!', { style: 'boom', size: 50 });
          for (let i = 0; i < 4; i++) rings.push({ x: top.x - i * 10, y: top.y - 10, r: 22, t: -i * 0.22, life: 1.6, color: chosen });
        }
        if (stateT > 1.2 && attached) {
          attached = null; // la manguera vuelve sola a su gancho
          purse.loose += MINI.fuelCoins;
          purse.bank();
          game.horn();
          fx.text(view.W / 2, 160, `+${MINI.fuelCoins}`, { color: '#f9a825', size: 56 });
        }
        if (stateT > 1.8) finish();
      } else if (state === 'done' && stateT > 2.2) {
        game.go('chest', { trainId: train.id, earned: purse.bank() });
      }
    },
    draw(ctx) {
      drawStation(ctx);
      inked(ctx, pumpX() - 108, pumpTop() - 4, pumpX() + 99, groundY() + 4, (c) => drawPump(c), { w: 5 });
      const wob = state === 'fill' && holdIds.size > 0 ? Math.abs(Math.sin(t * 18)) * 5 : 0;
      const happy = state === 'burp' || state === 'done' ? Math.abs(Math.sin(t * 9)) * 10 : 0;
      drawTrain(ctx, train, origin.x, origin.y, scale, { bounce: wob + happy, custom: game.store.state.custom[train.id], hat: game.store.state.hat });
      // Tapón: brilla mientras espera la manguera.
      const c = cap();
      if (!attached && state === 'choose') circle(ctx, c.x, c.y, 26 + Math.sin(t * 6) * 5, 'rgba(255, 235, 59, 0.55)');
      circle(ctx, c.x, c.y, 16, '#ffd600');
      circle(ctx, c.x, c.y, 9, '#546e7a');
      for (const nz of nozzles) drawHose(ctx, nz);
      for (const nz of nozzles) if (nz !== held) drawNozzle(ctx, nz);
      if (held) drawNozzle(ctx, held);
      drawRings(ctx);
      if (state === 'fill') {
        pumpBtn.pressed = holdIds.size > 0;
        pumpBtn.pulse = holdIds.size === 0;
      } else {
        pumpBtn.pressed = false;
        pumpBtn.pulse = false;
      }
      drawButton(ctx, pumpBtn, t);
      fx.draw(ctx);
      // Pistas: arrastrar una manguera al tapón; luego mantener el botón.
      if (idle > MINI.hint && !held) {
        if (state === 'choose') {
          const nz = nozzles[1];
          const k = ((idle - MINI.hint) % 2) / 1.5;
          const e = Math.min(1, k);
          const hx = nz.homeX + 60;
          const hy = nz.homeY - 30;
          drawHand(ctx, hx + (c.x + 60 - hx) * e, hy + (c.y - 30 - hy) * e - Math.sin(e * Math.PI) * 80, 1.1);
        } else if (state === 'fill') {
          drawHand(ctx, pumpBtn.x + 10, pumpBtn.y + 20 + Math.abs(Math.sin(t * 4)) * 14, 1.1);
        }
      }
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins + purse.loose);
    },
    down(p) {
      idle = 0;
      if (state === 'fill' && hitButton(pumpBtn, p)) {
        holdIds.add(p.id);
        return;
      }
      if (state === 'choose' && !held && hitButton(pumpBtn, p)) {
        // Sin manguera no sale nada: la mano enseña enseguida qué va antes.
        game.sound('bonk');
        idle = MINI.hint;
        return;
      }
      if (state !== 'choose' || held) return;
      const nz = nozzles.find((n) => Math.hypot(p.x - (n.x + 60), p.y - (n.y - 30)) < 70);
      if (nz) {
        held = nz;
        held.pid = p.id;
        game.sound('pop');
      }
    },
    move(p) {
      if (held && held.pid === p.id) {
        held.x = p.x - 60;
        held.y = p.y + 30;
      }
    },
    up(p) {
      holdIds.delete(p.id);
      if (!held || held.pid !== p.id) return;
      const c = cap();
      if (Math.hypot(held.x - c.x, held.y - c.y) < 110) {
        // ¡Clac! Enchufada al depósito.
        attached = held;
        chosen = held.color;
        attached.x = c.x;
        attached.y = c.y;
        state = 'fill';
        stateT = 0;
        idle = 0;
        game.sound('clac');
      } else {
        game.sound('boing');
      }
      held = null;
    },
  };
}
