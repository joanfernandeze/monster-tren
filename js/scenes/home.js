// Pantalla de inicio: el tren elegido en grande, botón de jugar, botón del garaje y botón de la música.
import { drawScenery, drawButton, hitButton, drawCoinCounter } from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { getTrain, trainBounds } from '../trains.js';

export function createHome(game) {
  const { view } = game;
  const play = { x: 0, y: 0, r: 110, color: '#43a047', icon: 'play', pulse: true, pressed: false };
  const garage = { x: 0, y: 0, r: 72, color: '#8e24aa', icon: 'garage', pressed: false };
  const musicBtn = { x: 0, y: 0, r: 54, color: '#00897b', icon: 'music', pressed: false };
  const albumBtn = { x: 0, y: 0, r: 72, color: '#fb8c00', icon: 'album', pressed: false };
  const numBtn = { x: 0, y: 0, r: 82, color: '#1e88e5', icon: '123', pressed: false };
  let t = 0;

  function layout() {
    play.x = view.W - view.safe.right - 190;
    play.y = view.H * 0.38;
    numBtn.x = play.x;
    numBtn.y = play.y + 228;
    garage.x = view.safe.left + 100;
    garage.y = 100;
    musicBtn.x = garage.x + 160;
    musicBtn.y = 100;
    albumBtn.x = garage.x;
    albumBtn.y = 270;
  }

  // Jugar lleva al mapa de vías, donde se elige qué vía.
  function startGame() {
    game.sound('click');
    game.go('map');
  }

  return {
    enter() {
      game.music('menu');
      t = 0;
      layout();
    },
    resize: layout,
    update(dt) {
      t += dt;
    },
    draw(ctx) {
      const groundY = view.H - 110;
      drawScenery(ctx, view.W, view.H, groundY, t * 40);
      const train = getTrain(game.store.state.selected);
      const b = trainBounds(train);
      const left = view.safe.left + 40;
      const right = play.x - play.r - 40;
      const scale = Math.min((right - left) / b.w, (groundY - 160) / b.h);
      const cx = (left + right) / 2 - ((b.minX + b.maxX) / 2) * scale;
      drawTrain(ctx, train, cx, groundY, scale, { bounce: Math.abs(Math.sin(t * 3)) * 8, wheelRot: t * 2, custom: game.store.state.custom[train.id], hat: game.store.state.hat });
      drawButton(ctx, play, t);
      drawButton(ctx, garage, t);
      drawButton(ctx, albumBtn, t);
      drawButton(ctx, numBtn, t);
      const on = game.store.state.music;
      musicBtn.icon = on ? 'music' : 'musicoff';
      musicBtn.color = on ? '#00897b' : '#90a4ae';
      drawButton(ctx, musicBtn, t);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins);
    },
    down(p) {
      if (hitButton(play, p)) play.pressed = true;
      else if (hitButton(garage, p)) garage.pressed = true;
      else if (hitButton(musicBtn, p)) musicBtn.pressed = true;
      else if (hitButton(albumBtn, p)) albumBtn.pressed = true;
      else if (hitButton(numBtn, p)) numBtn.pressed = true;
    },
    up(p) {
      if (play.pressed && hitButton(play, p)) startGame();
      else if (garage.pressed && hitButton(garage, p)) {
        game.sound('click');
        game.go('garage');
      }
      if (musicBtn.pressed && hitButton(musicBtn, p)) {
        // Encender o apagar la música (se recuerda).
        const on = !game.store.state.music;
        game.store.setMusic(on);
        game.setMusicEnabled(on);
        game.sound('click');
      }
      if (albumBtn.pressed && hitButton(albumBtn, p)) {
        game.sound('click');
        game.go('album');
      }
      play.pressed = false;
      garage.pressed = false;
      musicBtn.pressed = false;
      if (numBtn.pressed && hitButton(numBtn, p)) {
        game.sound('click');
        game.go('numhome');
      }
      albumBtn.pressed = false;
      numBtn.pressed = false;
    },
    key(code, isDown) {
      if (isDown && (code === 'Enter' || code === 'Space')) startGame();
    },
  };
}
