// Hora de descansar: si los padres han puesto un tiempo, al volver al mapa el tren está dormido.
// No corta nada a medias. Para seguir, hay que pasar por el candado de los mayores.
import { drawButton, drawScenery, hitButton, circle, starPath } from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { getTrain, trainBounds } from '../trains.js';
import { comicWord } from '../comic.js';
import { caption, drawPill } from '../ui.js';
import { tr } from '../i18n.js';

const TEXT = '¡Qué bien hemos jugado! El tren tiene sueño. ¡Hasta luego!';

// ¿Toca descansar antes de ir a esa pantalla? Solo entre una parada y otra, nunca a media.
export function restFirst(name, params, minutes, played) {
  const between = name === 'map' || name === 'numhome' || (name === 'numbers' && !!params.free);
  return between && minutes > 0 && played >= minutes * 60;
}

export function createRest(game) {
  const { view } = game;
  const parents = { x: 0, y: 0, r: 44, color: '#546e7a', icon: 'parents', pressed: false };
  let t = 0;

  function layout() {
    parents.x = view.W - view.safe.right - 80;
    parents.y = view.H - 104;
  }

  return {
    enter() {
      game.music(null);
      t = 0;
      parents.pressed = false;
      layout();
      game.speak(TEXT);
    },
    exit() {
      game.hush();
    },
    resize: layout,
    update(dt) {
      t += dt;
    },
    draw(ctx) {
      const groundY = view.H - 110;
      drawScenery(ctx, view.W, view.H, groundY, 0);
      const train = getTrain(game.store.state.selected);
      const b = trainBounds(train);
      const s = Math.min((view.W * 0.5) / b.w, 300 / b.h);
      const breath = Math.sin(t * 1.6) * 3;
      drawTrain(ctx, train, view.W / 2 - ((b.minX + b.maxX) / 2) * s, groundY, s, { bounce: breath, custom: game.store.state.custom[train.id], hat: game.store.state.hat });
      // Noche
      ctx.fillStyle = 'rgba(16, 20, 70, 0.62)';
      ctx.fillRect(0, 0, view.W, view.H);
      circle(ctx, view.W * 0.87, 210, 62, '#fff9c4');
      circle(ctx, view.W * 0.87 + 26, 192, 52, '#2c4a7c');
      ctx.fillStyle = '#fff9c4';
      for (let i = 0; i < 14; i++) {
        const a = 0.5 + 0.5 * Math.sin(t * 2 + i * 1.7);
        ctx.globalAlpha = 0.35 + 0.6 * a;
        starPath(ctx, ((i * 197) % 1000) / 1000 * view.W, 150 + ((i * 83) % 190), 6 + (i % 3) * 3);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      const zx = view.W / 2 + (b.maxX - (b.minX + b.maxX) / 2) * s;
      for (let i = 0; i < 3; i++) {
        const k = (t * 0.35 + i / 3) % 1;
        ctx.save();
        ctx.globalAlpha = Math.sin(k * Math.PI);
        ctx.translate(zx + k * 90, groundY - b.h * s - k * 130);
        ctx.rotate(-0.2 + k * 0.4);
        comicWord(ctx, 'Z', 34 + k * 34, '#ffffff');
        ctx.restore();
      }
      caption(ctx, TEXT, view.W / 2, 34, { size: 38, maxW: Math.min(900, view.W - 80) });
      drawButton(ctx, parents, t);
      drawPill(ctx, tr('Padres'), parents.x, parents.y + parents.r, 24);
    },
    down(p) {
      parents.pressed = hitButton(parents, p);
    },
    up(p) {
      const was = parents.pressed;
      parents.pressed = false;
      if (was && hitButton(parents, p)) {
        game.sound('click');
        game.go('parents', { next: 'seguir' });
      }
    },
    key(code, isDown) {
      if (isDown && code === 'Escape') game.go('home');
    },
  };
}
