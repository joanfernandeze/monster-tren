// Un juego de mentira, sin navegador, para mover las pantallas de verdad desde las pruebas.
import { view } from '../../js/view.js';
import { createStore } from '../../js/save.js';
import { TRAIN_IDS, TRAINS } from '../../js/trains.js';
import { createScenes } from '../../js/scenes/index.js';
import { restFirst } from '../../js/scenes/rest.js';

const seen = { run: 9, numbers: 9, cookie: 9, rails: 9, build: 99, wash: 99, fuel: 99, catch: 99, wheels: 99, chest: 99, paint: 99 };

export function newGame(saved = {}) {
  const mem = { 'monstertren.v1': JSON.stringify({ ver: 2, stars: {}, seen, ...saved }) };
  const storage = { getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } };
  const spoken = [];
  const none = () => {};
  let current = null;
  let name = null;
  let finger = 100;
  const game = {
    view, store: createStore(storage, TRAIN_IDS, TRAINS), sound: none, music: none, horn: none, setMusicEnabled: none,
    setVolumes: none, applyLang: none, hush: none, speak: (t) => spoken.push(t), level: null, lastResult: null, played: 0,
    rested() { game.played = 0; },
    go(to, p = {}) {
      if (restFirst(to, p, game.store.state.rest, game.played)) to = 'rest';
      if (current && current.exit) current.exit();
      name = to;
      current = scenes[to];
      if (current.enter) current.enter(p);
    },
  };
  const scenes = createScenes(game);
  const me = {
    game, spoken,
    get scene() { return current; },
    get name() { return name; },
    get coins() { return game.store.state.coins; },
    go(to, p, level = null) {
      game.level = level;
      game.go(to, p);
      if (current.shell && current.shell() === 'card') {
        me.step(1);
        me.tap(1, 1);
      }
    },
    step(s) { for (let i = 0; i < s * 60; i++) if (current.update) current.update(1 / 60); },
    until(ok, max = 60) { for (let i = 0; i < max * 60 && !ok(current.debug()); i++) current.update(1 / 60); },
    down: (id, x, y) => current.down({ id, x, y }),
    move: (id, x, y) => current.move({ id, x, y }),
    up: (id, x, y) => current.up({ id, x, y }),
    tap(x, y) {
      finger += 1;
      me.down(finger, x, y);
      me.up(finger, x, y);
    },
    drag(x0, y0, x1, y1) {
      finger += 1;
      me.down(finger, x0, y0);
      me.move(finger, x1, y1);
      me.up(finger, x1, y1);
    },
    // Menú de pausa: 0 seguir, 1 repetir, 2 ayuda, 3 mapa.
    menu(i) {
      const gap = Math.min(230, (view.W - 120) / 4);
      me.tap(view.W / 2 + (i - 1.5) * gap, view.H * 0.52);
    },
    pause: () => current.key('Escape', true),
  };
  return me;
}
