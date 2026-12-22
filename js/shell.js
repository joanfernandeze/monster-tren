// Lo que comparten todas las pantallas de juego: cartel de «cómo se juega» (con voz y una mano que lo
// enseña), botón de pausa y menú de pausa (seguir, repetir, ayuda, mapa). Envuelve a la pantalla de
// dentro: mientras hay cartel o pausa, el juego se queda quieto.
import { drawButton, hitButton } from './draw.js';
import { INK, comicWord, panel } from './comic.js';
import { tr } from './i18n.js';
import { caption, drawLabelButton, textBlock } from './ui.js';
import { hush } from './voice.js';

const SEEN = 3; // las veces que sale el cartel solo; luego, con el botón de ayuda

// name: nombre de la pantalla (para repetir). cfg:
//   title, help(params), demo(ctx, w, h, t, params): cartel del principio
//   always: el cartel sale siempre (cuando lo que hay que hacer cambia)
//   tip: en vez de cartel, una cartela arriba unos segundos (minijuegos cortos)
//   pause(view): sitio del botón de pausa, si no es arriba a la izquierda
export function withShell(game, name, inner, cfg = {}) {
  const { view } = game;
  const pauseBtn = { x: 0, y: 0, r: 40, color: '#546e7a', icon: 'pause', pressed: false };
  const go = { x: 0, y: 0, r: 74, color: '#43a047', icon: 'play', pulse: true, pressed: false, label: '¡Vamos!' };
  const menu = [
    { id: 'play', r: 92, color: '#43a047', icon: 'play', label: 'Seguir' },
    { id: 'retry', r: 70, color: '#fb8c00', icon: 'retry', label: 'Repetir' },
    { id: 'help', r: 70, color: '#1e88e5', icon: 'help', label: 'Ayuda' },
    { id: 'map', r: 70, color: '#8e24aa', icon: 'map', label: 'Mapa' },
  ].map((b) => ({ x: 0, y: 0, pressed: false, ...b }));
  const touching = new Map(); // dedos que está usando el juego: id → último punto
  let mode = 'play'; // play | card | pause
  let t = 0;
  let cardT = 0;
  let tipT = 0;
  let params = {};

  function layout() {
    const p = cfg.pause ? cfg.pause(view) : { x: view.safe.left + 58, y: 56 };
    pauseBtn.x = p.x;
    pauseBtn.y = p.y;
    const gap = Math.min(230, (view.W - 120) / 4);
    menu.forEach((b, i) => {
      b.x = view.W / 2 + (i - 1.5) * gap;
      b.y = view.H * 0.52;
    });
    const c = cardBox();
    go.x = c.x + c.w - 60;
    go.y = c.y + c.h - 40;
  }

  function cardBox() {
    const w = Math.min(860, view.W - view.safe.left - view.safe.right - 90);
    const h = 560;
    return { x: view.W / 2 - w / 2, y: view.H / 2 - h / 2 + 24, w, h };
  }

  const helpText = () => (cfg.help ? cfg.help(params) : cfg.tip);

  function showHelp() {
    if (cfg.demo) {
      mode = 'card';
      cardT = 0;
    } else {
      mode = 'play';
      tipT = 6;
    }
    if (helpText()) game.speak(helpText());
  }

  function closeCard() {
    game.sound('click');
    hush();
    mode = 'play';
    if (inner.started) inner.started();
  }

  // Al parar, el juego deja de enterarse de los dedos: lo que llevaran se suelta donde esté.
  function letGo() {
    const list = [...touching.values()];
    touching.clear();
    for (const p of list) if (inner.up) inner.up(p);
  }

  function setPause(on, quiet = false) {
    if (on && mode === 'play') {
      letGo();
      hush();
      if (!quiet) game.sound('click');
      for (const b of menu) b.pressed = false;
      mode = 'pause';
      if (inner.paused) inner.paused();
    } else if (!on) {
      game.sound('click');
      mode = 'play';
      if (inner.resumed) inner.resumed();
    }
  }

  function choose(id) {
    if (id === 'play') setPause(false);
    else if (id === 'help') showHelp();
    else {
      game.sound('click');
      if (id === 'retry' && inner.retry) inner.retry(params);
      else if (id === 'retry') game.go(name, params);
      else game.go('map');
    }
  }

  function drawCard(ctx) {
    const c = cardBox();
    const k = Math.min(1, cardT / 0.25);
    const s = 0.7 + 0.3 * (1 - (1 - k) ** 3);
    ctx.save();
    ctx.translate(view.W / 2, view.H / 2);
    ctx.scale(s, s);
    ctx.translate(-view.W / 2, -view.H / 2);
    panel(ctx, c.x, c.y, c.w, c.h, 26, '#fffde7', { shadow: 12, ink: 4 });
    // La viñeta con el ejemplo.
    const vx = c.x + 30;
    const vy = c.y + 62;
    const vw = c.w - 60;
    const vh = 320;
    ctx.save();
    ctx.beginPath();
    ctx.rect(vx, vy, vw, vh);
    ctx.clip();
    ctx.translate(vx, vy);
    cfg.demo(ctx, vw, vh, cardT, params);
    ctx.restore();
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.strokeRect(vx, vy, vw, vh);
    textBlock(ctx, tr(helpText()), c.x + (c.w - 130) / 2 + 6, c.y + c.h - 92, { size: 33, maxW: c.w - 200 });
    ctx.save();
    ctx.translate(view.W / 2, c.y + 8);
    ctx.rotate(-0.03);
    comicWord(ctx, tr(cfg.title), 66, '#ffeb3b', c.w * 0.9);
    ctx.restore();
    drawLabelButton(ctx, go, t);
    ctx.restore();
  }

  function dim(ctx) {
    ctx.fillStyle = 'rgba(20, 16, 40, 0.55)';
    ctx.fillRect(0, 0, view.W, view.H);
  }

  return {
    ...inner,
    enter(p = {}) {
      params = p;
      t = 0;
      touching.clear();
      tipT = 0;
      mode = 'play';
      pauseBtn.pressed = false;
      go.pressed = false;
      inner.enter(p);
      layout();
      const seen = game.store.state.seen[name] || 0;
      if (cfg.demo) {
        if (cfg.always || seen < SEEN) {
          showHelp();
          game.store.sawHelp(name);
        } else if (inner.started) inner.started();
      } else if (cfg.tip && seen < SEEN * 2) {
        showHelp();
        game.store.sawHelp(name);
      }
    },
    exit() {
      hush();
      if (inner.exit) inner.exit();
    },
    resize() {
      if (inner.resize) inner.resize();
      layout();
    },
    shell: () => mode,
    sleep() {
      if (mode === 'play') setPause(true, true);
    },
    update(dt) {
      t += dt;
      if (mode === 'card') cardT += dt;
      if (mode !== 'play') return;
      tipT = inner.tipOver && inner.tipOver() ? 0 : Math.max(0, tipT - dt);
      inner.update(dt);
    },
    draw(ctx) {
      inner.draw(ctx);
      if (tipT > 0) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, tipT * 2);
        caption(ctx, cfg.tip, view.W / 2, 14, { maxW: Math.min(780, view.W * 0.62), from: cfg.tipFrom ? cfg.tipFrom(view) : pauseBtn.x + pauseBtn.r + 16, to: view.W - view.safe.right - 236 });
        ctx.restore();
      }
      if (mode === 'play') drawButton(ctx, pauseBtn, t);
      else if (mode === 'card') {
        dim(ctx);
        drawCard(ctx);
      } else {
        dim(ctx);
        panel(ctx, view.W / 2 - Math.min(500, view.W / 2 - 30), view.H * 0.52 - 200, Math.min(1000, view.W - 60), 390, 40, '#ffffff', { shadow: 12, ink: 4 });
        ctx.save();
        ctx.translate(view.W / 2, view.H * 0.52 - 196);
        ctx.rotate(-0.03);
        comicWord(ctx, tr('Pausa').toUpperCase(), 72, '#ffeb3b');
        ctx.restore();
        for (const b of menu) drawLabelButton(ctx, b, t);
      }
    },
    down(p) {
      if (mode === 'card') {
        go.pressed = true;
        go.id = p.id;
        return;
      }
      if (mode === 'pause') {
        for (const b of menu) {
          if (hitButton(b, p)) {
            b.pressed = true;
            b.finger = p.id;
          }
        }
        return;
      }
      if (hitButton(pauseBtn, p)) {
        pauseBtn.pressed = true;
        pauseBtn.id = p.id;
        return;
      }
      touching.set(p.id, p);
      if (inner.down) inner.down(p);
    },
    move(p) {
      if (mode !== 'play' || (pauseBtn.pressed && pauseBtn.id === p.id)) return;
      if (touching.has(p.id)) touching.set(p.id, p);
      if (inner.move) inner.move(p);
    },
    up(p) {
      if (mode === 'card') {
        // Un toque en cualquier sitio empieza (tras un momento, por si aún venía tocando).
        const was = go.pressed;
        go.pressed = false;
        if (was && cardT > 0.35) closeCard();
        return;
      }
      if (mode === 'pause') {
        const b = menu.find((o) => o.pressed && o.finger === p.id);
        if (!b) return; // un dedo que ya estaba puesto al parar
        b.pressed = false;
        if (!hitButton(b, p)) return;
        choose(b.id);
        return;
      }
      if (pauseBtn.pressed && pauseBtn.id === p.id) {
        pauseBtn.pressed = false;
        if (hitButton(pauseBtn, p)) setPause(true);
        return;
      }
      touching.delete(p.id);
      if (inner.up) inner.up(p);
    },
    key(code, isDown) {
      if (mode === 'card') {
        if (isDown && ['Enter', 'Space', 'Escape'].includes(code)) closeCard();
        return;
      }
      if (code === 'Escape' || code === 'KeyP' && mode === 'pause') {
        if (isDown) setPause(mode !== 'pause');
        return;
      }
      if (mode === 'pause') {
        if (isDown && (code === 'Enter' || code === 'Space')) setPause(false);
        return;
      }
      if (inner.key) inner.key(code, isDown);
    },
  };
}
