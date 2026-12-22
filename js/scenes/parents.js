// Zona de padres: ajustes, lo que ha aprendido, privacidad y, en la app de Android, apoyar el juego.
// Se entra resolviendo una multiplicación. Es sobria a propósito: aquí no hay nada para los niños.
import { FONT, circle } from '../draw.js';
import { INK, inked, panel } from '../comic.js';
import { drawTextButton, fitFont, inRect, textBlock } from '../ui.js';
import { getLang, tr } from '../i18n.js';
import { getTrain, trainBounds } from '../trains.js';
import { drawHat, drawSticker, drawTrain } from '../drawTrain.js';
import { SUPPORT, SUPPORT_IDS, GIFT_TRAIN, GOLD_HAT, SHINY_STICKERS } from '../support.js';
import { LEVELS, totalStars } from '../levels.js';
import { isLearned, MAX_NUM } from '../counting.js';
import { shop, buySupport, refreshShop, openPage, rateGame, shareGame } from '../bridge.js';

const PRIVACY = { es: 'https://joanfernandeze.github.io/monster-tren/privacidad.html', en: 'https://joanfernandeze.github.io/monster-tren/privacy.html' };
const STORE = 'https://play.google.com/store/apps/details?id=io.github.joanfernandeze.turbochuchu';
const GREY = '#eceff1';
const DARK = '#37474f';
const BLUE = '#90caf9';
const RESTS = [0, 15, 30, 45];
const THANKS = {
  hat: '¡Muchas gracias! El gorro de oro ya está en el taller de pintura.',
  stickers: '¡Muchas gracias! El gorro y las pegatinas ya están en el taller de pintura.',
  train: '¡Muchas gracias! El Tren cafetero ya está en Trenes.',
};

export function createParents(game) {
  const { view, store } = game;
  let mode = 'gate'; // gate | main | wipe | licenses
  let next = null; // qué hacer tras el candado ('seguir': seguir jugando después del descanso)
  let tab = 'ajustes';
  let quiz = { a: 7, b: 8 };
  let typed = '';
  let wrong = 0;
  let wrongT = 0;
  let buttons = [];
  let area = { x: 0, y: 0, w: 0, h: 0 };
  let t = 0;
  let drawnShop = '';
  let had = 0; // cuántos cafés había al mirar la última vez
  let thanks = ''; // qué decir justo después de un café

  const add = (id, text, x, y, w, h, o = {}) => buttons.push({ id, text, x, y, w, h, color: GREY, size: 30, ...o });

  function newQuiz() {
    quiz = { a: 6 + Math.floor(Math.random() * 4), b: 3 + Math.floor(Math.random() * 7) };
    typed = '';
  }

  function layout() {
    buttons = [];
    const left = view.safe.left + 24;
    const right = view.W - view.safe.right - 24;
    add('salir', '✕', right - 74, 20, 74, 74, { color: '#ffffff', size: 40 });
    if (mode === 'gate') {
      const w = 420;
      const x = view.W / 2 + 10;
      const kw = (w - 24) / 3;
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', 'OK'].forEach((k, i) => {
        add(`k${k}`, k, x + (i % 3) * (kw + 12), 186 + Math.floor(i / 3) * 116, kw, 104, { size: 46, color: k === 'OK' ? '#a5d6a7' : GREY });
      });
      return;
    }
    const tabs = [['ajustes', 'Ajustes'], ['progreso', 'Progreso'], ...(shop.cafes ? [['apoyar', 'Apoyar']] : []), ['info', 'Privacidad']];
    tabs.forEach(([id, text], i) => add(`tab_${id}`, text, left, 112 + i * 100, 210, 84, { color: tab === id ? BLUE : GREY }));
    area = { x: left + 234, y: 112, w: right - left - 234, h: view.H - 112 - 24 };
    const { x, y, w, h } = area;
    if (mode === 'wipe') {
      add('borrar_si', 'Sí, borrar todo', x + 30, y + h - 120, w / 2 - 45, 88, { color: '#ef9a9a' });
      add('atras', 'No, volver', x + w / 2 + 15, y + h - 120, w / 2 - 45, 88);
      return;
    }
    if (mode === 'licenses') {
      add('atras', 'Volver', x + w / 2 - 120, y + h - 104, 240, 76);
      return;
    }
    const s = store.state;
    if (tab === 'ajustes') {
      const bx = x + 250;
      const bw = w - 280;
      const row = (i) => y + 22 + i * 111;
      const half = (bw - 14) / 2;
      add('lang_es', 'Español', bx, row(0), half, 76, { color: getLang() === 'es' ? BLUE : GREY });
      add('lang_en', 'English', bx + half + 14, row(0), half, 76, { color: getLang() === 'en' ? BLUE : GREY });
      ['music', 'sfx', 'voice'].forEach((k, i) => {
        add(`menos_${k}`, '−', bx, row(i + 1), 84, 76, { size: 48 });
        add(`mas_${k}`, '+', bx + bw - 84, row(i + 1), 84, 76, { size: 48 });
      });
      const q = (bw - 42) / 4;
      RESTS.forEach((m, i) => add(`rest_${m}`, m ? `${m} min` : 'Nunca', bx + i * (q + 14), row(4), q, 76, { color: s.rest === m ? BLUE : GREY, size: 28 }));
    } else if (tab === 'progreso') {
      if (shop.inApp) {
        const bw = (w - 60 - 32) / 3;
        add('opinar', 'Opinar en Google Play', x + 30, y + h - 92, bw, 68, { size: 26 });
        add('compartir', 'Compartir el juego', x + 46 + bw, y + h - 92, bw, 68, { size: 26 });
        add('borrar', 'Borrar el progreso', x + 62 + 2 * bw, y + h - 92, bw, 68, { size: 26 });
      } else add('borrar', 'Borrar el progreso', x + w - 330, y + h - 92, 300, 68, { size: 26 });
    } else if (tab === 'apoyar') {
      const cw = (w - 60 - 32) / 3;
      const top = Math.max(-1, ...s.support.map((id) => SUPPORT_IDS.indexOf(id)));
      SUPPORT.forEach((p, i) => {
        const owned = i <= top; // cada café incluye los regalos de los anteriores
        const price = shop.prices[p.id];
        add(`buy_${p.id}`, s.support.includes(p.id) ? '¡Gracias!' : owned ? 'Ya lo tenéis' : price || '…', x + 30 + i * (cw + 16), y + h - 150, cw, 74, {
          color: owned ? '#c8e6c9' : price ? '#ffe082' : GREY, off: !price && !owned, size: 32, dead: owned || !price,
        });
      });
      add('restaurar', 'Recuperar lo comprado', x + w / 2 - 180, y + h - 62, 360, 52, { size: 24 });
    } else {
      const half = (w - 80) / 2;
      add('privacidad', 'Leer la política de privacidad', x + 30, y + h - 104, half, 76, { size: 26 });
      add('licencias', 'Licencias', x + 50 + half, y + h - 104, half, 76, { size: 26 });
    }
  }

  const level5 = (k) => (k === 'music' && !store.state.music ? 0 : Math.round(store.state.vol[k] * 5));

  function setVolume(k, d) {
    const v = Math.max(0, Math.min(5, level5(k) + d));
    if (k === 'music') {
      const on = v > 0;
      if (on !== store.state.music) {
        store.setMusic(on);
        game.setMusicEnabled(on);
      }
      if (on) store.setOption('music', v / 5);
    } else {
      store.setOption(k, v / 5);
    }
    game.setVolumes(store.state.vol);
    if (k === 'voice') game.speak('¡Turbo Chu Chu!');
    else if (k === 'sfx') game.sound('coin');
  }

  function leave() {
    game.sound('click');
    game.go('home');
  }

  function open() {
    if (next === 'seguir') {
      game.rested();
      game.go('map');
      return;
    }
    mode = 'main';
    layout();
  }

  function press(id) {
    if (id === 'salir') {
      if (mode === 'wipe' || mode === 'licenses') {
        mode = 'main';
        layout();
        game.sound('click');
      } else leave();
      return;
    }
    if (mode === 'gate') {
      const k = id.slice(1);
      game.sound('click');
      if (k === '⌫') typed = typed.slice(0, -1);
      else if (k !== 'OK') typed = (typed + k).slice(0, 3);
      else if (typed) {
        if (Number(typed) === quiz.a * quiz.b) open();
        else {
          wrong += 1;
          wrongT = 1.6;
          if (wrong >= 3) game.go('home');
          else newQuiz();
        }
      }
      return;
    }
    const [what, ...rest] = id.split('_');
    const arg = rest.join('_');
    if (what === 'menos' || what === 'mas') {
      setVolume(arg, what === 'mas' ? 1 : -1);
      return;
    }
    game.sound('click');
    if (what === 'tab') {
      tab = arg;
      mode = 'main';
      if (tab === 'apoyar') refreshShop();
    } else if (what === 'lang') {
      store.setOption('lang', arg);
      game.applyLang();
      game.speak('¡Turbo Chu Chu!');
    } else if (what === 'rest') {
      store.setOption('rest', Number(arg));
      game.rested();
    } else if (id === 'borrar') mode = 'wipe';
    else if (id === 'borrar_si') {
      store.reset();
      mode = 'main';
    } else if (id === 'atras') mode = 'main';
    else if (id === 'privacidad') openPage(PRIVACY[getLang()]);
    else if (id === 'licencias') mode = 'licenses';
    else if (what === 'buy') buySupport(arg);
    else if (id === 'restaurar') refreshShop();
    else if (id === 'opinar') rateGame();
    else if (id === 'compartir') shareGame(`${tr('Turbo Chu Chu, un juego de trenes para niños pequeños. Sin anuncios.')} ${STORE}`);
    layout();
  }

  // ---------- Dibujo ----------
  function label(ctx, text, x, y, { size = 30, weight = 700, color = DARK, maxW = 1000, align = 'left' } = {}) {
    fitFont(ctx, text, size, maxW, weight);
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function drawGate(ctx) {
    const cx = view.W / 2 - 220;
    textBlock(ctx, tr('Solo para mayores.'), cx, 214, { size: 40, maxW: 380, weight: 900 });
    textBlock(ctx, tr('Resuelve la cuenta para entrar.'), cx, 300, { size: 28, maxW: 360, color: DARK });
    label(ctx, `${quiz.a} × ${quiz.b} =`, cx, 400, { size: 66, weight: 900, align: 'center', color: INK });
    panel(ctx, cx - 90, 452, 180, 92, 16, '#ffffff', { shadow: 0, ink: 3 });
    label(ctx, typed || ' ', cx, 500, { size: 58, weight: 900, align: 'center', color: INK });
    if (wrongT > 0) label(ctx, tr('No es correcto. Prueba con esta.'), cx, 592, { size: 26, align: 'center', color: '#c62828', maxW: 380 });
  }

  function drawSettings(ctx) {
    const { x, y } = area;
    const rows = ['Idioma', 'Música', 'Efectos', 'Voz', 'Descanso cada'];
    rows.forEach((r, i) => label(ctx, tr(r), x + 30, y + 60 + i * 111, { size: 32, maxW: 210 }));
    for (const k of ['music', 'sfx', 'voice']) {
      const a = buttons.find((b) => b.id === `menos_${k}`);
      const b = buttons.find((o) => o.id === `mas_${k}`);
      const x0 = a.x + a.w + 22;
      const w = (b.x - 22 - x0) / 5;
      const n = level5(k);
      for (let i = 0; i < 5; i++) {
        const h = 22 + i * 10;
        ctx.fillStyle = i < n ? '#1e88e5' : '#cfd8dc';
        ctx.fillRect(x0 + i * w + 5, a.y + 68 - h, w - 10, h);
      }
    }
  }

  function drawProgress(ctx) {
    const { x, y, w } = area;
    const s = store.state;
    const cards = [
      [`${Object.values(s.stars).filter(Boolean).length} / ${LEVELS.length}`, 'Paradas hechas'],
      [String(totalStars(s.stars)), 'Estrellas'],
      [String(s.stats.cookiesOk), 'Galletas a la primera'],
      [String(s.stats.rails), 'Vías construidas'],
    ];
    const cw = (w - 60 - 48) / 4;
    cards.forEach(([n, text], i) => {
      const cx = x + 30 + i * (cw + 16);
      panel(ctx, cx, y + 24, cw, 130, 14, '#ffffff', { shadow: 0, ink: 2 });
      label(ctx, n, cx + cw / 2, y + 72, { size: 46, weight: 900, align: 'center', color: INK, maxW: cw - 16 });
      label(ctx, tr(text), cx + cw / 2, y + 122, { size: 23, align: 'center', maxW: cw - 14 });
    });
    label(ctx, tr('Números que ya conoce'), x + 30, y + 194, { size: 30, weight: 800 });
    const per = 10;
    const size = Math.min(66, (w - 60) / per - 8);
    for (let i = 1; i <= MAX_NUM; i++) {
      const bx = x + 30 + ((i - 1) % per) * (size + 8);
      const by = y + 222 + Math.floor((i - 1) / per) * (size + 8);
      const hits = s.count.nums[i] || 0;
      const done = isLearned(s.count.nums, i);
      panel(ctx, bx, by, size, size, 10, done ? '#a5d6a7' : hits ? '#fff59d' : '#ffffff', { shadow: 0, ink: 2 });
      label(ctx, String(i), bx + size / 2, by + size / 2 + 2, { size: size * 0.5, weight: 900, align: 'center', color: INK });
    }
    const ly = y + 222 + 2 * (size + 8) + 26;
    [['#a5d6a7', 'Lo sabe'], ['#fff59d', 'Lo está aprendiendo'], ['#ffffff', 'Aún no ha salido']].forEach(([c, text], i) => {
      const lx = x + 30 + i * ((w - 60) / 3);
      panel(ctx, lx, ly - 13, 26, 26, 6, c, { shadow: 0, ink: 2 });
      label(ctx, tr(text), lx + 38, ly, { size: 24, maxW: (w - 60) / 3 - 50 });
    });
    label(ctx, tr('También practica formas, colores, tamaños, series y orientación.'), x + 30, ly + 48, { size: 24, maxW: w - 60 });
  }

  function drawSupport(ctx) {
    const { x, y, w, h } = area;
    textBlock(ctx, tr('El juego es gratis y está completo. Si os gusta y queréis ayudar a que crezca, podéis invitarnos a un café.'), x + w / 2, y + 64, { size: 27, maxW: w - 50, color: DARK });
    const cw = (w - 60 - 32) / 3;
    const top = y + 126;
    const ch = h - 126 - 222;
    SUPPORT.forEach((p, i) => {
      const cx = x + 30 + i * (cw + 16) + cw / 2;
      panel(ctx, cx - cw / 2, top, cw, ch, 16, '#ffffff', { shadow: 0, ink: 2 });
      label(ctx, tr(p.title), cx, top + 32, { size: 29, weight: 900, align: 'center', color: INK, maxW: cw - 16 });
      const gy = top + ch * 0.44;
      if (p.gift === 'hat') inked(ctx, cx - 80, gy - 90, cx + 80, gy + 60, (c) => drawHat(c, GOLD_HAT, cx, gy + 40, 110), { w: 3 });
      if (p.gift === 'stickers') {
        const r = Math.min(76, cw / 3.4);
        inked(ctx, cx - cw / 2, gy - 70, cx + cw / 2, gy + 70, (c) => SHINY_STICKERS.forEach((k, j) => drawSticker(c, k, cx + (j - 1) * r * 1.08, gy, r)), { w: 3 });
      }
      if (p.gift === 'train') {
        const tr0 = getTrain(GIFT_TRAIN);
        const b = trainBounds(tr0);
        const s = Math.min((cw - 24) / b.w, (ch * 0.44) / b.h);
        drawTrain(ctx, tr0, cx - ((b.minX + b.maxX) / 2) * s, gy + (b.h * s) / 2, s);
      }
      textBlock(ctx, tr(p.thanks), cx, top + ch - (cw < 240 ? 48 : 34), { size: 22, maxW: cw - 20, color: DARK });
    });
    const status = {
      offline: 'No se puede conectar con Google Play. Prueba más tarde.', buying: 'Esperando a Google Play…', pending: 'El pago está pendiente.',
      cancelled: 'No se ha cobrado nada.', error: 'Algo ha fallado. No se ha completado la compra.',
    }[shop.status];
    textBlock(ctx, tr(status || thanks || 'Un solo pago, sin suscripciones. El regalo es para la cuenta de Google de este aparato.'), x + w / 2, y + h - 186, { size: thanks && !status ? 26 : 22, maxW: w - 60, color: thanks && !status ? '#2e7d32' : DARK });
  }

  function drawInfo(ctx) {
    const { x, y, w } = area;
    const items = [
      'Sin anuncios y sin cuentas.',
      'No recoge ni envía ningún dato.',
      'El progreso se guarda solo en este aparato.',
      'Funciona sin conexión.',
      ...(shop.cafes ? ['Si apoyáis el juego, el pago lo gestiona Google Play. El juego solo sabe qué regalo os toca.'] : []),
    ];
    label(ctx, 'Turbo Chu Chu', x + 30, y + 52, { size: 42, weight: 900, color: INK });
    if (shop.inApp) label(ctx, `${tr('Versión')} ${shop.version}`, x + w - 30, y + 52, { size: 24, align: 'right' });
    let yy = y + 118;
    for (const it of items) {
      circle(ctx, x + 42, yy, 7, '#1e88e5');
      const text = tr(it);
      ctx.font = `700 28px ${FONT}`;
      const lines = Math.ceil(ctx.measureText(text).width / (w - 110));
      textBlock(ctx, text, x + 66, yy + (lines - 1) * 17, { size: 28, maxW: w - 100, color: DARK, align: 'left' });
      yy += 26 + lines * 34;
    }
  }

  function drawWipe(ctx) {
    const { x, y, w, h } = area;
    textBlock(ctx, tr('¿Borrar todo el progreso?'), x + w / 2, y + 90, { size: 42, maxW: w - 60, weight: 900 });
    textBlock(ctx, tr('Se borran las estrellas, las monedas, los trenes y los cromos de este aparato. No se puede deshacer.'), x + w / 2, y + h * 0.42, { size: 30, maxW: w - 100, color: DARK });
  }

  function drawLicenses(ctx) {
    const { x, y, w } = area;
    label(ctx, tr('Licencias'), x + 30, y + 52, { size: 42, weight: 900, color: INK });
    const lines = [
      'Los dibujos, la música y los efectos están hechos para este juego.',
      'Las voces están creadas con inteligencia artificial:',
      '· Chatterbox, de Resemble AI (licencia MIT).',
      '· Kokoro-82M, de hexgrad (licencia Apache 2.0).',
      'Letra Comic Neue, de The Comic Neue Project Authors (licencia OFL 1.1).',
    ];
    lines.forEach((l, i) => textBlock(ctx, tr(l), x + 30, y + 118 + i * 70, { size: 27, maxW: w - 60, color: DARK, align: 'left' }));
  }

  return {
    enter(p = {}) {
      game.music('menu');
      next = p.next || null;
      mode = 'gate';
      tab = p.tab || 'ajustes';
      wrong = 0;
      wrongT = 0;
      t = 0;
      thanks = '';
      had = store.state.support.length;
      newQuiz();
      layout();
      game.speak('Solo para mayores.');
    },
    exit() {
      game.hush();
    },
    resize: layout,
    debug: () => ({ mode, quiz, buttons, tab, thanks }),
    update(dt) {
      t += dt;
      wrongT = Math.max(0, wrongT - dt);
      // Los precios y lo comprado llegan de la app cuando quieren.
      const now = shop.status + JSON.stringify(shop.prices) + store.state.support.join();
      if (now !== drawnShop) {
        drawnShop = now;
        const { support } = store.state;
        if (support.length > had && shop.status === 'ready') {
          const last = SUPPORT.reduce((a, p) => (support.includes(p.id) ? p : a), null);
          thanks = last ? THANKS[last.gift] : '';
        }
        had = support.length;
        layout();
      }
    },
    draw(ctx) {
      ctx.fillStyle = '#dfe6ea';
      ctx.fillRect(0, 0, view.W, view.H);
      label(ctx, tr('Zona de padres'), view.safe.left + 30, 60, { size: 44, weight: 900, color: INK, maxW: view.W - 200 });
      if (mode === 'gate') drawGate(ctx);
      else {
        panel(ctx, area.x, area.y, area.w, area.h, 18, '#f7f9fa', { shadow: 0, ink: 2.5 });
        if (mode === 'wipe') drawWipe(ctx);
        else if (mode === 'licenses') drawLicenses(ctx);
        else if (tab === 'ajustes') drawSettings(ctx);
        else if (tab === 'progreso') drawProgress(ctx);
        else if (tab === 'apoyar') drawSupport(ctx);
        else drawInfo(ctx);
      }
      for (const b of buttons) drawTextButton(ctx, b, t);
    },
    down(p) {
      for (const b of buttons) b.pressed = !b.dead && inRect(b, p, 4);
    },
    up(p) {
      const b = buttons.find((o) => o.pressed && inRect(o, p, 12));
      for (const o of buttons) o.pressed = false;
      if (b) press(b.id);
    },
    key(code, isDown) {
      if (!isDown) return;
      if (code === 'Escape') press('salir');
      else if (mode === 'gate') {
        const m = code.match(/^(?:Digit|Numpad)(\d)$/);
        if (m) press(`k${m[1]}`);
        else if (code === 'Backspace') press('k⌫');
        else if (code === 'Enter' || code === 'NumpadEnter') press('kOK');
      }
    },
  };
}
