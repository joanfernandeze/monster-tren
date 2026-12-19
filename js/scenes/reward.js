// Pantalla final: las monedas ganadas caen en la hucha.
import { drawSky, drawPiggy, drawCoin, FONT } from '../draw.js';
import { createFx } from '../fx.js';

export function createReward(game) {
  const { view } = game;
  let earned, dropped, falling, shown, dropT, endT, squash, fx, t, celebrated;

  const piggy = () => ({ x: view.W / 2, y: view.H * 0.6, s: 1.3 });

  function skip() {
    dropped = earned;
    falling = [];
    shown = game.store.state.coins;
  }

  // Al mapa; si hay cromos nuevos para el álbum, antes la fiesta de pegarlos.
  function toMap() {
    const fresh = game.store.checkAlbum();
    if (fresh.length) game.go('album', { fresh });
    else game.go('map');
  }

  return {
    enter({ coins = 0 } = {}) {
      game.music('mini');
      earned = coins;
      shown = game.store.state.coins;
      game.store.addCoins(earned); // se guarda ya
      dropped = 0;
      falling = [];
      dropT = 0;
      endT = 0;
      squash = 0;
      t = 0;
      celebrated = false;
      fx = createFx();
    },
    update(dt) {
      t += dt;
      fx.update(dt);
      squash = Math.max(0, squash - dt);
      const pg = piggy();
      const slotY = pg.y - 85 * pg.s;
      dropT += dt;
      const interval = earned > 30 ? 0.08 : 0.14;
      if (dropped < earned && dropT >= interval) {
        dropT = 0;
        dropped += 1;
        falling.push({ x: pg.x + (Math.random() - 0.5) * 50, y: -40, vy: 0, in: false });
      }
      for (const c of falling) {
        c.vy += 2400 * dt;
        c.y += c.vy * dt;
        if (c.y >= slotY) {
          c.in = true;
          shown += 1;
          squash = 0.12;
          game.sound('coin');
        }
      }
      falling = falling.filter((c) => !c.in);
      if (dropped >= earned && falling.length === 0) {
        if (!celebrated) {
          celebrated = true;
          game.sound('fanfare');
          fx.confetti(view.W, 100);
        }
        endT += dt;
        if (endT > 3) toMap();
      }
    },
    draw(ctx) {
      drawSky(ctx, view.W, view.H);
      const pg = piggy();
      ctx.fillStyle = '#7cb342';
      ctx.fillRect(0, pg.y + 88 * pg.s, view.W, view.H);
      for (const c of falling) drawCoin(ctx, c.x, c.y, 26, t * 10 + c.x);
      drawPiggy(ctx, pg.x, pg.y, pg.s, squash);

      // Contador grande arriba en el centro.
      const text = String(shown);
      ctx.font = `bold 84px ${FONT}`;
      const total = 80 + 16 + ctx.measureText(text).width;
      const x0 = view.W / 2 - total / 2;
      drawCoin(ctx, x0 + 40, 110, 40, t * 2);
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 10;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.strokeText(text, x0 + 96, 114);
      ctx.fillText(text, x0 + 96, 114);
      fx.draw(ctx);
    },
    down() {
      if (dropped < earned || falling.length) skip();
      else toMap();
    },
  };
}
