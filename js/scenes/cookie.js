// Cañón de galletas. El cañón del tren lleva una galleta gigante y a la derecha hay tres monstruitos
// con hambre. Se toca al que quiere esa galleta: el cañón apunta y dispara. Si acierta, se la come;
// si no, la escupe, dice cuál quiere él y se intenta otra vez. 8 galletas por misión.
// La lógica está en cookies.js y los dibujos en drawCookies.js.
import {
  makeRound, missionModes, questionOf, yumText, yuckText, ROUNDS, COOKIE_COINS, GOOD_ROUNDS,
} from '../cookies.js';
import { drawScenery, drawButton, hitButton, drawCoinCounter, drawHand, drawBalloon } from '../draw.js';
import { drawEgg } from '../drawExtras.js';
import { drawTrain } from '../drawTrain.js';
import {
  drawCookie, drawMonster, drawCannonCar, cannonMuzzle, CANNON, drawCookieBoard, BODIES,
} from '../drawCookies.js';
import { COLORS } from '../cookies.js';
import { createToot } from '../toot.js';
import { getTrain, trainBounds } from '../trains.js';
import { worldById } from '../worlds.js';
import { createRng } from '../rng.js';
import { createFx } from '../fx.js';
import { inkFill } from '../comic.js';
import { createPurse, currentLevel, saveMission } from '../mission.js';

const REST = -0.5; // hacia dónde apunta el cañón cuando espera
const FLY = 0.55;
const EGG_R = 34;

export function createCookie(game) {
  const { view } = game;
  const purse = createPurse(game);
  const speakBtn = { x: 0, y: 0, r: 40, color: '#29b6f6', icon: 'speaker', pressed: false };
  const toot = createToot(game);
  let t, pt, phase, rng, fx, uiFx, level, world, train, bb, ts;
  let groundY, carX, R, spots;
  let modes, round, cur, tries, idle, results, streakBad;
  let angle, aim, kick, shot, monsters, egg, eggFound, loadK, hint, asked, helped;

  function layout() {
    groundY = view.H - 118;
    const left = view.safe.left;
    const right = view.W - view.safe.right;
    speakBtn.x = left + 158;
    speakBtn.y = 56;
    // El tren asoma por la izquierda y empuja la vagoneta del cañón.
    ts = Math.min(0.46, (view.W * 0.27) / bb.w);
    carX = left + Math.max(200, view.W * 0.2);
    const x0 = carX + 260;
    const span = right - 20 - x0;
    R = Math.min(118, span / 3 / 2.45);
    spots = (n) => Array.from({ length: n }, (_, i) => x0 + (span * (i + 0.5)) / n);
    if (monsters) placeMonsters();
  }

  function placeMonsters() {
    const xs = spots(monsters.length);
    monsters.forEach((m, i) => {
      m.x = xs[i];
    });
  }

  // ---------- Rondas ----------
  function startRound() {
    const n = streakBad >= 2 || (cur === 0 && level.w === 0) ? 2 : 3;
    // Con cuatro seguidas a la primera, las opciones se parecen más.
    const sharp = results.length >= 4 && results.slice(-4).every(Boolean);
    round = makeRound(rng, modes[cur], { i: cur, w: level.w, n, prev: round, sharp });
    asked = 0;
    helped = false;
    // Todos con el mismo cuerpo cuando el color no cuenta, para que solo se mire lo importante.
    const same = BODIES[Math.floor(rng() * BODIES.length)];
    const looks = [0, 1, 2, 3, 4].sort(() => rng() - 0.5);
    const byColor = ['color', 'shapecolor', 'mix'].includes(round.mode) || (round.mode === 'pattern' && round.monsters.some((m) => m.color !== round.cookie.color));
    monsters = round.monsters.map((m, i) => ({
      m, x: 0, look: looks[i], body: byColor ? COLORS[m.color].hex : round.mode === 'count' ? COLORS[m.body].hex : same,
      mouth: 'open', mt: 0, off: false, away: 0, jumpT: 0, delay: i * 0.12,
    }));
    placeMonsters();
    phase = 'enter';
    pt = 0;
    tries = 0;
    idle = 0;
    hint = 0;
    loadK = 0;
    shot = null;
    game.sound('hop');
  }

  function ask() {
    phase = 'ask';
    pt = 0;
    idle = 0;
    game.speak(questionOf(round));
  }

  const muzzle = () => cannonMuzzle(carX, groundY, angle, kick);
  const mouthOf = (mo) => ({ x: mo.x, y: groundY - R * 0.78 });

  // Ángulo para que la galleta salga hacia la boca con un poco de arco.
  function aimAt(p) {
    const px = carX;
    const py = groundY + CANNON.pivotY;
    const d = p.x - px;
    return Math.atan2(p.y - py - Math.min(230, d * 0.42), d);
  }

  function shoot(mo) {
    phase = 'aim';
    pt = 0;
    idle = 0;
    hint = 0;
    aim = { mo, from: angle, to: aimAt(mouthOf(mo)) };
    game.sound('clac');
  }

  function fire() {
    const from = muzzle();
    shot = { mo: aim.mo, x: from.x, y: from.y, x0: from.x, y0: from.y, k: 0, rot: 0 };
    kick = 1;
    phase = 'fly';
    pt = 0;
    game.sound('boom');
    fx.burst(from.x, from.y, { count: 14, colors: ['#ffffff', '#eceff1', '#cfd8dc'], speed: 260, gravity: -40, life: 0.7, size: 30, shape: 'smoke' });
    fx.text(from.x, from.y - 90, '¡PUM!', { style: 'boom', size: 34, life: 0.7 });
  }

  function hit() {
    const mo = shot.mo;
    const p = mouthOf(mo);
    if (mo.m.right) {
      phase = 'eat';
      pt = 0;
      mo.mouth = 'chew';
      mo.mt = 0;
      shot = null;
      const first = tries === 0 && !helped;
      results.push(first);
      streakBad = first ? 0 : streakBad + 1;
      const c = first ? COOKIE_COINS.first : COOKIE_COINS.retry;
      purse.loose += c;
      game.sound('crunch');
      game.speak(yumText(round), { rate: 1.12 });
      const col = COLORS[round.cookie.color].hex;
      fx.burst(p.x, p.y, { count: 22, colors: ['#d9984a', col, '#a86a28'], speed: 360, gravity: 1000, life: 0.8, size: 13, up: 160 });
      uiFx.text(p.x, p.y - R * 2.1, '¡ÑAM!', { style: 'boom', size: 44, life: 1 });
    } else {
      phase = 'spit';
      pt = 0;
      tries += 1;
      mo.mouth = 'yuck';
      mo.mt = 0;
      game.sound('no');
      game.speak(yuckText(round, mo.m), { rate: 1.18 });
      uiFx.text(p.x, p.y - R * 2.1, '¡PUAJ!', { size: 38, color: '#6a1b9a', life: 1.1 });
      shot.back = { x0: p.x, y0: p.y };
    }
  }

  function afterEat() {
    cur += 1;
    if (cur >= ROUNDS) {
      finish();
      return;
    }
    startRound();
  }

  function finish() {
    phase = 'end';
    pt = 0;
    purse.loose += COOKIE_COINS.end;
    // Se guarda ya: si se sale durante la fiesta, no se pierde nada.
    purse.bank();
    saveMission(game, level, { good: results.filter(Boolean).length >= GOOD_ROUNDS, egg: eggFound });
    game.store.addStats({ cookies: ROUNDS, cookiesOk: results.filter(Boolean).length, eggs: eggFound ? 1 : 0, worlds: [level.world] });
    game.sound('fanfare');
    uiFx.confetti(view.W, 90);
    uiFx.text(view.W / 2, 190, '¡Lo has conseguido!', { style: 'boom', size: 50, life: 2.6 });
    game.speak('¡Qué ricas! ¡Ya no tenemos hambre!', { rate: 1.12 });
    monsters = [0, 1, 2].map((i) => ({ m: { shape: 'circulo' }, x: 0, look: i + 1, body: BODIES[i], mouth: 'open', mt: 0, off: false, away: 0, jumpT: i * 0.2, delay: 0, party: true }));
    placeMonsters();
  }

  // ---------- Huevo dorado ----------
  function eggPos() {
    const k = egg.t / egg.time;
    return { x: view.W + 90 - k * (view.W + 180 - view.safe.left - 260), y: 178 + Math.sin(egg.t * 1.6) * 26 };
  }

  function updateEgg(dt) {
    if (!egg && !eggFound && phase === 'ask' && (cur === 2 || cur === 5) && pt > 1.2 && !results.eggSeen?.includes(cur)) {
      egg = { t: 0, time: 11 };
      results.eggSeen = [...(results.eggSeen || []), cur];
      game.sound('balloon');
    }
    if (!egg) return;
    egg.t += dt;
    if (egg.t > egg.time) egg = null;
  }

  function catchEgg() {
    const p = eggPos();
    eggFound = true;
    egg = null;
    game.sound('yay');
    game.speak('¡Huevo dorado!');
    uiFx.burst(p.x, p.y, { count: 34, colors: ['#ffeb3b', '#ffffff', '#ff9800'], speed: 480, gravity: 300, life: 1.1, size: 22, shape: 'star' });
    uiFx.text(view.W / 2, 220, '¡HUEVO DORADO!', { style: 'boom', size: 48, life: 1.7 });
  }

  return {
    enter() {
      level = currentLevel(game, 'cookie');
      world = worldById(level.world);
      train = getTrain(game.store.state.selected);
      bb = trainBounds(train);
      game.music('mini', world.tune);
      rng = createRng(Date.now() >>> 0);
      fx = createFx();
      uiFx = createFx();
      t = 0;
      pt = 0;
      monsters = null;
      modes = missionModes(rng, level.w);
      round = null;
      cur = 0;
      results = [];
      streakBad = 0;
      purse.start();
      angle = REST;
      aim = null;
      kick = 0;
      egg = null;
      eggFound = false;
      layout();
      startRound();
    },
    resize: layout,
    exit() {
      purse.bank();
    },
    resumed() {
      if (phase === 'ask') ask(); // la voz se cortó al parar
    },
    debug: () => ({ train: { x: carX - 150 - (bb.w * ts) / 2, y: groundY - (bb.h * ts) / 2 }, phase, round, cur, tries, hint, monsters, results, coins: purse.total(), egg, eggFound, level: level.index, R }),
    update(dt) {
      toot.update(dt);
      t += dt;
      pt += dt;
      fx.update(dt);
      uiFx.update(dt);
      kick = Math.max(0, kick - dt * 3);
      loadK = Math.min(1, loadK + dt * 2.5);
      hint = Math.max(0, hint - dt);
      for (const mo of monsters) {
        mo.mt += dt;
        if (mo.jumpT > 0 || mo.party) mo.jumpT += dt;
        if (mo.leave) mo.away = Math.min(1, mo.away + dt * 1.8);
      }
      updateEgg(dt);
      if (phase === 'enter') {
        if (pt > 0.75) ask();
      } else if (phase === 'ask') {
        angle += (REST + Math.sin(t * 1.4) * 0.05 - angle) * Math.min(1, dt * 6);
        idle += dt;
        if (idle > 8) {
          // Sin tocar un rato: primero solo se repite la pregunta (puede estar pensando); más
          // tarde, una mano enseña cuál es, y entonces ya no cuenta como acierto a la primera.
          idle = 0;
          asked += 1;
          if (asked >= (round.mode === 'count' ? 3 : 2)) {
            hint = 4;
            helped = true;
          }
          game.speak(questionOf(round));
        }
      } else if (phase === 'aim') {
        const k = Math.min(1, pt / 0.16);
        angle = aim.from + (aim.to - aim.from) * k;
        if (k >= 1) fire();
      } else if (phase === 'fly') {
        shot.k = Math.min(1, shot.k + dt / FLY);
        const p = mouthOf(shot.mo);
        const e = shot.k;
        shot.x = shot.x0 + (p.x - shot.x0) * e;
        shot.y = shot.y0 + (p.y - shot.y0) * e - Math.sin(e * Math.PI) * 120;
        shot.rot += dt * 9;
        if (e >= 1) hit();
      } else if (phase === 'spit') {
        // La galleta sale rebotando y vuelve al cañón.
        const e = Math.min(1, Math.max(0, (pt - 0.45) / 0.75));
        const m = cannonMuzzle(carX, groundY, REST);
        shot.x = shot.back.x0 + (m.x - shot.back.x0) * e;
        shot.y = shot.back.y0 + (m.y - shot.back.y0) * e - Math.abs(Math.sin(e * Math.PI * 1.5)) * 150;
        shot.rot -= dt * 8;
        angle += (REST - angle) * Math.min(1, dt * 5);
        if (pt > 2.1) {
          const mo = shot.mo;
          mo.mouth = 'shut';
          mo.off = true;
          shot = null;
          phase = 'ask';
          pt = 0;
          idle = 3;
          if (tries >= 2) hint = 6;
          game.sound('pop');
          game.speak(questionOf(round), { queue: true });
        }
      } else if (phase === 'eat') {
        const mo = monsters.find((o) => o.m.right);
        angle += (REST - angle) * Math.min(1, dt * 5);
        if (pt > 1.15 && mo.mouth === 'chew') {
          mo.mouth = 'shut';
          mo.jumpT = 0.001;
          const p = mouthOf(mo);
          game.sound('yay');
          uiFx.text(p.x + 30, p.y - R * 2, '¡BURP!', { size: 34, color: '#2e7d32', life: 0.9 });
          fx.burst(p.x, p.y, { count: 26, colors: ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa'], speed: 420, gravity: 700, life: 1.1, size: 13, shape: 'rect', up: 260 });
        }
        if (pt > 2) for (const o of monsters) o.leave = true;
        if (pt > 2.55) afterEat();
      } else if (phase === 'end') {
        if (pt > 3.6) {
          phase = 'done';
          game.go('reward', { earned: purse.bank() });
        }
      }
    },
    draw(ctx) {
      drawScenery(ctx, view.W, view.H, groundY, level.index * 300, world, t);
      // El tren del niño, detrás de la vagoneta.
      const custom = game.store.state.custom[train.id];
      const bump = kick * 14;
      drawTrain(ctx, train, carX - 150 - bb.maxX * ts - bump, groundY, ts, { wheelRot: -bump / 20, bounce: Math.abs(Math.sin(t * 3)) * 2 + toot.hop(), custom, hat: game.store.state.hat });
      drawCannonCar(ctx, carX - bump, groundY, angle, kick, train.colors.main, -bump / 20);

      // La galleta, asomando por la boca del cañón.
      const cr = Math.min(74, R * 0.72);
      if (phase === 'enter' || phase === 'ask' || phase === 'aim') {
        const m = muzzle();
        const k = 1 - (1 - loadK) ** 3;
        const wob = phase === 'ask' ? 1 + Math.sin(t * 5) * 0.03 : 1;
        drawCookie(ctx, m.x - bump, m.y - (1 - k) * 260, cr, round.cookie, { rot: Math.sin(t * 2) * 0.06, k: wob, hidden: round.mode === 'pattern' || round.mode === 'mix' });
      }

      for (const mo of monsters) {
        const inK = phase === 'enter' ? Math.min(1, Math.max(0, (pt - mo.delay) / 0.45)) : 1;
        const away = mo.away;
        const x = mo.x + (1 - inK) * 420 + away * 700;
        const hop = Math.abs(Math.sin((inK < 1 ? inK : away) * Math.PI * 3)) * 46 * (inK < 1 || away > 0 ? 1 : 0);
        const jump = mo.jumpT > 0 ? Math.abs(Math.sin(mo.jumpT * 6)) * R * 0.45 : 0;
        const beg = hint > 0 && mo.m.right ? Math.abs(Math.sin(t * 7)) * R * 0.22 : 0;
        ctx.save();
        if (mo.off) ctx.globalAlpha *= 0.62;
        drawMonster(ctx, x, groundY + 6, R, mo.m, {
          look: mo.look, body: mo.body, mouth: mo.mouth, t: t + mo.look, jump: hop + jump + beg, squash: mo.mouth === 'chew' ? Math.sin(mo.mt * 18) * 0.5 : 0,
          eye: shot ? { x: shot.x, y: shot.y } : phase === 'ask' ? muzzle() : null, glow: hint > 0 && mo.m.right ? 0.6 + Math.sin(t * 8) * 0.4 : 0,
        });
        ctx.restore();
      }
      if (shot) drawCookie(ctx, shot.x, shot.y, cr, round.cookie, { rot: shot.rot, k: 1 });

      fx.draw(ctx);
      if (egg) {
        const p = eggPos();
        drawBalloon(ctx, p.x, p.y - 96, 40, '#ec407a', t);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 48);
        ctx.lineTo(p.x, p.y - EGG_R);
        ctx.stroke();
        drawEgg(ctx, p.x, p.y, EGG_R, t);
      }
      // Mano que señala al bueno.
      if (hint > 0 && phase === 'ask') {
        const mo = monsters.find((o) => o.m.right);
        drawHand(ctx, mo.x + 14, groundY - R * 0.5 + Math.abs(Math.sin(t * 4)) * 16, 1.05);
      }

      // Arriba: panel del reto (series y mezclas) y las 8 galletas de la misión.
      const showBoard = (round.mode === 'mix' || round.mode === 'pattern') && phase !== 'end' && phase !== 'done';
      const cx = view.W / 2 + 20;
      const n = ROUNDS;
      const step = Math.min(56, (view.W * 0.42) / n);
      for (let i = 0; i < n; i++) {
        const px = cx + (i - (n - 1) / 2) * step;
        if (i < results.length) drawCookie(ctx, px, 44, 23, { color: results[i] ? 'amarillo' : 'azul', shape: results[i] ? 'estrella' : 'circulo' });
        else {
          ctx.beginPath();
          ctx.arc(px, 44, i === cur ? 18 + Math.sin(t * 5) * 2 : 14, 0, Math.PI * 2);
          inkFill(ctx, i === cur ? '#ffffff' : 'rgba(255, 255, 255, 0.55)', 2);
        }
      }
      if (showBoard) drawCookieBoard(ctx, round, cx, 84, t, Math.min(760, view.W - view.safe.left - view.safe.right - 60));
      drawButton(ctx, speakBtn, t);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins + purse.loose);
      if (eggFound) drawEgg(ctx, view.W - view.safe.right - 60, 136, 22, t);
      uiFx.draw(ctx);
    },
    down(p) {
      if (hitButton(speakBtn, p)) {
        speakBtn.pressed = true;
        game.sound('click');
        if (phase === 'ask') {
          idle = 0;
          game.speak(questionOf(round));
        }
        return;
      }
      if (egg) {
        const e = eggPos();
        if (Math.hypot(p.x - e.x, p.y - (e.y - 40)) < 100) {
          catchEgg();
          return;
        }
      }
      const x1 = carX - 150;
      if (toot.hit(p, x1 - bb.w * ts, groundY - bb.h * ts, x1, groundY)) return;
      if (phase !== 'ask') return;
      let best = null;
      let bestD = Infinity;
      for (const mo of monsters) {
        const d = Math.abs(p.x - mo.x);
        if (p.y > groundY - R * 3 && d < R * 1.5 && d < bestD) {
          best = mo;
          bestD = d;
        }
      }
      if (!best) return;
      if (best.off) {
        game.sound('bonk');
        return;
      }
      shoot(best);
    },
    up() {
      speakBtn.pressed = false;
    },
    key(code, isDown) {
      if (!isDown) return;
      const m = /^Digit([1-3])$/.exec(code);
      if (m && phase === 'ask' && monsters[Number(m[1]) - 1] && !monsters[Number(m[1]) - 1].off) shoot(monsters[Number(m[1]) - 1]);
    },
  };
}
