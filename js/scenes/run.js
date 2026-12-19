// Fase B: el tren recorre la vía. Avanzar (mantener pulsado) y Saltar (tocar).
import { RUN, SIZES, DIRT } from '../config.js';
import { getTrain, trainBounds } from '../trains.js';
import { generateTrack } from '../track.js';
import { addSpots } from '../dirt.js';
import { createRng } from '../rng.js';
import {
  drawScenery, drawButton, hitButton, drawCoin, drawCoinCounter, coinCounterTarget,
  drawStation, drawBox, drawRock, drawRamp, drawMud, drawProgress, BOX_COLORS,
} from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';

export function createRun(game) {
  const { view } = game;
  const goBtn = { x: 0, y: 0, r: 100, color: '#43a047', icon: 'right', pressed: false };
  const jumpBtn = { x: 0, y: 0, r: 100, color: '#fb8c00', icon: 'up', pressed: false };
  const goIds = new Set();
  const jumpIds = new Set();
  let keyGo = false;

  let train, bb, s, th, wheelR, track, items, rng, fx, uiFx;
  let x, speed, alt, vy, airborne, onRamp, stun, wheelRot;
  let coins, spots, camY, shake, arrived, arriveT, t, flying;

  const groundY = () => view.H - 120;
  const trainScreenX = () => view.safe.left + view.W * 0.26;
  const counterX = () => view.W - view.safe.right - 30;

  function layout() {
    const y = view.H - view.safe.bottom - 110;
    goBtn.x = view.safe.left + 130;
    goBtn.y = y;
    jumpBtn.x = view.W - view.safe.right - 130;
    jumpBtn.y = y;
  }

  function addDirt(n) {
    spots = addSpots(spots, n, rng, train);
  }

  // Moneda que vuela desde el mundo hasta el contador (en coordenadas de pantalla).
  function flyCoin(wx, walt, delay = 0, sound = false) {
    flying.push({ x: wx - (x - trainScreenX()), y: groundY() + camY - walt, t: -delay, sound, arrived: false });
  }

  // Altura del suelo bajo el centro del tren: rampas y rocas ya superadas.
  function groundAt(cx) {
    for (const it of items) {
      if (it.kind === 'ramp' && cx >= it.x && cx <= it.x + SIZES.ramp.w) {
        return { h: (SIZES.ramp.h * (cx - it.x)) / SIZES.ramp.w, ramp: true };
      }
      if (it.kind === 'rock' && it.passing && !it.broken) {
        const x0 = it.x - 30;
        const w = SIZES.rock.w + 60;
        if (cx >= x0 && cx <= x0 + w) return { h: SIZES.rock.h * Math.sin(((cx - x0) / w) * Math.PI), ramp: false };
      }
    }
    return { h: 0, ramp: false };
  }

  function doJump() {
    if (airborne || stun > 0 || arrived) return;
    airborne = true;
    onRamp = false;
    vy = RUN.jumpVel;
    game.sound('jump');
  }

  function breakBox(it) {
    const size = SIZES.boxes[it.variant];
    it.done = true;
    it.broken = true;
    fx.burst(it.x + size.w / 2, -size.h / 2, {
      count: 16, colors: BOX_COLORS[it.variant], speed: 480, gravity: 1400, life: 1.1, size: 22, shape: 'rect', up: 320, dx: 220,
    });
    for (let i = 0; i < it.coins; i++) {
      coins += 1;
      flyCoin(it.x + size.w / 2, size.h * 0.6, i * 0.12, true);
    }
    game.sound('crash');
    shake = 0.25;
    addDirt(DIRT.perCrash);
  }

  function hitRock(it, front) {
    it.hits += 1;
    addDirt(DIRT.perCrash);
    shake = 0.3;
    if (it.hits >= RUN.rockHitsToBreak) {
      it.broken = true;
      it.done = true;
      fx.burst(it.x + SIZES.rock.w / 2, -SIZES.rock.h / 2, {
        count: 18, colors: ['#90a4ae', '#607d8b', '#cfd8dc'], speed: 500, gravity: 1400, life: 1.1, size: 24, shape: 'rect', up: 300, dx: 200,
      });
      game.sound('crash');
      return;
    }
    x -= front - it.x + 4; // sacar el morro de la roca
    speed = RUN.bounceSpeed;
    stun = RUN.stunTime;
    fx.burst(it.x, -(alt + th * 0.7), { count: 8, colors: ['#ffeb3b', '#ffffff'], speed: 220, gravity: 200, life: 0.9, size: 26, shape: 'star' });
    game.sound('bonk');
  }

  function splashMud(it) {
    it.done = true;
    fx.burst(x, -10, { count: 22, colors: ['#6d4c41', '#8d6e63', '#4e342e'], speed: 380, gravity: 1500, life: 0.9, size: 16, up: 380 });
    game.sound('splash');
    addDirt(DIRT.perMud);
  }

  function collide() {
    const front = x + bb.maxX * s;
    const back = x + bb.minX * s;
    const cl = x + bb.minX * s * 0.85;
    const cr = x + bb.maxX * s * 0.85;
    const r = SIZES.coinR;
    for (const it of items) {
      if (it.done) continue;
      if (it.x > front + 300) break;
      if (it.kind === 'coin') {
        if (it.x + r > cl && it.x - r < cr && it.alt + r > alt && it.alt - r < alt + th) {
          it.done = true;
          coins += 1;
          game.sound('coin');
          flyCoin(it.x, it.alt);
        }
      } else if (it.kind === 'box') {
        const size = SIZES.boxes[it.variant];
        if (front >= it.x && back <= it.x + size.w && alt < size.h) breakBox(it);
        else if (back > it.x + size.w) it.done = true;
      } else if (it.kind === 'rock') {
        if (!it.passing && front >= it.x && front <= it.x + 40) {
          if (alt < 40) hitRock(it, front);
          else it.passing = true;
        }
        if (back > it.x + SIZES.rock.w + 40) it.done = true;
      } else if (it.kind === 'mud') {
        if (x >= it.x && x <= it.x + SIZES.mud.w && alt < 5) splashMud(it);
        else if (back > it.x + SIZES.mud.w) it.done = true;
      }
    }
  }

  function updatePhysics(dt) {
    const holding = goIds.size > 0 || keyGo;
    if (arrived) {
      const remaining = track.length + 200 - x;
      speed = Math.max(0, Math.min(RUN.maxSpeed, remaining * 2));
    } else if (stun > 0) {
      stun -= dt;
      speed += (0 - speed) * Math.min(1, dt * 5);
    } else if (holding) {
      speed = Math.min(RUN.maxSpeed, speed + RUN.accel * dt);
    } else {
      speed = Math.max(0, speed - RUN.decel * dt);
    }
    x = Math.max(0, x + speed * dt);
    wheelRot += (speed * dt) / (wheelR * s);

    if (airborne) {
      vy -= RUN.gravity * dt;
      alt += vy * dt;
      const g = groundAt(x);
      if (vy <= 0 && alt <= g.h) {
        alt = g.h;
        vy = 0;
        airborne = false;
        onRamp = g.ramp;
      }
    } else {
      const g = groundAt(x);
      if (onRamp && !g.ramp && speed > 60) {
        airborne = true;
        vy = RUN.rampVel * Math.max(0.6, speed / RUN.maxSpeed);
        game.sound('jump');
      } else if (alt > g.h + 4) {
        airborne = true;
        vy = 0;
      } else {
        alt = g.h;
      }
      onRamp = g.ramp && !airborne;
    }
  }

  return {
    enter({ trainId, coins: startCoins = 0 } = {}) {
      train = getTrain(trainId);
      bb = trainBounds(train);
      s = RUN.scale;
      th = bb.h * s;
      wheelR = train.pieces.find((p) => p.type === 'wheel').w / 2;
      rng = createRng(Date.now() >>> 0);
      track = generateTrack(rng);
      items = track.items.map((it) => ({ ...it, done: false, broken: false, passing: false, hits: 0 }));
      x = 0;
      speed = 0;
      alt = 0;
      vy = 0;
      airborne = false;
      onRamp = false;
      stun = 0;
      wheelRot = 0;
      coins = startCoins;
      spots = [];
      camY = 0;
      shake = 0;
      arrived = false;
      arriveT = 0;
      t = 0;
      flying = [];
      fx = createFx();
      uiFx = createFx();
      goIds.clear();
      jumpIds.clear();
      keyGo = false;
      layout();
    },
    exit() {
      goIds.clear();
      jumpIds.clear();
      keyGo = false;
    },
    resize: layout,
    update(dt) {
      t += dt;
      fx.update(dt);
      uiFx.update(dt);
      shake = Math.max(0, shake - dt);
      updatePhysics(dt);
      if (!arrived) collide();
      if (!arrived && x >= track.length) arrived = true;
      if (arrived && arriveT === 0 && track.length + 200 - x < 4) {
        arriveT = 0.001;
        addDirt(DIRT.base);
        game.sound('fanfare');
        uiFx.confetti(view.W, 90);
      }
      if (arriveT > 0) {
        arriveT += dt;
        if (arriveT > 2.3) {
          game.go('wash', { trainId: train.id, coins, spots });
          return;
        }
      }
      for (const f of flying) {
        f.t += dt;
        if (f.t >= 0.6) {
          f.arrived = true;
          if (f.sound) game.sound('coin');
        }
      }
      flying = flying.filter((f) => !f.arrived);
      // La cámara baja si el tren salta tan alto que se saldría por arriba.
      const topY = groundY() - alt - th;
      const want = Math.max(0, 110 - topY);
      camY += (want - camY) * Math.min(1, dt * 6);
    },
    draw(ctx) {
      const sx = shake > 0 ? (Math.random() - 0.5) * 24 * shake : 0;
      const sy = shake > 0 ? (Math.random() - 0.5) * 24 * shake : 0;
      const camX = x - trainScreenX();
      const base = groundY() + camY;

      ctx.save();
      ctx.translate(sx, sy);
      drawScenery(ctx, view.W, view.H, base, camX);
      drawStation(ctx, track.length + 200 - camX, base, t);
      for (const it of items) {
        const ix = it.x - camX;
        if (ix < -400 || ix > view.W + 200) continue;
        if (it.kind === 'coin') {
          if (!it.done) drawCoin(ctx, ix, base - it.alt, SIZES.coinR, t * 4 + it.x);
        } else if (it.kind === 'box') {
          if (!it.broken) drawBox(ctx, ix, base, it.variant, SIZES.boxes[it.variant]);
        } else if (it.kind === 'rock') {
          if (!it.broken) drawRock(ctx, ix, base, SIZES.rock.w, SIZES.rock.h);
        } else if (it.kind === 'ramp') {
          drawRamp(ctx, ix, base, SIZES.ramp.w, SIZES.ramp.h);
        } else if (it.kind === 'mud') {
          drawMud(ctx, ix, base, SIZES.mud.w);
        }
      }
      const bounce = !airborne && speed > 20 ? Math.abs(Math.sin(t * 14)) * 4 : 0;
      drawTrain(ctx, train, trainScreenX(), base - alt, s, { wheelRot, bounce, spots });
      fx.draw(ctx, -camX, base);
      ctx.restore();

      // Interfaz
      const total = game.store.state.coins + coins;
      const target = coinCounterTarget(counterX(), 24, total);
      for (const f of flying) {
        if (f.t < 0) continue;
        const k = Math.min(1, f.t / 0.6);
        const e = k * k;
        const fxp = f.x + (target.x - f.x) * e;
        const fyp = f.y + (target.y - f.y) * e - Math.sin(k * Math.PI) * 80;
        drawCoin(ctx, fxp, fyp, 22, t * 8);
      }
      drawProgress(ctx, view.W / 2, 50, view.W * 0.36, Math.min(1, x / track.length), train.colors.main);
      drawCoinCounter(ctx, counterX(), 24, total);
      if (!arrived) {
        goBtn.pressed = goIds.size > 0 || keyGo;
        jumpBtn.pressed = jumpIds.size > 0;
        drawButton(ctx, goBtn, t);
        drawButton(ctx, jumpBtn, t);
      }
      uiFx.draw(ctx);
    },
    down(p) {
      if (hitButton(goBtn, p)) {
        goIds.add(p.id);
      } else if (hitButton(jumpBtn, p)) {
        jumpIds.add(p.id);
        doJump();
      }
    },
    up(p) {
      goIds.delete(p.id);
      jumpIds.delete(p.id);
    },
    key(code, isDown) {
      if (code === 'ArrowRight' || code === 'KeyD') keyGo = isDown;
      if (isDown && (code === 'Space' || code === 'ArrowUp' || code === 'KeyW')) doJump();
    },
  };
}
