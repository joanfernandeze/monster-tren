// Pantalla de inicio: el nombre del juego, el tren elegido en grande y cuatro botones con su nombre:
// jugar (al mapa), trenes, cromos y la zona de padres. La música se enciende y apaga aquí mismo.
import { drawScenery, hitButton, drawCoinCounter, drawHand } from '../draw.js';
import { canBuyAny } from '../save.js';
import { createToot } from '../toot.js';
import { drawTrain } from '../drawTrain.js';
import { TRAINS, getTrain, trainBounds } from '../trains.js';
import { comicWord, stamp } from '../comic.js';
import { drawLabelButton, drawCanBuy } from '../ui.js';
import { tr, getLang } from '../i18n.js';

const LOGO_W = 700;

export function createHome(game) {
  const { view } = game;
  const play = { x: 0, y: 0, r: 118, color: '#43a047', icon: 'play', pulse: true, label: 'Jugar', labelSize: 44, to: 'map' };
  const garage = { x: 0, y: 0, r: 70, color: '#8e24aa', icon: 'garage', label: 'Trenes', to: 'garage' };
  const album = { x: 0, y: 0, r: 70, color: '#fb8c00', icon: 'album', label: 'Cromos', to: 'album' };
  const music = { x: 0, y: 0, r: 44, color: '#00897b', icon: 'music' };
  const parents = { x: 0, y: 0, r: 40, color: '#546e7a', icon: 'parents', label: 'Padres', labelSize: 24, to: 'parents' };
  const all = [play, garage, album, music, parents];
  let t = 0;
  let idle = 0;
  let greeted = false;
  const toot = createToot(game);
  let box = null; // dónde está el tren en pantalla
  const canBuy = () => canBuyAny(game.store.state, TRAINS);

  function layout() {
    const left = view.safe.left;
    const right = view.W - view.safe.right;
    garage.x = left + 104;
    garage.y = 116;
    album.x = left + 104;
    album.y = 318;
    music.x = left + 104;
    music.y = 500;
    parents.x = right - 76;
    parents.y = view.H - 96;
    play.x = right - 236;
    play.y = view.H * 0.5;
  }

  function press(b) {
    game.sound('click');
    if (b === music) {
      // Encender o apagar la música (se recuerda).
      const on = !game.store.state.music;
      game.store.setMusic(on);
      game.setMusicEnabled(on);
    } else {
      game.go(b.to);
    }
  }

  return {
    enter() {
      game.music('menu');
      t = 0;
      idle = 0;
      for (const b of all) b.pressed = false;
      layout();
    },
    resize: layout,
    debug: () => ({ canBuy: canBuy(), garage, box }),
    update(dt) {
      t += dt;
      toot.update(dt);
      idle += dt;
      if (idle > 12) {
        idle = 4;
        game.speak('¡Toca el botón verde para jugar!');
      }
    },
    draw(ctx) {
      const groundY = view.H - 100;
      drawScenery(ctx, view.W, view.H, groundY, t * 40);
      const train = getTrain(game.store.state.selected);
      const b = trainBounds(train);
      const left = view.safe.left + 200;
      const right = play.x - play.r - 36;
      // Con gorro hace falta algo más de sitio bajo el título.
      const hat = game.store.state.hat;
      const cab = train.pieces.find((p) => p.type === 'cabin');
      const tall = hat ? Math.max(b.h, cab.h / 2 - cab.y + cab.w * 0.66) : b.h;
      const scale = Math.min((right - left) / b.w, (groundY - 230) / tall);
      const cx = (left + right) / 2 - ((b.minX + b.maxX) / 2) * scale;
      drawTrain(ctx, train, cx, groundY, scale, { bounce: Math.abs(Math.sin(t * 3)) * 8 + toot.hop(), wheelRot: t * 2, custom: game.store.state.custom[train.id], hat });
      box = [cx + b.minX * scale, groundY - tall * scale, cx + b.maxX * scale, groundY];
      // El título, encima del tren y sin pisar los botones ni las monedas.
      const l0 = garage.x + garage.r + 14;
      const l1 = view.W - view.safe.right - 236;
      const ls = Math.min(1, (l1 - l0) / LOGO_W);
      const half = (LOGO_W * ls) / 2;
      drawLogo(ctx, Math.max(l0 + half, Math.min(l1 - half, (left + right) / 2 + 10)), 112, ls, t);
      const on = game.store.state.music;
      music.icon = on ? 'music' : 'musicoff';
      music.color = on ? '#00897b' : '#90a4ae';
      const news = canBuy();
      garage.pulse = news;
      for (const o of all) drawLabelButton(ctx, o, t);
      if (news) drawCanBuy(ctx, garage, t);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins);
      if (idle > 4) drawHand(ctx, play.x + 40, play.y + 30 + Math.abs(Math.sin(t * 4)) * 18, 1.1);
    },
    down(p) {
      idle = 0;
      if (!greeted) {
        greeted = true;
        if (!all.some((b) => hitButton(b, p))) game.speak('¡Turbo Chu Chu!');
      }
      for (const b of all) b.pressed = hitButton(b, p);
      if (box && !all.some((b) => b.pressed)) toot.hit(p, ...box);
    },
    up(p) {
      const b = all.find((o) => o.pressed && hitButton(o, p));
      for (const o of all) o.pressed = false;
      if (b) press(b);
    },
    key(code, isDown) {
      if (isDown && (code === 'Enter' || code === 'Space')) press(play);
    },
  };
}

// El logotipo, en dos líneas inclinadas. s: tamaño.
export function drawLogo(ctx, x, y, s, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.045 + Math.sin(t * 1.6) * 0.008);
  ctx.scale(s, s);
  stamp(ctx, `logo|${getLang()}`, 0, 0, [-380, -120, 380, 130], (c) => {
    c.save();
    c.translate(-40, -46);
    comicWord(c, tr('TURBO'), 104, '#ffeb3b');
    c.restore();
    c.save();
    c.translate(40, 48);
    comicWord(c, tr('CHU CHU'), 104, '#ff5252', 600);
    c.restore();
  }, { w: 6 });
  ctx.restore();
}
