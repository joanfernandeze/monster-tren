import { createHome } from './home.js';
import { createGarage } from './garage.js';
import { createBuild } from './build.js';
import { createPaint, paintTipFrom } from './paint.js';
import { createRun } from './run.js';
import { createWash } from './wash.js';
import { createFuel } from './fuel.js';
import { createCatch } from './catch.js';
import { createWheels } from './wheels.js';
import { createChest } from './chest.js';
import { createReward } from './reward.js';
import { createMap } from './map.js';
import { createAlbum } from './album.js';
import { createNumHome } from './numhome.js';
import { createNumbers } from './numbers.js';
import { createCookie } from './cookie.js';
import { createRails } from './rails.js';
import { createParents } from './parents.js';
import { createRest } from './rest.js';
import { withShell } from '../shell.js';
import { demoRun, demoCookie, demoNumbers, demoRails } from '../demos.js';
import { MODES, MODE_HELP } from '../cookies.js';
import { RAIL_WORLDS, railHelp } from '../rails.js';
import { currentLevel } from '../mission.js';

export function createScenes(game) {
  const cookieMode = () => MODES[currentLevel(game, 'cookie').w];
  const railLevel = () => currentLevel(game, 'rails');
  const shell = (name, inner, cfg) => withShell(game, name, inner, cfg);
  return {
    home: createHome(game),
    garage: createGarage(game),
    map: createMap(game),
    album: createAlbum(game),
    numhome: createNumHome(game),
    reward: createReward(game),
    parents: createParents(game),
    rest: createRest(game),
    // Las cuatro pantallas de la campaña, con su cartel
    run: shell('run', createRun(game), {
      title: '¡A TODA MÁQUINA!', help: () => 'Toca la flecha para saltar. Toca la bocina para apartar a los animales.', demo: demoRun(game),
    }),
    cookie: shell('cookie', createCookie(game), {
      title: '¡CAÑÓN DE GALLETAS!', help: () => MODE_HELP[cookieMode()], demo: demoCookie(cookieMode), always: true,
    }),
    numbers: shell('numbers', createNumbers(game), {
      title: '¡TREN DE LOS NÚMEROS!', help: () => 'Escucha la pregunta y toca el número.', demo: demoNumbers(),
    }),
    rails: shell('rails', createRails(game), {
      title: '¡CONSTRUYE LA VÍA!', help: () => railHelp(RAIL_WORLDS[railLevel().w]), demo: demoRails(railLevel, game), always: true,
    }),
    // Los pasos del viaje en tren, con una cartela que dice qué hacer
    build: shell('build', createBuild(game), { tip: '¡Monta tu tren! Arrastra cada pieza a su sitio.', pause: (v) => ({ x: v.W / 2 - Math.min(420, v.W * 0.31) - 46, y: 56 }) }),
    paint: shell('paint', createPaint(game), { tip: '¡Píntalo! Elige un color y toca una pieza.', pause: (v) => ({ x: v.safe.left + 306, y: 56 }), tipFrom: (v) => paintTipFrom(game, v) }),
    wash: shell('wash', createWash(game), { tip: '¡Cuánto barro! Mueve el cepillo para limpiar el tren.' }),
    fuel: shell('fuel', createFuel(game), { tip: 'Engancha una manguera al tren y mantén pulsado el botón rojo.' }),
    catch: shell('catch', createCatch(game), { tip: 'Mueve el vagón y atrapa todo lo que cae.' }),
    wheels: shell('wheels', createWheels(game), { tip: '¡Ruedas nuevas! Arrastra cada una a su sitio.' }),
    chest: shell('chest', createChest(game), { tip: '¡Un cofre! Tócalo tres veces.' }),
  };
}
