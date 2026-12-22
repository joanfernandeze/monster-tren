// Fase B: el tren recorre la vía. Avanza solo; el niño salta y toca la bocina.
import { RUN, SIZES, DIRT, BOSS, EXTRAS, TRACK, GADGETS } from '../config.js';
import { TRAINS, getTrain, trainBounds } from '../trains.js';
import { RACE, createRace, updateRace } from '../race.js';
import { generateTrack, barrelGroupSize, CAR_STEP, itemReach, itemWidth } from '../track.js';
import { POWER, powerOf, placeStars, drawPowerStar, drawPowerButton } from '../powers.js';
import { addSpots } from '../dirt.js';
import { createRng, shuffle } from '../rng.js';
import {
  drawScenery, drawButton, hitButton, drawCoin, drawCoinCounter, coinCounterTarget,
  drawStation, drawBox, drawRock, drawRamp, drawMud, drawProgress, drawBarrels, drawRollBarrel, BOX_COLORS,
  drawCar, CAR_COLORS, drawTurbo, drawBalloon, drawPlatform, drawHand, drawFence, FENCE_COLORS, circle, starPath,
} from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';
import { SPECIES, SPECIES_IDS, drawAnimal } from '../animals.js';
import {
  createBoarding, grabPassenger, dropPassenger, allBoarded, platformSlots, seatSpot, PLATFORM_H,
} from '../passengers.js';
import { createParty } from '../party.js';
import { worldById } from '../worlds.js';
import { levelKinds } from '../levels.js';
import { createPurse, currentLevel, saveMission } from '../mission.js';
import { drawTrampoline, drawBarrier, drawDrawbridge, drawCannon, cannonMouth, drawRope } from '../drawGadgets.js';
import {
  createBoss, bossContact, stompBoss, updateBoss, jumpInFront, BOSS_OF, BOSS_INFO, honkBoss, shotHits, bossButton, bossNeedsHelp, BOSS_TRICKS,
} from '../boss.js';
import { drawBoss, drawShot } from '../drawBosses.js';
import { pickMission, missionEvent } from '../missions.js';
import { planSurprises } from '../surprises.js';
import { INK, inkFill, panel, speedLines, createWarmer } from '../comic.js';
import { tr } from '../i18n.js';
import { caption } from '../ui.js';
import {
  drawMissionHud, drawMissionCard, drawGiantDino, createDarkness, drawNightSky, drawRouteButton, drawForkSign,
  drawBridgeZone, drawCaveBack, drawCaveMouths, drawGem, GEM_COLORS, GEM_R, drawEgg,
} from '../drawExtras.js';

const EGG_R = 30;
const ANIMAL_HELP = '¡Un animal en la vía! Toca la bocina para que se aparte.';
const STATION_HELP = '¡Estos animales quieren subir al tren! Tócalos uno a uno.';
const RIVAL_LANE = 88; // la vía del rival, un poco más al fondo

const BARREL_COLORS = ['#e53935', '#eeeeee', '#b71c1c'];
const FIREWORK_COLORS = [['#ff1744', '#ffeb3b'], ['#00e5ff', '#ffffff'], ['#76ff03', '#ffeb3b'], ['#d500f9', '#ff80ab'], ['#ff9100', '#ffffff']];

export function createRun(game) {
  const { view } = game;
  const purse = createPurse(game);
  const jumpBtn = { x: 0, y: 0, r: 100, color: '#fb8c00', icon: 'up', pressed: false };
  const hornBtn = { x: 0, y: 0, r: 100, color: '#fdd835', icon: 'horn', pressed: false };
  const jumpIds = new Set();
  const hornIds = new Set();
  const powerBtn = { x: 0, y: 0, r: 78, pressed: false };
  const powerIds = new Set();
  const routeBtns = { puente: { x: 0, y: 0, r: 95, pressed: false }, cueva: { x: 0, y: 0, r: 95, pressed: false } };
  const darkness = createDarkness();

  let train, bb, s, th, wheelR, track, items, rng, fx, uiFx;
  let x, speed, alt, vy, airborne, onRamp, stun, wheelRot, hornT, turboT, startT, hookT;
  let party, partyEndT, fireworkT, crunchTextAt;
  let world, gravity, boss, laughAt, booms;
  let told = new Set();
  let lesson = null; // animal ante el que el tren espera mientras se explica la bocina
  let lessonT = 0;
  let firstRide = false;
  let fullT = 0; // segundos con el superpoder listo sin usarlo
  let spots, camY, shake, arrived, arriveT, t, flying;
  let station, board;
  let mission, cardT, surprises, chaseT, dino, camShift, fork;
  let level, eggFound, eggAlt, introSaid;
  let runStats; // lo hecho en esta partida, para el álbum de cromos
  let race, rival, rivalBB, rivalS; // carrera contra el tren rival (solo en algunas vías)
  let zaps, rings; // rayos y ondas del superpoder (solo dibujo)
  let charge, power, superPower; // estrellas cogidas; poder en marcha { t, left }; el poder de este tren
  let warm; // dibujos que se preparan al empezar, para que no haya tirones luego
  let cannon, trampT, superUsed; // cañón con el tren dentro; tiempo desde el último bote de trampolín

  // Una de cada cosa que sale en esta vía.
  function warmList() {
    const list = [];
    const seen = new Set();
    const add = (key, fn) => {
      if (seen.has(key)) return;
      seen.add(key);
      list.push(fn);
    };
    for (const it of items) {
      if (it.kind === 'box') add(`box${it.variant}`, (c) => drawBox(c, 0, 0, it.variant, SIZES.boxes[it.variant]));
      else if (it.kind === 'barrels') add('barrels', (c) => drawBarrels(c, 0, 0, 2, SIZES.barrel.w, SIZES.barrel.h));
      else if (it.kind === 'rock') add('rock', (c) => drawRock(c, 0, 0, SIZES.rock.w, SIZES.rock.h, world.rock));
      else if (it.kind === 'ramp') add('ramp', (c) => drawRamp(c, 0, 0, SIZES.ramp.w, SIZES.ramp.h));
      else if (it.kind === 'mud') add('mud', (c) => drawMud(c, 0, 0, SIZES.mud.w));
      else if (it.kind === 'fence') for (const h of [0, 1]) add(`fence${h}`, (c) => drawFence(c, 0, 0, SIZES.fence.w, SIZES.fence.h, h));
      else if (it.kind === 'cannon') add('cannon', (c) => drawCannon(c, 0, 0, 'idle', 0, 0));
      else if (it.kind === 'cars') for (const color of CAR_COLORS) for (const f of [false, true]) add(`car${color}${f}`, (c) => drawCar(c, 0, 0, SIZES.car.w, SIZES.car.h, color, f));
      else if (it.kind === 'animal') for (let k = 0; k < 7; k++) add(`${it.species}${k}`, (c) => drawAnimal(c, it.species, 0, 0, { walk: true, t: Math.asin((k - 3) / 3) / 12 }));
      else if (it.kind === 'rollbarrel') for (let k = 0; k < 18; k++) add(`roll${k}`, (c) => drawRollBarrel(c, 0, 0, SIZES.rollbarrel.h / 2, ((k + 0.5) / 18) * Math.PI * 2));
    }
    return list;
  }

  const groundY = () => view.H - 120;
  // El tren se ve entero aunque la pantalla sea estrecha (tablet) o el tren largo.
  // camShift: durante la persecución del dinosaurio la cámara deja sitio detrás del tren.
  const trainScreenX = () => Math.max(view.safe.left + view.W * 0.26, view.safe.left + 20 - bb.minX * s) + camShift;
  const counterX = () => view.W - view.safe.right - 30;
  const front = () => x + bb.maxX * s;
  const back = () => x + bb.minX * s;

  function layout() {
    const y = view.H - view.safe.bottom - 110;
    hornBtn.x = view.safe.left + 130;
    hornBtn.y = y;
    jumpBtn.x = view.W - view.safe.right - 130;
    jumpBtn.y = y;
    powerBtn.x = jumpBtn.x - 30;
    powerBtn.y = y - 215;
    routeBtns.puente.x = view.W / 2 - 170;
    routeBtns.cueva.x = view.W / 2 + 170;
    routeBtns.puente.y = 250;
    routeBtns.cueva.y = 250;
  }

  // ---------- Misión ----------
  const hudPos = () => ({ x: view.safe.left + 116, y: 16 }); // a su izquierda, el botón de pausa

  const STAT_OF = { car: 'cars', box: 'boxes', jump: 'jumps', fence: 'fences' };

  function tally(event, n = 1) {
    if (STAT_OF[event]) runStats[STAT_OF[event]] += n;
    if (!missionEvent(mission, event, n)) return;
    // ¡Misión cumplida! Premio de monedas que salen del marcador.
    const h = hudPos();
    for (let i = 0; i < EXTRAS.missionCoins; i++) {
      purse.loose += 1;
      flying.push({ x: h.x + 40, y: h.y + 38, t: -i * 0.08, sound: true, arrived: false });
    }
    uiFx.text(view.W / 2, 210, '¡MISIÓN CUMPLIDA!', { style: 'boom', size: 50, life: 1.8 });
    uiFx.confetti(view.W, 40);
    game.sound('yay');
    game.speak('¡Misión cumplida!');
  }

  // ---------- Sorpresas ----------
  function startSurprise(sp) {
    sp.state = 'on';
    if (sp.kind === 'lluvia') {
      // ¡Llueven monedas delante del tren!
      const alts = [SIZES.coinR + 25, 150, SIZES.coinR + 25, 260];
      const f = front();
      addItems(Array.from({ length: EXTRAS.rainCoins }, (_, i) => ({
        kind: 'coin', x: f + 700 + i * 110, alt: 760 + (i % 3) * 110, fall: alts[i % 4], vy: 0,
      })));
      uiFx.text(view.W / 2, 200, '¡LLUVIA DE MONEDAS!', { style: 'boom', size: 46, life: 1.6 });
      game.sound('yay');
    } else if (sp.kind === 'dino') {
      // Un dinosaurio gigante (y simpático) persigue al tren: ¡a toda velocidad!
      chaseT = EXTRAS.chaseTime;
      turboT = chaseT;
      stun = 0;
      dino = { x: back() - 700, state: 'chase', roarT: 0.3, t: 0 };
      uiFx.text(view.W / 2, 200, '¡CORRE, CORRE!', { style: 'boom', size: 46, life: 1.6 });
    } else {
      uiFx.text(view.W / 2, 200, '¡SE HACE DE NOCHE!', { color: '#1a237e', size: 44, life: 1.8 });
      game.sound('whoosh');
    }
  }

  function updateSurprises(dt) {
    for (const sp of surprises) {
      if (sp.state === 'wait' && x >= sp.x && !arrived) startSurprise(sp);
      if (sp.state === 'on' && x > sp.x + sp.len) sp.state = 'done';
    }
    // Monedas de la lluvia cayendo.
    for (const it of items) {
      if (it.fall === undefined || it.fall === null) continue;
      it.vy = Math.max(-700, it.vy - 1200 * dt);
      it.alt += it.vy * dt;
      if (it.alt <= it.fall) {
        it.alt = it.fall;
        it.fall = null;
      }
    }
    if (dino) {
      dino.t += dt;
      if (dino.state === 'chase') {
        chaseT -= dt;
        dino.x += (back() - 150 - Math.sin(dino.t * 2) * 40 - dino.x) * Math.min(1, dt * 8);
        dino.roarT -= dt;
        if (dino.roarT <= 0) {
          dino.roarT = 1.7;
          game.sound('roar');
          fx.text(dino.x, -330, '¡GRRR!', { color: '#2e7d32', size: 40, vx: speed });
        }
        if (chaseT <= 0 || station.state === 'braking' || arrived) {
          // Se cansa y se sienta; el tren ha escapado.
          dino.state = 'tired';
          chaseT = 0;
          turboT = Math.min(turboT, 0.5);
          fx.text(dino.x, -300, '¡UF!', { color: '#2e7d32', size: 38 });
          uiFx.text(view.W / 2, 200, '¡QUÉ CARRERA!', { style: 'boom', size: 46, life: 1.4 });
          giveCoins(3, x, th);
        }
      }
      if (dino.state === 'tired' && dino.x - cam() < -500) dino = null;
    }
    const wantShift = dino && dino.state === 'chase' ? 340 : 0;
    camShift += (wantShift - camShift) * Math.min(1, dt * 2);
  }

  function nightAmount() {
    let a = 0;
    for (const sp of surprises) {
      if (sp.kind !== 'noche' || x < sp.x || x > sp.x + sp.len) continue;
      a = Math.max(a, Math.min(1, (x - sp.x) / 600, (sp.x + sp.len - x) / 600));
    }
    if (fork.route === 'cueva') {
      const x0 = fork.x + 150;
      const x1 = fork.x + fork.len - 150;
      if (x > x0 - 350 && x < x1 + 350) a = Math.max(a, Math.min(1, (x - x0 + 350) / 500, (x1 + 350 - x) / 500));
    }
    return a;
  }

  // ---------- Desvío: puente o cueva ----------
  function chooseRoute(route) {
    if (fork.state !== 'choose') return;
    fork.state = 'chosen';
    fork.route = route;
    routeBtns.puente.pressed = false;
    routeBtns.cueva.pressed = false;
    const x0 = fork.x;
    if (route === 'puente') {
      // Arcos de monedas sobre el puente (las de arriba, saltando).
      const list = [];
      for (let k = 0; k < 3; k++) {
        for (let i = 0; i < 5; i++) {
          list.push({ kind: 'coin', x: x0 + 600 + k * 1250 + i * 90, alt: 110 + Math.sin((i / 4) * Math.PI) * 230 });
        }
      }
      addItems(list);
      uiFx.text(view.W / 2, 200, '¡AL PUENTE!', { style: 'boom', size: 48, life: 1.4 });
    } else {
      // Gemas que brillan en la oscuridad: cada una, 2 monedas.
      addItems(Array.from({ length: 8 }, (_, i) => ({
        kind: 'gem', x: x0 + 500 + i * 430, alt: i % 2 ? 250 : 70, color: GEM_COLORS[i % GEM_COLORS.length],
      })));
      uiFx.text(view.W / 2, 200, '¡A LA CUEVA!', { style: 'boom', size: 48, life: 1.4 });
    }
    // El huevo dorado de esta vía estaba escondido en este camino.
    if (track.egg.where === 'fork' && track.egg.route === route) addItems([{ kind: 'egg', x: track.egg.x, alt: eggAlt }]);
    game.sound('yay');
  }

  function updateFork() {
    if (fork.state === 'ahead' && x >= fork.x - EXTRAS.forkSign && !arrived) {
      fork.state = 'choose';
      game.sound('beep');
      game.speak('¿Por dónde vamos? ¿Por el puente o por la cueva?');
    }
    // Si no elige, al llegar elige el tren solo.
    if (fork.state === 'choose' && front() >= fork.x - 1300) chooseRoute(rng() < 0.5 ? 'puente' : 'cueva');
  }

  // Añade cosas a la vía (lluvia, desvío) manteniéndola ordenada.
  function addItems(list) {
    for (const it of list) {
      items.push({
        done: false, broken: false, passing: false, hits: 0, wobble: 0, ox: it.x, state: 'idle', animT: 0, k: 0, rot: 0,
        species: null, cars: null, ...it,
      });
    }
    items.sort((a, b) => a.x - b.x);
  }

  function addDirt(n) {
    spots = addSpots(spots, n, rng, train);
  }

  // Moneda que vuela desde el mundo hasta el contador (en coordenadas de pantalla).
  function flyCoin(wx, walt, delay = 0, sound = false) {
    flying.push({ x: wx - (x - trainScreenX()), y: groundY() + camY - walt, t: -delay, sound, arrived: false });
  }

  function giveCoins(n, wx, walt) {
    for (let i = 0; i < n; i++) {
      purse.loose += 1;
      flyCoin(wx, walt, i * 0.12, true);
    }
    if (n > 0) tally('coin', n);
  }

  // Altura del suelo bajo el centro del tren: rampas y rocas ya superadas.
  function groundAt(cx) {
    for (const it of items) {
      if (it.kind === 'ramp' && cx >= it.x && cx <= it.x + SIZES.ramp.w) {
        return { h: (SIZES.ramp.h * (cx - it.x)) / SIZES.ramp.w, ramp: true };
      }
      if (it.kind === 'rock' && it.passing && !it.broken) {
        const x0 = it.x - 30;
        const w = SIZES.rock.w + 60;
        if (cx >= x0 && cx <= x0 + w) return { h: SIZES.rock.h * Math.sin(((cx - x0) / w) * Math.PI), ramp: false };
      }
    }
    return { h: 0, ramp: false };
  }

  function doJump() {
    if (airborne && trampT > 0 && !superUsed) {
      // ¡Salto justo al botar en el trampolín: súper bote!
      superUsed = true;
      vy = Math.max(vy, GADGETS.trampoline.superVel * Math.sqrt(world.gravity));
      game.sound('boing');
      fx.text(x + 40, -(alt + th + 110), '¡SÚPER BOTE!', { style: 'boom', size: 44, vx: speed });
      fx.burst(x, -(alt + 10), { count: 16, colors: ['#ffeb3b', '#ffffff', '#e53935'], speed: 320, gravity: 300, life: 0.8, size: 20, shape: 'star' });
      giveCoins(3, x, alt + th / 2); // premio por saltar a tiempo
      return;
    }
    if (airborne || stun > 0 || arrived || cannon || station.state === 'braking' || station.state === 'boarding') return;
    airborne = true;
    onRamp = false;
    vy = RUN.jumpVel;
    game.sound('jump');
    if (train.power === 'hook') {
      // Súper Gancho: lanza su gancho al cielo al saltar.
      hookT = 0.5;
      game.sound('whoosh');
    }
  }

  // Súper Toro: al caer de un salto, la tierra tiembla.
  function smashLanding() {
    shake = 0.4;
    game.sound('bonk');
    fx.burst(x, -4, { count: 18, colors: ['#a1887f', '#d7ccc8', '#8d6e63'], speed: 360, gravity: 1300, life: 0.8, size: 18, up: 260 });
    fx.text(x + 40, -(th + 100), '¡PATAPLÁN!', { style: 'boom', size: 38, vx: speed });
  }

  // Explosión de dibujos animados en el mundo (cx, altura del centro).
  function explode(cx, calt, scale, debris) {
    fx.explode(cx, -calt, { scale, debris });
    game.sound('boom');
    shake = 0.5;
    addDirt(DIRT.perCrash);
  }

  function breakBox(it) {
    const size = SIZES.boxes[it.variant];
    it.done = true;
    it.broken = true;
    explode(it.x + size.w / 2, size.h / 2, 0.9, BOX_COLORS[it.variant]);
    giveCoins(it.coins, it.x + size.w / 2, size.h * 0.6);
    tally('box');
  }

  function breakBarrels(it) {
    const size = barrelGroupSize(it.count);
    it.done = true;
    it.broken = true;
    explode(it.x + size.w / 2, size.h / 2, it.count === 3 ? 1.35 : 1.1, BARREL_COLORS);
    giveCoins(it.coins, it.x + size.w / 2, size.h * 0.7);
    tally('box');
  }

  function breakRollBarrel(it) {
    it.done = true;
    it.broken = true;
    explode(it.x + SIZES.rollbarrel.w / 2, SIZES.rollbarrel.h / 2, 1, BARREL_COLORS);
  }

  function hitRock(it, f) {
    it.hits = turboT > 0 ? RUN.rockHitsToBreak : it.hits + 1; // con turbo, a la primera
    addDirt(DIRT.perCrash);
    shake = 0.3;
    if (it.hits >= RUN.rockHitsToBreak) {
      it.broken = true;
      it.done = true;
      explode(it.x + SIZES.rock.w / 2, SIZES.rock.h / 2, 0.9, [...world.rock, '#ffffff']);
      return;
    }
    x -= f - it.x + 4; // sacar el morro de la roca
    speed = RUN.bounceSpeed;
    stun = RUN.stunTime;
    fx.burst(it.x, -(alt + th * 0.7), { count: 8, colors: ['#ffeb3b', '#ffffff'], speed: 220, gravity: 200, life: 0.9, size: 26, shape: 'star' });
    game.sound('bonk');
  }

  // La valla corta el paso (también saltando): el tren rebota, vuelve a embestir y a la
  // segunda la rompe.
  function hitFence(it, f) {
    const { w, h } = SIZES.fence;
    it.hits = turboT > 0 ? RUN.fenceHits : it.hits + 1; // con turbo, a la primera
    it.wobble = 1;
    addDirt(DIRT.perCrash);
    shake = 0.35;
    if (it.hits >= RUN.fenceHits) {
      it.broken = true;
      it.done = true;
      explode(it.x + w / 2, h / 2, 1.3, FENCE_COLORS);
      giveCoins(it.coins, it.x + w / 2, h * 0.6);
      tally('fence');
      return;
    }
    x -= f - it.x + 4; // sacar el morro de la valla
    speed = RUN.fenceBounce;
    stun = RUN.stunTime;
    if (!airborne) {
      airborne = true;
      vy = 300;
    }
    fx.burst(it.x + w / 2, -h * 0.5, { count: 12, colors: FENCE_COLORS, speed: 320, gravity: 1200, life: 0.9, size: 18, shape: 'rect', up: 200 });
    fx.text(it.x + w / 2, -(h + 60), '¡PUM!', { style: 'boom', size: 44 });
    game.sound('bonk');
    game.sound('crunch');
  }

  function carColor(it, i) {
    return CAR_COLORS[(i + Math.round(it.x / 7)) % CAR_COLORS.length];
  }

  // El tren cae encima de un coche: ¡CRUNCH! Se queda chafado y el tren bota.
  function crushCar(it, i) {
    const { w, h } = SIZES.car;
    const cx = it.x + i * CAR_STEP + w / 2;
    it.cars[i] = 'flat';
    if (it.coins > 0) giveCoins(1, cx, h);
    tally('car');
    game.sound('crunch');
    if (t - crunchTextAt > 0.6) {
      crunchTextAt = t; // un solo ¡CRUNCH! por aterrizaje, para no tapar el tren
      fx.text(x + 40, -(alt + th + 120), '¡CRUNCH!', { style: 'boom', size: 36, vx: speed });
      fx.impact(cx, -h * 0.5, 0.8);
    }
    fx.burst(cx, -h * 0.6, { count: 12, colors: ['#e3f2fd', '#ffffff', carColor(it, i)], speed: 380, gravity: 1300, life: 0.9, size: 16, shape: 'rect', up: 250 });
    shake = 0.3;
    airborne = true;
    vy = RUN.carBounce;
    alt = Math.max(alt, h * 0.3);
  }

  // Choque de frente con un coche: explota.
  function explodeCar(it, i) {
    const { w, h } = SIZES.car;
    const cx = it.x + i * CAR_STEP + w / 2;
    it.cars[i] = 'gone';
    explode(cx, h / 2, 0.9, [carColor(it, i), '#e3f2fd', '#212121']);
    if (it.coins > 0) giveCoins(1, cx, h);
    tally('car');
  }

  function startTurbo(it) {
    it.done = true;
    it.taken = true;
    turboT = RUN.turboTime;
    stun = 0;
    game.sound('turbo');
    fx.text(x + 60, -(alt + th + 80), '¡TURBO!', { style: 'boom', size: 44, vx: RUN.turboSpeed * 0.9 });
    fx.burst(it.x, -it.alt, { count: 16, colors: ['#ffeb3b', '#ffffff', '#ff9800'], speed: 360, gravity: 200, life: 0.8, size: 22, shape: 'star' });
  }

  // ---------- Carrera contra el tren rival ----------
  function updateRival(dt) {
    if (!race.intro && cardT > EXTRAS.missionCard + 0.4) {
      race.intro = true;
      game.speak('¡Carrera! Llega a la meta antes que el otro tren.');
      uiFx.text(view.W / 2, 220, '¡CARRERA!', { style: 'boom', size: 52, life: 1.6 });
    }
    const paused = startT > 0 || station.state === 'braking' || station.state === 'boarding';
    const ev = updateRace(race, dt, { playerX: front(), paused });
    if (ev === 'overtake') {
      uiFx.text(view.W / 2, 220, '¡ADELANTADO!', { style: 'boom', size: 44, life: 1.2 });
      game.sound('yay');
    } else if (ev === 'overtaken') {
      uiFx.text(view.W / 2, 220, '¡CORRE, QUE TE GANA!', { color: '#c62828', size: 42, life: 1.4 });
      game.sound('horn');
    } else if (ev === 'won') {
      runStats.races += 1;
      uiFx.text(view.W / 2, 220, '¡HAS GANADO LA CARRERA!', { style: 'boom', size: 50, life: 2.2 });
      uiFx.confetti(view.W, 80);
      game.sound('fanfare');
      game.speak('¡Has ganado la carrera!');
      giveCoins(RACE.prize, front(), th);
    } else if (ev === 'lost') {
      uiFx.text(view.W / 2, 220, '¡EL OTRO TREN HA GANADO!', { color: '#c62828', size: 42, life: 2 });
      game.sound('laugh');
      game.speak('¡Casi! El otro tren ha llegado antes. ¡La próxima vez!');
    }
  }

  // Vía del rival (al fondo), la meta y el tren rival.
  function drawRivalLane(ctx, camX, base) {
    const y = base - RIVAL_LANE;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.18)';
    ctx.fillRect(0, y - 2, view.W, 18);
    const off = ((camX % 44) + 44) % 44;
    ctx.fillStyle = world.sleepers || '#5d4037';
    for (let sx = -off; sx < view.W; sx += 44) ctx.fillRect(sx, y - 2, 22, 12);
    ctx.fillStyle = '#90a4ae';
    ctx.fillRect(0, y - 6, view.W, 6);
    // Meta: poste y pancarta de cuadros sobre las dos vías.
    const fx = race.finishX - camX;
    if (fx > -200 && fx < view.W + 200) {
      ctx.fillStyle = '#eceff1';
      ctx.fillRect(fx - 6, base - 360, 12, 360);
      const cw = 22;
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 8; c++) {
          ctx.fillStyle = (r + c) % 2 ? '#212121' : '#ffffff';
          ctx.fillRect(fx - 88 + c * cw, base - 380 + r * cw, cw, cw);
        }
      }
      ctx.strokeStyle = '#212121';
      ctx.lineWidth = 3;
      ctx.strokeRect(fx - 88, base - 380, cw * 8, cw * 3);
    }
    // El rival
    const rx = race.x - camX;
    if (rx > -100 && rx - rivalBB.w * rivalS < view.W + 100) {
      const hop = race.state === 'lost' && race.speed < 50 ? Math.abs(Math.sin(t * 6)) * 30 : race.speed > 20 ? Math.abs(Math.sin(t * 14)) * 3 : 0;
      drawTrain(ctx, rival, rx - rivalBB.maxX * rivalS, y - hop, rivalS, { wheelRot: race.x / (40 * rivalS) });
    }
  }

  // ---------- Explicaciones de las primeras veces ----------
  const learning = (id) => (game.store.state.seen[id] || 0) < RUN.teach;

  // El animal que toca explicar ahora: el primero de delante, si aún no sabe apartarlos.
  function lessonAnimal() {
    // En la misión de saltar animales no: ahí la bocina los espantaría.
    if (!learning('animal') || mission.id === 'saltos' || arrived || cannon || race || power || turboT > 0) return null;
    if (fork.state === 'choose' || station.state === 'braking' || station.state === 'boarding') return null; // de una en una
    const f = front();
    return items.find((it) => it.kind === 'animal' && !it.done && ['idle', 'walk', 'wait'].includes(it.state) && it.x - f > -40 && it.x - f < RUN.teachRange) || null;
  }

  function updateLesson(dt) {
    const it = lessonAnimal();
    if (it !== lesson) lessonT = 0;
    lesson = it;
    if (!it) return;
    const before = lessonT;
    lessonT += dt;
    if (before === 0) game.speak(ANIMAL_HELP, { queue: true });
    else if (Math.floor(before / RUN.helpAgain) < Math.floor(lessonT / RUN.helpAgain)) game.speak(ANIMAL_HELP);
    if (lessonT > RUN.teachAuto) fleeAnimal(it);
  }

  // Lo que pasa muchas veces en un viaje se dice solo la primera (el letrero y el sonido salen siempre).
  function sayOnce(text) {
    if (told.has(text)) return;
    told.add(text);
    game.speak(text, { queue: true });
  }

  // ---------- Superpoder ----------
  const powerOn = (kind) => power && superPower.kind === kind;

  function takeStar(it) {
    it.done = true;
    fx.burst(it.x, -it.alt, { count: 14, colors: ['#ffd600', '#ffffff', '#ff6f00'], speed: 300, gravity: 200, life: 0.8, size: 20, shape: 'star' });
    if (power || charge >= POWER.charge) {
      giveCoins(1, it.x, it.alt); // ya está lleno: una moneda
      return;
    }
    charge += 1;
    game.sound('pop');
    if (charge >= POWER.charge) {
      game.sound('yay');
      uiFx.text(powerBtn.x - 60, powerBtn.y - 130, '¡SUPERPODER!', { style: 'boom', size: 38, life: 1.4 });
      sayOnce('¡Superpoder listo!');
    }
  }

  function usePower() {
    if (charge < POWER.charge || power || arrived || cannon || startT > 0) return;
    if (station.state === 'braking' || station.state === 'boarding') return;
    charge = 0;
    runStats.powers += 1;
    const k = superPower.kind;
    const time = k === 'fly' ? POWER.flyTime : k === 'magnet' ? POWER.magnetTime : k === 'shield' ? POWER.shieldTime : 1;
    power = { t: 0, time };
    game.sound(superPower.sound);
    sayOnce(superPower.say);
    uiFx.text(view.W / 2, 200, tr(superPower.say).toUpperCase(), { style: 'boom', size: 46, life: 1.6 });
    if (k === 'blast') {
      blast();
    } else if (k === 'fly') {
      // Sube y vuela por encima de todo, entre monedas.
      stun = 0;
      const f = front();
      addItems(Array.from({ length: POWER.flyCoins }, (_, i) => ({
        kind: 'coin', x: f + 420 + i * 150, alt: POWER.flyAlt + th * 0.45 + Math.sin(i * 0.9) * 40,
      })));
    } else if (k === 'magnet') {
      // El imán trae sus propias monedas, a varias alturas.
      const f = front();
      addItems(Array.from({ length: POWER.magnetCoins }, (_, i) => ({ kind: 'coin', x: f + 300 + i * 130, alt: 60 + (i % 3) * 150 })));
    } else if (k === 'shield') {
      turboT = Math.max(turboT, POWER.shieldTime);
      stun = 0;
      if (superPower.style === 'water') spots = []; // la manguera también lo deja limpio
    }
  }

  // Rompe o aparta una cosa de la vía con el superpoder (dando sus monedas).
  function zapItem(it) {
    if (it.done && it.kind !== 'barrier' && it.kind !== 'drawbridge') return false;
    const st = superPower.style;
    const colors = [superPower.color, '#ffffff', '#ffeb3b'];
    let cx = it.x + itemWidth(it) / 2;
    switch (it.kind) {
      case 'box': breakBox(it); break;
      case 'barrels': breakBarrels(it); break;
      case 'rollbarrel':
        breakRollBarrel(it);
        if (!it.cleared) giveCoins(it.coins, cx, 60);
        break;
      case 'rock':
        it.broken = true;
        it.done = true;
        explode(cx, SIZES.rock.h / 2, 0.9, [...world.rock, '#ffffff']);
        giveCoins(1, cx, SIZES.rock.h);
        break;
      case 'fence':
        it.broken = true;
        it.done = true;
        explode(cx, SIZES.fence.h / 2, 1.2, FENCE_COLORS);
        giveCoins(it.coins, cx, SIZES.fence.h * 0.6);
        tally('fence');
        break;
      case 'cars':
        for (let i = 0; i < it.count; i++) if (it.cars[i] === 'ok') explodeCar(it, i);
        it.done = true;
        break;
      case 'animal':
        if (it.state === 'duck' || it.gone) return false;
        cx = it.x + SPECIES[it.species].w / 2;
        it.state = 'happy';
        it.k = 0;
        it.done = true;
        animalSays(it);
        giveCoins(it.coins, cx, SPECIES[it.species].h);
        break;
      case 'barrier':
      case 'drawbridge':
        if (it.state !== 'idle') return false;
        openGate(it);
        break;
      case 'mud':
        it.done = true;
        break;
      default:
        return false;
    }
    // Lo que se ve, según el tren.
    if (st === 'comets') zaps.push({ x: cx, t: 0 });
    if (st === 'water') fx.burst(cx, -60, { count: 18, colors: ['#4fc3f7', '#e1f5fe', '#ffffff'], speed: 320, gravity: 900, life: 0.8, size: 16, up: 200 });
    else fx.burst(cx, -60, { count: 10, colors, speed: 300, gravity: 400, life: 0.8, size: 18, shape: 'star' });
    return true;
  }

  // Golpe de superpoder al jefe (cuenta como un pisotón).
  function zapBoss() {
    boss.shots = [];
    if (boss.state !== 'wait') return;
    const res = stompBoss(boss);
    shake = 0.5;
    game.sound('boing');
    fx.burst(boss.x + boss.w / 2, -(boss.h + 60), { count: 14, colors: ['#ffeb3b', '#ffffff'], speed: 320, gravity: 300, life: 0.9, size: 24, shape: 'star' });
    fx.impact(boss.x + boss.w / 2, -boss.h * 0.6, 1.2);
    if (res === 'defeated') bossDefeated();
    else fx.text(boss.x + boss.w / 2, -(boss.h + 190), '¡ZAS!', { style: 'boom', size: 40 });
  }

  // ¡Pum! Todo lo que hay delante en la pantalla.
  function blast() {
    const f = front();
    const reach = f + view.W * POWER.blastReach;
    for (const it of items) {
      if (it.x > reach) break;
      if (it.x + itemWidth(it) > back() - 50) zapItem(it);
    }
    if (boss.x < reach) zapBoss();
    shake = 0.7;
    const st = superPower.style;
    if (st === 'steam') {
      for (let i = 0; i < 14; i++) fx.burst(f + i * 70, -80 - (i % 3) * 60, { count: 3, colors: ['#ffffff', '#eceff1', '#cfd8dc'], speed: 120, gravity: -120, life: 1.4, size: 60 });
    } else if (st === 'quake') {
      airborne = true;
      vy = Math.max(vy, 500);
      fx.burst(x, -4, { count: 30, colors: ['#a1887f', '#d7ccc8', '#8d6e63'], speed: 460, gravity: 1300, life: 1, size: 20, up: 320 });
    } else if (st === 'roar') {
      rings.push({ x: f, t: 0 });
    }
  }

  function updatePower(dt) {
    zaps = zaps.filter((z) => (z.t += dt) < 0.4);
    rings = rings.filter((r) => (r.t += dt) < 1);
    if (!power) return;
    power.t += dt;
    const k = superPower.kind;
    if (k === 'fly' && (boss.x - front() < 700 || station.state !== 'ahead' && station.state !== 'done')) power.t = power.time;
    if (k === 'magnet') {
      // Las monedas, gemas y estrellas cercanas vuelan hacia el tren.
      const cx = x + ((bb.minX + bb.maxX) / 2) * s;
      const calt = alt + th / 2;
      for (const it of items) {
        if ((it.kind !== 'coin' && it.kind !== 'gem' && it.kind !== 'star') || it.done) continue;
        if (it.x > front() + POWER.magnetRange) break;
        if (it.x < back() - 300) continue;
        it.fall = null;
        it.x += (cx - it.x) * Math.min(1, dt * 5);
        it.alt += (calt - it.alt) * Math.min(1, dt * 5);
        if (Math.random() < 0.15) fx.burst(it.x, -it.alt, { count: 1, colors: [superPower.color, '#ffffff'], speed: 60, gravity: 0, life: 0.4, size: 10, shape: 'star' });
      }
    }
    if (k === 'shield') {
      // Rompe lo que tiene delante según avanza.
      const f = front();
      for (const it of items) {
        if (it.x > f + POWER.shieldReach) break;
        if (it.x + itemWidth(it) > back()) zapItem(it);
      }
      if (boss.x - f < POWER.shieldReach) zapBoss();
      const st = superPower.style;
      if (st === 'water' && Math.random() < 0.8) fx.burst(f + 20, -(alt + th * 0.55), { count: 3, colors: ['#4fc3f7', '#e1f5fe', '#ffffff'], speed: 120, gravity: 500, life: 0.6, size: 14, dx: speed + 520, up: 120 });
      if (st === 'dig' && Math.random() < 0.6) fx.burst(f, -20, { count: 3, colors: ['#8d6e63', '#a1887f', '#ffb300'], speed: 300, gravity: 1200, life: 0.7, size: 14, up: 300 });
      if (st === 'dash' && Math.random() < 0.8) fx.burst(back(), -(alt + th * (0.2 + Math.random() * 0.6)), { count: 1, colors: ['#29b6f6', '#e1f5fe'], speed: 40, gravity: 0, life: 0.4, size: 24 });
    }
    if (superPower.style === 'rocket') {
      fx.flame(back() + 10, -(alt + th * 0.3), speed * 0.2);
      fx.flame(back() + 10, -(alt + th * 0.6), speed * 0.2);
    }
    if (power.t >= power.time) power = null;
  }

  // Dibujo del poder en marcha, detrás del tren (globos, gancho, imán).
  function drawPowerBehind(ctx, base) {
    const st = superPower.style;
    const tx = trainScreenX();
    const top = base - alt - th;
    const mid = tx + ((bb.minX + bb.maxX) / 2) * s;
    if (st === 'balloons') {
      const colors = ['#ec407a', '#ffeb3b', '#29b6f6', '#66bb6a'];
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const bx = mid + (i - 1.5) * 60;
        const by = top - 150 - (i % 2) * 40;
        ctx.beginPath();
        ctx.moveTo(mid + (i - 1.5) * 30, top + 10);
        ctx.lineTo(bx, by + 40);
        ctx.stroke();
        drawBalloon(ctx, bx, by, 38, colors[i], t + i);
      }
    } else if (st === 'swing') {
      // Cuerda del gancho, colgada del cielo.
      const ax = tx + bb.maxX * s * 0.3;
      drawRope(ctx, ax, top + 20, ax + 160, -20);
    } else if (st === 'magnet' || st === 'vacuum' || st === 'coffee') {
      const k = (t * 2) % 1;
      ctx.strokeStyle = { magnet: 'rgba(229, 57, 53, 0.5)', vacuum: 'rgba(67, 160, 71, 0.5)', coffee: 'rgba(121, 85, 72, 0.5)' }[st];
      ctx.lineWidth = 6;
      for (let i = 0; i < 3; i++) {
        const r = 80 + ((k + i / 3) % 1) * 260;
        ctx.globalAlpha = 1 - ((k + i / 3) % 1);
        ctx.beginPath();
        ctx.arc(mid, base - alt - th / 2, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    } else if (st === 'dash') {
      ctx.fillStyle = 'rgba(41, 182, 246, 0.25)';
      ctx.beginPath();
      ctx.ellipse(mid, base - alt - th / 2, bb.w * s * 0.65, th * 0.8, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Delante del tren: sirena, llamas del cohete, estrellas fugaces y ondas del rugido.
  function drawPowerFront(ctx, camX, base) {
    for (const z of zaps) {
      // Estrella fugaz que cae del cielo sobre lo que rompe.
      const k = Math.min(1, z.t / 0.22);
      const zx = z.x - camX + 260 * (1 - k);
      const zy = -60 + (base - 10) * k;
      ctx.globalAlpha = z.t < 0.22 ? 1 : 1 - (z.t - 0.22) / 0.18;
      ctx.strokeStyle = 'rgba(38, 198, 218, 0.7)';
      ctx.lineCap = 'round';
      for (const [w, len] of [[22, 150], [10, 210]]) {
        ctx.lineWidth = w;
        ctx.beginPath();
        ctx.moveTo(zx, zy);
        ctx.lineTo(zx + len * 0.4, zy - len);
        ctx.stroke();
      }
      starPath(ctx, zx, zy, 38);
      inkFill(ctx, '#fff59d', 4);
      ctx.globalAlpha = 1;
    }
    for (const r of rings) {
      ctx.strokeStyle = `rgba(118, 255, 3, ${1 - r.t})`;
      ctx.lineWidth = 14;
      for (let i = 0; i < 3; i++) {
        const rr = 60 + r.t * 900 - i * 90;
        if (rr <= 0) continue;
        ctx.beginPath();
        ctx.arc(r.x - camX, base - th * 0.6, rr, -0.8, 0.8);
        ctx.stroke();
      }
    }
    if (!power) return;
    const st = superPower.style;
    const tx = trainScreenX();
    const top = base - alt - th;
    if (st === 'siren') {
      const on = Math.sin(t * 14) > 0;
      const sx = tx + bb.maxX * s * 0.5;
      circle(ctx, sx - 26, top - 24, 20, on ? '#ff1744' : '#b71c1c');
      circle(ctx, sx + 26, top - 24, 20, on ? '#0d47a1' : '#448aff');
      ctx.fillStyle = on ? 'rgba(255, 23, 68, 0.18)' : 'rgba(68, 138, 255, 0.18)';
      ctx.beginPath();
      ctx.arc(sx, top - 24, 260, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // ---------- Trampolín, paso a nivel, puente levadizo y cañón ----------
  // Bocadillo con la bocina encima de lo que se abre o se dispara con ella.
  function drawHornBubble(ctx, cx, cy) {
    const pop = 1 + Math.sin(t * 6) * 0.06;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(pop, pop);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(-14, 50);
    ctx.lineTo(0, 78);
    ctx.lineTo(14, 50);
    ctx.fill();
    ctx.restore();
    drawButton(ctx, { x: cx, y: cy, r: 52 * pop, color: '#fdd835', icon: 'horn', pressed: false }, t);
  }

  const gateStop = (it) => it.x + (it.kind === 'drawbridge' ? GADGETS.drawbridge.pillar - 14 : -6);

  // Barrera o puente cerrado delante (el tren frena solo y espera a la bocina).
  function closedGate() {
    const f = front();
    for (const it of items) {
      if (it.kind !== 'barrier' && it.kind !== 'drawbridge') continue;
      if (it.state === 'open') continue;
      const d = gateStop(it) - f;
      if (d > -40 && d < 700) return it;
      if (d > 700) break;
    }
    return null;
  }

  function openGate(it) {
    if (it.state !== 'idle') return;
    const g = GADGETS[it.kind];
    it.state = 'opening';
    it.k = 0;
    game.sound(it.kind === 'barrier' ? 'clac' : 'whoosh');
    fx.text(it.x + g.w / 2, -(g.h + 80), it.kind === 'barrier' ? '¡ARRIBA!' : '¡BAJA EL PUENTE!', { style: 'boom', size: 34 });
    if (it.coins) giveCoins(it.coins, it.x + g.w / 2, g.h * 0.6);
  }

  function bounceTrampoline(it) {
    const g = GADGETS.trampoline;
    it.done = true;
    it.squash = 1;
    airborne = true;
    onRamp = false;
    stun = 0;
    vy = g.vel * Math.sqrt(world.gravity);
    trampT = g.superWindow;
    superUsed = false;
    game.sound('boing');
    fx.text(x + 40, -(th + 100), '¡BOING!', { style: 'boom', size: 42, vx: speed });
  }

  // El tren se mete en el cañón (desaparece) y espera la bocina; si no, se dispara solo.
  function loadCannon(it) {
    it.state = 'loaded';
    it.k = 0;
    cannon = it;
    x = it.x + 40 - bb.maxX * s;
    speed = 0;
    alt = 0;
    vy = 0;
    airborne = false;
    turboT = 0;
    stun = 0;
    game.sound('pop');
    fx.text(it.x + GADGETS.cannon.w + 60, -(GADGETS.cannon.h + 40), '¡ADENTRO!', { style: 'boom', size: 36 });
  }

  function fireCannon() {
    const it = cannon;
    const g = GADGETS.cannon;
    const m = cannonMouth(it.x);
    cannon = null;
    runStats.cannons += 1;
    it.state = 'fired';
    it.k = 0;
    x = m.x - bb.maxX * s * 0.3;
    alt = m.alt - th * 0.4;
    vy = g.vel * Math.sqrt(world.gravity);
    airborne = true;
    onRamp = false;
    speed = RUN.turboSpeed;
    turboT = (2 * vy) / gravity + 0.4; // va disparado todo el vuelo
    fx.explode(m.x, -m.alt, { scale: 1.3, debris: ['#ffeb3b', '#ff9800', '#ffffff'], word: false });
    fx.text(m.x + 60, -(m.alt + 120), '¡BUUUM!', { style: 'boom', size: 56 });
    game.sound('boom');
    shake = 0.6;
  }

  function updateGadgets(dt) {
    trampT = Math.max(0, trampT - dt);
    for (const it of items) {
      if (it.kind === 'trampoline' && it.squash > 0) it.squash = Math.max(0, it.squash - dt * 3);
      if (it.kind === 'barrier' || it.kind === 'drawbridge') {
        const g = GADGETS[it.kind];
        if (it.state === 'opening') {
          it.k = Math.min(1, it.k + dt / g.open);
          if (it.k >= 1) it.state = 'open';
        } else if (it.state === 'idle' && speed < 30 && gateStop(it) - front() < 60 && gateStop(it) - front() > -40) {
          it.animT += dt; // esperando delante; al rato se abre sola
          if (it.animT > g.auto) openGate(it);
        }
      }
      if (it.kind === 'cannon' && it.state !== 'idle') it.k += dt;
    }
    if (cannon && cannon.k > GADGETS.cannon.wait) fireCannon();
  }

  // Monedas por donde vuela el tren (trampolín y cañón), con la gravedad de este mundo.
  function gadgetCoins() {
    const list = [];
    const arc = (x0, alt0, v, sp, d) => {
      const tt = d / sp;
      return alt0 + v * tt - (gravity / 2) * tt * tt;
    };
    for (const it of items) {
      if (it.kind === 'trampoline') {
        const v = GADGETS.trampoline.vel * Math.sqrt(world.gravity);
        for (let i = 0; i < 5; i++) {
          const d = 90 + i * 130;
          list.push({ kind: 'coin', x: it.x + d, alt: arc(it.x, 0, v, RUN.maxSpeed, d) + th * 0.45 });
        }
      } else if (it.kind === 'cannon') {
        const m = cannonMouth(it.x);
        const v = GADGETS.cannon.vel * Math.sqrt(world.gravity);
        for (let i = 1; i <= 7; i++) {
          const d = i * 160;
          const a = arc(m.x, m.alt - th * 0.4, v, RUN.turboSpeed, d) + th * 0.45;
          if (a > 40) list.push({ kind: 'coin', x: m.x + d, alt: a });
        }
      }
    }
    addItems(list);
  }

  // ---------- Jefe final ----------
  function bossInteract() {
    const c = bossContact(boss, { front: front(), back: back(), alt });
    if (c === 'block') {
      // Le corta el paso: el tren rebota y el jefe se ríe. El botón de saltar da la pista.
      x -= front() - (boss.x - 6);
      speed = RUN.bounceSpeed;
      stun = RUN.stunTime;
      turboT = 0;
      boss.laugh = 1.2;
      shake = 0.3;
      game.sound('bonk');
      if (t - laughAt > 1.2) {
        laughAt = t;
        game.sound('laugh');
        fx.text(boss.x + boss.w * 0.3, -(boss.h + 170), '¡JA, JA!', { color: '#6a1b9a' });
      }
    } else if (c === 'guard') {
      // Le cae encima, pero está tapado (oso) o con los pinchos fuera (cactus): rebota sin daño.
      airborne = true;
      vy = 650;
      speed = -200;
      stun = 0.3;
      turboT = 0;
      boss.laugh = 1;
      game.sound('boing');
      fx.text(boss.x + boss.w * 0.3, -(boss.h + 170), boss.kind === 'cactus' ? '¡AY, QUE PINCHA!' : '¡NO, NO!', { color: '#5d4037', size: 38 });
    } else if (c === 'stomp') {
      const res = stompBoss(boss);
      airborne = true;
      vy = boss.kind === 'jelly' ? 1150 : 760; // la gominola lanza muy alto
      speed = -160;
      stun = 0.25;
      turboT = 0;
      shake = 0.4;
      game.sound('boing');
      fx.burst(boss.x + boss.w / 2, -(boss.h + 60), { count: 14, colors: ['#ffeb3b', '#ffffff'], speed: 320, gravity: 300, life: 0.9, size: 24, shape: 'star' });
      fx.impact(boss.x + boss.w / 2, -boss.h * 0.6, 1.2);
      if (res === 'defeated') bossDefeated();
      else fx.text(boss.x + boss.w / 2, -(boss.h + 190), '¡BOING!', { style: 'boom', size: 40 });
    } else if (c === 'over') {
      jumpInFront(boss, front());
      game.sound('laugh');
    }
  }

  const onTrain = (p) => {
    const y = groundY() + camY - alt;
    return p.x > back() - cam() && p.x < front() - cam() && p.y > y - th && p.y < y + 20;
  };
  const onBoss = (p) => {
    if (boss.state === 'defeated' || boss.x - front() > 1000) return false;
    const y = groundY() + camY - boss.lift;
    const bx = boss.x - cam();
    return p.x > bx - 20 && p.x < bx + boss.w + 20 && p.y > y - boss.h - 30 && p.y < y + 30;
  };

  // El jefe se presenta al verse (y se dice su truco).
  function bossIntro() {
    if (boss.seen || boss.state !== 'wait' || boss.x - front() > 1050) return;
    boss.seen = true;
    const info = BOSS_INFO[boss.kind];
    game.speak(info.say, { queue: true });
    uiFx.text(view.W / 2, 220, info.title, { style: 'boom', size: 44, life: 2 });
    game.sound(boss.kind === 'truck' ? 'laugh' : boss.kind === 'bear' || boss.kind === 'gorilla' ? 'growl' : 'boing');
  }

  // Rato delante sin poder con él: se repite el truco (y la mano señala el botón, al dibujar).
  function bossHelp() {
    if (boss.stuck > BOSS_TRICKS.giveUp) zapBoss();
    else if (boss.seen && bossNeedsHelp(boss)) game.speak(BOSS_INFO[boss.kind].say, { queue: true });
  }

  // Cocos y bolas de nieve contra el tren: le hacen rebotar un poco.
  function bossShots() {
    for (const sh of boss.shots) {
      if (sh.gone || !shotHits(sh, { x0: back(), x1: front(), alt, h: th })) continue;
      sh.gone = true;
      const colors = sh.kind === 'coconut' ? ['#6d4c41', '#8d6e63', '#ffffff'] : ['#ffffff', '#e3f2fd'];
      fx.burst(sh.x, -sh.alt, { count: 16, colors, speed: 320, gravity: 800, life: 0.7, size: 16, up: 150 });
      if (powerOn('shield') || powerOn('fly')) continue; // con superpoder, ni lo nota
      speed = Math.min(speed, 0) - 160;
      stun = 0.4;
      turboT = 0;
      if (!airborne) {
        airborne = true;
        vy = 320;
      }
      game.sound(sh.kind === 'coconut' ? 'bonk' : 'splash');
      fx.text(x + 40, -(alt + th + 80), sh.kind === 'coconut' ? '¡TOC!' : '¡PLOF!', { style: 'boom', size: 36, vx: speed });
    }
  }

  function bossDefeated() {
    runStats.bosses.push(boss.kind);
    const cx = boss.x + boss.w / 2;
    const debris = ['#7b1fa2', '#e040fb', '#212121', '#ff9800'];
    explode(cx, boss.h * 0.6, 2.2, debris);
    booms = [
      { at: t + 0.3, x: cx - 90, alt: boss.h * 0.9, debris },
      { at: t + 0.6, x: cx + 80, alt: boss.h * 0.4, debris },
    ];
    shake = 0.8;
    uiFx.confetti(view.W, 120);
    game.sound('fanfare');
    giveCoins(BOSS.coins, cx, boss.h);
  }

  function splashMud(it) {
    it.done = true;
    fx.burst(x, -10, { count: 22, colors: ['#6d4c41', '#8d6e63', '#4e342e'], speed: 380, gravity: 1500, life: 0.9, size: 16, up: 380 });
    game.sound('splash');
    addDirt(DIRT.perMud);
  }

  // ---------- Animales ----------
  // Estados: idle (quieto lejos) → walk (viene hacia el tren) → wait (espera delante)
  //          duck (el tren le pasa por encima) → happy (salta de alegría)
  //          bump (el tren le ha dado: se aparta de un brinco) | flee (se aparta por la bocina)
  function animalSays(it) {
    const sp = SPECIES[it.species];
    game.sound(sp.sound);
    fx.text(it.x + sp.w / 2, -(sp.h + 70), sp.word, { color: '#5d4037' });
  }

  function duckAnimal(it) {
    const sp = SPECIES[it.species];
    it.state = 'duck';
    game.sound('yay');
    fx.burst(it.x + sp.w / 2, -sp.h, { count: 12, colors: ['#fff59d', '#ffffff', '#ffeb3b'], speed: 300, gravity: 300, life: 0.9, size: 22, shape: 'star' });
    giveCoins(it.coins, it.x + sp.w / 2, sp.h);
    tally('jump');
  }

  function bumpAnimal(it) {
    const sp = SPECIES[it.species];
    it.state = 'bump';
    it.k = 0;
    it.done = true;
    animalSays(it);
    fx.burst(it.x + sp.w / 2, -sp.h * 0.6, { count: 8, colors: ['#ffeb3b', '#ffffff'], speed: 240, gravity: 200, life: 0.8, size: 24, shape: 'star' });
    // El tren rebota un poquito; sin manchas ni golpe fuerte.
    speed = Math.min(speed, 0) - 120;
    stun = 0.3;
    if (!airborne) {
      airborne = true;
      vy = 320;
    }
    game.sound('bonk');
    shake = 0.15;
  }

  function fleeAnimal(it) {
    it.state = 'flee';
    it.k = 0;
    it.done = true;
    animalSays(it);
  }

  function honk() {
    if (hornT > 0 || arrived) return;
    hornT = RUN.hornCooldown;
    game.horn();
    const top = -(alt + th);
    fx.burst(x + bb.maxX * s * 0.4, top, { count: 8, colors: ['#ffffff', '#eceff1'], speed: 90, gravity: -160, life: 1, size: 44, up: 140, dx: speed * 0.8 });
    fx.text(x + bb.maxX * s * 0.4, top - 70, '¡CHU-CHUUU!', { color: '#1565c0', size: 36, vx: speed });
    tally('horn');
    const f = front();
    if (cannon && cannon.k > 0.4) fireCannon();
    if (honkBoss(boss, f)) {
      game.sound('squeak');
      fx.text(boss.x + boss.w * 0.3, -(boss.h + 160), '¡OH!', { style: 'boom', size: 44 });
    }
    for (const it of items) {
      if ((it.kind === 'barrier' || it.kind === 'drawbridge') && it.state === 'idle' && gateStop(it) - f < RUN.hornRange && gateStop(it) - f > -50) openGate(it);
    }
    let away = false;
    for (const it of items) {
      if (it.kind !== 'animal' || it.done || it.state === 'duck') continue;
      const d = it.x - f;
      if (d > RUN.hornRange) break;
      if (d > -60) {
        fleeAnimal(it);
        away = true;
      }
    }
    if (away && learning('animal')) game.store.sawHelp('animal');
  }

  // Animales y barriles que se mueven hacia el tren.
  function updateMovers(dt) {
    const f = front();
    for (const it of items) {
      if (it.kind === 'animal') {
        it.animT += dt;
        const free = it.state === 'idle' || it.state === 'walk' || it.state === 'wait';
        if (turboT > 0 && free && it.x - f < RUN.turboClear && it.x - f > -40) fleeAnimal(it);
        if (it.state === 'idle' && it.x - f < RUN.animalWake) it.state = 'walk';
        if (it.state === 'walk') {
          const step = RUN.animalSpeed * dt;
          if (it.ox - it.x + step > RUN.animalWalkMax || it.x - f < 30) it.state = 'wait';
          else it.x -= step;
        }
        if (it.state === 'bump' || it.state === 'flee' || it.state === 'happy') {
          it.k += dt / 0.9;
          if (it.k >= 1 && it.state !== 'happy') it.gone = true;
        }
      } else if (it.kind === 'rollbarrel' && !it.broken) {
        if (!it.rolling && !it.stopped && it.x - f < RUN.rollWake) it.rolling = true;
        if (it.rolling) {
          const step = RUN.rollSpeed * dt;
          it.x -= step;
          it.rot -= step / (SIZES.rollbarrel.h / 2);
          if (it.ox - it.x >= RUN.rollMax) {
            it.rolling = false;
            it.stopped = true;
          }
        }
      }
    }
  }

  function collide() {
    const f = front();
    const b = back();
    const cl = x + bb.minX * s * 0.85;
    const cr = x + bb.maxX * s * 0.85;
    const r = SIZES.coinR;
    for (const it of items) {
      if (it.done) continue;
      if (it.x > f + 300) break;
      if (it.kind === 'coin') {
        if (it.x + r > cl && it.x - r < cr && it.alt + r > alt && it.alt - r < alt + th) {
          it.done = true;
          purse.loose += 1;
          game.sound('coin');
          flyCoin(it.x, it.alt);
          tally('coin');
        }
      } else if (it.kind === 'gem') {
        if (it.x + GEM_R > cl && it.x - GEM_R < cr && it.alt + GEM_R > alt && it.alt - GEM_R < alt + th) {
          it.done = true;
          giveCoins(2, it.x, it.alt);
          fx.burst(it.x, -it.alt, { count: 12, colors: [it.color, '#ffffff'], speed: 300, gravity: 300, life: 0.8, size: 20, shape: 'star' });
        }
      } else if (it.kind === 'star') {
        if (it.x + 32 > cl && it.x - 32 < cr && it.alt + 32 > alt && it.alt - 32 < alt + th) takeStar(it);
      } else if (it.kind === 'egg') {
        if (it.x + EGG_R > cl && it.x - EGG_R < cr && it.alt + EGG_R > alt && it.alt - EGG_R < alt + th) {
          it.done = true;
          eggFound = true;
          runStats.eggs += 1;
          giveCoins(5, it.x, it.alt);
          fx.burst(it.x, -it.alt, { count: 30, colors: ['#ffd54f', '#ffffff', '#ff8f00'], speed: 420, gravity: 300, life: 1.2, size: 22, shape: 'star' });
          uiFx.text(view.W / 2, 220, '¡HUEVO DORADO!', { style: 'boom', size: 52, life: 1.8 });
          game.sound('yay');
          game.speak('¡Huevo dorado!');
        }
      } else if (it.kind === 'trampoline') {
        if (x >= it.x - 10 && x <= it.x + GADGETS.trampoline.w && alt < 30 && vy <= 0) bounceTrampoline(it);
        else if (x > it.x + GADGETS.trampoline.w) it.done = true;
      } else if (it.kind === 'barrier' || it.kind === 'drawbridge') {
        if (powerOn('fly') && it.state === 'idle' && gateStop(it) - f < 300) openGate(it);
        if (it.state !== 'open' && f > gateStop(it) && !powerOn('fly')) {
          // Cortan el paso hasta que se abren (también saltando).
          x -= f - gateStop(it);
          speed = Math.min(speed, 0);
        } else if (it.state === 'open' && b > it.x + GADGETS[it.kind].w) it.done = true;
      } else if (it.kind === 'cannon') {
        if (it.state === 'idle' && f >= it.x + 40 && !powerOn('fly')) loadCannon(it);
        else if (it.state === 'idle' && b > it.x + GADGETS.cannon.w) it.done = true;
        else if (it.state === 'fired') it.done = true;
      } else if (it.kind === 'box') {
        const size = SIZES.boxes[it.variant];
        if (f >= it.x && b <= it.x + size.w && alt < size.h) breakBox(it);
        else if (b > it.x + size.w) it.done = true;
      } else if (it.kind === 'barrels') {
        const size = barrelGroupSize(it.count);
        if (f >= it.x && b <= it.x + size.w && alt < size.h) breakBarrels(it);
        else if (b > it.x + size.w) it.done = true;
      } else if (it.kind === 'rollbarrel') {
        const { w, h } = SIZES.rollbarrel;
        const over = f >= it.x + 8 && b <= it.x + w - 8;
        if (over && !it.cleared) {
          if (airborne && alt > h * 0.5) {
            // ¡Saltado! Moneda ya; si luego cae encima, explota igual.
            it.cleared = true;
            game.sound('yay');
            giveCoins(it.coins, it.x + w / 2, h);
          } else {
            breakRollBarrel(it);
          }
        } else if (over && it.cleared && alt < h * 0.5) {
          breakRollBarrel(it);
        } else if (b > it.x + w) {
          it.done = true;
        }
      } else if (it.kind === 'cars') {
        const { w, h } = SIZES.car;
        for (let i = 0; i < it.count; i++) {
          const cx0 = it.x + i * CAR_STEP;
          if (it.cars[i] !== 'ok' || !(f >= cx0 + 6 && b <= cx0 + w - 6)) continue;
          if (alt > h + 20) continue; // pasa por encima
          if (alt >= h * 0.3) crushCar(it, i);
          else explodeCar(it, i);
        }
        if (b > it.x + it.count * CAR_STEP) it.done = true;
      } else if (it.kind === 'turbo') {
        const tr = SIZES.turbo.r;
        if (it.x + tr > cl && it.x - tr < cr && it.alt + tr > alt && it.alt - tr < alt + th) startTurbo(it);
        else if (b > it.x + tr) it.done = true;
      } else if (it.kind === 'rock') {
        if (!it.passing && f >= it.x && f <= it.x + 40) {
          if (alt < 40) hitRock(it, f);
          else it.passing = true;
        }
        if (b > it.x + SIZES.rock.w + 40) it.done = true;
      } else if (it.kind === 'fence') {
        if (powerOn('fly') && alt > SIZES.fence.h) {
          if (b > it.x + SIZES.fence.w) it.done = true;
        } else if (f >= it.x && b <= it.x + SIZES.fence.w) hitFence(it, f);
        else if (b > it.x + SIZES.fence.w) it.done = true;
      } else if (it.kind === 'mud') {
        if (x >= it.x && x <= it.x + SIZES.mud.w && alt < 5) splashMud(it);
        else if (b > it.x + SIZES.mud.w) it.done = true;
      } else if (it.kind === 'animal') {
        const sp = SPECIES[it.species];
        const ax0 = it.x + 12;
        const ax1 = it.x + sp.w - 12;
        const over = f >= ax0 && b <= ax1;
        if (it.state === 'duck') {
          if (over && !airborne && alt < sp.h * 0.5) {
            fleeAnimal(it); // el tren baja encima: se aparta de un salto
          } else if (b > ax1) {
            it.state = 'happy';
            it.k = 0;
            it.done = true;
            animalSays(it);
            if (learning('animal')) game.store.sawHelp('animal'); // saltarlo también vale
          }
        } else if (over) {
          if (alt > sp.h * 0.5) duckAnimal(it);
          else bumpAnimal(it);
        }
      }
    }
  }

  function updatePhysics(dt) {
    if (cannon) {
      speed = 0; // dentro del cañón, esperando el disparo
      return;
    }
    if (startT > 0) {
      // Un momento parado al empezar; luego pita y arranca solo.
      startT -= dt;
      speed = 0;
      if (startT <= 0) {
        game.sound('whistle');
        fx.text(x + 60, -(th + 90), '¡VAMOS!', { style: 'boom', size: 44 });
      }
    } else if (arrived) {
      const remaining = track.length + 200 - x;
      speed = Math.max(0, Math.min(RUN.maxSpeed, remaining * 2));
    } else if (station.state === 'braking') {
      // Entra solo en la estación de viajeros y para.
      const rem = station.stopX - x;
      const want = Math.min(RUN.maxSpeed * 0.8, Math.max(20, rem * 2));
      speed += (want - speed) * Math.min(1, dt * 4);
      if (rem < 4 && !airborne) {
        x = station.stopX;
        startBoarding();
      }
    } else if (station.state === 'boarding') {
      speed = 0;
    } else if (turboT > 0) {
      speed += (RUN.turboSpeed - speed) * Math.min(1, dt * 4);
    } else if (stun > 0) {
      stun -= dt;
      speed += (0 - speed) * Math.min(1, dt * 5);
    } else {
      // Avanza solo. Al acabar el turbo baja poco a poco a la velocidad normal; mientras se
      // elige el camino del desvío, va más despacio.
      const top = fork.state === 'choose' ? EXTRAS.forkChooseSpeed : RUN.maxSpeed;
      speed = speed > top ? Math.max(top, speed - RUN.decel * dt) : Math.min(top, speed + RUN.accel * dt);
    }
    // Barrera o puente cerrado delante: frena poco a poco hasta pararse justo antes.
    const gate = !arrived && !powerOn('fly') && closedGate();
    if (gate) speed = Math.min(speed, Math.sqrt(2 * 900 * Math.max(0, gateStop(gate) - front() - 2)));
    // Mientras se explica la bocina, espera delante del animal (si salta, sigue).
    if (lesson && !airborne) speed = Math.min(speed, Math.sqrt(2 * 900 * Math.max(0, lesson.x - front() - RUN.teachStop)));
    x = Math.max(0, x + speed * dt);
    wheelRot += (speed * dt) / (wheelR * s);

    if (powerOn('fly')) {
      // Superpoder de volar: arriba, por encima de todo, meciéndose un poco.
      airborne = true;
      onRamp = false;
      vy = 0;
      const sway = superPower.style === 'swing' ? Math.sin(t * 2.5) * 70 : Math.sin(t * 3) * 18;
      alt += (POWER.flyAlt + sway - alt) * Math.min(1, dt * 3);
      return;
    }
    if (airborne) {
      vy -= gravity * dt;
      alt += vy * dt;
      const g = groundAt(x);
      if (vy <= 0 && alt <= g.h) {
        if (train.power === 'smash' && vy < -650) smashLanding();
        alt = g.h;
        vy = 0;
        airborne = false;
        onRamp = g.ramp;
      }
    } else {
      const g = groundAt(x);
      if (onRamp && !g.ramp && speed > 60) {
        airborne = true;
        vy = RUN.rampVel * Math.max(0.6, Math.min(1, speed / RUN.maxSpeed));
        game.sound('jump');
      } else if (alt > g.h + 4) {
        airborne = true;
        vy = 0;
      } else {
        alt = g.h;
      }
      onRamp = g.ramp && !airborne;
    }
  }

  function drawAnimalItem(ctx, it, ix, base) {
    const sp = SPECIES[it.species];
    const cx = ix + sp.w / 2;
    const at = it.animT;
    const k = Math.min(1, it.k || 0);
    const fade = k > 0.7 ? (1 - k) / 0.3 : 1;
    switch (it.state) {
      case 'walk':
        drawAnimal(ctx, it.species, cx, base, { t: at, walk: true });
        break;
      case 'wait':
        drawAnimal(ctx, it.species, cx, base - Math.max(0, Math.sin(at * 6)) * 12, {});
        break;
      case 'duck':
        drawAnimal(ctx, it.species, cx, base, { duck: 1 });
        break;
      case 'happy':
        drawAnimal(ctx, it.species, cx, base - Math.sin(Math.min(1, k / 0.45) * Math.PI) * 70, { t: at, walk: k < 0.45 });
        break;
      case 'bump':
        drawAnimal(ctx, it.species, cx + 200 * k, base - (Math.sin(k * Math.PI) * 170 + 70 * k), {
          t: at, walk: true, scale: 1 - 0.5 * k, rot: Math.sin(k * Math.PI) * 0.5, alpha: fade,
        });
        break;
      case 'flee':
        drawAnimal(ctx, it.species, cx + 140 * k, base - (Math.abs(Math.sin(k * 3 * Math.PI)) * 40 + 110 * k), {
          t: at, walk: true, flip: true, scale: 1 - 0.5 * k, alpha: fade,
        });
        break;
      default:
        drawAnimal(ctx, it.species, cx, base, {});
    }
  }

  function animalAhead() {
    const f = front();
    return items.some((it) => it.kind === 'animal' && !it.done && it.state !== 'duck' && it.x - f > -40 && it.x - f < RUN.animalWake);
  }

  // ---------- Estación de viajeros (mitad de vía) ----------
  // Estados: ahead → braking (entra sola) → boarding (subir a los 4 al vagón) → done.
  // Viajeros: wait (en el andén) | held (en el dedo) | boarded (asomados al vagón) | off (bajan al final).
  const cam = () => x - trainScreenX();
  const wagonPieces = () => train.pieces.filter((p) => p.type === 'wagon').sort((a, b) => b.x - a.x);
  const peekScale = () => 0.62 * (s / RUN.scale);

  function stationLayout() {
    const L = station.stopX + bb.maxX * s + 70;
    const R = station.stopX - trainScreenX() + view.W - view.safe.right - 60;
    station.slots = platformSlots(L, R);
    station.x0 = L - 40;
    station.x1 = R + 40;
  }

  function setupStation() {
    const local = world.animals.slice(0, 2);
    while (local.length < 2) local.push(local[0]);
    const others = shuffle(rng, SPECIES_IDS.filter((id) => !world.animals.includes(id)));
    const species = shuffle(rng, [...local, others[0], others[1]]);
    station = { stopX: track.stopX, state: 'ahead', t: 0, idle: 0, held: null };
    stationLayout();
    board = createBoarding(station.slots.map((sl) => ({ x: sl.x, y: sl.foot - 50 * sl.scale })), species);
    board.list.forEach((p, i) => Object.assign(p, {
      dx: p.x, dy: p.y, scale: station.slots[i].scale, animT: i * 0.7, k: 1, fromX: 0, fromY: 0,
    }));
  }

  // Si cambia el tamaño de la pantalla, los que esperan se recolocan.
  function relayoutStation() {
    if (!station || station.state === 'done') return;
    stationLayout();
    board.list.forEach((p, i) => {
      const sl = station.slots[i];
      p.homeX = sl.x;
      p.homeY = sl.foot - 50 * sl.scale;
      p.scale = sl.scale;
      if (p.state === 'wait') {
        p.x = p.homeX;
        p.y = p.homeY;
      }
    });
  }

  function wagonRects() {
    return wagonPieces().map((pc) => ({ x: x + (pc.x - pc.w / 2) * s, y: (pc.y - pc.h / 2) * s - alt, w: pc.w * s, h: pc.h * s }));
  }

  // Pies de un viajero asomado a su vagón.
  function seatPos(p, bounce = 0) {
    const wg = wagonPieces();
    const { wagon, frac } = seatSpot(wg.length, p.seat);
    const pc = wg[wagon];
    return { x: x + (pc.x - pc.w / 2 + pc.w * frac) * s, foot: (pc.y - pc.h / 2) * s - alt - bounce + 6 * (s / RUN.scale) };
  }

  function startBoarding() {
    station.state = 'boarding';
    station.t = 0;
    station.idle = 0;
    speed = 0;
    game.sound(SPECIES[board.list[0].species].sound);
    game.speak(STATION_HELP, { queue: true });
  }

  function boardPassenger(p) {
    p.k = 0;
    p.fromX = p.dx;
    p.fromY = p.dy + 50 * p.scale;
    station.idle = 0;
    fx.burst(p.x, p.y, { count: 14, colors: ['#fff59d', '#ffffff', '#ffeb3b'], speed: 300, gravity: 300, life: 0.8, size: 20, shape: 'star' });
    giveCoins(RUN.passengerCoins, p.x, -p.y);
    if (allBoarded(board)) {
      // ¡Todos a bordo! Pita y a seguir.
      station.state = 'done';
      station.held = null;
      hornT = 0;
      game.speak('¡Todos a bordo!');
      honk();
      game.sound('yay');
      if (learning('viajeros')) game.store.sawHelp('viajeros');
      uiFx.confetti(view.W, 50);
    }
  }

  // Si al rato no lo ha conseguido, se suben solos.
  // Sube de un salto, esté donde esté.
  function hopOn(p) {
    const rects = wagonRects();
    const r = rects[0];
    p.state = 'held';
    dropPassenger(board, p, r.x + r.w / 2, r.y + r.h / 2, rects);
    boardPassenger(p);
  }

  function autoBoard() {
    for (const p of board.list) if (p.state !== 'boarded') hopOn(p);
  }

  // Al soltarlo: vale un toque sin arrastrar, o haberlo acercado un buen trozo al vagón.
  function nearEnough(h, p) {
    if (Math.hypot(p.x - h.x0, p.y - h.y0) < 45) return true;
    const r = wagonRects()[0];
    const wx = r.x + r.w / 2 - cam();
    const wy = r.y + r.h / 2 + groundY() + camY;
    return Math.hypot(p.x - wx, p.y - wy) < Math.hypot(h.x0 - wx, h.y0 - wy) * 0.65;
  }

  // En la estación final se bajan todos de un salto.
  function startUnload() {
    const L = front() + 80;
    const R = cam() + view.W - view.safe.right - 40;
    const step = Math.min(150, (R - L) / 4);
    board.list.forEach((p, i) => {
      const sp = seatPos(p);
      Object.assign(p, {
        state: 'off', fromX: sp.x, fromY: sp.foot, toX: L + step * (i + 0.5), k: -i * 0.3,
        scale: Math.min(0.9, step / 150), landed: false,
      });
    });
  }

  function updatePassengers(dt) {
    board.list.forEach((p, i) => {
      p.animT += dt;
      if (p.state === 'held') {
        p.dx = p.x;
        p.dy = p.y;
      } else if (p.state === 'wait') {
        p.dx += (p.x - p.dx) * Math.min(1, dt * 10);
        p.dy += (p.y - p.dy) * Math.min(1, dt * 10);
      } else if (p.state === 'boarded') {
        p.k = Math.min(1, p.k + dt / 0.35);
      } else if (p.state === 'off') {
        p.k += dt / 0.8;
        if (p.k >= 1 && !p.landed) {
          p.landed = true;
          const sp = SPECIES[p.species];
          game.sound(sp.sound);
          fx.text(p.toX, -(sp.h * p.scale + 60), sp.word, { color: '#5d4037', size: 34 });
          const n = board.list.length;
          giveCoins(i === 0 ? RUN.unloadCoins - (n - 1) : 1, p.toX, sp.h * p.scale);
        }
      }
    });
    if (station.state === 'boarding') {
      station.t += dt;
      if (!station.held) {
        const before = station.idle;
        station.idle += dt;
        if (Math.floor(before / RUN.helpAgain) < Math.floor(station.idle / RUN.helpAgain)) game.speak(STATION_HELP);
      }
      if (station.t > RUN.stationAuto && !station.held) autoBoard();
    }
  }

  function drawPassenger(ctx, p, camX, base, opts) {
    drawAnimal(ctx, p.species, p.dx - camX, base + p.dy + 50 * p.scale, { scale: p.scale, ...opts });
  }

  // Los que van asomados al vagón (se dibujan antes que el tren, que les tapa las patas).
  function drawRiders(ctx, camX, base, bounce) {
    for (const p of board.list) {
      if (!(p.state === 'boarded' || (p.state === 'off' && p.k < 0))) continue;
      const sp = seatPos(p, bounce);
      const wob = speed > 20 ? Math.sin(t * 9 + p.seat * 1.7) * 3 : 0;
      if (p.state === 'boarded' && p.k < 1) {
        // Saltando del andén al vagón.
        const k = p.k;
        const px = p.fromX + (sp.x - p.fromX) * k;
        const py = p.fromY + (sp.foot - p.fromY) * k - Math.sin(k * Math.PI) * 120;
        drawAnimal(ctx, p.species, px - camX, base + py, { scale: p.scale + (peekScale() - p.scale) * k, flip: true, t: p.animT, walk: true });
      } else {
        drawAnimal(ctx, p.species, sp.x - camX, base + sp.foot + wob, { scale: peekScale(), flip: true });
      }
    }
  }

  // Los del andén, el que lleva el dedo y los que se bajan al final (delante del tren).
  function drawWalkers(ctx, camX, base) {
    const boarding = station.state === 'boarding';
    for (const p of board.list) {
      if (p.state === 'wait') {
        const hop = boarding ? Math.max(0, Math.sin(p.animT * 4)) * 14 : 0;
        const hinted = station.hint === p ? Math.sin(t * 14) * 0.15 : 0;
        drawAnimal(ctx, p.species, p.dx - camX, base + p.dy + 50 * p.scale - hop, { scale: p.scale, rot: hinted });
      } else if (p.state === 'off' && p.k >= 0) {
        const k = Math.min(1, p.k);
        const px = p.fromX + (p.toX - p.fromX) * k;
        const hop = p.landed ? Math.abs(Math.sin(p.animT * 5)) * 26 : 0;
        const py = p.fromY * (1 - k) - Math.sin(k * Math.PI) * 160 - hop;
        drawAnimal(ctx, p.species, px - camX, base + py, { scale: peekScale() + (p.scale - peekScale()) * k, flip: true, t: p.animT, walk: !p.landed });
      }
    }
    const h = station.held && station.held.pas;
    if (h) drawPassenger(ctx, { ...h, scale: h.scale * 1.15 }, camX, base, { t: h.animT, walk: true, rot: Math.sin(t * 12) * 0.12 });
  }

  // Pista: una mano toca al primer viajero (basta un toque para que suba).
  function drawBoardingHint(ctx, camX, base) {
    station.hint = null;
    if (station.state !== 'boarding' || station.held || station.idle < (learning('viajeros') ? RUN.stationHintNew : RUN.stationHint)) return;
    const p = board.list.find((q) => q.state === 'wait');
    if (!p) return;
    station.hint = p;
    drawHand(ctx, p.dx - camX + 14, base + p.dy + 10 + Math.abs(Math.sin(t * 4)) * 22, 1.1);
  }

  return {
    enter({ trainId, ...won } = {}) {
      train = getTrain(trainId);
      bb = trainBounds(train);
      s = Math.min(RUN.scale, (view.W * 0.55) / bb.w); // los trenes largos, algo más pequeños en pantallas estrechas
      th = bb.h * s;
      wheelR = train.pieces.find((p) => p.type === 'wheel').w / 2;
      rng = createRng(Date.now() >>> 0);
      // La vía del mapa que toca (sin elegir: la primera sin terminar).
      level = currentLevel(game, 'run');
      // El primer viaje de todos solo enseña a saltar y a pitar: lo demás se estrena en el siguiente.
      firstRide = level.index === 0 && !((game.store.state.stars[0] || 0) & 1);
      track = generateTrack(rng, firstRide ? { ...TRACK, length: EXTRAS.firstLength } : TRACK, { difficulty: level.difficulty, kinds: levelKinds(level.index), fork: !firstRide });
      world = worldById(level.world);
      game.store.nextWorld(); // cuenta la partida (para el minijuego del final)
      gravity = RUN.gravity * world.gravity; // en el espacio y bajo el mar se salta más alto
      game.music('run', world.tune);
      boss = createBoss(track.bossX, BOSS_OF[world.id] || 'truck');
      camShift = 0;
      setupStation();
      laughAt = -9;
      told = new Set();
      lesson = null;
      lessonT = 0;
      booms = [];
      items = track.items.map((it) => ({
        ...it,
        done: false,
        broken: false,
        passing: false,
        hits: 0,
        wobble: 0,
        ox: it.x,
        state: 'idle',
        animT: 0,
        k: 0,
        rot: 0,
        species: it.kind === 'animal' ? world.animals[it.variant % world.animals.length] : null,
        cars: it.kind === 'cars' ? Array(it.count).fill('ok') : null,
      }));
      x = 0;
      speed = 0;
      alt = 0;
      vy = 0;
      airborne = false;
      onRamp = false;
      stun = 0;
      wheelRot = 0;
      hornT = 0;
      turboT = 0;
      hookT = 0;
      startT = RUN.startDelay;
      crunchTextAt = -1;
      party = null;
      partyEndT = 0;
      fireworkT = 0;
      purse.start(won);
      spots = [];
      camY = 0;
      shake = 0;
      arrived = false;
      arriveT = 0;
      t = 0;
      flying = [];
      fx = createFx();
      uiFx = createFx();
      jumpIds.clear();
      hornIds.clear();
      // Misión (se dice en alto), sorpresas y desvío de esta partida.
      mission = pickMission(rng, track.items);
      cardT = 0;
      introSaid = false;
      surprises = (firstRide ? [] : planSurprises(rng, track)).map((sp) => ({ ...sp, state: 'wait' }));
      chaseT = 0;
      dino = null;
      fork = { x: track.forkX, len: track.forkLen, state: 'ahead', route: null };
      // Huevo dorado: solo se alcanza saltando (más alto que el tren, por debajo de lo que salta).
      runStats = { cars: 0, boxes: 0, jumps: 0, fences: 0, eggs: 0, races: 0, powers: 0, cannons: 0, bosses: [], worlds: [world.id] };
      race = null;
      if (level.race) {
        const pool = TRAINS.filter((o) => o.id !== train.id && !o.gift).map((o) => o.id);
        race = createRace(track, pool[(level.index * 7 + 3) % pool.length]);
        race.intro = false;
        rival = getTrain(race.rivalId);
        rivalBB = trainBounds(rival);
        rivalS = s * 0.72;
      }
      superPower = powerOf(train.id);
      charge = 0;
      fullT = 0;
      power = null;
      zaps = [];
      rings = [];
      powerIds.clear();
      if (!firstRide) addItems(placeStars(track, itemReach));
      cannon = null;
      trampT = 0;
      superUsed = false;
      gadgetCoins();
      eggFound = false;
      eggAlt = th + EGG_R + 0.5 * (RUN.jumpVel ** 2 / (2 * gravity));
      if (track.egg.where === 'air') addItems([{ kind: 'egg', x: track.egg.x, alt: eggAlt }]);
      warm = createWarmer(warmList(), view);
      layout();
    },
    exit() {
      purse.bank();
      if (station) station.held = null;
      jumpIds.clear();
      hornIds.clear();
      powerIds.clear();
    },
    resize() {
      layout();
      relayoutStation();
    },
    // Para las pruebas en el ordenador (ver main.js).
    // La misión se dice al cerrar el cartel de ayuda (o al empezar, si no sale).
    started() {
      if (!introSaid) game.speak(mission.text);
      introSaid = true;
    },
    debug: () => ({
      x, alt, speed, airborne, coins: purse.total(), turboT, party, boss, world: world.id, front: front(), back: back(), items,
      station, passengers: board.list, wagons: wagonRects(), cam: cam(), base: groundY() + camY,
      lesson, firstRide, mission, surprises, fork, chaseT, dino, night: nightAmount(), level: level.index, egg: track.egg, eggAlt, eggFound, charge, power, superPower, race,
    }),
    chooseRoute,
    fillPower: () => {
      charge = POWER.charge;
    },
    warp: (nx) => {
      x = nx;
      for (const it of items) if (it.x < nx) it.done = true;
      for (const sp of surprises) if (sp.x < nx) sp.state = 'done';
      cardT = Math.max(cardT, EXTRAS.missionCard + 1);
      if (nx > station.stopX && station.state !== 'done') {
        board.list.forEach((p, i) => Object.assign(p, { state: 'boarded', seat: i, k: 1 }));
        station.state = 'done';
      }
    },
    update(dt) {
      t += dt;
      fx.update(dt);
      uiFx.update(dt);
      shake = Math.max(0, shake - dt);
      hornT = Math.max(0, hornT - dt);
      turboT = Math.max(0, turboT - dt);
      hookT = Math.max(0, hookT - dt);
      if (station.state === 'ahead' && x >= station.stopX - RUN.stationBrake) {
        station.state = 'braking';
        turboT = 0;
      }
      cardT += dt;
      updateLesson(dt);
      updatePhysics(dt);
      updatePassengers(dt);
      updateSurprises(dt);
      updateFork();
      updateGadgets(dt);
      updatePower(dt);
      if (race) updateRival(dt);
      if (turboT > 0 && !cannon) {
        for (let i = 0; i < 2; i++) fx.flame(back() + 10, -(alt + th * 0.3), speed * 0.2);
      }
      if (train.power === 'spark' && speed > 150 && !arrived && Math.random() < 0.7) {
        // Súper Cometa: va dejando un rastro de estrellas.
        fx.burst(back() + 10, -(alt + th * (0.2 + Math.random() * 0.6)), {
          count: 1, colors: ['#26c6da', '#fff59d', '#ffffff'], speed: 70, gravity: 0, life: 0.55, size: 18, shape: 'star',
        });
      }
      updateMovers(dt);
      for (const it of items) if (it.wobble > 0) it.wobble = Math.max(0, it.wobble - dt * 2.5);
      for (const sh of updateBoss(boss, dt, front())) {
        // Bola de nieve que cae en la vía: ¡plof!
        fx.burst(sh.x, -10, { count: 12, colors: ['#ffffff', '#e3f2fd'], speed: 260, gravity: 900, life: 0.6, size: 14, up: 200 });
      }
      fullT = charge >= POWER.charge ? fullT + dt : 0;
      bossIntro();
      bossHelp();
      for (const bm of booms) {
        if (t >= bm.at) {
          bm.done = true;
          fx.explode(bm.x, -bm.alt, { scale: 1.4, debris: bm.debris, word: false });
          game.sound('boom');
          shake = 0.5;
        }
      }
      booms = booms.filter((bm) => !bm.done);
      if (!arrived) {
        collide();
        bossInteract();
        bossShots();
      }
      if (!arrived && x >= track.length) arrived = true;
      if (arrived && arriveT === 0 && track.length + 200 - x < 4) {
        arriveT = 0.001;
        // Estrellas de la vía: llegar, misión cumplida y huevo dorado.
        saveMission(game, level, { good: mission.complete, egg: eggFound, extra: { race: race ? race.state : null, boss: boss.kind } });
        game.store.addStats(runStats);
        purse.bank();
        addDirt(DIRT.base);
        game.sound('fanfare');
        uiFx.confetti(view.W, 90);
        party = createParty(view.W, view.H, rng);
        fireworkT = 0.5;
        startUnload();
      }
      if (arriveT > 0) {
        // Fiesta en la estación: globos para explotar y fuegos artificiales.
        arriveT += dt;
        party.update(dt);
        fireworkT -= dt;
        if (fireworkT <= 0) {
          fireworkT = 0.55 + Math.random() * 0.35;
          const colors = FIREWORK_COLORS[Math.floor(Math.random() * FIREWORK_COLORS.length)];
          uiFx.burst(view.W * (0.15 + Math.random() * 0.7), 90 + Math.random() * view.H * 0.3, {
            count: 30, colors, speed: 360, gravity: 220, life: 1.3, size: 16, shape: 'star',
          });
          game.sound('firework');
        }
        if (party.done) partyEndT += dt;
        if (partyEndT > 1.2 || arriveT > 25) {
          game.go('wash', { trainId: train.id, earned: purse.bank(), spots });
          return;
        }
      }
      for (const f of flying) {
        f.t += dt;
        if (f.t >= 0.6) {
          f.arrived = true;
          if (f.sound) game.sound('coin');
        }
      }
      flying = flying.filter((f) => !f.arrived);
      // La cámara baja si el tren salta tan alto que se saldría por arriba.
      const topY = groundY() - alt - th;
      const want = Math.max(0, 110 - topY);
      camY += (want - camY) * Math.min(1, dt * 6);
    },
    draw(ctx) {
      warm.next();
      const sx = shake > 0 ? (Math.random() - 0.5) * 40 * shake : 0;
      const sy = shake > 0 ? (Math.random() - 0.5) * 40 * shake : 0;
      const camX = x - trainScreenX();
      const base = groundY() + camY;

      ctx.save();
      ctx.translate(sx, sy);
      drawScenery(ctx, view.W, view.H, base, camX, world, t);
      if (race) drawRivalLane(ctx, camX, base);
      drawStation(ctx, track.length + 200 - camX, base, t);
      const fx0 = fork.x - camX;
      const fx1 = fork.x + fork.len - camX;
      const forkOnScreen = fx1 > -200 && fx0 < view.W + 200;
      if (forkOnScreen && fork.route === 'puente') drawBridgeZone(ctx, fx0, fx1, base, view.H + camY, t);
      if (forkOnScreen && fork.route === 'cueva') drawCaveBack(ctx, fx0 + 60, fx1 - 60, base);
      const signX = fork.x - 2400 - camX;
      if (signX > -200 && signX < view.W + 200) drawForkSign(ctx, signX, base, t);
      if (station.x1 - camX > -50 && station.x0 - camX < view.W + 50) drawPlatform(ctx, station.x0 - camX, station.x1 - camX, base, PLATFORM_H);
      for (const it of items) {
        const ix = it.x - camX;
        if (ix < -400 || ix > view.W + 200) continue;
        if (it.kind === 'coin') {
          if (!it.done) drawCoin(ctx, ix, base - it.alt, SIZES.coinR, t * 4 + it.x);
        } else if (it.kind === 'box') {
          if (!it.broken) drawBox(ctx, ix, base, it.variant, SIZES.boxes[it.variant]);
        } else if (it.kind === 'barrels') {
          if (!it.broken) drawBarrels(ctx, ix, base, it.count, SIZES.barrel.w, SIZES.barrel.h);
        } else if (it.kind === 'rollbarrel') {
          const rr = SIZES.rollbarrel.h / 2;
          if (!it.broken) drawRollBarrel(ctx, ix + SIZES.rollbarrel.w / 2, base - rr, rr, it.rot);
        } else if (it.kind === 'animal') {
          if (!it.gone) drawAnimalItem(ctx, it, ix, base);
        } else if (it.kind === 'cars') {
          for (let i = 0; i < it.count; i++) {
            if (it.cars[i] !== 'gone') drawCar(ctx, ix + i * CAR_STEP, base, SIZES.car.w, SIZES.car.h, carColor(it, i), it.cars[i] === 'flat');
          }
        } else if (it.kind === 'turbo') {
          if (!it.taken) drawTurbo(ctx, ix, base - it.alt - Math.sin(t * 3 + it.x) * 8, SIZES.turbo.r, t);
        } else if (it.kind === 'rock') {
          if (!it.broken) drawRock(ctx, ix, base, SIZES.rock.w, SIZES.rock.h, world.rock);
        } else if (it.kind === 'ramp') {
          drawRamp(ctx, ix, base, SIZES.ramp.w, SIZES.ramp.h);
        } else if (it.kind === 'fence') {
          if (!it.broken) drawFence(ctx, ix, base, SIZES.fence.w, SIZES.fence.h, it.hits, it.wobble, t);
        } else if (it.kind === 'mud') {
          drawMud(ctx, ix, base, SIZES.mud.w);
        } else if (it.kind === 'trampoline') {
          drawTrampoline(ctx, ix, base, it.squash || 0, t);
        } else if (it.kind === 'barrier') {
          drawBarrier(ctx, ix, base, it.state === 'idle' ? 0 : it.k, t);
        } else if (it.kind === 'drawbridge') {
          drawDrawbridge(ctx, ix, base, it.state === 'idle' ? 0 : it.k, t);
        } else if (it.kind === 'cannon') {
          drawCannon(ctx, ix, base, it.state, it.k, t);
        }
      }
      if (dino) drawGiantDino(ctx, dino.x - camX, base, dino.t, { running: dino.state === 'chase' });
      if (boss.state !== 'defeated' && boss.x - camX < view.W + 200) drawBoss(ctx, boss, boss.x - camX, base);
      for (const sh of boss.shots) drawShot(ctx, sh, sh.x - camX, base - sh.alt);
      const bounce = !airborne && speed > 20 ? Math.abs(Math.sin(t * 14)) * 4 : 0;
      if (!cannon) drawRiders(ctx, camX, base, bounce);
      if (hookT > 0) {
        // La cuerda sale disparada hacia arriba con el gancho en la punta.
        const k = hookT / 0.5;
        const wx0 = trainScreenX() + bb.maxX * s * 0.3;
        const wy0 = base - alt - th * 0.9;
        const out = Math.min(1, (1 - k) * 3);
        const wx1 = wx0 + 220 * out;
        const wy1 = wy0 + (90 - wy0) * out;
        ctx.save();
        ctx.globalAlpha = Math.min(1, k * 3);
        drawRope(ctx, wx0, wy0, wx1, wy1, 30);
        ctx.restore();
      }
      if (power) drawPowerBehind(ctx, base);
      // Con turbo, rayas de velocidad de cómic detrás del tren.
      if (turboT > 0 && !cannon) {
        const tail = trainScreenX() + bb.minX * s;
        speedLines(ctx, -40, base - alt - th * 1.05, tail + 40, base - alt - 14, t, Math.min(1, turboT * 2));
      }
      if (!cannon) drawTrain(ctx, train, trainScreenX(), base - alt, s, { wheelRot, bounce, spots, custom: game.store.state.custom[train.id], hat: game.store.state.hat });
      drawWalkers(ctx, camX, base);
      drawPowerFront(ctx, camX, base);
      // Pista: la bocina abre la barrera / el puente y dispara el cañón.
      if (boss.kind === 'bear' && boss.guard && boss.state === 'wait' && boss.x - front() < 1000) {
        drawHornBubble(ctx, boss.x + boss.w / 2 - camX, base - boss.h - 200);
      }
      const waitIt = cannon || closedGate();
      if (lesson) drawHornBubble(ctx, lesson.x + SPECIES[lesson.species].w / 2 - camX, base - SPECIES[lesson.species].h - 100);
      if (waitIt && (cannon ? cannon.k > 0.5 : waitIt.state === 'idle' && waitIt.animT > 0.4)) drawHornBubble(ctx, waitIt.x + GADGETS[waitIt.kind].w / 2 - camX, base - GADGETS[waitIt.kind].h - 150);
      if (forkOnScreen && fork.route === 'cueva') drawCaveMouths(ctx, fx0, fx1, base);
      fx.draw(ctx, -camX, base);
      drawBoardingHint(ctx, camX, base);
      ctx.restore();

      // Noche o cueva: oscuro, con los faros del tren encendidos. Las gemas brillan encima.
      const dark = nightAmount();
      if (dark > 0) {
        const tx = trainScreenX();
        darkness.draw(ctx, view.W, view.H, dark,
          { x: tx + bb.maxX * s - 6, y: base - alt - th * 0.45 },
          { x: tx + ((bb.minX + bb.maxX) / 2) * s, y: base - alt - th / 2, r: Math.max(260, bb.w * s * 0.7) }, t);
        const inCave = fork.route === 'cueva' && x > fork.x - 300 && x < fork.x + fork.len + 300;
        if (!inCave) drawNightSky(ctx, view.W, view.H, dark, t);
      }
      for (const it of items) {
        if ((it.kind !== 'gem' && it.kind !== 'egg' && it.kind !== 'star') || it.done) continue;
        const ix = it.x - camX;
        if (ix < -100 || ix > view.W + 100) continue;
        if (it.kind === 'gem') drawGem(ctx, ix, base - it.alt, GEM_R, t, it.color);
        else if (it.kind === 'star') drawPowerStar(ctx, ix, base - it.alt - Math.sin(t * 4 + it.x) * 6, 30, t + it.x);
        else drawEgg(ctx, ix, base - it.alt + Math.sin(t * 3) * 6, EGG_R, t);
      }

      // Interfaz
      const total = game.store.state.coins + purse.loose;
      const target = coinCounterTarget(counterX(), 24, total);
      for (const f of flying) {
        if (f.t < 0) continue;
        const k = Math.min(1, f.t / 0.6);
        const e = k * k;
        const fxp = f.x + (target.x - f.x) * e;
        const fyp = f.y + (target.y - f.y) * e - Math.sin(k * Math.PI) * 80;
        drawCoin(ctx, fxp, fyp, 22, t * 8);
      }
      if (party) {
        for (const b of party.balloons) if (!b.popped && !b.gone) drawBalloon(ctx, b.x + b.sx, b.y, b.r, b.color, t + b.phase);
      }
      drawProgress(ctx, view.W / 2, 50, view.W * 0.36, Math.min(1, x / track.length), train.colors.main, station.stopX / track.length);
      if (race) {
        // El rival en la barra (y la meta).
        const pw = view.W * 0.36;
        const p0 = view.W / 2 - pw / 2;
        const mx = p0 + pw * (race.finishX / track.length);
        ctx.fillStyle = '#212121';
        ctx.fillRect(mx - 3, 32, 6, 36);
        const rx = p0 + pw * Math.min(1, race.x / track.length);
        circle(ctx, rx, 50, 15, rival.colors.main);
        circle(ctx, rx, 50, 6, '#212121');
      }
      drawCoinCounter(ctx, counterX(), 24, total);
      // Misión: primero en grande; luego, en el marcador de arriba a la izquierda.
      const cardIn = Math.min(1, cardT / 0.25);
      const cardOut = Math.max(0, (cardT - EXTRAS.missionCard) / 0.35);
      if (cardOut < 1) {
        drawMissionCard(ctx, mission, view.W / 2, view.H * 0.4, world, (0.6 + 0.4 * cardIn) * (1 - cardOut));
      } else {
        const h = hudPos();
        drawMissionHud(ctx, mission, h.x, h.y, world, t);
        // Hueco del huevo dorado, debajo de la misión.
        panel(ctx, h.x, h.y + 86, 76, 76, 38, eggFound ? '#ffc107' : 'rgba(255, 255, 255, 0.75)', { shadow: 5 });
        drawEgg(ctx, h.x + 38, h.y + 126, 22, eggFound ? t : 0, eggFound);
      }
      // Lo mismo que se dice en voz alta, escrito.
      if (station.state === 'boarding' || lesson) {
        caption(ctx, lesson ? ANIMAL_HELP : STATION_HELP, view.W / 2, 100, { maxW: 980, from: hudPos().x + 90, to: view.W - view.safe.right - 30 });
      }
      if (fork.state === 'choose') {
        drawRouteButton(ctx, routeBtns.puente, 'puente', t);
        drawRouteButton(ctx, routeBtns.cueva, 'cueva', t);
        // Si el huevo dorado está en uno de los caminos, se ve en su botón: así se elige con motivo.
        const eb = track.egg.where === 'fork' && !eggFound && routeBtns[track.egg.route];
        if (eb) {
          const ey = eb.y - 74 - Math.abs(Math.sin(t * 4)) * 10;
          circle(ctx, eb.x + 74, ey - 4, 40, INK);
          circle(ctx, eb.x + 74, ey - 4, 35, '#fffde7');
          drawEgg(ctx, eb.x + 74, ey, 22, t);
        }
      }
      if (!arrived && station.state !== 'boarding') {
        jumpBtn.pressed = jumpIds.size > 0;
        hornBtn.pressed = hornIds.size > 0;
        hornBtn.pulse = animalAhead() || !!cannon || !!closedGate() || (boss.kind === 'bear' && boss.guard && boss.state === 'wait' && boss.x - front() < 1000);
        const bossBtn = boss.x - front() < 900 ? bossButton(boss) : null;
        jumpBtn.pulse = bossBtn === 'jump';
        drawButton(ctx, jumpBtn, t);
        drawButton(ctx, hornBtn, t);
        powerBtn.pressed = powerIds.size > 0;
        if (!firstRide) drawPowerButton(ctx, powerBtn, superPower.style, charge, power ? 1 - power.t / power.time : 0, t);
        // Las primeras veces, una mano enseña el botón del superpoder cuando está listo.
        if (fullT > 3 && !bossBtn && game.store.state.stats.powers + runStats.powers < 2) {
          drawHand(ctx, powerBtn.x + 18, powerBtn.y + 10 + Math.abs(Math.sin(t * 4)) * 16, 0.9);
        }
        // Lleva rato esperando delante de la barrera o dentro del cañón: la mano señala la bocina.
        const gate = closedGate();
        if (lesson || (cannon && cannon.k > 1.2) || (gate && gate.state === 'idle' && gate.animT > 2)) {
          drawHand(ctx, hornBtn.x + 24, hornBtn.y + 14 + Math.abs(Math.sin(t * 4)) * 18, 1);
        } else if (bossBtn && boss.seen && boss.stuck > BOSS_TRICKS.help) {
          // Lo mismo delante del jefe: el botón que toca ahora.
          const b = bossBtn === 'horn' ? hornBtn : jumpBtn;
          drawHand(ctx, b.x + 24, b.y + 14 + Math.abs(Math.sin(t * 4)) * 18, 1);
        }
      }
      uiFx.draw(ctx);
    },
    down(p) {
      if (party && arriveT > 0) {
        const b = party.pop(p.x, p.y);
        if (b) {
          uiFx.burst(b.x + b.sx, b.y, { count: 22, colors: [b.color, '#ffffff', '#ffeb3b'], speed: 380, gravity: 500, life: 0.9, size: 16, shape: 'rect' });
          game.sound('balloon');
          purse.loose += 1;
          flying.push({ x: b.x + b.sx, y: b.y, t: 0, sound: true, arrived: false });
        }
        return;
      }
      if (station.state === 'boarding') {
        // Coger a un viajero del andén (de uno en uno: el segundo dedo no coge a otro).
        if (station.held) return;
        const pas = grabPassenger(board, p.x + cam(), p.y - (groundY() + camY));
        if (pas) {
          station.held = { pas, id: p.id, x0: p.x, y0: p.y };
          station.idle = 0;
          game.sound(SPECIES[pas.species].sound);
        }
        return;
      }
      if (fork.state === 'choose') {
        if (hitButton(routeBtns.puente, p)) {
          chooseRoute('puente');
          return;
        }
        if (hitButton(routeBtns.cueva, p)) {
          chooseRoute('cueva');
          return;
        }
      }
      if (hitButton(jumpBtn, p)) {
        jumpIds.add(p.id);
        doJump();
      } else if (hitButton(hornBtn, p)) {
        hornIds.add(p.id);
        honk();
      } else if (!firstRide && hitButton(powerBtn, p)) {
        powerIds.add(p.id);
        usePower();
      } else if (onTrain(p) || onBoss(p)) {
        doJump(); // tocar el tren o al jefe es lo primero que prueba un niño: también salta
      }
    },
    move(p) {
      const h = station && station.held;
      if (!h || h.id !== p.id) return;
      h.pas.x = p.x + cam();
      h.pas.y = p.y - (groundY() + camY);
    },
    up(p) {
      const h = station && station.held;
      if (h && h.id === p.id) {
        station.held = null;
        if (dropPassenger(board, h.pas, p.x + cam(), p.y - (groundY() + camY), wagonRects())) boardPassenger(h.pas);
        else if (nearEnough(h, p)) hopOn(h.pas);
        else game.sound('boing');
      }
      jumpIds.delete(p.id);
      hornIds.delete(p.id);
      powerIds.delete(p.id);
    },
    key(code, isDown) {
      if (isDown && (code === 'Space' || code === 'ArrowUp' || code === 'KeyW')) doJump();
      if (isDown && (code === 'KeyH' || code === 'KeyB')) honk();
      if (isDown && (code === 'KeyP' || code === 'KeyS')) usePower();
    },
  };
}
