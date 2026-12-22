// Constructor de vías. Un tablero visto desde arriba: faltan trozos de vía (se arrastran desde la
// bandeja) o están torcidos (se tocan para girarlos). Con el camino completo, el tren sale y lo recorre
// recogiendo monedas hasta la estación. 3 tableros por misión. La lógica está en rails.js.
import {
  makePuzzle, RAIL_WORLDS, RAIL_COINS, PUZZLES, MAX_HINTS, OVER, overTurn, placePiece, turnCell, isDone, pathPoints,
} from '../rails.js';
import { drawScenery, drawButton, hitButton, drawCoin, drawCoinCounter, drawHand, drawDecoItem } from '../draw.js';
import { drawEgg } from '../drawExtras.js';
import { drawAnimal } from '../animals.js';
import {
  drawRail, drawRailTile, drawGap, drawTurntable, drawBoardGround, drawTopTrain, drawDepot,
} from '../drawRails.js';
import { getTrain } from '../trains.js';
import { createToot } from '../toot.js';
import { shade } from '../custom.js';
import { worldById } from '../worlds.js';
import { createRng } from '../rng.js';
import { createFx } from '../fx.js';
import { inkFill, panel } from '../comic.js';
import { createPurse, currentLevel, saveMission } from '../mission.js';

const TURN_TIME = 0.22;
const SPEED = 2.6; // casillas por segundo

// El tren visto desde arriba, con los colores que le haya puesto en el taller.
function topColors(train, custom) {
  const of = (type) => custom?.colors[train.pieces.find((p) => p.type === type)?.id];
  const body = of('body');
  return {
    engine: { main: body || train.colors.main, dark: body ? shade(body, -0.35) : train.colors.dark, accent: of('cabin') || train.colors.accent },
    wagon: { ...train.colors, main: of('wagon') || train.colors.main },
  };
}

export function createRails(game) {
  const { view } = game;
  const purse = createPurse(game);
  const speakBtn = { x: 0, y: 0, r: 40, color: '#29b6f6', icon: 'speaker', pressed: false };
  const toot = createToot(game);
  let t, pt, phase, rng, fx, uiFx, level, world, train;
  let specs, n, puzzle, S, ox, oy, trayX, trayW, pieces, drag, turns;
  let paint; // colores del tren visto desde arriba, como lo ha pintado
  let overs, oversAll; // giros de más: en este tablero y en total
  let idle, wrongs, hints, hintT, eggFound, eggAt, eggK, pts, dist, total, taken, slide, wiggle, horned;

  const X = (c) => ox + (c + 0.5) * S;
  const Y = (r) => oy + (r + 0.5) * S;

  function layout() {
    const left = view.safe.left + 16;
    const right = view.W - view.safe.right - 16;
    speakBtn.x = view.safe.left + 158;
    speakBtn.y = 56;
    const top = 112;
    const bottom = view.H - 26;
    trayW = puzzle.tray.length ? Math.max(150, Math.min(220, view.W * 0.15)) : 0;
    // A los lados del tablero, la salida y la estación (algo más de media casilla cada una).
    const areaW = right - left - (trayW ? trayW + 18 : 0);
    S = Math.min((bottom - top) / puzzle.rows, areaW / (puzzle.cols + 2.05));
    const w = puzzle.cols * S;
    ox = left + (areaW - w) * 0.5;
    oy = top + (bottom - top - puzzle.rows * S) / 2;
    trayX = right - trayW;
    const k = pieces.length;
    const cell = Math.min(S * 1.12, (bottom - top) / Math.max(1, k));
    pieces.forEach((p, i) => {
      p.hx = trayX + trayW / 2;
      p.hy = (top + bottom) / 2 + (i - (k - 1) / 2) * cell;
      p.hs = Math.min(0.9, (cell * 0.9) / S, (trayW * 0.86) / S);
      if (!p.held && !p.used) {
        p.x = p.hx;
        p.y = p.hy;
        p.k = p.hs;
      }
    });
  }

  function load() {
    puzzle = makePuzzle(rng, specs[n]);
    pieces = puzzle.tray.map((piece, i) => ({ piece, i, used: false, held: false, x: 0, y: 0, k: 0.8, back: null }));
    turns = new Map();
    drag = null;
    phase = 'play';
    pt = 0;
    idle = 0;
    wrongs = 0;
    overs = 0;
    hintT = 0;
    dist = 0;
    taken = new Set();
    horned = false;
    // El huevo dorado se esconde detrás de un adorno del segundo tablero.
    eggAt = n === 1 && !eggFound && puzzle.deco.length ? puzzle.deco[0] : null;
    eggK = 0;
    pts = pathPoints(puzzle.cells);
    // Un poco de vía antes y después, para que el tren entre y salga entero.
    const a = pts[0];
    const b = pts[pts.length - 1];
    pts = [{ x: a.x - 1.6, y: a.y }, { x: a.x - 0.8, y: a.y }, ...pts, { x: b.x + 0.8, y: b.y }, { x: b.x + 1.9, y: b.y }];
    total = 0;
    pts.forEach((p, i) => {
      if (i) total += Math.hypot(p.x - pts[i - 1].x, p.y - pts[i - 1].y);
      p.d = total;
    });
    dist = 1.05; // la locomotora, en la salida
    layout();
  }

  // Punto y ángulo del camino a la distancia d (en casillas).
  function at(d) {
    let i = 1;
    while (i < pts.length - 1 && pts[i].d < d) i++;
    const a = pts[i - 1];
    const b = pts[i];
    const k = (d - a.d) / (b.d - a.d);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, a: Math.atan2(b.y - a.y, b.x - a.x) };
  }

  const instruction = () => {
    const s = specs[n];
    if (s.put && s.turn) return 'Pon los trozos que faltan y gira los torcidos.';
    return s.put ? '¡Falta un trozo de vía! Arrástralo a su hueco.' : '¡La vía está torcida! Toca las piezas para girarlas.';
  };

  function cellAt(p) {
    const c = Math.floor((p.x - ox) / S);
    const r = Math.floor((p.y - oy) / S);
    return puzzle.cells.find((q) => q.c === c && q.r === r) || null;
  }

  // Hueco más cercano al dedo, con margen generoso.
  function nearGap(p) {
    let best = null;
    let bestD = S * 0.95;
    for (const q of puzzle.cells) {
      if (!q.gap || q.piece) continue;
      const d = Math.hypot(p.x - X(q.c), p.y - Y(q.r));
      if (d < bestD) {
        best = q;
        bestD = d;
      }
    }
    return best;
  }

  function good(cell) {
    idle = 0;
    hintT = 0;
    cell.okAt = t;
    game.sound('clac');
    fx.burst(X(cell.c), Y(cell.r), { count: 16, colors: ['#ffeb3b', '#ffffff', '#66bb6a'], speed: 300, gravity: 200, life: 0.7, size: 18, shape: 'star' });
    if (isDone(puzzle)) complete();
  }

  function complete() {
    phase = 'ready';
    pt = 0;
    game.sound('yay');
    game.speak('¡Vía completa! ¡Nos vamos!');
    uiFx.text(view.W / 2, 210, '¡VÍA COMPLETA!', { style: 'boom', size: 52, life: 1.4 });
    purse.loose += RAIL_COINS.puzzle;
  }

  function help() {
    hintT = 5; // pensar despacio no quita la estrella: aquí no se cuenta como ayuda
    game.speak(puzzle.cells.some((c) => c.gap && !c.piece) ? 'Mira, esta va aquí.' : instruction());
  }

  function drop() {
    const p = drag;
    drag = null;
    p.held = false;
    const cell = nearGap(p);
    if (cell && placePiece(cell, p.piece)) {
      p.used = true;
      good(cell);
      return;
    }
    if (cell) {
      wrongs += 1;
      game.sound('bonk');
      game.speak('Esa no encaja aquí. ¡Prueba otra!');
      cell.shake = 0.4;
      if (wrongs >= 2 && hintT <= 0) hintT = 5;
      if (wrongs === 2) hints += 1;
    } else {
      game.sound('whoosh');
    }
    p.back = { x: p.x, y: p.y, k: p.k, t: 0 };
  }

  function nextPuzzle() {
    n += 1;
    if (n >= PUZZLES) {
      phase = 'end';
      pt = 0;
      purse.loose += RAIL_COINS.end;
      // Se guarda ya: si se sale durante la fiesta, no se pierde nada.
      purse.bank();
      saveMission(game, level, { good: hints <= MAX_HINTS && oversAll <= OVER.star, egg: eggFound });
      game.store.addStats({ rails: PUZZLES, eggs: eggFound ? 1 : 0, worlds: [level.world] });
      game.sound('fanfare');
      uiFx.confetti(view.W, 90);
      uiFx.text(view.W / 2, 220, '¡Lo has conseguido!', { style: 'boom', size: 54, life: 2.4 });
      game.speak('¡Lo has conseguido!');
      return;
    }
    slide = 1;
    load();
    game.sound('whoosh');
    game.speak([n === PUZZLES - 1 ? '¡La última vía!' : '¡Otra vía!', instruction()]);
  }

  function foundEgg() {
    eggFound = true;
    eggK = 0.001;
    game.sound('yay');
    game.speak('¡Huevo dorado!');
    const x = X(eggAt.c);
    const y = Y(eggAt.r);
    uiFx.burst(x, y, { count: 30, colors: ['#ffeb3b', '#ffffff', '#ff9800'], speed: 420, gravity: 300, life: 1.1, size: 20, shape: 'star' });
    uiFx.text(view.W / 2, 200, '¡HUEVO DORADO!', { style: 'boom', size: 48, life: 1.6 });
  }

  function drawDeco(ctx, d, i) {
    const x = X(d.c);
    const y = Y(d.r) + S * 0.36;
    const k = S / 150;
    const isEgg = eggAt === d;
    const shaking = isEgg && !eggFound && wiggle > 0;
    ctx.save();
    ctx.translate(x, y);
    if (shaking) ctx.rotate(Math.sin(t * 40) * 0.09);
    if (d.kind === 3) drawAnimal(ctx, world.animals[(d.c + d.r) % world.animals.length], 0, 0, { scale: 0.75 * k, flip: i % 2 === 0 });
    else drawDecoItem(ctx, world.deco, 0, 0, (d.kind === 1 ? 0.5 : 0.62) * k, d.kind);
    ctx.restore();
    if (shaking) drawEgg(ctx, x + S * 0.24, y - S * 0.12, S * 0.1, t);
    if (isEgg && eggK > 0 && eggK < 1) drawEgg(ctx, x, y - S * 0.3 - eggK * 130, S * 0.2 * (1 + eggK), t);
  }

  const trainAt = () => {
    const e = at(Math.min(dist, total));
    return { x: ox + e.x * S, y: oy + e.y * S };
  };

  return {
    enter() {
      level = currentLevel(game, 'rails');
      world = worldById(level.world);
      train = getTrain(game.store.state.selected);
      paint = topColors(train, game.store.state.custom[train.id]);
      specs = RAIL_WORLDS[level.w];
      game.music('mini', world.tune);
      rng = createRng(Date.now() >>> 0);
      fx = createFx();
      uiFx = createFx();
      t = 0;
      n = 0;
      purse.start();
      hints = 0;
      oversAll = 0;
      eggFound = false;
      slide = 0;
      wiggle = 0;
      puzzle = null;
      load();
    },
    // Al cerrar el cartel de ayuda.
    started() {
      game.speak(instruction());
    },
    resize: layout,
    exit() {
      purse.bank();
    },
    resumed() {
      if (phase === 'play') game.speak(instruction()); // la voz se cortó al parar
    },
    debug: () => ({ phase, train: trainAt(), n, puzzle, pieces, S, ox, oy, hints, wrongs, coins: purse.total(), eggFound, eggAt, dist, total, level: level.index }),
    // Para las pruebas en el ordenador: deja el tablero resuelto.
    solve() {
      for (const c of puzzle.cells) c.piece = c.need;
      for (const p of pieces) p.used = true;
      complete();
    },
    update(dt) {
      toot.update(dt);
      t += dt;
      pt += dt;
      fx.update(dt);
      uiFx.update(dt);
      slide = Math.max(0, slide - dt * 2.2);
      hintT = Math.max(0, hintT - dt);
      if (eggK > 0) eggK = Math.min(1, eggK + dt * 0.9);
      // El escondite del huevo se mueve de vez en cuando.
      if (eggAt && !eggFound) wiggle = t % 5 < 0.9 ? 1 : 0;
      for (const [cell, tw] of turns) {
        tw.t += dt;
        if (tw.t >= TURN_TIME) turns.delete(cell);
      }
      for (const c of puzzle.cells) if (c.shake) c.shake = Math.max(0, c.shake - dt);
      for (const p of pieces) {
        if (p.back) {
          p.back.t += dt / 0.3;
          const e = 1 - (1 - Math.min(1, p.back.t)) ** 3;
          p.x = p.back.x + (p.hx - p.back.x) * e;
          p.y = p.back.y + (p.hy - p.back.y) * e;
          p.k = p.back.k + (p.hs - p.back.k) * e;
          if (p.back.t >= 1) p.back = null;
        }
      }
      if (phase === 'play') {
        if (!drag) idle += dt;
        if (idle > 12) {
          idle = 0;
          help();
        }
      } else if (phase === 'ready') {
        if (pt > 0.9 && !horned) {
          horned = true;
          game.horn();
          const p = at(dist);
          fx.text(ox + p.x * S, oy + p.y * S - 60, '¡CHU-CHUUU!', { color: '#1565c0', size: 34 });
        }
        if (pt > 1.4) {
          phase = 'ride';
          pt = 0;
        }
      } else if (phase === 'ride') {
        const v = Math.min(SPEED, 0.4 + pt * 3);
        dist += v * dt;
        const p = at(Math.min(dist, total));
        if (Math.random() < dt * 9) fx.burst(ox + p.x * S, oy + p.y * S - S * 0.2, { count: 1, colors: ['rgba(255,255,255,0.8)'], speed: 40, gravity: -120, life: 0.9, size: S * 0.2, shape: 'smoke' });
        puzzle.cells.forEach((c, i) => {
          if (i === 0 || taken.has(i)) return;
          if (Math.hypot(p.x - c.c - 0.5, p.y - c.r - 0.5) < 0.42) {
            taken.add(i);
            purse.loose += RAIL_COINS.cell;
            game.sound('coin');
            fx.burst(X(c.c), Y(c.r), { count: 6, colors: ['#ffeb3b', '#ffffff'], speed: 200, gravity: 300, life: 0.5, size: 12, shape: 'star' });
          }
        });
        if (dist >= total) {
          phase = 'arrived';
          pt = 0;
          game.sound('whistle');
          uiFx.confetti(view.W, 45);
        }
      } else if (phase === 'arrived') {
        if (pt > 0.9) nextPuzzle();
      } else if (phase === 'end') {
        if (pt > 3) {
          phase = 'done';
          game.go('reward', { earned: purse.bank() });
        }
      }
    },
    draw(ctx) {
      drawScenery(ctx, view.W, view.H, view.H - 40, level.index * 300, world, t);
      ctx.save();
      ctx.translate(slide ? slide * slide * view.W : 0, 0);
      const { cols, rows, cells, deco } = puzzle;
      drawBoardGround(ctx, ox, oy, cols, rows, S, world);
      const first = cells[0];
      const last = cells[cells.length - 1];
      // Vía de entrada y de salida, fuera del tablero.
      drawRail(ctx, '02', X(-1), Y(first.r), S, world);
      drawRail(ctx, '02', X(cols), Y(last.r), S, world);
      drawDepot(ctx, X(cols) + S * 0.1, Y(last.r) - S * 0.3, S, 'end', train.colors.main);
      const hintGap = hintT > 0 ? cells.find((c) => c.gap && !c.piece) : null;
      for (const c of cells) {
        const sx = c.shake ? Math.sin(c.shake * 60) * 6 : 0;
        const x = X(c.c) + sx;
        const y = Y(c.r);
        if (c.gap && !c.piece) {
          drawGap(ctx, x, y, S, t, hintGap === c || (drag && nearGap(drag) === c));
          continue;
        }
        if (c.loose) {
          const tw = turns.get(c);
          const ok = c.piece === c.need;
          drawTurntable(ctx, x, y, S, t, ok);
          drawRail(ctx, c.piece, x, y, S, world, { rot: tw ? -(1 - tw.t / TURN_TIME) * (Math.PI / 2) : 0, k: ok ? 1 : 0.86 });
        } else {
          drawRail(ctx, c.piece, x, y, S, world);
        }
      }
      // Monedas del camino
      cells.forEach((c, i) => {
        if (i === 0 || taken.has(i) || !c.piece || phase === 'play') return;
        drawCoin(ctx, X(c.c), Y(c.r), S * 0.14, t * 4 + i);
      });
      deco.forEach((d, i) => drawDeco(ctx, d, i));
      // El tren
      const eng = at(Math.min(dist, total));
      const wag = at(Math.max(0.02, Math.min(dist, total) - 0.78));
      if (phase !== 'end' && phase !== 'done') {
        ctx.save();
        if (phase === 'arrived') ctx.globalAlpha *= Math.max(0, 1 - pt * 1.4);
        drawTopTrain(ctx, 'wagon', ox + wag.x * S, oy + wag.y * S, wag.a, S, paint.wagon);
        const jig = (phase === 'play' ? Math.sin(t * 9) * 1.5 : 0) - toot.hop() * 0.4;
        drawTopTrain(ctx, 'engine', ox + eng.x * S, oy + eng.y * S + jig, eng.a, S, paint.engine);
        ctx.restore();
      }
      // Bandeja
      if (trayW && pieces.some((p) => !p.used) && phase === 'play') {
        panel(ctx, trayX, 112, trayW, view.H - 138, 24, 'rgba(255, 255, 255, 0.78)', { shadow: 0, ink: 3 });
        const hp = hintGap ? pieces.find((p) => !p.used && p.piece === hintGap.need) : null;
        for (const p of pieces) {
          if (p.used || p.held) continue;
          const k = p.k * (hp === p ? 1 + Math.sin(t * 8) * 0.06 : 1);
          drawRailTile(ctx, p.piece, p.x, p.y, S, world, { k, color: hp === p ? '#fff176' : '#fffde7' });
        }
        // La mano enseña el arrastre.
        if (hp && !drag) {
          const e = (t * 0.6) % 1;
          const s = e * e * (3 - 2 * e);
          drawHand(ctx, hp.x + (X(hintGap.c) - hp.x) * s, hp.y + (Y(hintGap.r) - hp.y) * s, 1);
        }
      }
      if (hintT > 0 && phase === 'play' && !hintGap) {
        const c = cells.find((q) => q.loose && q.piece !== q.need);
        if (c) drawHand(ctx, X(c.c) + 10, Y(c.r) + 10 + Math.abs(Math.sin(t * 4)) * 16, 1);
      }
      if (drag) drawRailTile(ctx, drag.piece, drag.x, drag.y, S, world, { k: 1, lift: 1 });
      fx.draw(ctx);
      ctx.restore();

      // Arriba: los 3 tableros de la misión.
      const cx = view.W / 2 + 20;
      for (let i = 0; i < PUZZLES; i++) {
        const px = cx + (i - 1) * 74;
        ctx.beginPath();
        ctx.arc(px, 52, i === n ? 25 + Math.sin(t * 5) * 2 : 21, 0, Math.PI * 2);
        inkFill(ctx, i < n ? '#66bb6a' : i === n ? '#fff59d' : 'rgba(255, 255, 255, 0.6)', 2.5);
        drawRail(ctx, i % 2 ? '01' : '02', px, 52, 26, world);
      }
      drawButton(ctx, speakBtn, t);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins + purse.loose);
      if (eggFound) drawEgg(ctx, view.W - view.safe.right - 240, 58, 22, t);
      uiFx.draw(ctx);
    },
    down(p) {
      if (hitButton(speakBtn, p)) {
        speakBtn.pressed = true;
        game.sound('click');
        if (phase === 'play') game.speak(instruction());
        return;
      }
      if (eggAt && !eggFound && Math.hypot(p.x - X(eggAt.c), p.y - Y(eggAt.r)) < S * 0.6) {
        foundEgg();
        return;
      }
      if (phase !== 'play') return;
      idle = 0;
      // Agarrar una pieza de la bandeja (la más cercana)
      let best = null;
      let bestD = Infinity;
      for (const q of pieces) {
        if (q.used) continue;
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < S * 0.75 && d < bestD) {
          best = q;
          bestD = d;
        }
      }
      if (best && !drag) {
        drag = best;
        best.held = true;
        best.back = null;
        best.id = p.id;
        best.x = p.x;
        best.y = p.y - S * 0.12;
        game.sound('pop');
        return;
      }
      // Tocar el tren, que espera a la entrada: pita.
      const e = trainAt();
      if (toot.hit(p, e.x - S * 1.2, e.y - S * 0.4, e.x + S * 0.45, e.y + S * 0.4)) return;
      // Girar
      const cell = cellAt(p);
      if (cell && cell.loose && !turns.has(cell)) {
        if (turnCell(cell)) {
          turns.set(cell, { t: 0 });
          game.sound('click');
          if (cell.piece === cell.need) good(cell);
        } else if (level.w >= OVER.world && overs < OVER.perPuzzle && t - (cell.okAt ?? -9) > OVER.wait && overTurn(cell)) {
          // Ya estaba bien y la ha vuelto a torcer: hay que mirar antes de tocar.
          overs += 1;
          oversAll += 1;
          turns.set(cell, { t: 0 });
          game.sound('boing');
        }
      }
    },
    move(p) {
      if (drag && drag.id === p.id) {
        drag.x = p.x;
        drag.y = p.y - S * 0.12;
      }
    },
    up(p) {
      speakBtn.pressed = false;
      if (drag && drag.id === p.id) drop();
    },
    key(code, isDown) {
      if (!isDown || phase !== 'play') return;
      if (code === 'Space' || code === 'Enter') {
        const c = puzzle.cells.find((q) => q.loose && q.piece !== q.need);
        if (c && turnCell(c)) {
          turns.set(c, { t: 0 });
          if (c.piece === c.need) good(c);
        }
      }
    },
  };
}
