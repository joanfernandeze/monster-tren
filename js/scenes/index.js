import { createHome } from './home.js';
import { createGarage } from './garage.js';
import { createBuild } from './build.js';
import { createPaint } from './paint.js';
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

export function createScenes(game) {
  return {
    home: createHome(game),
    garage: createGarage(game),
    build: createBuild(game),
    paint: createPaint(game),
    run: createRun(game),
    wash: createWash(game),
    fuel: createFuel(game),
    catch: createCatch(game),
    wheels: createWheels(game),
    chest: createChest(game),
    reward: createReward(game),
    map: createMap(game),
    album: createAlbum(game),
    numhome: createNumHome(game),
    numbers: createNumbers(game),
  };
}
