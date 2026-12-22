// Tren de los Números: el viaje. El tren del niño va por la vía y se encuentra 8 huecos; en cada
// uno se hace una pregunta (en voz alta y con dibujos) y flotan 3 piedras con números. La buena
// se convierte en puente; con una falsa, el tren se cae al hueco (12 finales distintos), lo
// rescatan y se vuelve a preguntar con ayuda (contando juntos). Lógica en counting.js.
import {
  makeQuestion, questionText, helpCount, tripEndings, ENDINGS, GAPS_PER_TRIP, COUNT_COINS, isLearned, MAX_NUM, findDots,
} from '../counting.js';
import { drawScenery, drawCoinCounter, drawStation, drawBalloon, circle } from '../draw.js';
import { drawEgg } from '../drawExtras.js';
import { PRAISE, numberPhrases as P } from '../phrases.js';
import { currentLevel, saveMission } from '../mission.js';
import { drawTrain } from '../drawTrain.js';
import { inkFill } from '../comic.js';
import { caption } from '../ui.js';
import { getTrain, trainBounds } from '../trains.js';
import { WORLDS, worldById } from '../worlds.js';
import { createRng } from '../rng.js';
import { addSpots } from '../dirt.js';
import { createFx } from '../fx.js';
import { createToot } from '../toot.js';
import {
  drawPit, drawPitFront, drawPlank, drawBridge, drawHeli, drawBalloonBunch, drawBoard, drawNumStone, boardSize, boardScale, PIT_SURFACE,
} from '../drawNumbers.js';

const SPEED = 380;
const GAP_W = 470;
const FIRST_GAP = 1500;
const GAP_EVERY = 1400;
const STONE_R = 64;
const STONE_DX = 160;
const ASK_TOP = 58; // la pregunta escrita
const BOARD_TOP = 108; // el panel con los dibujos, justo debajo
const GOOD_TRIP = 5; // aciertos a la primera para la segunda estrella
const EGG_R = 36;
const SPLASH = {
  volcan: ['#ff5722', '#ff9800', '#ffeb3b'], mar: ['#4fc3f7', '#ffffff', '#0288d1'], barro: ['#6d4c2f', '#8d6e63'],
  nieve: ['#ffffff', '#e3f2fd'], gelatina: ['#66bb6a', '#a5d6a7'], nubes: ['#ffffff'], telarana: ['#ffffff'],
  pajar: ['#fdd835', '#f9a825', '#ffffff'], tarta: ['#fff8e1', '#f48fb1', '#d32f2f'],
  bolas: ['#e53935', '#1e88e5', '#fdd835', '#43a047', '#8e24aa'], miel: ['#ffb300', '#ff8f00'], burbujas: ['#ffffff', '#e1f5fe'],
};

export function createNumbers(game) {
  const { view } = game;
  const toot = createToot(game);
  let t, rng, fx, uiFx, world, train, bb, s, trainW, trainH;
  let x, speed, camX, base, phase, pt, gaps, cur, stones, help, tries, sayQ, board;
  let idle, remind; // segundos sin tocar, y cuántos hacen falta para repetir la pregunta
  let level, egg; // parada del mapa (null: viaje suelto desde Mis números) y huevo dorado escondido
  let dy, vy, rot, spots, spotColor, cherry, heli, balloons, ending, stats, earned, learnedBefore, stationX, prevQ, shake;

  function layout() {
    base = Math.round(view.H * 0.68);
  }

  // ---------- Voz ----------
  function say(text, delay = 0) {
    sayQ.push({ at: t + delay, text });
  }
  function hush() {
    sayQ = [];
  }

  const gap = () => gaps[cur];
  const stopX = () => gap().x0 - 2;
  const frontScreen = () => x - camX;

  // ---------- Preguntas ----------
  function ask(again = false) {
    const g = gap();
    idle = 0;
    remind = 9;
    phase = 'ask';
    pt = 0;
    const cx = (g.x0 + g.x1) / 2;
    if (!again) {
      tries = 0;
      stones = g.q.options.map((n, i) => ({ n, x: cx + (i - 1) * STONE_DX, gone: false, wob: 0, pop: 0, seed: i }));
      say(questionText(g.q), 0.2);
      help = null;
    } else {
      // Ayuda: contar juntos (o repetir qué número buscar) y la piedra buena se mueve si ya ha fallado dos veces.
      const n = helpCount(g.q);
      hush();
      if (n) {
        help = { upto: 0, total: n, next: t + 0.9 };
        say('¡Vamos a contar juntos!', 0.1);
      } else {
        help = null;
        say(P.where(g.q.answer), 0.2);
      }
    }
  }

  function updateHelp() {
    if (!help || help.upto >= help.total || t < help.next) return;
    const q = gap().q;
    help.upto += 1;
    help.next = t + 0.85;
    game.sound('pop');
    // En "qué va después" se cuentan los números del tren; en el resto, los animales.
    const n = q.type === 'next' ? (help.upto <= q.seq.length ? q.seq[help.upto - 1] : q.answer) : help.upto;
    if (q.type === 'next' && help.upto === 1) help.total = q.seq.length + 1;
    if (help.upto >= help.total) {
      say([q.type === 'next' || q.answer === 1 ? P.name(q.answer) : P.total(q.answer), P.where(q.answer)]);
    } else {
      say(P.name(n));
    }
  }

  function choose(stone) {
    const g = gap();
    const right = stone.n === g.q.answer;
    const isFirst = tries === 0;
    game.store.answerNumber({ answer: g.q.answer, correct: right, first: isFirst });
    hush();
    phase = right ? 'right' : 'wrong';
    pt = 0;
    stone.fly = { x0: stone.x, y0: stoneY(stone), k: 0 };
    if (right) {
      game.sound('yay');
      const praise = PRAISE[Math.floor(rng() * PRAISE.length)];
      say([praise, P.yes(stone.n)]);
      stats[cur] = { n: stone.n, first: isFirst };
      for (const o of stones) if (o !== stone) o.pop = 0.001;
    } else {
      game.sound('no');
      say(P.that(stone.n));
      stone.wrong = true;
      tries += 1;
    }
  }

  // ---------- Caídas ----------
  function startFall() {
    phase = 'fall';
    pt = 0;
    vy = 0;
    const g = gap();
    const e = ENDINGS.find((en) => en.id === g.kind);
    ending = { e, hit: false, t: 0, bounces: 0, launched: false, done: false };
    game.sound('whoosh');
    // La tabla rota se cae en trozos.
    g.plank = null;
    uiFx.burst((g.x0 + g.x1) / 2 - camX, base, { count: 12, colors: ['#a1887f', '#8d6e63'], speed: 300, gravity: 1400, life: 1, size: 18, shape: 'rect' });
  }

  function splashAt(colors, count = 26, power = 1) {
    const g = gap();
    uiFx.burst((g.x0 + g.x1) / 2 - camX, base + PIT_SURFACE, { count, colors, speed: 520 * power, gravity: 900, life: 1.1, size: 16, up: 300 * power });
  }

  function addTint(e) {
    if (!e.tint) return;
    spotColor = e.tint;
    spots = addSpots(spots, 9, rng, train);
    if (e.id === 'tarta') cherry = true;
  }

  // Mueve el tren dentro del hueco según el final. Devuelve true al terminar.
  function updateEnding(dt) {
    const en = ending;
    const e = en.e;
    en.t += dt;
    const g = gap();
    const rest = PIT_SURFACE + (e.motion === 'sink' ? 72 : e.motion === 'bounce' ? 8 : 50);
    if (e.motion === 'float') {
      // Cae al cielo y desaparece por abajo.
      vy += 2400 * dt;
      dy += vy * dt;
      rot = Math.min(0.5, rot + dt * 0.6);
      if (!en.hit && dy > PIT_SURFACE) {
        en.hit = true;
        game.sound(e.sound);
        say(e.say);
      }
      return dy > view.H - base + trainH + 100 && en.t > 1.4;
    }
    if (!en.hit) {
      vy += 2400 * dt;
      dy += vy * dt;
      rot = Math.min(0.18, rot + dt * 0.5);
      if (dy >= PIT_SURFACE) {
        en.hit = true;
        en.hitT = en.t;
        dy = PIT_SURFACE;
        game.sound(e.sound);
        splashAt(SPLASH[e.id] || ['#ffffff']);
        say(e.say);
        if (e.motion === 'bounce') {
          vy = -vy * 0.55;
          g.st.jiggle = 1;
        } else if (e.motion === 'launch') {
          vy = 0;
        } else {
          vy = 0;
          addTint(e);
        }
      }
      return false;
    }
    const since = en.t - en.hitT;
    if (e.motion === 'sink') {
      dy += (rest - dy) * Math.min(1, dt * 3);
      dy += Math.sin(t * 4) * 0.3;
      rot += (0.08 - rot) * dt * 2;
      if (e.id === 'bolas' && since < 0.1) splashAt(SPLASH.bolas, 40, 1.3);
      if (e.id === 'burbujas' && Math.random() < dt * 10) uiFx.burst(frontScreen() - trainW / 2, base + dy - trainH * 0.6, { count: 1, colors: ['rgba(255,255,255,0.9)'], speed: 60, gravity: -120, life: 1.6, size: 22 });
      if (e.id === 'pajar' && since < 0.1) splashAt(['#ffffff', '#fafafa'], 18, 0.8);
      return since > 2.4;
    }
    if (e.motion === 'bounce') {
      vy += 2400 * dt;
      dy += vy * dt;
      rot *= 1 - dt * 3;
      g.st.jiggle = Math.max(0, (g.st.jiggle || 0) - dt * 0.5);
      if (dy >= rest) {
        dy = rest;
        if (Math.abs(vy) > 260) {
          vy = -vy * 0.62;
          en.bounces += 1;
          g.st.jiggle = 1;
          game.sound('boing');
        } else {
          vy = 0;
        }
      }
      if (en.bounces >= 1 && e.id === 'telarana' && !spots.length) addTint(e);
      return since > 2.6 && vy === 0;
    }
    // launch: volcán y mar
    if (!en.launched) {
      shake = e.id === 'volcan' ? 6 : 0;
      if (e.id === 'mar') g.st.whale = Math.min(1, (g.st.whale || 0) + dt * 2);
      dy += (PIT_SURFACE + 20 - dy) * dt * 3;
      if (since > 0.7) {
        en.launched = true;
        shake = 0;
        vy = -1750;
        if (e.id === 'volcan') {
          uiFx.explode(frontScreen() - trainW / 2, base + PIT_SURFACE, { scale: 1.2, debris: ['#ff5722', '#ffeb3b', '#3e2723'] });
          game.sound('boom');
          addTint(e);
        } else {
          g.st.spout = 1;
          game.sound('splash');
          splashAt(SPLASH.mar, 30, 1.4);
        }
      }
      return false;
    }
    vy += 2400 * dt;
    dy += vy * dt;
    rot = Math.sin(en.t * 6) * 0.4 * Math.max(0, 1 - (en.t - en.hitT - 0.7) / 1.4);
    if (g.st.spout) g.st.spout = Math.max(0, g.st.spout - dt * 0.8);
    if (e.id === 'volcan' && Math.random() < dt * 14) {
      uiFx.burst(frontScreen() - trainW / 2, base + dy - trainH * 0.5, { count: 1, colors: ['rgba(96,125,139,0.7)'], speed: 40, gravity: -100, life: 1.2, size: 30, shape: 'smoke' });
    }
    if (vy > 0 && dy >= rest) {
      dy = rest;
      vy = 0;
      if (!en.landed) {
        en.landed = en.t;
        splashAt(SPLASH[e.id], 20, 0.8);
        game.sound(e.sound);
      }
    }
    if (e.id === 'mar' && en.landed) g.st.whale = Math.max(0, g.st.whale - dt);
    return en.landed && en.t - en.landed > 1.0;
  }

  // ---------- Rescate ----------
  function startRescue() {
    phase = 'rescue';
    pt = 0;
    const balloonsRescue = ending.e.rescue === 'balloons';
    heli = balloonsRescue ? null : { from: { x: view.W + 200, y: -150 }, fx: x, fdy: dy };
    balloons = balloonsRescue ? { fx: x } : null;
    rot = balloonsRescue ? 0 : rot;
    game.sound(balloonsRescue ? 'balloon' : 'turbo');
    say(balloonsRescue ? '¡Globos al rescate!' : '¡Al rescate!', 0.3);
  }

  const ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const lerp = (a, b, k) => a + (b - a) * k;

  function updateRescue() {
    const g = gap();
    if (balloons) {
      // Sube desde abajo con los globos, vuela hasta el borde y baja.
      const startDy = view.H - base + trainH + 60;
      if (pt < 2) dy = lerp(startDy, -80, ease(pt / 2));
      else if (pt < 3.2) x = lerp(balloons.fx, stopX(), ease((pt - 2) / 1.2));
      else if (pt < 4) dy = lerp(-80, 0, ease((pt - 3.2) / 0.8));
      rot = Math.sin(t * 2) * 0.05 * (pt < 4 ? 1 : 0);
      if (pt >= 4.6) {
        balloons = null;
        return true;
      }
      return false;
    }
    // Helicóptero: llega, engancha, sube, lleva el tren al borde, lo baja y se va.
    if (pt < 1) rot = lerp(rot, 0, pt);
    if (pt >= 1 && pt < 1.7) {
      dy = lerp(heli.fdy, -90, ease((pt - 1) / 0.7));
      rot *= 0.9;
    } else if (pt >= 1.7 && pt < 2.9) {
      x = lerp(heli.fx, stopX(), ease((pt - 1.7) / 1.2));
    } else if (pt >= 2.9 && pt < 3.4) {
      dy = lerp(-90, 0, ease((pt - 2.9) / 0.5));
    }
    if (pt >= 2.9) rot = 0;
    if (pt >= 4.2) {
      heli = null;
      return true;
    }
    return false;
  }

  function heliPos() {
    const cxs = frontScreen() - trainW / 2;
    const hookY = base + dy - trainH - 30;
    if (pt < 1) {
      const k = ease(pt);
      return { x: lerp(heli.from.x, cxs, k), y: lerp(heli.from.y, hookY - 170, k), rope: 170 * k };
    }
    if (pt < 3.4) return { x: cxs, y: hookY - 170, rope: 170 };
    const k = ease((pt - 3.4) / 0.8);
    return { x: lerp(cxs, -250, k), y: lerp(hookY - 170, -200, k), rope: 170 * (1 - k) };
  }

  // ---------- Estación ----------
  function arrive() {
    phase = 'station';
    pt = 0;
    game.store.finishTrip();
    game.store.addCoins(COUNT_COINS.trip);
    earned += COUNT_COINS.trip;
    game.sound('fanfare');
    uiFx.confetti(view.W, 90);
    uiFx.text(view.W / 2, 180, '¡HAS LLEGADO!', { style: 'boom', size: 60, life: 2.4 });
    const nums = game.store.state.count.nums;
    const fresh = [];
    for (let n = 1; n <= MAX_NUM; n++) if (isLearned(nums, n) && !learnedBefore.has(n)) fresh.push(n);
    stats.learned = fresh;
    say(['¡Has llegado a la estación!', ...(fresh.length ? fresh.slice(0, 3).map((n) => P.learned(n)) : ['¡Muy bien!'])], 0.4);
    if (level) {
      game.store.addStats({ eggs: egg.found ? 1 : 0, worlds: [level.world] });
      saveMission(game, level, { good: stats.filter((o) => o.first).length >= GOOD_TRIP, egg: egg.found });
    }
  }

  // ---------- Huevo dorado ----------
  // Cuelga de un globo sobre la vía, entre dos huecos: se toca al pasar.
  const eggPos = () => ({ x: egg.x - camX, y: base - 330 + Math.sin(t * 1.8) * 18 });
  const eggSeen = () => level && !egg.found && egg.x - camX > -80 && egg.x - camX < view.W + 80;

  function catchEgg() {
    const p = eggPos();
    egg.found = true;
    game.sound('yay');
    game.speak('¡Huevo dorado!');
    uiFx.burst(p.x, p.y, { count: 34, colors: ['#ffeb3b', '#ffffff', '#ff9800'], speed: 480, gravity: 300, life: 1.1, size: 22, shape: 'star' });
    uiFx.text(view.W / 2, 220, '¡HUEVO DORADO!', { style: 'boom', size: 48, life: 1.7 });
  }

  function leave() {
    if (level) {
      game.go('reward', { coins: 0, earned });
      return;
    }
    const freshStickers = game.store.checkAlbum();
    if (freshStickers.length) game.go('album', { fresh: freshStickers, after: 'numhome' });
    else game.go('numhome', { learned: stats.learned || [] });
  }

  // Las piedras flotan encima del hueco, siempre por debajo del panel de la pregunta.
  const boardMaxW = () => view.W - view.safe.left - view.safe.right - 240;
  const boardMaxH = () => base - 2 * STONE_R - 34 - BOARD_TOP; // para no tapar las piedras
  function stoneY(st) {
    const q = gaps[cur] && gaps[cur].q;
    const bottom = q ? BOARD_TOP + boardSize(q).h * boardScale(q, boardMaxW(), boardMaxH()) : 0;
    const y = Math.min(base - STONE_R - 18, Math.max(base - 150, bottom + STONE_R + 16));
    return y + Math.sin(t * 2.2 + st.seed * 2) * 6;
  }

  return {
    enter({ free = false } = {}) {
      layout();
      t = 0;
      rng = createRng(Date.now() >>> 0);
      fx = createFx();
      uiFx = createFx();
      const c = game.store.state.count;
      level = free ? null : currentLevel(game, 'numbers');
      world = level ? worldById(level.world) : WORLDS[c.trips % WORLDS.length];
      game.music('run', world.tune);
      train = getTrain(game.store.state.selected);
      bb = trainBounds(train);
      s = Math.min(360 / bb.w, 205 / bb.h);
      trainW = bb.w * s;
      trainH = bb.h * s;
      const kinds = tripEndings(rng);
      gaps = [];
      prevQ = null;
      for (let i = 0; i < GAPS_PER_TRIP; i++) {
        const x0 = FIRST_GAP + i * GAP_EVERY;
        // Las preguntas se hacen al llegar (con la habilidad de ese momento).
        gaps.push({ x0, x1: x0 + GAP_W, kind: kinds[i], q: null, bridge: null, plank: null, st: {} });
      }
      stationX = gaps[gaps.length - 1].x1 + 1500;
      egg = { found: false, x: gaps[2 + Math.floor(rng() * 4)].x1 + 470 };
      cur = 0;
      x = 300;
      speed = 0;
      camX = x - view.W * 0.3;
      phase = 'drive';
      pt = 0;
      stones = [];
      help = null;
      tries = 0;
      sayQ = [];
      dy = 0;
      vy = 0;
      rot = 0;
      spots = [];
      spotColor = null;
      cherry = false;
      heli = null;
      balloons = null;
      ending = null;
      shake = 0;
      stats = [];
      earned = 0;
      learnedBefore = new Set();
      for (let n = 1; n <= MAX_NUM; n++) if (isLearned(c.nums, n)) learnedBefore.add(n);
      say('¡El tren de los números!', 0.3);
    },
    resize: layout,
    resumed() {
      idle = 0;
      if (phase === 'ask') say(questionText(gap().q), 0.3); // la voz se cortó al parar
    },
    debug: () => ({ phase, x, dy, rot, cur, q: gaps[cur] && gaps[cur].q, stones, help, tries, gaps, stats, earned, egg, ending: ending && ending.e.id }),
    update(dt) {
      t += dt;
      pt += dt;
      toot.update(dt);
      fx.update(dt);
      uiFx.update(dt);
      while (sayQ.length && sayQ[0].at <= t) game.speak(sayQ.shift().text);
      sayQ.sort((a, b) => a.at - b.at);
      for (const g of gaps) {
        if (g.st.jiggle) g.st.jiggle = Math.max(0, g.st.jiggle - dt * 0.6);
        if (g.st.hello > 0) {
          // La ballena se asoma y echa agua.
          g.st.hello = Math.max(0, g.st.hello - dt);
          g.st.whale = Math.min(1, Math.sin((g.st.hello / 2.4) * Math.PI) * 1.5);
          g.st.spout = g.st.whale > 0.9 ? 1 : 0;
        }
      }

      if (phase === 'drive') {
        const target = cur < gaps.length ? stopX() : stationX - 120;
        speed = Math.min(SPEED, Math.sqrt(2 * 700 * Math.max(0, target - x)), speed + 500 * dt);
        x += speed * dt;
        if (target - x < 1.5) {
          x = target;
          speed = 0;
          if (cur < gaps.length) {
            const g = gap();
            g.q = makeQuestion(rng, { skill: game.store.state.count.skill, nums: game.store.state.count.nums, i: cur, prev: prevQ });
            prevQ = g.q;
            ask(false);
          } else {
            arrive();
          }
        }
      } else if (phase === 'ask') {
        updateHelp();
        // Si pasa un rato sin tocar, se repite la pregunta (cada vez más espaciada).
        if (!help || help.upto >= help.total) idle += dt;
        if (idle > remind) {
          idle = 0;
          remind = Math.min(30, remind * 1.6);
          say(questionText(gap().q));
        }
        for (const st of stones) {
          // Tras dos fallos, la buena se mueve para pedir que la toquen.
          st.wob = tries >= 2 && st.n === gap().q.answer && (!help || help.upto >= help.total) ? st.wob + dt : 0;
        }
      } else if (phase === 'right' || phase === 'wrong') {
        const g = gap();
        const stone = stones.find((o) => o.fly);
        stone.fly.k = Math.min(1, stone.fly.k + dt / 0.45);
        for (const o of stones) if (o.pop) o.pop = Math.min(1, o.pop + dt * 3);
        if (stone.fly.k >= 1 && !stone.landed) {
          stone.landed = true;
          const cx = (g.x0 + g.x1) / 2 - camX;
          if (phase === 'right') {
            g.bridge = stone.n;
            game.sound('coin');
            // Al acertar, lo que hay en el hueco también saluda.
            g.st.jiggle = 1;
            splashAt(SPLASH[g.kind] || ['#ffffff'], 16, 0.7);
            if (g.kind === 'mar') {
              g.st.hello = 2.4;
              game.sound('splash');
            }
            const coins = tries === 0 ? COUNT_COINS.first : COUNT_COINS.retry;
            game.store.addCoins(coins);
            earned += coins;
            uiFx.burst(cx, base - 60, { count: 26, colors: ['#ffeb3b', '#ffffff', '#ff9800'], speed: 420, gravity: 400, life: 1, size: 20, shape: 'star' });
            uiFx.text(cx, base - 200, `+${coins}`, { style: 'boom', size: 46, life: 1.2 });
            if (spots.length) {
              // Al acertar, el tren se sacude y queda limpio.
              spots = [];
              cherry = false;
              uiFx.burst(frontScreen() - trainW / 2, base - trainH / 2, { count: 16, colors: [spotColor || '#ffffff'], speed: 380, gravity: 700, life: 0.8, size: 14 });
            }
          } else {
            g.plank = stone.n;
            game.sound('clac');
          }
        }
        if (phase === 'right' && stone.landed && pt > 0.9) {
          stones = [];
          help = null;
          cur += 1;
          phase = 'drive';
          pt = 0;
        }
        if (phase === 'wrong' && stone.landed) {
          // Se sube a la tabla hasta estar entero encima del hueco… y se raja.
          const over = Math.min(g.x1 - 12, g.x0 + trainW + 30);
          if (x < over) x = Math.min(over, x + 260 * dt);
          else {
            g.crack = Math.min(1, (g.crack || 0) + dt * 2.2);
            if (!g.cracking) {
              g.cracking = true;
              game.sound('crunch');
            }
            // La primera vez se cae (y es una fiesta); si falla otra vez, lo pescan antes de caer.
            if (g.crack >= 1) {
              if (tries >= 2) {
                ending = { e: { rescue: 'heli' } };
                startRescue();
              } else startFall();
            }
          }
        }
      } else if (phase === 'fall') {
        if (updateEnding(dt)) startRescue();
      } else if (phase === 'rescue') {
        if (updateRescue()) {
          const g = gap();
          g.plank = null;
          g.crack = 0;
          g.cracking = false;
          g.st = {};
          dy = 0;
          rot = 0;
          vy = 0;
          for (const o of stones) {
            if (o.fly) {
              o.gone = true;
              o.fly = null;
              o.landed = false;
            }
          }
          stones = stones.filter((o) => !o.gone);
          ask(true);
        }
      } else if (phase === 'station') {
        if (pt > 4.5) {
          phase = 'done';
          leave();
        }
      }
      // Cámara: sigue al tren, pero se queda quieta en el hueco mientras se pregunta o se cae.
      const lockX = ['ask', 'wrong', 'fall', 'rescue'].includes(phase) && cur < gaps.length ? stopX() : x;
      const want = Math.min(x, lockX) - view.W * 0.3;
      camX += (want - camX) * Math.min(1, dt * 6);
    },
    draw(ctx) {
      const ox = shake ? (Math.random() - 0.5) * shake * 2 : 0;
      ctx.save();
      ctx.translate(ox, 0);
      drawScenery(ctx, view.W, view.H, base, camX, world, t);
      drawStation(ctx, stationX + 120 - camX, base, t);
      for (const g of gaps) {
        const a = g.x0 - camX;
        const b = g.x1 - camX;
        if (b < -50 || a > view.W + 50) continue;
        drawPit(ctx, g.kind, a, b, base, view.H, t, g.st);
        if (g.bridge) drawBridge(ctx, a, b, base, g.bridge);
        else if (g.plank) drawPlank(ctx, a, b, base, g.plank, g.crack || 0, t);
      }
      // El tren (con manchas si se ha caído) y el helicóptero o los globos.
      const fs = frontScreen();
      const ty = base + dy;
      ctx.save();
      ctx.translate(fs - trainW / 2, ty - trainH / 2);
      ctx.rotate(rot);
      ctx.translate(-(fs - trainW / 2), -(ty - trainH / 2));
      const custom = game.store.state.custom[train.id];
      const bounce = phase === 'drive' && speed > 20 ? Math.abs(Math.sin(t * 14)) * 3 : 0;
      drawTrain(ctx, train, fs - bb.maxX * s, ty, s, { wheelRot: x / (40 * s), bounce, custom, hat: game.store.state.hat, spots, spotColor });
      if (cherry) {
        circle(ctx, fs - trainW * 0.3, ty - trainH - 10, 16, '#d32f2f');
        circle(ctx, fs - trainW * 0.3 - 5, ty - trainH - 15, 5, 'rgba(255,255,255,0.6)');
      }
      ctx.restore();
      // Lo de dentro del hueco tapa la parte de abajo del tren (se hunde).
      const g0 = gaps[cur];
      if (g0 && (phase === 'fall' || phase === 'rescue') && dy > 30) drawPitFront(ctx, g0.kind, g0.x0 - camX, g0.x1 - camX, base, view.H, t, g0.st);
      if (balloons) drawBalloonBunch(ctx, fs - trainW / 2, ty - trainH, t);
      if (heli) {
        const h = heliPos();
        drawHeli(ctx, h.x, h.y, t, h.rope);
      }
      // Piedras con números
      if (phase === 'ask' || phase === 'right' || phase === 'wrong') {
        for (const st of stones) {
          if (st.gone || st.landed) continue;
          // Al fallar, las otras piedras se apartan mientras el tren se cae (vuelven después).
          const fade = phase === 'wrong' && !st.fly ? Math.max(0, 1 - pt * 2) : 1;
          if (fade <= 0) continue;
          const appear = phase === 'ask' ? Math.min(1, pt * 4) : 1;
          let sx = st.x - camX;
          let sy = stoneY(st);
          let r = STONE_R;
          if (st.fly) {
            const k = ease(st.fly.k);
            const g = gap();
            sx = lerp(st.fly.x0 - camX, (g.x0 + g.x1) / 2 - camX, k);
            sy = lerp(st.fly.y0, base - 6, k) - Math.sin(k * Math.PI) * 60;
            r = lerp(STONE_R, 34, k);
          }
          const popK = st.pop || 0;
          if (popK >= 1) continue;
          const glow = st.wob > 0 ? 0.6 + Math.sin(t * 8) * 0.4 : 0;
          drawNumStone(ctx, sx, sy, r * (1 + popK * 0.6) * (0.5 + 0.5 * appear), st.n, { glow, wobble: st.wob, alpha: (1 - popK) * fade });
        }
      }
      fx.draw(ctx);
      ctx.restore();
      if (eggSeen()) {
        const p = eggPos();
        drawBalloon(ctx, p.x, p.y - 100, 42, '#ec407a', t);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 50);
        ctx.lineTo(p.x, p.y - EGG_R);
        ctx.stroke();
        drawEgg(ctx, p.x, p.y, EGG_R, t);
      }
      // Panel de la pregunta
      board = null;
      const g = gaps[cur];
      if (g && g.q && (phase === 'ask' || phase === 'right' || (phase === 'wrong' && pt < 0.8))) {
        const showHelp = help ? { upto: help.upto } : null;
        board = drawBoard(ctx, g.q, view.W / 2, BOARD_TOP, t, {
          help: showHelp, maxW: boardMaxW(), maxH: boardMaxH(), dots: findDots({ q: g.q, tries, muted: game.store.state.vol.voice === 0 }),
        });
        // La pregunta escrita, para el mayor que acompaña, para el que ya lee o si el sonido está bajo.
        caption(ctx, questionText(g.q), view.W / 2, ASK_TOP, { size: 30, maxW: boardMaxW(), oneLine: true });
      }
      // Arriba: los 8 huecos del viaje con el número acertado en cada uno.
      const pr = 17;
      const gapPx = 44;
      const px0 = view.W / 2 - ((GAPS_PER_TRIP - 1) * gapPx) / 2;
      for (let i = 0; i < GAPS_PER_TRIP; i++) {
        const px = px0 + i * gapPx;
        if (stats[i]) drawNumStone(ctx, px, 34, pr, stats[i].n, { star: stats[i].first });
        else {
          ctx.beginPath();
          ctx.arc(px, 34, pr * (i === cur ? 1 + Math.sin(t * 5) * 0.12 : 0.8), 0, Math.PI * 2);
          inkFill(ctx, i === cur ? '#ffffff' : 'rgba(255, 255, 255, 0.6)', 2);
        }
      }
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins);
      uiFx.draw(ctx);
    },
    down(p) {
      if (eggSeen()) {
        const e = eggPos();
        if (Math.hypot(p.x - e.x, p.y - (e.y - 40)) < 105) {
          catchEgg();
          return;
        }
      }
      if (board && (Math.hypot(p.x - board.speaker.x, p.y - board.speaker.y) < board.speaker.r * 1.4
        || (p.x > board.x && p.x < board.x + board.w && p.y > ASK_TOP && p.y < board.y + board.h))) {
        // Repetir la pregunta
        hush();
        say(questionText(gap().q));
        game.sound('click');
        return;
      }
      const f = frontScreen();
      if (phase !== 'ask' || (p.x < f && !stones.some((st) => !st.gone && Math.hypot(p.x - (st.x - camX), p.y - stoneY(st)) < STONE_R * 1.3))) {
        if (phase === 'drive' || phase === 'ask' || phase === 'station') toot.hit(p, f - trainW, base - trainH, f, base);
        return;
      }
      let best = null;
      let bestD = Infinity;
      for (const st of stones) {
        if (st.gone) continue;
        const d = Math.hypot(p.x - (st.x - camX), p.y - stoneY(st));
        if (d < STONE_R * 1.3 && d < bestD) {
          best = st;
          bestD = d;
        }
      }
      if (best) choose(best);
    },
    key(code, isDown) {
      if (!isDown) return;
      const m = /^Digit(\d)$/.exec(code);
      if (m && phase === 'ask') {
        const st = stones.find((o) => !o.gone && o.n % 10 === Number(m[1]));
        if (st) choose(st);
      }
    },
  };
}

