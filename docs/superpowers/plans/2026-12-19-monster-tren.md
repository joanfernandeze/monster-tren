# Monster Tren: plan de implementación

> **Para agentes:** SUB-SKILL REQUERIDA: usar superpowers:subagent-driven-development (recomendado) o superpowers:executing-plans para implementar este plan tarea a tarea. Los pasos usan casillas (`- [ ]`) para el seguimiento.

**Objetivo:** un juego web para iPhone (Safari, horizontal) donde un niño de 4 años monta un tren con ruedas gigantes, lo conduce por una vía y lo limpia, ganando monedas para desbloquear 5 trenes.

**Arquitectura:**
- Una sola página con un `<canvas>` y módulos ES pequeños.
- Los trenes son datos (listas de piezas) y un único módulo los dibuja en todas las vistas.
- La lógica pura (guardado, vía, encaje, suciedad, azar) no toca el navegador y se prueba con `node --test`. Las pantallas (escenas) se comprueban en el navegador.

**Tecnología:**
- HTML5 Canvas 2D y JavaScript (módulos ES), sin librerías ni compilación.
- Pruebas con el ejecutor integrado de Node 24 (`node --test`).
- Servidor local con `python -m http.server`.

**Diseño de referencia:** `docs/superpowers/specs/2026-12-19-monster-tren-design.md`

**Notas para quien ejecute el plan:**
- **Código completo:** cada bloque de código va precedido de una línea `<!-- file: ruta -->` y es siempre el contenido COMPLETO de ese archivo. Si una tarea "modifica" un archivo, aquí aparece entero: se sustituye todo.
- **Sin git:** la carpeta no es un repositorio, así que no hay pasos de commit. Si se crea un repositorio, conviene hacer commit al final de cada tarea.
- **Comandos:** se ejecutan en PowerShell desde `E:\Monster train`.
- **Pequeños ajustes respecto al diseño, ya reflejados en él:**
  - Cada tren lleva 1 vagón enganchado detrás, con sus propias ruedas y su carga. El vagón es una pieza del puzzle.
  - El chasis viene ya colocado como base, así que el puzzle sigue teniendo 6 u 8 piezas.
  - Las piezas anchas se ven más pequeñas en la bandeja y crecen al cogerlas.
  - Una roca se rompe al tercer choque, para que nunca se quede atascado.
  - Cuando la vía alcanza su tope de monedas, las cajas siguen rompiéndose pero ya no sueltan monedas.

---

## Mapa de archivos

| Archivo | Responsabilidad |
|---|---|
| `package.json` | Marca el proyecto como módulos ES y define `npm test`. |
| `.claude/launch.json` | Servidor local para la vista previa (`python -m http.server 8080`). |
| `index.html` | Página única: canvas, metadatos de iOS, CSS que bloquea gestos. |
| `manifest.webmanifest`, `sw.js`, `icons/` | Instalación en pantalla de inicio y juego sin conexión. |
| `tools/make-icon.mjs` | Genera los iconos PNG sin dependencias. |
| `js/config.js` | Todas las constantes ajustables (física, tamaños, economía). |
| `js/rng.js` | Azar con semilla (para pruebas reproducibles). |
| `js/save.js` | Estado guardado: monedas, trenes desbloqueados, tren elegido. |
| `js/trains.js` | Datos de los 5 trenes y su caja envolvente. |
| `js/snap.js` | Decide si una pieza soltada encaja y dónde. |
| `js/track.js` | Genera la vía al azar con reglas (monedas, cajas, rocas…). |
| `js/dirt.js` | Manchas de barro y cálculo del porcentaje limpio. |
| `js/draw.js` | Dibujo compartido: paisaje, botones, monedas, objetos de la vía. |
| `js/drawTrain.js` | Dibujo de trenes, piezas y huecos a partir de los datos. |
| `js/fx.js` | Partículas (chispas, trozos, confeti, gotas). |
| `js/audio.js` | Sonidos sintetizados con Web Audio. |
| `js/input.js` | Eventos de puntero multitáctiles y teclado. |
| `js/main.js` | Arranque, tamaño del canvas, bucle y cambio de escenas. |
| `js/scenes/index.js` | Registro de escenas. |
| `js/scenes/home.js` | Inicio. |
| `js/scenes/garage.js` | Garaje. |
| `js/scenes/build.js` | Fase A: montar. |
| `js/scenes/run.js` | Fase B: vía. |
| `js/scenes/wash.js` | Fase C: limpiar. |
| `js/scenes/reward.js` | Premio. |
| `tests/*.test.js` | Pruebas de la lógica pura. |

**Interfaz común de las escenas:** cada `createX(game)` devuelve un objeto con estos métodos, todos opcionales salvo `draw`:
- `enter(params)`, `exit()` y `resize()`,
- `update(dt)` y `draw(ctx)`,
- `down(p)`, `move(p)` y `up(p)`, donde `p = { id, x, y }` en coordenadas lógicas,
- `key(code, isDown)`.

**Objeto `game`, compartido por las escenas:**
- `view`: `{ W, H: 720, scale, dpr, portrait, safe: { top, right, bottom, left } }`.
- `store`: lo que devuelve `createStore`.
- `sound(nombre)`.
- `go(nombreEscena, params)`.

**Datos que pasan entre escenas:**
- **inicio → build:** `{ trainId }`
- **build → run:** `{ trainId, coins }`
- **run → wash:** `{ trainId, coins, spots }`
- **wash → reward:** `{ coins }`

---

### Tarea 1: base del proyecto, constantes y azar con semilla

**Archivos:**
- Crear: `package.json`, `.claude/launch.json`, `js/config.js`, `js/rng.js`
- Prueba: `tests/rng.test.js`

- [ ] **Paso 1: crear `package.json`**

<!-- file: package.json -->
```json
{
  "name": "monster-tren",
  "private": true,
  "type": "module",
  "scripts": {
    "test": "node --test",
    "icons": "node tools/make-icon.mjs",
    "serve": "python -m http.server 8080"
  }
}
```

- [ ] **Paso 2: crear `.claude/launch.json`**

<!-- file: .claude/launch.json -->
```json
{
  "version": "0.0.1",
  "configurations": [
    {
      "name": "monster-tren",
      "runtimeExecutable": "python",
      "runtimeArgs": ["-m", "http.server", "8080"],
      "port": 8080
    }
  ]
}
```

- [ ] **Paso 3: crear `js/config.js`**

<!-- file: js/config.js -->
```js
// Constantes del juego. Todo lo que se quiera ajustar (física, tamaños, economía) está aquí.
export const H = 720; // alto lógico de la pantalla; el ancho depende del móvil

export const ECONOMY = {
  buildBonus: 5, // monedas por montar el tren
  washBonus: 5, // monedas por dejarlo limpio
};

export const BUILD = {
  snapRadius: 80, // distancia (px lógicos) a la que una pieza encaja sola
  hintDelay: 8, // segundos sin encajar nada antes de dar una pista
  preplaced: ['chassis'], // tipos de pieza que ya vienen puestos (la base del tren)
};

export const RUN = {
  scale: 0.5, // tamaño del tren en la vía
  maxSpeed: 420,
  accel: 500,
  decel: 350,
  gravity: 1800,
  jumpVel: 900,
  rampVel: 1050,
  bounceSpeed: -260, // rebote al chocar con una roca
  stunTime: 0.6,
  rockHitsToBreak: 3, // al tercer choque la roca se rompe
};

export const TRACK = {
  length: 24000, // unos 60 s a velocidad máxima
  start: 900,
  endMargin: 800,
  gapMin: 800,
  gapMax: 1200,
  coinBudget: 32, // tope de monedas posibles por vía
  groundCoinAlt: 45,
  airCoinAlt: 250,
  rampCoinAlt: 420,
  coinSpacing: 80,
};

export const SIZES = {
  coinR: 22,
  boxes: [
    { w: 90, h: 90 }, // caja
    { w: 72, h: 96 }, // barril
    { w: 150, h: 76 }, // coche de cartón
  ],
  rock: { w: 110, h: 75 },
  ramp: { w: 220, h: 75 },
  mud: { w: 170 },
};

export const DIRT = {
  base: 3, // manchas que siempre trae del viaje
  perCrash: 1,
  perMud: 2,
  max: 15,
};

export const WASH = {
  radius: 45, // radio del chorro que limpia
  cleanTarget: 0.9, // al 90 % se da por limpio
  checkEvery: 0.3, // segundos entre mediciones
};
```

- [ ] **Paso 4: escribir la prueba que falla**

<!-- file: tests/rng.test.js -->
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng, randInt, pick, shuffle } from '../js/rng.js';

test('la misma semilla da la misma secuencia', () => {
  const a = createRng(42);
  const b = createRng(42);
  for (let i = 0; i < 20; i++) assert.equal(a(), b());
});

test('los valores están en [0, 1)', () => {
  const r = createRng(7);
  for (let i = 0; i < 1000; i++) {
    const v = r();
    assert.ok(v >= 0 && v < 1);
  }
});

test('randInt incluye ambos extremos y no se sale', () => {
  const r = createRng(1);
  const seen = new Set();
  for (let i = 0; i < 500; i++) {
    const v = randInt(r, 2, 4);
    assert.ok(v >= 2 && v <= 4);
    seen.add(v);
  }
  assert.deepEqual([...seen].sort(), [2, 3, 4]);
});

test('pick devuelve un elemento de la lista', () => {
  const r = createRng(3);
  for (let i = 0; i < 50; i++) assert.ok(['a', 'b', 'c'].includes(pick(r, ['a', 'b', 'c'])));
});

test('shuffle conserva los elementos y no modifica la lista original', () => {
  const list = [1, 2, 3, 4, 5, 6];
  const out = shuffle(createRng(9), list);
  assert.deepEqual(list, [1, 2, 3, 4, 5, 6]);
  assert.deepEqual([...out].sort((a, b) => a - b), list);
});
```

- [ ] **Paso 5: ejecutar la prueba y ver que falla**

```powershell
npm test
```

Esperado: FALLA con `Cannot find module ... js/rng.js`.

- [ ] **Paso 6: implementar `js/rng.js`**

<!-- file: js/rng.js -->
```js
// Generador pseudoaleatorio con semilla (mulberry32): misma semilla, misma secuencia.
export function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

export function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

export function shuffle(rng, list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
```

- [ ] **Paso 7: ejecutar la prueba y ver que pasa**

```powershell
npm test
```

Esperado: `# pass 5`, `# fail 0`.

---

### Tarea 2: guardado del progreso

**Archivos:**
- Crear: `js/save.js`
- Prueba: `tests/save.test.js`

- [ ] **Paso 1: escribir la prueba que falla**

<!-- file: tests/save.test.js -->
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  defaultState, sanitize, loadState, saveState, addCoins, canBuy, buy, select, createStore,
} from '../js/save.js';

const IDS = ['vapor', 'bala', 'mercancias', 'bomberos', 'monstruo'];
const bala = { id: 'bala', price: 30 };

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
  };
}

test('estado inicial: 0 monedas y solo el tren de vapor', () => {
  assert.deepEqual(defaultState(), { coins: 0, unlocked: ['vapor'], selected: 'vapor' });
});

test('sin almacenamiento se usa el estado inicial', () => {
  assert.deepEqual(loadState(null, IDS), defaultState());
});

test('datos corruptos vuelven al estado inicial', () => {
  assert.deepEqual(loadState(fakeStorage({ 'monstertren.v1': '{no es json' }), IDS), defaultState());
});

test('un almacenamiento que lanza errores no rompe nada', () => {
  const broken = {
    getItem() { throw new Error('bloqueado'); },
    setItem() { throw new Error('bloqueado'); },
  };
  assert.deepEqual(loadState(broken, IDS), defaultState());
  assert.doesNotThrow(() => saveState(broken, defaultState()));
});

test('sanitize limpia valores raros', () => {
  const s = sanitize({ coins: -5, unlocked: ['bala', 'inventado', 'bala'], selected: 'inventado' }, IDS);
  assert.deepEqual(s, { coins: 0, unlocked: ['vapor', 'bala'], selected: 'vapor' });
});

test('addCoins suma monedas enteras', () => {
  assert.equal(addCoins(defaultState(), 7).coins, 7);
});

test('no se puede comprar sin monedas suficientes', () => {
  const s = { ...defaultState(), coins: 29 };
  assert.equal(canBuy(s, bala), false);
  assert.equal(buy(s, bala), s);
});

test('comprar descuenta monedas, desbloquea y selecciona', () => {
  const s = buy({ ...defaultState(), coins: 45 }, bala);
  assert.deepEqual(s, { coins: 15, unlocked: ['vapor', 'bala'], selected: 'bala' });
});

test('no se compra dos veces el mismo tren', () => {
  const s = { coins: 100, unlocked: ['vapor', 'bala'], selected: 'vapor' };
  assert.equal(canBuy(s, bala), false);
  assert.equal(buy(s, bala), s);
});

test('solo se puede seleccionar un tren desbloqueado', () => {
  const s = defaultState();
  assert.equal(select(s, 'bala'), s);
  assert.equal(select({ ...s, unlocked: ['vapor', 'bala'] }, 'bala').selected, 'bala');
});

test('la tienda guarda y recupera el progreso', () => {
  const storage = fakeStorage();
  const store = createStore(storage, IDS);
  store.addCoins(40);
  assert.equal(store.buy(bala), true);
  assert.equal(store.buy(bala), false);
  const again = createStore(storage, IDS);
  assert.deepEqual(again.state, { coins: 10, unlocked: ['vapor', 'bala'], selected: 'bala' });
});
```

- [ ] **Paso 2: ejecutar y ver que falla**

```powershell
npm test
```

Esperado: FALLA con `Cannot find module ... js/save.js`.

- [ ] **Paso 3: implementar `js/save.js`**

<!-- file: js/save.js -->
```js
// Progreso guardado en el propio dispositivo (localStorage).
// Las funciones puras devuelven un estado nuevo; createStore las envuelve y guarda.
const KEY = 'monstertren.v1';
const FIRST_TRAIN = 'vapor';

export function defaultState() {
  return { coins: 0, unlocked: [FIRST_TRAIN], selected: FIRST_TRAIN };
}

export function sanitize(raw, knownIds) {
  if (!raw || typeof raw !== 'object') return defaultState();
  const coins = Number.isInteger(raw.coins) && raw.coins >= 0 ? raw.coins : 0;
  const list = Array.isArray(raw.unlocked) ? raw.unlocked : [];
  const unlocked = [...new Set([FIRST_TRAIN, ...list.filter((id) => knownIds.includes(id))])];
  const selected = unlocked.includes(raw.selected) ? raw.selected : FIRST_TRAIN;
  return { coins, unlocked, selected };
}

export function loadState(storage, knownIds) {
  try {
    const text = storage ? storage.getItem(KEY) : null;
    return text ? sanitize(JSON.parse(text), knownIds) : defaultState();
  } catch {
    return defaultState();
  }
}

export function saveState(storage, state) {
  try {
    if (storage) storage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Sin guardado (almacenamiento bloqueado o lleno): se sigue jugando igual.
  }
}

export function addCoins(state, n) {
  return { ...state, coins: state.coins + Math.max(0, Math.round(n)) };
}

export function canBuy(state, train) {
  return !state.unlocked.includes(train.id) && state.coins >= train.price;
}

export function buy(state, train) {
  if (!canBuy(state, train)) return state;
  return { coins: state.coins - train.price, unlocked: [...state.unlocked, train.id], selected: train.id };
}

export function select(state, id) {
  return state.unlocked.includes(id) ? { ...state, selected: id } : state;
}

export function createStore(storage, knownIds) {
  let state = loadState(storage, knownIds);
  const commit = (next) => {
    state = next;
    saveState(storage, state);
    return state;
  };
  return {
    get state() {
      return state;
    },
    addCoins: (n) => commit(addCoins(state, n)),
    buy: (train) => {
      const before = state;
      return commit(buy(state, train)) !== before;
    },
    select: (id) => commit(select(state, id)),
  };
}
```

- [ ] **Paso 4: ejecutar y ver que pasa**

```powershell
npm test
```

Esperado: `# fail 0` (16 pruebas entre rng y save).

---

### Tarea 3: datos de los trenes

**Archivos:**
- Crear: `js/trains.js`
- Prueba: `tests/trains.test.js`

Coordenadas en "unidades de diseño":
- El origen está en el suelo, bajo el centro de la locomotora, y la `y` es negativa hacia arriba.
- `(x, y)` es el centro de cada pieza.
- El orden de la lista es el orden de dibujo: vagón (detrás de todo), chasis, cuerpo, cabina, accesorio y ruedas.
- El frente del tren mira a la derecha, que es hacia donde avanza. El vagón va enganchado detrás, a la izquierda.

Piezas de cada tren:
- **Chasis:** viene ya puesto en el puzzle (`BUILD.preplaced`).
- **Piezas para arrastrar:** cuerpo, cabina, accesorio, 2 o 4 ruedas y el vagón.
- **Vagón:** es una sola pieza con sus 2 ruedas y su carga (`cargo`: carbón, ventanillas, troncos, agua o huevos). `r` es el radio de sus ruedas.

- [ ] **Paso 1: escribir la prueba que falla**

<!-- file: tests/trains.test.js -->
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TRAINS, TRAIN_IDS, getTrain, trainBounds } from '../js/trains.js';
import { BUILD } from '../js/config.js';

const KNOWN_SHAPES = [
  'chassis', 'boiler', 'cabin', 'nose', 'pantograph', 'chimney', 'container',
  'beacon', 'tank', 'ladder', 'monster', 'teeth', 'wheel', 'wagon',
];

test('hay 5 trenes con ids únicos', () => {
  assert.equal(TRAINS.length, 5);
  assert.equal(new Set(TRAIN_IDS).size, 5);
});

test('el primero es el de vapor, gratis, y los precios suben', () => {
  assert.equal(TRAINS[0].id, 'vapor');
  assert.equal(TRAINS[0].price, 0);
  for (let i = 1; i < TRAINS.length; i++) assert.ok(TRAINS[i].price > TRAINS[i - 1].price);
});

for (const train of TRAINS) {
  const puzzle = train.pieces.filter((p) => !BUILD.preplaced.includes(p.type));

  test(`${train.id}: puzzle de 6 piezas con 2 ruedas u 8 piezas con 4 ruedas`, () => {
    const wheels = puzzle.filter((p) => p.type === 'wheel').length;
    assert.ok((puzzle.length === 6 && wheels === 2) || (puzzle.length === 8 && wheels === 4));
  });

  test(`${train.id}: una pieza de cada tipo que no es rueda, vagón incluido`, () => {
    for (const type of ['chassis', 'body', 'cabin', 'accessory', 'wagon']) {
      assert.equal(train.pieces.filter((p) => p.type === type).length, 1, type);
    }
  });

  test(`${train.id}: ids únicos, formas conocidas, tamaños positivos; ruedas y vagón en el suelo`, () => {
    assert.equal(new Set(train.pieces.map((p) => p.id)).size, train.pieces.length);
    for (const p of train.pieces) {
      assert.ok(KNOWN_SHAPES.includes(p.shape), p.shape);
      assert.ok(p.w > 0 && p.h > 0, p.id);
    }
    for (const p of train.pieces.filter((q) => q.type === 'wheel' || q.type === 'wagon')) {
      assert.equal(p.y + p.h / 2, 0, p.id);
    }
  });

  test(`${train.id}: el vagón va enganchado detrás de la locomotora`, () => {
    const wagon = train.pieces.find((p) => p.type === 'wagon');
    const locoMinX = Math.min(...train.pieces.filter((p) => p.type !== 'wagon').map((p) => p.x - p.w / 2));
    assert.ok(wagon.x + wagon.w / 2 <= locoMinX);
    assert.ok(locoMinX - (wagon.x + wagon.w / 2) <= 20);
    assert.ok(wagon.r > 0 && wagon.cargo);
  });
}

test('getTrain devuelve el de vapor si el id no existe', () => {
  assert.equal(getTrain('no-existe').id, 'vapor');
  assert.equal(getTrain('bala').id, 'bala');
});

test('trainBounds calcula la caja del tren de vapor, con su vagón', () => {
  assert.deepEqual(trainBounds(getTrain('vapor')), { minX: -530, maxX: 210, minY: -357, maxY: 0, w: 740, h: 357 });
});
```

- [ ] **Paso 2: ejecutar y ver que falla**

```powershell
npm test
```

Esperado: FALLA con `Cannot find module ... js/trains.js`.

- [ ] **Paso 3: implementar `js/trains.js`**

<!-- file: js/trains.js -->
```js
// Cada tren es solo datos. Unidades de diseño: origen en el suelo bajo el centro de la locomotora,
// y negativa hacia arriba; (x, y) es el centro de cada pieza. El orden es el orden de dibujo.
const WHEELS_6 = { r: 72, xs: [-130, 130] };
const WHEELS_8 = { r: 62, xs: [-195, -65, 65, 195] };

function wheels({ r, xs }) {
  return xs.map((x, i) => ({ id: `rueda${i + 1}`, type: 'wheel', shape: 'wheel', x, y: -r, w: r * 2, h: r * 2 }));
}

// Vagón enganchado detrás (a la izquierda), con ruedas del mismo tamaño que la locomotora.
// Su caja llega hasta el suelo; cargo: 'coal' | 'windows' | 'logs' | 'water' | 'eggs'.
function wagon6(cargo) {
  return { id: 'vagon', type: 'wagon', shape: 'wagon', cargo, r: 72, x: -375, y: -140, w: 310, h: 280 };
}
function wagon8(cargo) {
  return { id: 'vagon', type: 'wagon', shape: 'wagon', cargo, r: 62, x: -410, y: -130, w: 280, h: 260 };
}

const CHASSIS_6 = { id: 'chasis', type: 'chassis', shape: 'chassis', x: 0, y: -150, w: 420, h: 34 };
const CHASSIS_8 = { id: 'chasis', type: 'chassis', shape: 'chassis', x: 0, y: -130, w: 520, h: 34 };

export const TRAINS = [
  {
    id: 'vapor',
    price: 0,
    colors: { main: '#e53935', accent: '#ffd54f', dark: '#8e0000' },
    pieces: [
      wagon6('coal'),
      CHASSIS_6,
      { id: 'cuerpo', type: 'body', shape: 'boiler', x: 60, y: -222, w: 250, h: 110 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: -130, y: -242, w: 140, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'chimney', x: 130, y: -317, w: 60, h: 80 },
      ...wheels(WHEELS_6),
    ],
  },
  {
    id: 'bala',
    price: 30,
    colors: { main: '#1e88e5', accent: '#ffffff', dark: '#0d47a1' },
    pieces: [
      wagon6('windows'),
      CHASSIS_6,
      { id: 'cuerpo', type: 'body', shape: 'nose', x: 55, y: -227, w: 290, h: 120 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: -140, y: -227, w: 120, h: 120 },
      { id: 'accesorio', type: 'accessory', shape: 'pantograph', x: -40, y: -312, w: 100, h: 50 },
      ...wheels(WHEELS_6),
    ],
  },
  {
    id: 'mercancias',
    price: 60,
    colors: { main: '#fdd835', accent: '#fb8c00', dark: '#e65100' },
    pieces: [
      wagon8('logs'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'container', x: -80, y: -212, w: 330, h: 130 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: 170, y: -222, w: 160, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'beacon', x: 170, y: -322, w: 50, h: 50 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'bomberos',
    price: 100,
    colors: { main: '#d32f2f', accent: '#eceff1', dark: '#7f0000' },
    pieces: [
      wagon8('water'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'tank', x: -80, y: -207, w: 330, h: 120 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: 170, y: -222, w: 160, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'ladder', x: -80, y: -287, w: 320, h: 40 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'monstruo',
    price: 150,
    colors: { main: '#43a047', accent: '#c6ff00', dark: '#1b5e20' },
    pieces: [
      wagon8('eggs'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'monster', x: 40, y: -217, w: 300, h: 140 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: -180, y: -222, w: 140, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'teeth', x: 225, y: -190, w: 70, h: 80 },
      ...wheels(WHEELS_8),
    ],
  },
];

export const TRAIN_IDS = TRAINS.map((t) => t.id);

export function getTrain(id) {
  return TRAINS.find((t) => t.id === id) || TRAINS[0];
}

export function trainBounds(train) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of train.pieces) {
    minX = Math.min(minX, p.x - p.w / 2);
    maxX = Math.max(maxX, p.x + p.w / 2);
    minY = Math.min(minY, p.y - p.h / 2);
    maxY = Math.max(maxY, p.y + p.h / 2);
  }
  return { minX, maxX, minY, maxY, w: maxX - minX, h: maxY - minY };
}
```

- [ ] **Paso 4: ejecutar y ver que pasa**

```powershell
npm test
```

Esperado: `# fail 0`.

---

### Tarea 4: lógica de encaje del puzzle

**Archivos:**
- Crear: `js/snap.js`
- Prueba: `tests/snap.test.js`

- [ ] **Paso 1: escribir la prueba que falla**

<!-- file: tests/snap.test.js -->
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { findSnapSlot, isComplete } from '../js/snap.js';

const slots = () => [
  { type: 'cabin', x: 100, y: 100, filled: false },
  { type: 'wheel', x: 200, y: 300, filled: false },
  { type: 'wheel', x: 400, y: 300, filled: false },
];

test('encaja en el hueco de su tipo si está cerca', () => {
  const s = slots();
  assert.equal(findSnapSlot('cabin', s, 130, 120, 80), s[0]);
});

test('no encaja si está demasiado lejos', () => {
  assert.equal(findSnapSlot('cabin', slots(), 300, 300, 80), null);
});

test('no encaja en huecos de otro tipo', () => {
  assert.equal(findSnapSlot('cabin', slots(), 200, 300, 80), null);
});

test('una rueda vale para cualquier hueco de rueda libre: el más cercano', () => {
  const s = slots();
  assert.equal(findSnapSlot('wheel', s, 390, 310, 80), s[2]);
  s[2].filled = true;
  assert.equal(findSnapSlot('wheel', s, 390, 310, 250), s[1]);
});

test('justo en el radio también encaja', () => {
  const s = slots();
  assert.equal(findSnapSlot('cabin', s, 180, 100, 80), s[0]);
});

test('isComplete solo es cierto con todos los huecos llenos', () => {
  const s = slots();
  assert.equal(isComplete(s), false);
  s.forEach((x) => { x.filled = true; });
  assert.equal(isComplete(s), true);
});
```

- [ ] **Paso 2: ejecutar y ver que falla**

```powershell
npm test
```

Esperado: FALLA con `Cannot find module ... js/snap.js`.

- [ ] **Paso 3: implementar `js/snap.js`**

<!-- file: js/snap.js -->
```js
// Decide en qué hueco encaja una pieza soltada con su centro en (x, y).
// Devuelve el hueco libre del mismo tipo más cercano dentro del radio, o null.
export function findSnapSlot(type, slots, x, y, radius) {
  let best = null;
  let bestDist = radius;
  for (const slot of slots) {
    if (slot.filled || slot.type !== type) continue;
    const d = Math.hypot(slot.x - x, slot.y - y);
    if (d <= bestDist) {
      best = slot;
      bestDist = d;
    }
  }
  return best;
}

export function isComplete(slots) {
  return slots.every((s) => s.filled);
}
```

- [ ] **Paso 4: ejecutar y ver que pasa**

```powershell
npm test
```

Esperado: `# fail 0`.

---

### Tarea 5: generador de la vía

**Archivos:**
- Crear: `js/track.js`
- Prueba: `tests/track.test.js`

Reglas de la vía:
- **Patrones:** fila de monedas en el suelo (3), monedas en el aire (3), caja (suelta 2 o 3 monedas), roca, rampa (con 2 monedas en el aire después) y barro.
- **Separación:** entre patrones hay un hueco al azar de 800 a 1200.
- **Rocas:** nunca hay una roca justo después de otra roca ni de una rampa.
- **Tope de monedas:** al llegar a `coinBudget`, ya no salen patrones con monedas, y las cajas siguen apareciendo pero sin monedas.

- [ ] **Paso 1: escribir la prueba que falla**

<!-- file: tests/track.test.js -->
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateTrack, potentialCoins } from '../js/track.js';
import { createRng } from '../js/rng.js';
import { TRACK } from '../js/config.js';

const SEEDS = Array.from({ length: 100 }, (_, i) => i + 1);

test('la misma semilla genera la misma vía', () => {
  assert.deepEqual(generateTrack(createRng(5)), generateTrack(createRng(5)));
});

test('los elementos están ordenados y dentro de la vía', () => {
  for (const seed of SEEDS) {
    const { length, items } = generateTrack(createRng(seed));
    assert.equal(length, TRACK.length);
    for (let i = 0; i < items.length; i++) {
      assert.ok(items[i].x >= TRACK.start, `semilla ${seed}`);
      assert.ok(items[i].x < length - 200, `semilla ${seed}`);
      if (i > 0) assert.ok(items[i].x >= items[i - 1].x, `semilla ${seed}`);
    }
  }
});

test('nunca hay una roca justo después de una rampa', () => {
  for (const seed of SEEDS) {
    const { items } = generateTrack(createRng(seed));
    for (const ramp of items.filter((it) => it.kind === 'ramp')) {
      const close = items.some((it) => it.kind === 'rock' && it.x > ramp.x && it.x - ramp.x < 1200);
      assert.ok(!close, `semilla ${seed}`);
    }
  }
});

test('dos rocas siempre tienen espacio entre ellas', () => {
  for (const seed of SEEDS) {
    const rocks = generateTrack(createRng(seed)).items.filter((it) => it.kind === 'rock');
    for (let i = 1; i < rocks.length; i++) assert.ok(rocks[i].x - rocks[i - 1].x >= 1500, `semilla ${seed}`);
  }
});

test('hay entre 18 y 35 monedas posibles por partida', () => {
  for (const seed of SEEDS) {
    const n = potentialCoins(generateTrack(createRng(seed)).items);
    assert.ok(n >= 18 && n <= 35, `semilla ${seed}: ${n}`);
  }
});

test('hay variedad: monedas, cajas, rocas, rampas y barro', () => {
  const kinds = new Set();
  for (const seed of SEEDS.slice(0, 10)) generateTrack(createRng(seed)).items.forEach((it) => kinds.add(it.kind));
  for (const k of ['coin', 'box', 'rock', 'ramp', 'mud']) assert.ok(kinds.has(k), k);
});
```

- [ ] **Paso 2: ejecutar y ver que falla**

```powershell
npm test
```

Esperado: FALLA con `Cannot find module ... js/track.js`.

- [ ] **Paso 3: implementar `js/track.js`**

<!-- file: js/track.js -->
```js
// Genera la vía de una partida: una lista de elementos ordenados por x.
// Elementos: { kind: 'coin', x, alt } | { kind: 'box', x, variant, coins } | { kind: 'rock', x }
//            { kind: 'ramp', x } | { kind: 'mud', x }
import { TRACK, SIZES } from './config.js';
import { randInt } from './rng.js';

const PATTERNS = [
  { kind: 'coins', weight: 2, coins: true },
  { kind: 'aircoins', weight: 1.5, coins: true },
  { kind: 'box', weight: 2, coins: false }, // las cajas siempre pueden salir; sus monedas respetan el tope
  { kind: 'rock', weight: 2, coins: false },
  { kind: 'ramp', weight: 1.2, coins: true },
  { kind: 'mud', weight: 2, coins: false },
];

function choosePattern(rng, allowed) {
  const total = allowed.reduce((sum, p) => sum + p.weight, 0);
  let r = rng() * total;
  for (const p of allowed) {
    r -= p.weight;
    if (r <= 0) return p;
  }
  return allowed[allowed.length - 1];
}

export function potentialCoins(items) {
  return items.reduce((sum, it) => sum + (it.kind === 'coin' ? 1 : it.kind === 'box' ? it.coins : 0), 0);
}

export function generateTrack(rng, cfg = TRACK) {
  const items = [];
  const end = cfg.length - cfg.endMargin;
  let x = cfg.start;
  let last = null;
  let coins = 0;

  while (x < end) {
    const full = coins >= cfg.coinBudget;
    const allowed = PATTERNS.filter((p) => {
      if (p.coins && full) return false;
      if (p.kind === 'rock' && (last === 'rock' || last === 'ramp')) return false;
      return true;
    });
    const pattern = choosePattern(rng, allowed);
    let width = 0;

    if (pattern.kind === 'coins' || pattern.kind === 'aircoins') {
      const alt = pattern.kind === 'coins' ? cfg.groundCoinAlt : cfg.airCoinAlt;
      for (let i = 0; i < 3; i++) items.push({ kind: 'coin', x: x + i * cfg.coinSpacing, alt });
      coins += 3;
      width = 2 * cfg.coinSpacing;
    } else if (pattern.kind === 'box') {
      const variant = randInt(rng, 0, SIZES.boxes.length - 1);
      const c = full ? 0 : randInt(rng, 2, 3);
      items.push({ kind: 'box', x, variant, coins: c });
      coins += c;
      width = SIZES.boxes[variant].w;
    } else if (pattern.kind === 'rock') {
      items.push({ kind: 'rock', x });
      width = SIZES.rock.w;
    } else if (pattern.kind === 'ramp') {
      items.push({ kind: 'ramp', x });
      const rampEnd = x + SIZES.ramp.w;
      items.push({ kind: 'coin', x: rampEnd + 150, alt: cfg.rampCoinAlt });
      items.push({ kind: 'coin', x: rampEnd + 340, alt: cfg.rampCoinAlt });
      coins += 2;
      width = SIZES.ramp.w + 340;
    } else {
      items.push({ kind: 'mud', x });
      width = SIZES.mud.w;
    }

    last = pattern.kind;
    x += width + randInt(rng, cfg.gapMin, cfg.gapMax);
  }

  items.sort((a, b) => a.x - b.x);
  return { length: cfg.length, items };
}
```

- [ ] **Paso 4: ejecutar y ver que pasa**

```powershell
npm test
```

Esperado: `# fail 0`.

---

### Tarea 6: suciedad (manchas y porcentaje limpio)

**Archivos:**
- Crear: `js/dirt.js`
- Prueba: `tests/dirt.test.js`

Una mancha es `{ x, y, r, seed }` en unidades de diseño del tren. Va dentro de la caja de una pieza al azar.

- [ ] **Paso 1: escribir la prueba que falla**

<!-- file: tests/dirt.test.js -->
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addSpots, countDirty, cleanFraction } from '../js/dirt.js';
import { getTrain, trainBounds } from '../js/trains.js';
import { createRng } from '../js/rng.js';
import { DIRT } from '../js/config.js';

const train = getTrain('vapor');

test('addSpots añade manchas sin modificar la lista original', () => {
  const start = [];
  const out = addSpots(start, 3, createRng(1), train);
  assert.equal(start.length, 0);
  assert.equal(out.length, 3);
});

test('nunca hay más manchas que el máximo', () => {
  let spots = [];
  for (let i = 0; i < 10; i++) spots = addSpots(spots, 4, createRng(i), train);
  assert.equal(spots.length, DIRT.max);
});

test('las manchas caen dentro del tren y tienen un tamaño razonable', () => {
  const b = trainBounds(train);
  for (const s of addSpots([], DIRT.max, createRng(3), train)) {
    assert.ok(s.x >= b.minX && s.x <= b.maxX && s.y >= b.minY && s.y <= b.maxY);
    assert.ok(s.r >= 22 && s.r <= 40);
  }
});

test('countDirty cuenta los píxeles con suficiente opacidad', () => {
  const data = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 10, 0, 0, 0, 41, 0, 0, 0, 0]);
  assert.equal(countDirty(data), 2);
});

test('cleanFraction', () => {
  assert.equal(cleanFraction(100, 100), 0);
  assert.equal(cleanFraction(100, 10), 0.9);
  assert.equal(cleanFraction(0, 0), 1);
  assert.equal(cleanFraction(100, 150), 0);
});
```

- [ ] **Paso 2: ejecutar y ver que falla**

```powershell
npm test
```

Esperado: FALLA con `Cannot find module ... js/dirt.js`.

- [ ] **Paso 3: implementar `js/dirt.js`**

<!-- file: js/dirt.js -->
```js
// Manchas de barro del tren y medición de lo limpio que está.
import { DIRT } from './config.js';

// Devuelve una lista nueva con hasta n manchas más (sin pasar de DIRT.max).
export function addSpots(spots, n, rng, train) {
  const out = spots.slice();
  for (let i = 0; i < n && out.length < DIRT.max; i++) {
    const p = train.pieces[Math.floor(rng() * train.pieces.length)];
    out.push({
      x: p.x + (rng() - 0.5) * p.w * 0.7,
      y: p.y + (rng() - 0.5) * p.h * 0.7,
      r: 22 + Math.floor(rng() * 19),
      seed: Math.floor(rng() * 1e6),
    });
  }
  return out;
}

// Cuenta los píxeles con opacidad suficiente en un ImageData.data (RGBA).
export function countDirty(data, threshold = 40) {
  let n = 0;
  for (let i = 3; i < data.length; i += 4) if (data[i] > threshold) n++;
  return n;
}

export function cleanFraction(initialDirty, nowDirty) {
  if (initialDirty <= 0) return 1;
  return Math.min(1, Math.max(0, 1 - nowDirty / initialDirty));
}
```

- [ ] **Paso 4: ejecutar y ver que pasa**

```powershell
npm test
```

Esperado: `# fail 0`. Con esto queda terminada y probada toda la lógica pura.

---

### Tarea 7: utilidades de dibujo y dibujo de trenes

**Archivos:**
- Crear: `js/draw.js`, `js/drawTrain.js`

Estos módulos dibujan en un canvas y no tienen pruebas automáticas. Se comprueba que el código es válido con `node --check`, y en la Tarea 9 se ven en el navegador. No tocan `window` ni `document` al importarse, así que Node puede cargarlos.

- [ ] **Paso 1: crear `js/draw.js`**

<!-- file: js/draw.js -->
```js
// Utilidades de dibujo compartidas. Todo en coordenadas lógicas (alto 720).
export const FONT = '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif';
export const MUD = '#6d4c2f';

// ---------- Formas básicas ----------
export function roundRectPath(ctx, x, y, w, h, r) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, color) {
  roundRectPath(ctx, x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

export function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

export function starPath(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}

// Una mancha de barro: un círculo con varios grumos alrededor. Añade al trazado actual.
export function blobPath(ctx, spot) {
  ctx.moveTo(spot.x + spot.r, spot.y);
  ctx.arc(spot.x, spot.y, spot.r, 0, Math.PI * 2);
  for (let i = 0; i < 5; i++) {
    const a = ((spot.seed % 360) * Math.PI) / 180 + i * 1.26;
    const rr = spot.r * (0.4 + ((spot.seed >> i) % 3) * 0.1);
    const cx = spot.x + Math.cos(a) * spot.r * 0.8;
    const cy = spot.y + Math.sin(a) * spot.r * 0.8;
    ctx.moveTo(cx + rr, cy);
    ctx.arc(cx, cy, rr, 0, Math.PI * 2);
  }
}

// ---------- Paisaje ----------
export function drawSky(ctx, W, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#4fc3f7');
  g.addColorStop(1, '#e1f5fe');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x + 34 * s, y);
  ctx.arc(x, y, 34 * s, 0, Math.PI * 2);
  ctx.moveTo(x + 84 * s, y - 18 * s);
  ctx.arc(x + 40 * s, y - 18 * s, 44 * s, 0, Math.PI * 2);
  ctx.moveTo(x + 120 * s, y);
  ctx.arc(x + 88 * s, y, 32 * s, 0, Math.PI * 2);
  ctx.fill();
}

export function drawClouds(ctx, W, scroll) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  const spacing = 480;
  const base = scroll * 0.15;
  const first = Math.floor(base / spacing) - 1;
  for (let k = first; k < first + W / spacing + 3; k++) {
    const m = ((k % 4) + 4) % 4;
    cloud(ctx, k * spacing - base, 70 + m * 32, 0.8 + (m % 3) * 0.2);
  }
}

export function drawHills(ctx, W, groundY, scroll) {
  const layers = [
    { color: '#a5d6a7', f: 0.2, h: 150, a: 50 },
    { color: '#81c784', f: 0.45, h: 90, a: 35 },
  ];
  for (const L of layers) {
    ctx.fillStyle = L.color;
    ctx.beginPath();
    ctx.moveTo(0, groundY);
    for (let x = 0; x <= W + 20; x += 20) {
      const u = x + scroll * L.f;
      ctx.lineTo(x, groundY - L.h - Math.sin(u / 190) * L.a - Math.sin(u / 83) * L.a * 0.4);
    }
    ctx.lineTo(W + 20, groundY);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawGround(ctx, W, H, groundY, scroll) {
  ctx.fillStyle = '#8d6e63';
  ctx.fillRect(0, groundY, W, Math.max(0, H - groundY));
  ctx.fillStyle = '#7cb342';
  ctx.fillRect(0, groundY - 4, W, 16);
  ctx.fillStyle = '#5d4037';
  const off = ((scroll % 56) + 56) % 56;
  for (let x = -off; x < W + 56; x += 56) ctx.fillRect(x, groundY + 2, 22, 14);
  ctx.fillStyle = '#90a4ae';
  ctx.fillRect(0, groundY - 2, W, 7);
}

export function drawScenery(ctx, W, H, groundY, scroll = 0) {
  drawSky(ctx, W, H);
  drawClouds(ctx, W, scroll);
  drawHills(ctx, W, groundY, scroll);
  drawGround(ctx, W, H, groundY, scroll);
}

// ---------- Monedas ----------
export function drawCoin(ctx, x, y, r, spin = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(0.35 + 0.65 * Math.abs(Math.cos(spin)), 1);
  circle(ctx, 0, 0, r, '#ffb300');
  circle(ctx, 0, 0, r * 0.78, '#ffca28');
  ctx.fillStyle = '#ffb300';
  ctx.fillRect(-r * 0.12, -r * 0.45, r * 0.24, r * 0.9);
  circle(ctx, -r * 0.35, -r * 0.35, r * 0.18, 'rgba(255, 255, 255, 0.8)');
  ctx.restore();
}

function counterWidth(n) {
  return 96 + String(n).length * 26;
}

// Centro de la moneda del contador (destino de las monedas que vuelan).
export function coinCounterTarget(xRight, y, n) {
  return { x: xRight - counterWidth(n) + 36, y: y + 34 };
}

export function drawCoinCounter(ctx, xRight, y, n) {
  const w = counterWidth(n);
  fillRoundRect(ctx, xRight - w, y, w, 68, 34, 'rgba(0, 0, 0, 0.35)');
  drawCoin(ctx, xRight - w + 36, y + 34, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold 44px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(n), xRight - w + 70, y + 36);
}

// ---------- Botones e iconos ----------
export function hitButton(b, p) {
  return Math.hypot(p.x - b.x, p.y - b.y) <= b.r * 1.2;
}

export function drawButton(ctx, b, t = 0) {
  const s = b.pressed ? 0.9 : 1 + (b.pulse ? Math.sin(t * 4) * 0.05 : 0);
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(s, s);
  circle(ctx, 0, 8, b.r, 'rgba(0, 0, 0, 0.25)');
  circle(ctx, 0, 0, b.r, b.color);
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(0, 0, b.r - 6, 0, Math.PI * 2);
  ctx.stroke();
  drawIcon(ctx, b.icon, b.r);
  ctx.restore();
}

export function drawIcon(ctx, icon, r) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  if (icon === 'play') {
    ctx.moveTo(-r * 0.28, -r * 0.42);
    ctx.lineTo(r * 0.48, 0);
    ctx.lineTo(-r * 0.28, r * 0.42);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'right' || icon === 'up') {
    ctx.save();
    if (icon === 'up') ctx.rotate(-Math.PI / 2);
    ctx.rect(-r * 0.45, -r * 0.14, r * 0.5, r * 0.28);
    ctx.moveTo(r * 0.02, -r * 0.42);
    ctx.lineTo(r * 0.5, 0);
    ctx.lineTo(r * 0.02, r * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  } else if (icon === 'home') {
    ctx.moveTo(0, -r * 0.5);
    ctx.lineTo(r * 0.5, -r * 0.05);
    ctx.lineTo(r * 0.36, -r * 0.05);
    ctx.lineTo(r * 0.36, r * 0.45);
    ctx.lineTo(-r * 0.36, r * 0.45);
    ctx.lineTo(-r * 0.36, -r * 0.05);
    ctx.lineTo(-r * 0.5, -r * 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
    ctx.fillRect(-r * 0.1, r * 0.1, r * 0.2, r * 0.35);
  } else if (icon === 'garage') {
    ctx.moveTo(-r * 0.55, -r * 0.1);
    ctx.lineTo(0, -r * 0.5);
    ctx.lineTo(r * 0.55, -r * 0.1);
    ctx.lineTo(r * 0.55, r * 0.5);
    ctx.lineTo(-r * 0.55, r * 0.5);
    ctx.closePath();
    ctx.fill();
    circle(ctx, 0, r * 0.18, r * 0.3, '#212121');
    circle(ctx, 0, r * 0.18, r * 0.13, '#ffd54f');
  }
}

export function drawLock(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = s * 0.16;
  ctx.strokeStyle = '#546e7a';
  ctx.beginPath();
  ctx.arc(0, -s * 0.15, s * 0.3, Math.PI, 0);
  ctx.stroke();
  fillRoundRect(ctx, -s * 0.45, -s * 0.15, s * 0.9, s * 0.7, s * 0.12, '#ffb300');
  circle(ctx, 0, s * 0.15, s * 0.1, '#5d4037');
  ctx.restore();
}

// ---------- Hucha ----------
export function drawPiggy(ctx, x, y, s, squash = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s * (1 + squash), s * (1 - squash));
  ctx.fillStyle = '#f48fb1';
  for (const lx of [-55, -20, 25, 60]) ctx.fillRect(lx - 12, 50, 24, 40);
  ctx.beginPath();
  ctx.ellipse(0, 0, 120, 90, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-60, -70);
  ctx.lineTo(-35, -115);
  ctx.lineTo(-15, -80);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ec407a';
  ctx.beginPath();
  ctx.ellipse(118, 10, 26, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 112, 0, 6, '#880e4f');
  circle(ctx, 124, 20, 6, '#880e4f');
  circle(ctx, 62, -30, 11, '#212121');
  circle(ctx, 66, -34, 4, '#ffffff');
  fillRoundRect(ctx, -40, -92, 80, 14, 7, '#880e4f');
  ctx.restore();
}

// ---------- Objetos de la vía ----------
export const BOX_COLORS = [
  ['#a1887f', '#6d4c41'],
  ['#e53935', '#eeeeee'],
  ['#90caf9', '#1e88e5', '#212121'],
];

export function drawBox(ctx, x, base, variant, size) {
  const { w, h } = size;
  if (variant === 0) {
    fillRoundRect(ctx, x, base - h, w, h, 6, '#a1887f');
    ctx.strokeStyle = '#6d4c41';
    ctx.lineWidth = 8;
    ctx.strokeRect(x + 4, base - h + 4, w - 8, h - 8);
    ctx.beginPath();
    ctx.moveTo(x + 8, base - h + 8);
    ctx.lineTo(x + w - 8, base - 8);
    ctx.moveTo(x + w - 8, base - h + 8);
    ctx.lineTo(x + 8, base - 8);
    ctx.stroke();
  } else if (variant === 1) {
    fillRoundRect(ctx, x, base - h, w, h, 14, '#e53935');
    ctx.fillStyle = '#eeeeee';
    ctx.fillRect(x, base - h * 0.75, w, 10);
    ctx.fillRect(x, base - h * 0.3, w, 10);
  } else {
    fillRoundRect(ctx, x, base - h * 0.62, w, h * 0.45, 10, '#90caf9');
    fillRoundRect(ctx, x + w * 0.22, base - h, w * 0.5, h * 0.42, 10, '#64b5f6');
    fillRoundRect(ctx, x + w * 0.3, base - h * 0.92, w * 0.15, h * 0.26, 4, '#e3f2fd');
    fillRoundRect(ctx, x + w * 0.5, base - h * 0.92, w * 0.15, h * 0.26, 4, '#e3f2fd');
    circle(ctx, x + w * 0.22, base - h * 0.18, h * 0.18, '#212121');
    circle(ctx, x + w * 0.78, base - h * 0.18, h * 0.18, '#212121');
  }
}

export function drawRock(ctx, x, base, w, h) {
  ctx.fillStyle = '#90a4ae';
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x + w * 0.08, base - h * 0.55);
  ctx.lineTo(x + w * 0.35, base - h);
  ctx.lineTo(x + w * 0.72, base - h * 0.88);
  ctx.lineTo(x + w, base - h * 0.3);
  ctx.lineTo(x + w, base);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#607d8b';
  ctx.beginPath();
  ctx.moveTo(x + w * 0.35, base - h);
  ctx.lineTo(x + w * 0.5, base);
  ctx.lineTo(x + w, base);
  ctx.lineTo(x + w, base - h * 0.3);
  ctx.lineTo(x + w * 0.72, base - h * 0.88);
  ctx.closePath();
  ctx.fill();
}

export function drawRamp(ctx, x, base, w, h) {
  ctx.fillStyle = '#ff9800';
  ctx.beginPath();
  ctx.moveTo(x, base);
  ctx.lineTo(x + w, base - h);
  ctx.lineTo(x + w, base);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = '#ffeb3b';
  for (let i = 0; i < w; i += 44) ctx.fillRect(x + i, base - h, 20, h);
  ctx.restore();
}

export function drawMud(ctx, x, base, w) {
  ctx.fillStyle = '#5d4037';
  ctx.beginPath();
  ctx.ellipse(x + w / 2, base + 6, w / 2, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#795548';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.4, base + 2, w * 0.18, 5, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawStation(ctx, cx, base, t = 0) {
  fillRoundRect(ctx, cx - 170, base - 210, 340, 210, 10, '#ffe082');
  ctx.fillStyle = '#e64a19';
  ctx.beginPath();
  ctx.moveTo(cx - 200, base - 205);
  ctx.lineTo(cx, base - 300);
  ctx.lineTo(cx + 200, base - 205);
  ctx.closePath();
  ctx.fill();
  fillRoundRect(ctx, cx - 40, base - 120, 80, 120, 8, '#8d6e63');
  fillRoundRect(ctx, cx - 140, base - 170, 70, 60, 8, '#b3e5fc');
  fillRoundRect(ctx, cx + 70, base - 170, 70, 60, 8, '#b3e5fc');
  ctx.fillStyle = '#5d4037';
  ctx.fillRect(cx - 4, base - 400, 8, 110);
  ctx.fillStyle = '#43a047';
  ctx.beginPath();
  ctx.moveTo(cx + 4, base - 400);
  ctx.lineTo(cx + 90, base - 380 + Math.sin(t * 6) * 8);
  ctx.lineTo(cx + 4, base - 355);
  ctx.closePath();
  ctx.fill();
}

// Barra de progreso de la vía: un punto del color del tren avanza hacia la estación.
export function drawProgress(ctx, cx, y, w, frac, color) {
  const x0 = cx - w / 2;
  fillRoundRect(ctx, x0, y - 9, w, 18, 9, 'rgba(255, 255, 255, 0.6)');
  fillRoundRect(ctx, x0, y - 9, Math.max(18, w * frac), 18, 9, '#ffffff');
  ctx.save();
  ctx.translate(x0 + w + 34, y);
  ctx.fillStyle = '#e64a19';
  ctx.beginPath();
  ctx.moveTo(-26, -6);
  ctx.lineTo(0, -28);
  ctx.lineTo(26, -6);
  ctx.closePath();
  ctx.fill();
  fillRoundRect(ctx, -20, -8, 40, 30, 4, '#ffe082');
  ctx.restore();
  circle(ctx, x0 + w * frac, y, 18, color);
  circle(ctx, x0 + w * frac, y, 8, '#ffffff');
}

// ---------- Pistola de agua ----------
export function drawWaterGun(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  fillRoundRect(ctx, 0, -22, 120, 44, 18, '#ff7043');
  fillRoundRect(ctx, 100, -14, 34, 28, 8, '#ffca28');
  fillRoundRect(ctx, -10, -50, 70, 34, 14, '#29b6f6');
  circle(ctx, 0, 0, 34, '#f4511e');
  ctx.restore();
}

export function waterGunTip(x, y, angle) {
  return { x: x + Math.cos(angle) * 134, y: y + Math.sin(angle) * 134 };
}

// ---------- Aviso de girar el móvil ----------
export function drawRotateHint(ctx, W, H, t) {
  ctx.fillStyle = '#263238';
  ctx.fillRect(0, 0, W, H);
  const k = (Math.sin(t * 2) + 1) / 2;
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.rotate((-k * Math.PI) / 2);
  fillRoundRect(ctx, -70, -120, 140, 240, 22, '#eceff1');
  fillRoundRect(ctx, -58, -100, 116, 200, 10, '#4fc3f7');
  ctx.restore();
}
```

- [ ] **Paso 2: crear `js/drawTrain.js`**

<!-- file: js/drawTrain.js -->
```js
// Dibujo de trenes a partir de sus datos (ver trains.js).
// Cada forma se dibuja centrada en (0, 0) en unidades de diseño; quien llama traslada y escala.
import { roundRectPath, circle, blobPath, MUD } from './draw.js';

const TIRE = '#212121';
const TREAD = '#424242';
const RIM = '#b0bec5';
const STEEL = '#455a64';
const WINDOW = '#b3e5fc';

function palette(train, flat) {
  if (flat) {
    return { main: flat, accent: flat, dark: flat, tire: flat, tread: flat, rim: flat, steel: flat, window: flat, detail: false };
  }
  return { ...train.colors, tire: TIRE, tread: TREAD, rim: RIM, steel: STEEL, window: WINDOW, detail: true };
}

// Recorta al trazado actual, dibuja los detalles y quita el recorte.
function clipped(ctx, fn) {
  ctx.save();
  ctx.clip();
  fn();
  ctx.restore();
}

const SHAPES = {
  chassis(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2 + 14, -h / 2, w - 28, h, 8);
    ctx.fillStyle = c.steel;
    ctx.fill();
    ctx.fillStyle = c.dark;
    roundRectPath(ctx, -w / 2, -h * 0.35, 18, h * 0.7, 4);
    ctx.fill();
    roundRectPath(ctx, w / 2 - 18, -h * 0.35, 18, h * 0.7, 4);
    ctx.fill();
    if (c.detail) {
      for (let x = -w / 2 + 40; x < w / 2 - 30; x += 46) circle(ctx, x, 0, 5, 'rgba(255, 255, 255, 0.35)');
    }
  },
  boiler(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, h * 0.45);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.accent;
      for (const f of [-0.28, 0.02, 0.32]) ctx.fillRect(f * w - 6, -h / 2, 12, h);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(-w / 2, -h / 2 + 12, w, h * 0.16);
    });
    circle(ctx, w / 2 - h * 0.3, 0, h * 0.26, c.dark);
    circle(ctx, w / 2 - h * 0.3, 0, h * 0.13, '#fff59d');
  },
  cabin(ctx, w, h, c) {
    const roof = h * 0.14;
    roundRectPath(ctx, -w / 2, -h / 2 + roof * 0.5, w, h - roof * 0.5, 10);
    ctx.fillStyle = c.main;
    ctx.fill();
    roundRectPath(ctx, -w / 2, -h / 2, w, roof, 8);
    ctx.fillStyle = c.dark;
    ctx.fill();
    if (!c.detail) return;
    const wx = -w * 0.32;
    const wy = -h / 2 + roof + 14;
    const ww = w * 0.64;
    const wh = h * 0.32;
    roundRectPath(ctx, wx, wy, ww, wh, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    roundRectPath(ctx, wx + 6, wy + 6, ww - 12, wh - 12, 8);
    ctx.fillStyle = c.window;
    ctx.fill();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(-w / 2 + 10, h * 0.18, w - 20, 6);
  },
  nose(ctx, w, h, c) {
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h / 2 + 10);
    ctx.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + 10, -h / 2);
    ctx.lineTo(w / 2 - h, -h / 2);
    ctx.bezierCurveTo(w / 2 - h * 0.2, -h / 2, w / 2, h * 0.05, w / 2, h / 2);
    ctx.lineTo(-w / 2, h / 2);
    ctx.closePath();
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.accent;
      ctx.fillRect(-w / 2, h * 0.08, w, h * 0.14);
      ctx.fillStyle = c.dark;
      ctx.beginPath();
      ctx.moveTo(w / 2 - h, -h * 0.36);
      ctx.lineTo(w / 2 - h * 0.6, -h * 0.36);
      ctx.quadraticCurveTo(w / 2 - h * 0.3, -h * 0.3, w / 2 - h * 0.22, -h * 0.05);
      ctx.lineTo(w / 2 - h, -h * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = c.window;
      for (let x = -w / 2 + 18; x < w / 2 - h * 1.15; x += 48) {
        roundRectPath(ctx, x, -h * 0.32, 32, h * 0.24, 6);
        ctx.fill();
      }
    });
  },
  pantograph(ctx, w, h, c) {
    roundRectPath(ctx, -w * 0.25, h / 2 - h * 0.25, w * 0.5, h * 0.25, 4);
    ctx.fillStyle = c.steel;
    ctx.fill();
    ctx.strokeStyle = c.steel;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w * 0.2, h * 0.25);
    ctx.lineTo(w * 0.12, -h * 0.32);
    ctx.moveTo(w * 0.2, h * 0.25);
    ctx.lineTo(-w * 0.12, -h * 0.32);
    ctx.moveTo(-w * 0.45, -h * 0.4);
    ctx.lineTo(w * 0.45, -h * 0.4);
    ctx.stroke();
  },
  chimney(ctx, w, h, c) {
    const rim = h * 0.22;
    ctx.beginPath();
    ctx.moveTo(-w * 0.32, h / 2);
    ctx.lineTo(w * 0.32, h / 2);
    ctx.lineTo(w * 0.45, -h / 2 + rim);
    ctx.lineTo(-w * 0.45, -h / 2 + rim);
    ctx.closePath();
    ctx.fillStyle = c.steel;
    ctx.fill();
    roundRectPath(ctx, -w / 2, -h / 2, w, rim, 6);
    ctx.fillStyle = c.accent;
    ctx.fill();
  },
  container(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 10);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
      for (let x = -w / 2 + 24; x < w / 2; x += 36) ctx.fillRect(x, -h / 2, 8, h);
      ctx.fillStyle = c.accent;
      ctx.fillRect(-w / 2, -h / 2, w, 12);
      ctx.fillRect(-w / 2, h / 2 - 12, w, 12);
    });
  },
  beacon(ctx, w, h, c) {
    const base = h * 0.3;
    roundRectPath(ctx, -w / 2, h / 2 - base, w, base, 4);
    ctx.fillStyle = c.steel;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, h / 2 - base, w * 0.45, Math.PI, 0);
    ctx.closePath();
    ctx.fillStyle = c.detail ? '#ff6d00' : c.main;
    ctx.fill();
    if (c.detail) circle(ctx, -w * 0.12, h / 2 - base - w * 0.2, w * 0.08, 'rgba(255, 255, 255, 0.8)');
  },
  tank(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, h / 2);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      ctx.fillStyle = c.accent;
      ctx.fillRect(-w / 2, -h * 0.08, w, h * 0.16);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
      ctx.fillRect(-w / 2, -h / 2 + 10, w, h * 0.14);
    });
    circle(ctx, -w * 0.22, h * 0.24, h * 0.17, '#ffeb3b');
    circle(ctx, -w * 0.22, h * 0.24, h * 0.08, c.dark);
  },
  ladder(ctx, w, h, c) {
    const rail = h * 0.24;
    ctx.fillStyle = c.detail ? '#cfd8dc' : c.main;
    ctx.fillRect(-w / 2, -h / 2, w, rail);
    ctx.fillRect(-w / 2, h / 2 - rail, w, rail);
    for (let x = -w / 2 + 6; x <= w / 2 - 14; x += 28) ctx.fillRect(x, -h / 2, 8, h);
  },
  monster(ctx, w, h, c) {
    const spikes = h * 0.2;
    const n = 6;
    const step = (w - 60) / n;
    ctx.fillStyle = c.accent;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + 20 + i * step;
      ctx.moveTo(x0, -h / 2 + spikes + 4);
      ctx.lineTo(x0 + step / 2, -h / 2);
      ctx.lineTo(x0 + step, -h / 2 + spikes + 4);
      ctx.closePath();
    }
    ctx.fill();
    roundRectPath(ctx, -w / 2, -h / 2 + spikes, w, h - spikes, 28);
    ctx.fillStyle = c.main;
    ctx.fill();
    if (!c.detail) return;
    clipped(ctx, () => {
      for (let i = 0; i < 7; i++) circle(ctx, -w / 2 + 30 + i * 38, h * 0.15 + (i % 2) * 22, 12, 'rgba(0, 0, 0, 0.12)');
    });
    for (const ex of [w * 0.14, w * 0.32]) {
      circle(ctx, ex, -h * 0.08, h * 0.12, '#ffffff');
      circle(ctx, ex + 5, -h * 0.06, h * 0.06, '#212121');
    }
  },
  teeth(ctx, w, h, c) {
    roundRectPath(ctx, -w / 2, -h / 2, w, h, 16);
    ctx.fillStyle = c.detail ? '#b71c1c' : c.main;
    ctx.fill();
    if (!c.detail) return;
    const n = 3;
    const tw = (w - 12) / n;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const x0 = -w / 2 + 6 + i * tw;
      ctx.moveTo(x0, -h / 2 + 8);
      ctx.lineTo(x0 + tw / 2, -h * 0.04);
      ctx.lineTo(x0 + tw, -h / 2 + 8);
      ctx.closePath();
      ctx.moveTo(x0, h / 2 - 8);
      ctx.lineTo(x0 + tw / 2, h * 0.04);
      ctx.lineTo(x0 + tw, h / 2 - 8);
      ctx.closePath();
    }
    ctx.fill();
  },
  wheel(ctx, w, h, c, rot) {
    const r = w / 2;
    circle(ctx, 0, 0, r, c.tire);
    if (!c.detail) return;
    ctx.save();
    ctx.rotate(rot);
    ctx.fillStyle = c.tread;
    for (let i = 0; i < 12; i++) {
      ctx.rotate((Math.PI * 2) / 12);
      roundRectPath(ctx, -r * 0.12, -r + 2, r * 0.24, r * 0.2, 4);
      ctx.fill();
    }
    circle(ctx, 0, 0, r * 0.58, c.rim);
    circle(ctx, 0, 0, r * 0.26, c.accent);
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5;
      circle(ctx, Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.07, c.steel);
    }
    ctx.restore();
  },
  // Vagón completo en una sola pieza: carga, caja, chasis, enganche y 2 ruedas gigantes.
  wagon(ctx, w, h, c, rot, piece) {
    const r = piece.r;
    const barC = h / 2 - 2 * r - 6; // el chasis queda a la altura del de la locomotora
    const bodyTop = -h / 2 + 26;
    const bodyBottom = barC - 17;
    const cargo = piece.cargo;

    // Enganche hacia la locomotora (sobresale un poco por la derecha).
    ctx.fillStyle = c.steel;
    ctx.fillRect(w / 2 - 6, barC - 6, 20, 12);

    if (cargo === 'windows') {
      // Coche de pasajeros.
      roundRectPath(ctx, -w / 2 + 6, -h / 2, w - 12, bodyBottom + h / 2, 26);
      ctx.fillStyle = c.main;
      ctx.fill();
      if (c.detail) {
        clipped(ctx, () => {
          ctx.fillStyle = c.accent;
          ctx.fillRect(-w / 2, bodyBottom - 34, w, 14);
        });
        ctx.fillStyle = c.window;
        for (let x = -w / 2 + 30; x < w / 2 - 50; x += 64) {
          roundRectPath(ctx, x, -h / 2 + 34, 44, 50, 8);
          ctx.fill();
        }
      }
    } else if (cargo === 'water') {
      // Cisterna de agua.
      const th = bodyBottom - bodyTop + 10;
      roundRectPath(ctx, -w / 2 + 6, bodyTop - 10, w - 12, th, th / 2);
      ctx.fillStyle = c.main;
      ctx.fill();
      if (c.detail) {
        clipped(ctx, () => {
          ctx.fillStyle = c.accent;
          ctx.fillRect(-w / 2, bodyTop - 10 + th * 0.42, w, th * 0.16);
        });
        const dx = 0;
        const dy = bodyTop - 10 + th * 0.5;
        ctx.fillStyle = '#29b6f6';
        ctx.beginPath();
        ctx.moveTo(dx, dy - 30);
        ctx.quadraticCurveTo(dx + 22, dy, dx, dy + 22);
        ctx.quadraticCurveTo(dx - 22, dy, dx, dy - 30);
        ctx.fill();
      }
    } else {
      // Vagón abierto con la carga asomando por arriba.
      if (cargo === 'coal') {
        for (let x = -w / 2 + 34; x <= w / 2 - 30; x += 36) circle(ctx, x, bodyTop + 6, 22, c.detail ? '#263238' : c.main);
      } else if (cargo === 'logs') {
        for (let i = 0; i < 2; i++) {
          const ly = bodyTop - 12 + i * 22;
          roundRectPath(ctx, -w / 2 + 14, ly, w - 28, 22, 11);
          ctx.fillStyle = c.detail ? '#8d6e63' : c.main;
          ctx.fill();
          if (c.detail) {
            circle(ctx, -w / 2 + 25, ly + 11, 9, '#d7ccc8');
            circle(ctx, w / 2 - 25, ly + 11, 9, '#d7ccc8');
          }
        }
      } else if (cargo === 'eggs') {
        for (const ex of [-w * 0.28, 0, w * 0.28]) {
          ctx.beginPath();
          ctx.ellipse(ex, bodyTop + 9, 30, 30, 0, 0, Math.PI * 2);
          ctx.fillStyle = c.detail ? '#fff8e1' : c.main;
          ctx.fill();
          if (c.detail) {
            circle(ctx, ex - 9, bodyTop - 2, 6, c.main);
            circle(ctx, ex + 10, bodyTop + 6, 5, c.main);
          }
        }
      }
      roundRectPath(ctx, -w / 2 + 6, bodyTop + 14, w - 12, bodyBottom - bodyTop - 14, 10);
      ctx.fillStyle = c.main;
      ctx.fill();
      if (c.detail) {
        clipped(ctx, () => {
          ctx.fillStyle = c.accent;
          ctx.fillRect(-w / 2, bodyTop + 14, w, 10);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
          for (let x = -w / 2 + 30; x < w / 2; x += 40) ctx.fillRect(x, bodyTop + 24, 8, bodyBottom - bodyTop);
        });
      }
    }

    // Chasis y ruedas.
    roundRectPath(ctx, -w / 2, barC - 17, w, 34, 8);
    ctx.fillStyle = c.steel;
    ctx.fill();
    for (const wx of [-(w / 2 - r - 4), w / 2 - r - 4]) {
      ctx.save();
      ctx.translate(wx, h / 2 - r);
      SHAPES.wheel(ctx, 2 * r, 2 * r, c, rot);
      ctx.restore();
    }
  },
};

export const SHAPE_NAMES = Object.keys(SHAPES);

// Dibuja una pieza con su centro en (x, y) de pantalla.
// opts: flat (un solo color, sin detalles), rot (inclinación), wheelRot (giro de la rueda).
export function drawPiece(ctx, train, piece, x, y, scale, opts = {}) {
  ctx.save();
  ctx.translate(x, y);
  if (opts.rot) ctx.rotate(opts.rot);
  ctx.scale(scale, scale);
  SHAPES[piece.shape](ctx, piece.w, piece.h, palette(train, opts.flat), opts.wheelRot || 0, piece);
  ctx.restore();
}

// Dibuja el tren completo. (x, y) es el punto del suelo bajo el centro de la locomotora.
// opts: flat, wheelRot, bounce (la carrocería sube sobre las ruedas), spots (manchas de barro).
export function drawTrain(ctx, train, x, y, scale, opts = {}) {
  const lift = opts.bounce || 0;
  for (const p of train.pieces) {
    const dy = p.type === 'wheel' || p.type === 'wagon' ? 0 : -lift; // ruedas y vagón no botan
    drawPiece(ctx, train, p, x + p.x * scale, y + (p.y + dy) * scale, scale, { flat: opts.flat, wheelRot: opts.wheelRot });
  }
  if (opts.spots && opts.spots.length) {
    ctx.save();
    ctx.translate(x, y - lift * scale);
    ctx.scale(scale, scale);
    ctx.globalAlpha = 0.9;
    ctx.fillStyle = MUD;
    ctx.beginPath();
    for (const s of opts.spots) blobPath(ctx, s);
    ctx.fill();
    ctx.restore();
  }
}

// Hueco del puzzle: la forma de la pieza en gris con borde claro (amarillo si es la pista).
export function drawSlot(ctx, train, piece, x, y, scale, glow = 0) {
  const border = glow > 0 ? `rgba(255, 235, 59, ${0.5 + 0.5 * glow})` : 'rgba(255, 255, 255, 0.6)';
  drawPiece(ctx, train, piece, x, y, scale, { flat: border });
  const sx = Math.max(0.5, 1 - 12 / (piece.w * scale));
  const sy = Math.max(0.5, 1 - 12 / (piece.h * scale));
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  drawPiece(ctx, train, piece, 0, 0, scale, { flat: '#546e7a' });
  ctx.restore();
}
```

- [ ] **Paso 3: comprobar que el código es válido y que todas las formas de los trenes existen**

```powershell
node --check js/draw.js; node --check js/drawTrain.js
```

Esperado: sin salida, sin errores.

```powershell
node -e "import('./js/drawTrain.js').then(async (d) => { const { TRAINS } = await import('./js/trains.js'); const missing = TRAINS.flatMap((t) => t.pieces.map((p) => p.shape)).filter((s) => !d.SHAPE_NAMES.includes(s)); console.log(missing.length ? 'FALTAN: ' + missing : 'OK: todas las formas existen'); })"
```

Esperado: `OK: todas las formas existen`.

---

### Tarea 8: partículas, sonido y entrada táctil

**Archivos:**
- Crear: `js/fx.js`, `js/audio.js`, `js/input.js`

- [ ] **Paso 1: crear `js/fx.js`**

<!-- file: js/fx.js -->
```js
// Sistema de partículas sencillo: chispas, trozos, confeti, gotas.
import { starPath } from './draw.js';

export function createFx() {
  let parts = [];
  return {
    burst(x, y, opts = {}) {
      const {
        count = 12, colors = ['#ffffff'], speed = 300, gravity = 900, life = 0.8,
        size = 10, shape = 'circle', up = 0, dx = 0,
      } = opts;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = speed * (0.4 + Math.random() * 0.6);
        parts.push({
          x, y,
          vx: Math.cos(a) * v + dx,
          vy: Math.sin(a) * v - up,
          g: gravity, life, max: life,
          size: size * (0.6 + Math.random() * 0.8),
          color: colors[i % colors.length],
          shape,
          rot: Math.random() * Math.PI * 2,
          vr: (Math.random() - 0.5) * 10,
        });
      }
    },
    confetti(W, count = 80) {
      const colors = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00'];
      for (let i = 0; i < count; i++) {
        parts.push({
          x: Math.random() * W, y: -20 - Math.random() * 300,
          vx: (Math.random() - 0.5) * 140, vy: 120 + Math.random() * 160,
          g: 100, life: 3.5, max: 3.5, size: 16,
          color: colors[i % colors.length], shape: 'rect',
          rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 12,
        });
      }
    },
    update(dt) {
      for (const p of parts) {
        p.life -= dt;
        p.vy += p.g * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vr * dt;
      }
      parts = parts.filter((p) => p.life > 0);
    },
    draw(ctx, ox = 0, oy = 0) {
      for (const p of parts) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, p.life / (p.max * 0.3));
        ctx.translate(p.x + ox, p.y + oy);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        if (p.shape === 'rect') {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3);
        } else if (p.shape === 'star') {
          starPath(ctx, 0, 0, p.size / 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    },
    clear() {
      parts = [];
    },
    get count() {
      return parts.length;
    },
  };
}
```

- [ ] **Paso 2: crear `js/audio.js`**

<!-- file: js/audio.js -->
```js
// Sonidos sintetizados con Web Audio (sin archivos).
// En iOS el audio solo puede arrancar dentro de un toque: unlockAudio() se llama en cada toque.
let ac = null;
let master = null;
let noiseBuf = null;

export function unlockAudio() {
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.6;
      master.connect(ac.destination);
      const silent = ac.createBufferSource();
      silent.buffer = ac.createBuffer(1, 1, 22050);
      silent.connect(ac.destination);
      silent.start(0);
    }
    if (ac.state === 'suspended') ac.resume();
  } catch {
    ac = null;
  }
}

function tone(freq, dur, { type = 'square', vol = 0.2, to = null, delay = 0 } = {}) {
  const t0 = ac.currentTime + delay;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g);
  g.connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur, { vol = 0.3, freq = 1000, type = 'lowpass', delay = 0 } = {}) {
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t0 = ac.currentTime + delay;
  const src = ac.createBufferSource();
  src.buffer = noiseBuf;
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  const g = ac.createGain();
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(f);
  f.connect(g);
  g.connect(master);
  src.start(t0);
  src.stop(t0 + dur + 0.02);
}

const SOUNDS = {
  pop: () => tone(500, 0.08, { to: 900, vol: 0.15 }),
  click: () => {
    tone(1200, 0.05, { vol: 0.2 });
    tone(800, 0.08, { vol: 0.15, delay: 0.05 });
  },
  whoosh: () => tone(700, 0.18, { type: 'sine', to: 250, vol: 0.15 }),
  coin: () => {
    tone(988, 0.08, { vol: 0.12 });
    tone(1319, 0.18, { vol: 0.12, delay: 0.07 });
  },
  jump: () => tone(280, 0.22, { to: 720, vol: 0.12 }),
  crash: () => {
    noise(0.35, { vol: 0.5, freq: 1200 });
    tone(140, 0.3, { type: 'sawtooth', to: 40, vol: 0.25 });
  },
  bonk: () => tone(320, 0.25, { type: 'triangle', to: 110, vol: 0.4 }),
  splash: () => noise(0.3, { vol: 0.35, freq: 1800, type: 'bandpass' }),
  water: () => noise(0.14, { vol: 0.12, freq: 3000, type: 'highpass' }),
  whistle: () => {
    tone(587, 0.7, { type: 'triangle', vol: 0.2 });
    tone(740, 0.7, { type: 'triangle', vol: 0.2 });
    tone(880, 0.5, { type: 'triangle', vol: 0.15, delay: 0.75 });
  },
  fanfare: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, i === 3 ? 0.5 : 0.16, { vol: 0.15, delay: i * 0.14 }));
  },
  no: () => {
    tone(220, 0.12, { vol: 0.12 });
    tone(185, 0.2, { vol: 0.12, delay: 0.13 });
  },
};

export function playSound(name) {
  if (!ac || !master) return;
  try {
    if (SOUNDS[name]) SOUNDS[name]();
  } catch {
    // Si el audio falla, el juego sigue en silencio.
  }
}
```

- [ ] **Paso 3: crear `js/input.js`**

<!-- file: js/input.js -->
```js
// Entrada: eventos de puntero (dedo o ratón, varios a la vez) y teclado para probar en el ordenador.
// handlers: { down(p), move(p), up(p), key(code, isDown) } con p = { id, x, y } en coordenadas lógicas.
export function attachInput(canvas, toLogical, handlers) {
  const opts = { passive: false };
  const point = (e) => {
    const p = toLogical(e.clientX, e.clientY);
    return { id: e.pointerId, x: p.x, y: p.y };
  };
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Algunos navegadores no permiten capturar: no pasa nada.
    }
    handlers.down(point(e));
  }, opts);
  canvas.addEventListener('pointermove', (e) => {
    e.preventDefault();
    handlers.move(point(e));
  }, opts);
  const up = (e) => {
    e.preventDefault();
    handlers.up(point(e));
  };
  canvas.addEventListener('pointerup', up, opts);
  canvas.addEventListener('pointercancel', up, opts);
  window.addEventListener('keydown', (e) => {
    if (!e.repeat) handlers.key(e.code, true);
  });
  window.addEventListener('keyup', (e) => handlers.key(e.code, false));
  // Bloquear gestos de Safari: pellizco, doble toque y desplazamiento.
  document.addEventListener('gesturestart', (e) => e.preventDefault(), opts);
  document.addEventListener('touchmove', (e) => e.preventDefault(), opts);
  document.addEventListener('dblclick', (e) => e.preventDefault(), opts);
}
```

- [ ] **Paso 4: comprobar que el código es válido**

```powershell
node --check js/fx.js; node --check js/audio.js; node --check js/input.js
```

Esperado: sin salida, sin errores.

---

### Tarea 9: página, arranque y pantalla de inicio

**Archivos:**
- Crear: `index.html`, `js/main.js`, `js/scenes/index.js`, `js/scenes/home.js`

- [ ] **Paso 1: crear `index.html`**

`manifest.webmanifest` y los iconos se crean en la Tarea 15. Hasta entonces, el navegador mostrará un aviso 404 por ellos en la consola, y es normal.

<!-- file: index.html -->
```html
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
  <meta name="apple-mobile-web-app-title" content="Monster Tren">
  <meta name="theme-color" content="#4fc3f7">
  <link rel="manifest" href="manifest.webmanifest">
  <link rel="apple-touch-icon" href="icons/icon-180.png">
  <title>Monster Tren</title>
  <style>
    html, body {
      margin: 0;
      height: 100%;
      overflow: hidden;
      background: #4fc3f7;
      overscroll-behavior: none;
    }
    body {
      position: fixed;
      inset: 0;
      touch-action: none;
      -webkit-user-select: none;
      user-select: none;
      -webkit-touch-callout: none;
      -webkit-tap-highlight-color: transparent;
    }
    canvas {
      display: block;
      width: 100%;
      height: 100%;
      touch-action: none;
    }
    #safe {
      position: fixed;
      visibility: hidden;
      pointer-events: none;
      padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    }
  </style>
</head>
<body>
  <canvas id="game"></canvas>
  <div id="safe"></div>
  <script type="module" src="js/main.js"></script>
</body>
</html>
```

- [ ] **Paso 2: crear `js/main.js`**

<!-- file: js/main.js -->
```js
// Arranque: tamaño del canvas, bucle de animación, entrada y cambio de escenas.
import { H } from './config.js';
import { createStore } from './save.js';
import { TRAIN_IDS } from './trains.js';
import { attachInput } from './input.js';
import { unlockAudio, playSound } from './audio.js';
import { drawRotateHint } from './draw.js';
import { createScenes } from './scenes/index.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const safeProbe = document.getElementById('safe');

function safeStorage() {
  try {
    const s = window.localStorage;
    s.getItem('probe');
    return s;
  } catch {
    return null; // sin almacenamiento: se juega sin guardar
  }
}

const view = { W: 1280, H, scale: 1, dpr: 1, portrait: false, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
let current = null;
let scenes = {};

const game = {
  view,
  store: createStore(safeStorage(), TRAIN_IDS),
  sound: playSound,
  go(name, params = {}) {
    if (!scenes[name]) console.warn(`La pantalla "${name}" todavía no existe; vuelvo al inicio.`);
    const next = scenes[name] || scenes.home;
    if (current && current.exit) current.exit();
    current = next;
    if (current.enter) current.enter(params);
  },
};

function resize() {
  const cssW = window.innerWidth;
  const cssH = window.innerHeight;
  view.dpr = Math.min(window.devicePixelRatio || 1, 3);
  view.scale = cssH / H;
  view.W = cssW / view.scale;
  view.portrait = cssH > cssW;
  canvas.width = Math.round(cssW * view.dpr);
  canvas.height = Math.round(cssH * view.dpr);
  const cs = getComputedStyle(safeProbe);
  view.safe = {
    top: (parseFloat(cs.paddingTop) || 0) / view.scale,
    right: (parseFloat(cs.paddingRight) || 0) / view.scale,
    bottom: (parseFloat(cs.paddingBottom) || 0) / view.scale,
    left: (parseFloat(cs.paddingLeft) || 0) / view.scale,
  };
  if (current && current.resize) current.resize();
}

function toLogical(clientX, clientY) {
  const r = canvas.getBoundingClientRect();
  return { x: (clientX - r.left) / view.scale, y: (clientY - r.top) / view.scale };
}

attachInput(canvas, toLogical, {
  down(p) {
    unlockAudio();
    if (!view.portrait && current.down) current.down(p);
  },
  move(p) {
    if (!view.portrait && current.move) current.move(p);
  },
  up(p) {
    if (!view.portrait && current.up) current.up(p);
  },
  key(code, isDown) {
    unlockAudio();
    if (current.key) current.key(code, isDown);
  },
});

let last = performance.now();
let time = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  ctx.setTransform(view.dpr * view.scale, 0, 0, view.dpr * view.scale, 0, 0);
  if (view.portrait) {
    drawRotateHint(ctx, view.W, view.H, time);
  } else {
    if (current.update) current.update(dt);
    current.draw(ctx);
  }
  requestAnimationFrame(frame);
}

window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 250));
resize();
scenes = createScenes(game);
game.go('home');
requestAnimationFrame(frame);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
```

- [ ] **Paso 3: crear `js/scenes/index.js` (de momento solo el inicio)**

<!-- file: js/scenes/index.js -->
```js
import { createHome } from './home.js';

export function createScenes(game) {
  return {
    home: createHome(game),
  };
}
```

- [ ] **Paso 4: crear `js/scenes/home.js`**

<!-- file: js/scenes/home.js -->
```js
// Pantalla de inicio: el tren elegido en grande, botón de jugar y botón del garaje.
import { drawScenery, drawButton, hitButton, drawCoinCounter } from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { getTrain, trainBounds } from '../trains.js';

export function createHome(game) {
  const { view } = game;
  const play = { x: 0, y: 0, r: 110, color: '#43a047', icon: 'play', pulse: true, pressed: false };
  const garage = { x: 0, y: 0, r: 72, color: '#8e24aa', icon: 'garage', pressed: false };
  let t = 0;

  function layout() {
    play.x = view.W - view.safe.right - 190;
    play.y = view.H * 0.5;
    garage.x = view.safe.left + 100;
    garage.y = 100;
  }

  function startGame() {
    game.sound('click');
    game.go('build', { trainId: game.store.state.selected });
  }

  return {
    enter() {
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
      drawTrain(ctx, train, cx, groundY, scale, { bounce: Math.abs(Math.sin(t * 3)) * 8, wheelRot: t * 2 });
      drawButton(ctx, play, t);
      drawButton(ctx, garage, t);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins);
    },
    down(p) {
      if (hitButton(play, p)) play.pressed = true;
      else if (hitButton(garage, p)) garage.pressed = true;
    },
    up(p) {
      if (play.pressed && hitButton(play, p)) startGame();
      else if (garage.pressed && hitButton(garage, p)) {
        game.sound('click');
        game.go('garage');
      }
      play.pressed = false;
      garage.pressed = false;
    },
    key(code, isDown) {
      if (isDown && (code === 'Enter' || code === 'Space')) startGame();
    },
  };
}
```

- [ ] **Paso 5: comprobar en el navegador**

Arrancar el servidor local, en un terminal aparte o con la vista previa de `.claude/launch.json`:

```powershell
npm run serve
```

Abrir `http://localhost:8080` en el navegador del ordenador, con la ventana más ancha que alta. Esperado:
- Cielo con nubes, colinas, vía con traviesas y el tren de vapor rojo con 2 ruedas gigantes, botando suavemente.
- Botón verde grande con triángulo a la derecha, botón morado del garaje arriba a la izquierda y contador con una moneda y `0` arriba a la derecha.
- Al pulsar el botón verde, la consola dice `La pantalla "build" todavía no existe; vuelvo al inicio.` y se sigue en el inicio.
- Al estrechar la ventana hasta que sea más alta que ancha, aparece el fondo oscuro con un móvil girando. Al volver a ensancharla, vuelve el juego.

Para simular un iPhone en el navegador del ordenador: herramientas de desarrollo, modo dispositivo, 844 × 390.

---

### Tarea 10: garaje

**Archivos:**
- Crear: `js/scenes/garage.js`
- Modificar: `js/scenes/index.js`, que se da completo

- [ ] **Paso 1: crear `js/scenes/garage.js`**

<!-- file: js/scenes/garage.js -->
```js
// Garaje: ver, elegir y desbloquear trenes con monedas.
import { TRAINS, trainBounds } from '../trains.js';
import { canBuy } from '../save.js';
import {
  drawSky, drawButton, hitButton, drawCoinCounter, fillRoundRect, roundRectPath, drawLock, drawCoin, circle, FONT,
} from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';

export function createGarage(game) {
  const { view } = game;
  const back = { x: 0, y: 0, r: 62, color: '#1e88e5', icon: 'home', pressed: false };
  let cards = [];
  let pressedCard = null;
  let shake = { id: null, t: 0 };
  let fx = createFx();
  let t = 0;

  function layout() {
    const left = view.safe.left + 40;
    const right = view.W - view.safe.right - 40;
    const gap = 24;
    const n = TRAINS.length;
    const w = Math.min(300, (right - left - gap * (n - 1)) / n);
    const h = Math.min(300, w);
    const x0 = (left + right) / 2 - (w * n + gap * (n - 1)) / 2;
    const y = view.H * 0.58 - h / 2;
    cards = TRAINS.map((train, i) => ({ train, x: x0 + i * (w + gap), y, w, h }));
    back.x = view.safe.left + 90;
    back.y = 90;
  }

  const inside = (c, p) => p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h;

  function tapCard(c) {
    const id = c.train.id;
    const cx = c.x + c.w / 2;
    const cy = c.y + c.h / 2;
    if (game.store.state.unlocked.includes(id)) {
      game.store.select(id);
      game.sound('pop');
      fx.burst(cx, cy, { count: 12, colors: ['#43a047', '#ffeb3b', '#ffffff'], speed: 280, gravity: 300, shape: 'star', size: 20 });
    } else if (game.store.buy(c.train)) {
      game.sound('fanfare');
      fx.confetti(view.W, 120);
      fx.burst(cx, cy, { count: 30, colors: ['#ffeb3b', '#ff9800', '#ffffff'], speed: 520, gravity: 400, shape: 'star', size: 26 });
    } else {
      game.sound('no');
      shake = { id, t: 0.4 };
    }
  }

  function drawCard(ctx, c) {
    const st = game.store.state;
    const unlocked = st.unlocked.includes(c.train.id);
    const selected = st.selected === c.train.id;
    const affordable = canBuy(st, c.train);
    let rot = 0;
    let s = 1;
    let dx = 0;
    if (affordable) {
      rot = Math.sin(t * 6) * 0.03;
      s = 1 + Math.sin(t * 4) * 0.03;
    }
    if (shake.id === c.train.id && shake.t > 0) dx = Math.sin(shake.t * 60) * 14 * (shake.t / 0.4);
    if (pressedCard === c) s *= 0.95;

    ctx.save();
    ctx.translate(c.x + c.w / 2 + dx, c.y + c.h / 2);
    ctx.rotate(rot);
    ctx.scale(s, s);
    if (affordable) {
      ctx.shadowColor = '#ffeb3b';
      ctx.shadowBlur = 30 + Math.sin(t * 4) * 12;
    }
    fillRoundRect(ctx, -c.w / 2, -c.h / 2, c.w, c.h, 24, unlocked ? '#ffffff' : '#cfd8dc');
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';
    if (selected) {
      roundRectPath(ctx, -c.w / 2, -c.h / 2, c.w, c.h, 24);
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#43a047';
      ctx.stroke();
    }
    const b = trainBounds(c.train);
    const sc = Math.min((c.w - 24) / b.w, (c.h * 0.5) / b.h);
    const groundY = c.h * 0.12;
    drawTrain(ctx, c.train, -((b.minX + b.maxX) / 2) * sc, groundY, sc, unlocked ? {} : { flat: '#90a4ae' });
    if (!unlocked) {
      drawLock(ctx, 0, groundY - (b.h * sc) / 2, c.w * 0.26);
      ctx.font = `bold 44px ${FONT}`;
      const label = String(c.train.price);
      const total = 48 + 8 + ctx.measureText(label).width;
      drawCoin(ctx, -total / 2 + 24, c.h * 0.33, 24);
      ctx.fillStyle = '#37474f';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, -total / 2 + 56, c.h * 0.33 + 2);
    } else if (selected) {
      circle(ctx, c.w / 2 - 34, -c.h / 2 + 34, 26, '#43a047');
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(c.w / 2 - 46, -c.h / 2 + 34);
      ctx.lineTo(c.w / 2 - 37, -c.h / 2 + 44);
      ctx.lineTo(c.w / 2 - 21, -c.h / 2 + 24);
      ctx.stroke();
    }
    ctx.restore();
  }

  return {
    enter() {
      t = 0;
      pressedCard = null;
      shake = { id: null, t: 0 };
      fx = createFx();
      layout();
    },
    resize: layout,
    update(dt) {
      t += dt;
      shake.t = Math.max(0, shake.t - dt);
      fx.update(dt);
    },
    draw(ctx) {
      drawSky(ctx, view.W, view.H);
      ctx.fillStyle = '#8d6e63';
      ctx.fillRect(0, view.H * 0.86, view.W, view.H * 0.14);
      for (const c of cards) drawCard(ctx, c);
      drawButton(ctx, back, t);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins);
      fx.draw(ctx);
    },
    down(p) {
      if (hitButton(back, p)) back.pressed = true;
      else pressedCard = cards.find((c) => inside(c, p)) || null;
    },
    up(p) {
      if (back.pressed && hitButton(back, p)) {
        game.sound('click');
        game.go('home');
      } else if (pressedCard && inside(pressedCard, p)) {
        tapCard(pressedCard);
      }
      back.pressed = false;
      pressedCard = null;
    },
    key(code, isDown) {
      if (isDown && code === 'Escape') game.go('home');
    },
  };
}
```

- [ ] **Paso 2: registrar el garaje en `js/scenes/index.js`**

<!-- file: js/scenes/index.js -->
```js
import { createHome } from './home.js';
import { createGarage } from './garage.js';

export function createScenes(game) {
  return {
    home: createHome(game),
    garage: createGarage(game),
  };
}
```

- [ ] **Paso 3: comprobar en el navegador**

Recargar `http://localhost:8080` y pulsar el botón morado. Esperado:
- 5 tarjetas en fila. Solo la primera (vapor rojo) está a color, con borde verde y una marca de verificación. Las otras 4 salen grises, con candado y precio: 30, 60, 100 y 150.
- Al tocar una bloqueada, la tarjeta tiembla y suena un "no".
- El botón azul con casa vuelve al inicio.

Para probar la compra, ejecutar esto en la consola del navegador y recargar:

```js
localStorage.setItem('monstertren.v1', JSON.stringify({ coins: 40, unlocked: ['vapor'], selected: 'vapor' }))
```

Esperado:
- La tarjeta del tren bala brilla en amarillo y se balancea.
- Al tocarla: confeti, fanfarria, el contador baja a `10` y el tren bala queda seleccionado.
- Al volver al inicio aparece el tren bala.
- Después de comprobarlo, se borra el progreso de prueba con `localStorage.clear()`.

---

### Tarea 11: fase A, montar el tren

**Archivos:**
- Crear: `js/scenes/build.js`
- Modificar: `js/scenes/index.js`, que se da completo

Comportamiento:
- **Huecos:** la silueta del tren, con su vagón, queda centrada, con un hueco por pieza. El chasis ya viene puesto, en color, como base.
- **Bandejas:** las piezas están desordenadas en dos bandejas, a izquierda y derecha. Se ven a escala final si caben y, si no, más pequeñas.
- **Arrastre:** al coger una pieza, crece hasta la escala final.
- **Encaje:** se usa `findSnapSlot`. Si encaja, la pieza va a su hueco con "clic" y estrellas. Si no, vuelve flotando a su bandeja.
- **Pista:** tras 8 s sin encajar nada, una pieza libre tiembla y su hueco parpadea en amarillo durante 3 s.
- **Final:** con todo montado, el tren pita, bota y sale confeti. A los 2 s pasa a `run` con `{ trainId, coins: 5 }`.

- [ ] **Paso 1: crear `js/scenes/build.js`**

<!-- file: js/scenes/build.js -->
```js
// Fase A: montar el tren arrastrando las piezas a su silueta.
import { BUILD, ECONOMY } from '../config.js';
import { getTrain, trainBounds } from '../trains.js';
import { findSnapSlot, isComplete } from '../snap.js';
import { createRng, shuffle } from '../rng.js';
import { drawScenery } from '../draw.js';
import { drawPiece, drawSlot, drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';

export function createBuild(game) {
  const { view } = game;
  let train;
  let scale;
  let origin;
  let slots = [];
  let pieces = [];
  let drag = null;
  let idle = 0;
  let hint = null;
  let done = false;
  let doneT = 0;
  let fx = createFx();

  function setup(trainId) {
    train = getTrain(trainId);
    const b = trainBounds(train);
    const groundY = view.H - 100;
    const areaW = view.W * 0.44;
    scale = Math.min(areaW / b.w, (groundY - 80) / b.h);
    origin = { x: view.W / 2 - ((b.minX + b.maxX) / 2) * scale, y: groundY };
    slots = train.pieces.map((p) => ({
      piece: p,
      type: p.type,
      filled: false,
      by: null,
      x: origin.x + p.x * scale,
      y: origin.y + p.y * scale,
    }));
    // El chasis viene ya puesto: es la base sobre la que se monta el tren.
    for (const s of slots) {
      if (BUILD.preplaced.includes(s.type)) {
        s.filled = true;
        s.by = { piece: s.piece, x: s.x, y: s.y, s: scale };
      }
    }

    // Bandejas a izquierda y derecha, con las piezas sueltas desordenadas.
    const loose = train.pieces.filter((p) => !BUILD.preplaced.includes(p.type));
    const order = shuffle(createRng(Date.now() >>> 0), loose);
    const perSide = Math.ceil(order.length / 2);
    const top = 30;
    const bottom = view.H - 20;
    const cellH = (bottom - top) / perSide;
    const sides = [
      [view.safe.left + 20, view.W / 2 - areaW / 2 - 10],
      [view.W / 2 + areaW / 2 + 10, view.W - view.safe.right - 20],
    ];
    pieces = order.map((p, i) => {
      const side = i < perSide ? 0 : 1;
      const row = side === 0 ? i : i - perSide;
      const [a, z] = sides[side];
      const cellW = z - a;
      const homeX = (a + z) / 2;
      const homeY = top + cellH * (row + 0.5);
      const trayScale = Math.min(scale, (cellW * 0.85) / p.w, (cellH * 0.8) / p.h);
      return { piece: p, type: p.type, homeX, homeY, x: homeX, y: homeY, s: trayScale, trayScale, placed: false, anim: null };
    });
    drag = null;
    idle = 0;
    hint = null;
    done = false;
    doneT = 0;
    fx = createFx();
  }

  function animateTo(pc, x, y, s, dur) {
    pc.anim = { fromX: pc.x, fromY: pc.y, fromS: pc.s, toX: x, toY: y, toS: s, t: 0, dur };
  }

  // Zona de agarre generosa: al menos 90 × 90 px alrededor del centro de la pieza.
  function grabbable(pc, p) {
    const hw = Math.max((pc.piece.w * pc.s) / 2, 45) + 15;
    const hh = Math.max((pc.piece.h * pc.s) / 2, 45) + 15;
    return Math.abs(p.x - pc.x) <= hw && Math.abs(p.y - pc.y) <= hh;
  }

  function finish() {
    done = true;
    doneT = 0;
    game.sound('whistle');
    fx.confetti(view.W, 70);
  }

  return {
    enter({ trainId } = {}) {
      setup(trainId);
    },
    update(dt) {
      fx.update(dt);
      for (const pc of pieces) {
        if (pc.anim) {
          const a = pc.anim;
          a.t += dt;
          const k = Math.min(1, a.t / a.dur);
          const e = 1 - Math.pow(1 - k, 3);
          pc.x = a.fromX + (a.toX - a.fromX) * e;
          pc.y = a.fromY + (a.toY - a.fromY) * e;
          pc.s = a.fromS + (a.toS - a.fromS) * e;
          if (k >= 1) pc.anim = null;
        } else if (drag && drag.pc === pc) {
          pc.s += (scale - pc.s) * Math.min(1, dt * 12);
        }
      }
      if (done) {
        doneT += dt;
        if (doneT > 2) game.go('run', { trainId: train.id, coins: ECONOMY.buildBonus });
        return;
      }
      if (hint) {
        hint.t += dt;
        if (hint.t > 3) {
          hint = null;
          idle = 0;
        }
      } else if (!drag) {
        idle += dt;
        if (idle > BUILD.hintDelay) {
          const free = pieces.filter((pc) => !pc.placed && !pc.anim);
          if (free.length) {
            const pc = free[Math.floor(Math.random() * free.length)];
            hint = { pc, slot: slots.find((s) => !s.filled && s.type === pc.type), t: 0 };
          }
        }
      }
    },
    draw(ctx) {
      drawScenery(ctx, view.W, view.H, origin.y, 0);
      if (done) {
        drawTrain(ctx, train, origin.x, origin.y, scale, { bounce: Math.abs(Math.sin(doneT * 8)) * 12, wheelRot: doneT * 3 });
      } else {
        for (const s of slots) {
          if (s.filled) continue;
          const glow = hint && hint.slot === s ? Math.sin(hint.t * 10) * 0.5 + 0.5 : 0;
          drawSlot(ctx, train, s.piece, s.x, s.y, scale, glow);
        }
        for (const s of slots) {
          if (s.filled) drawPiece(ctx, train, s.by.piece, s.by.x, s.by.y, s.by.s);
        }
        for (const pc of pieces) {
          if (pc.placed) continue;
          const rot = hint && hint.pc === pc ? Math.sin(hint.t * 14) * 0.15 : 0;
          drawPiece(ctx, train, pc.piece, pc.x, pc.y, pc.s, { rot });
        }
      }
      fx.draw(ctx);
    },
    down(p) {
      if (done || drag) return;
      for (let i = pieces.length - 1; i >= 0; i--) {
        const pc = pieces[i];
        if (pc.placed || pc.anim || !grabbable(pc, p)) continue;
        drag = { pc, id: p.id, dx: pc.x - p.x, dy: pc.y - p.y };
        pieces.splice(i, 1);
        pieces.push(pc); // la pieza cogida se dibuja encima de las demás
        hint = null;
        idle = 0;
        game.sound('pop');
        return;
      }
    },
    move(p) {
      if (drag && p.id === drag.id) {
        drag.pc.x = p.x + drag.dx;
        drag.pc.y = p.y + drag.dy;
      }
    },
    up(p) {
      if (!drag || p.id !== drag.id) return;
      const pc = drag.pc;
      drag = null;
      const slot = findSnapSlot(pc.type, slots, pc.x, pc.y, BUILD.snapRadius);
      if (slot) {
        slot.filled = true;
        slot.by = pc;
        pc.placed = true;
        animateTo(pc, slot.x, slot.y, scale, 0.15);
        game.sound('click');
        fx.burst(slot.x, slot.y, { count: 14, colors: ['#fff59d', '#ffffff', '#ffeb3b'], speed: 260, gravity: 200, shape: 'star', size: 18 });
        idle = 0;
        if (isComplete(slots)) finish();
      } else {
        animateTo(pc, pc.homeX, pc.homeY, pc.trayScale, 0.35);
        game.sound('whoosh');
      }
    },
  };
}
```

- [ ] **Paso 2: registrar la fase en `js/scenes/index.js`**

<!-- file: js/scenes/index.js -->
```js
import { createHome } from './home.js';
import { createGarage } from './garage.js';
import { createBuild } from './build.js';

export function createScenes(game) {
  return {
    home: createHome(game),
    garage: createGarage(game),
    build: createBuild(game),
  };
}
```

- [ ] **Paso 3: comprobar en el navegador**

Recargar y pulsar el botón verde. Esperado:
- Silueta gris del tren de vapor y su vagón de carbón en el centro, con el chasis ya puesto en color y bordes claros que separan cada hueco. 3 piezas a cada lado, el vagón entre ellas.
- Al arrastrar una pieza, crece. Al soltarla cerca de su hueco, encaja con estrellas. Al soltarla lejos, vuelve a la bandeja.
- Las dos ruedas encajan en cualquiera de los dos huecos de rueda.
- Si se esperan 8 s sin tocar, una pieza tiembla y su hueco parpadea en amarillo.
- Con las 6 piezas puestas: confeti y el tren botando. A los 2 s la consola dice `La pantalla "run" todavía no existe` y se vuelve al inicio.

Repetir eligiendo un tren de 8 piezas: dar monedas con el truco de `localStorage` de la Tarea 10 y comprar el de mercancías. Comprobar que salen 4 piezas por lado y que todas caben en pantalla.

---

### Tarea 12: fase B, la vía

**Archivos:**
- Crear: `js/scenes/run.js`
- Modificar: `js/scenes/index.js`, que se da completo

Comportamiento:
- **Cámara:** el tren está fijo en el 26 % izquierdo de la pantalla y el mundo se desplaza. Si salta muy alto, la cámara baja para que no se salga por arriba.
- **Botones:**
  - "Avanzar" (abajo a la izquierda): mantenerlo pulsado acelera y soltarlo frena.
  - "Saltar" (abajo a la derecha): un toque da un salto. Se pueden usar a la vez.
  - En el ordenador: → para avanzar y Espacio o ↑ para saltar.
- **Monedas:** se recogen al tocar la caja del tren, que es un poco más estrecha que el dibujo.
- **Cajas:** se rompen al chocar con el frontal si el tren no las salta. Los trozos vuelan, sueltan monedas que vuelan al contador y suman 1 de suciedad.
- **Rocas:**
  - Si el frontal llega a la roca a menos de 40 de altura, el tren rebota hacia atrás, queda aturdido 0,6 s y suma 1 de suciedad.
  - Al tercer choque la roca se rompe.
  - Si llega saltando, la roca se marca como superada y el tren puede pasar por encima, subiendo y bajando como un monster truck.
- **Rampas:** subiendo por ellas, el tren sale lanzado al llegar arriba.
- **Barro:** salpica y suma 2 de suciedad.
- **Final:** al pasar `track.length`, el tren frena solo hasta la estación. Allí suma la suciedad base (3), suena la fanfarria, sale confeti y a los 2,3 s pasa a `wash` con `{ trainId, coins, spots }`.
- **Coordenadas de las partículas:** `x` del mundo e `y = -altura`. Se dibujan con un desplazamiento `(-camX, sueloEnPantalla)`.

- [ ] **Paso 1: crear `js/scenes/run.js`**

<!-- file: js/scenes/run.js -->
```js
// Fase B: el tren recorre la vía. Avanzar (mantener pulsado) y Saltar (tocar).
import { RUN, SIZES, DIRT } from '../config.js';
import { getTrain, trainBounds } from '../trains.js';
import { generateTrack } from '../track.js';
import { addSpots } from '../dirt.js';
import { createRng } from '../rng.js';
import {
  drawScenery, drawButton, hitButton, drawCoin, drawCoinCounter, coinCounterTarget,
  drawStation, drawBox, drawRock, drawRamp, drawMud, drawProgress, BOX_COLORS,
} from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';

export function createRun(game) {
  const { view } = game;
  const goBtn = { x: 0, y: 0, r: 100, color: '#43a047', icon: 'right', pressed: false };
  const jumpBtn = { x: 0, y: 0, r: 100, color: '#fb8c00', icon: 'up', pressed: false };
  const goIds = new Set();
  const jumpIds = new Set();
  let keyGo = false;

  let train, bb, s, th, wheelR, track, items, rng, fx, uiFx;
  let x, speed, alt, vy, airborne, onRamp, stun, wheelRot;
  let coins, spots, camY, shake, arrived, arriveT, t, flying;

  const groundY = () => view.H - 120;
  const trainScreenX = () => view.safe.left + view.W * 0.26;
  const counterX = () => view.W - view.safe.right - 30;

  function layout() {
    const y = view.H - view.safe.bottom - 110;
    goBtn.x = view.safe.left + 130;
    goBtn.y = y;
    jumpBtn.x = view.W - view.safe.right - 130;
    jumpBtn.y = y;
  }

  function addDirt(n) {
    spots = addSpots(spots, n, rng, train);
  }

  // Moneda que vuela desde el mundo hasta el contador (en coordenadas de pantalla).
  function flyCoin(wx, walt, delay = 0, sound = false) {
    flying.push({ x: wx - (x - trainScreenX()), y: groundY() + camY - walt, t: -delay, sound, arrived: false });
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
    if (airborne || stun > 0 || arrived) return;
    airborne = true;
    onRamp = false;
    vy = RUN.jumpVel;
    game.sound('jump');
  }

  function breakBox(it) {
    const size = SIZES.boxes[it.variant];
    it.done = true;
    it.broken = true;
    fx.burst(it.x + size.w / 2, -size.h / 2, {
      count: 16, colors: BOX_COLORS[it.variant], speed: 480, gravity: 1400, life: 1.1, size: 22, shape: 'rect', up: 320, dx: 220,
    });
    for (let i = 0; i < it.coins; i++) {
      coins += 1;
      flyCoin(it.x + size.w / 2, size.h * 0.6, i * 0.12, true);
    }
    game.sound('crash');
    shake = 0.25;
    addDirt(DIRT.perCrash);
  }

  function hitRock(it, front) {
    it.hits += 1;
    addDirt(DIRT.perCrash);
    shake = 0.3;
    if (it.hits >= RUN.rockHitsToBreak) {
      it.broken = true;
      it.done = true;
      fx.burst(it.x + SIZES.rock.w / 2, -SIZES.rock.h / 2, {
        count: 18, colors: ['#90a4ae', '#607d8b', '#cfd8dc'], speed: 500, gravity: 1400, life: 1.1, size: 24, shape: 'rect', up: 300, dx: 200,
      });
      game.sound('crash');
      return;
    }
    x -= front - it.x + 4; // sacar el morro de la roca
    speed = RUN.bounceSpeed;
    stun = RUN.stunTime;
    fx.burst(it.x, -(alt + th * 0.7), { count: 8, colors: ['#ffeb3b', '#ffffff'], speed: 220, gravity: 200, life: 0.9, size: 26, shape: 'star' });
    game.sound('bonk');
  }

  function splashMud(it) {
    it.done = true;
    fx.burst(x, -10, { count: 22, colors: ['#6d4c41', '#8d6e63', '#4e342e'], speed: 380, gravity: 1500, life: 0.9, size: 16, up: 380 });
    game.sound('splash');
    addDirt(DIRT.perMud);
  }

  function collide() {
    const front = x + bb.maxX * s;
    const back = x + bb.minX * s;
    const cl = x + bb.minX * s * 0.85;
    const cr = x + bb.maxX * s * 0.85;
    const r = SIZES.coinR;
    for (const it of items) {
      if (it.done) continue;
      if (it.x > front + 300) break;
      if (it.kind === 'coin') {
        if (it.x + r > cl && it.x - r < cr && it.alt + r > alt && it.alt - r < alt + th) {
          it.done = true;
          coins += 1;
          game.sound('coin');
          flyCoin(it.x, it.alt);
        }
      } else if (it.kind === 'box') {
        const size = SIZES.boxes[it.variant];
        if (front >= it.x && back <= it.x + size.w && alt < size.h) breakBox(it);
        else if (back > it.x + size.w) it.done = true;
      } else if (it.kind === 'rock') {
        if (!it.passing && front >= it.x && front <= it.x + 40) {
          if (alt < 40) hitRock(it, front);
          else it.passing = true;
        }
        if (back > it.x + SIZES.rock.w + 40) it.done = true;
      } else if (it.kind === 'mud') {
        if (x >= it.x && x <= it.x + SIZES.mud.w && alt < 5) splashMud(it);
        else if (back > it.x + SIZES.mud.w) it.done = true;
      }
    }
  }

  function updatePhysics(dt) {
    const holding = goIds.size > 0 || keyGo;
    if (arrived) {
      const remaining = track.length + 200 - x;
      speed = Math.max(0, Math.min(RUN.maxSpeed, remaining * 2));
    } else if (stun > 0) {
      stun -= dt;
      speed += (0 - speed) * Math.min(1, dt * 5);
    } else if (holding) {
      speed = Math.min(RUN.maxSpeed, speed + RUN.accel * dt);
    } else {
      speed = Math.max(0, speed - RUN.decel * dt);
    }
    x = Math.max(0, x + speed * dt);
    wheelRot += (speed * dt) / (wheelR * s);

    if (airborne) {
      vy -= RUN.gravity * dt;
      alt += vy * dt;
      const g = groundAt(x);
      if (vy <= 0 && alt <= g.h) {
        alt = g.h;
        vy = 0;
        airborne = false;
        onRamp = g.ramp;
      }
    } else {
      const g = groundAt(x);
      if (onRamp && !g.ramp && speed > 60) {
        airborne = true;
        vy = RUN.rampVel * Math.max(0.6, speed / RUN.maxSpeed);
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

  return {
    enter({ trainId, coins: startCoins = 0 } = {}) {
      train = getTrain(trainId);
      bb = trainBounds(train);
      s = RUN.scale;
      th = bb.h * s;
      wheelR = train.pieces.find((p) => p.type === 'wheel').w / 2;
      rng = createRng(Date.now() >>> 0);
      track = generateTrack(rng);
      items = track.items.map((it) => ({ ...it, done: false, broken: false, passing: false, hits: 0 }));
      x = 0;
      speed = 0;
      alt = 0;
      vy = 0;
      airborne = false;
      onRamp = false;
      stun = 0;
      wheelRot = 0;
      coins = startCoins;
      spots = [];
      camY = 0;
      shake = 0;
      arrived = false;
      arriveT = 0;
      t = 0;
      flying = [];
      fx = createFx();
      uiFx = createFx();
      goIds.clear();
      jumpIds.clear();
      keyGo = false;
      layout();
    },
    exit() {
      goIds.clear();
      jumpIds.clear();
      keyGo = false;
    },
    resize: layout,
    update(dt) {
      t += dt;
      fx.update(dt);
      uiFx.update(dt);
      shake = Math.max(0, shake - dt);
      updatePhysics(dt);
      if (!arrived) collide();
      if (!arrived && x >= track.length) arrived = true;
      if (arrived && arriveT === 0 && track.length + 200 - x < 4) {
        arriveT = 0.001;
        addDirt(DIRT.base);
        game.sound('fanfare');
        uiFx.confetti(view.W, 90);
      }
      if (arriveT > 0) {
        arriveT += dt;
        if (arriveT > 2.3) {
          game.go('wash', { trainId: train.id, coins, spots });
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
      const sx = shake > 0 ? (Math.random() - 0.5) * 24 * shake : 0;
      const sy = shake > 0 ? (Math.random() - 0.5) * 24 * shake : 0;
      const camX = x - trainScreenX();
      const base = groundY() + camY;

      ctx.save();
      ctx.translate(sx, sy);
      drawScenery(ctx, view.W, view.H, base, camX);
      drawStation(ctx, track.length + 200 - camX, base, t);
      for (const it of items) {
        const ix = it.x - camX;
        if (ix < -400 || ix > view.W + 200) continue;
        if (it.kind === 'coin') {
          if (!it.done) drawCoin(ctx, ix, base - it.alt, SIZES.coinR, t * 4 + it.x);
        } else if (it.kind === 'box') {
          if (!it.broken) drawBox(ctx, ix, base, it.variant, SIZES.boxes[it.variant]);
        } else if (it.kind === 'rock') {
          if (!it.broken) drawRock(ctx, ix, base, SIZES.rock.w, SIZES.rock.h);
        } else if (it.kind === 'ramp') {
          drawRamp(ctx, ix, base, SIZES.ramp.w, SIZES.ramp.h);
        } else if (it.kind === 'mud') {
          drawMud(ctx, ix, base, SIZES.mud.w);
        }
      }
      const bounce = !airborne && speed > 20 ? Math.abs(Math.sin(t * 14)) * 4 : 0;
      drawTrain(ctx, train, trainScreenX(), base - alt, s, { wheelRot, bounce, spots });
      fx.draw(ctx, -camX, base);
      ctx.restore();

      // Interfaz
      const total = game.store.state.coins + coins;
      const target = coinCounterTarget(counterX(), 24, total);
      for (const f of flying) {
        if (f.t < 0) continue;
        const k = Math.min(1, f.t / 0.6);
        const e = k * k;
        const fxp = f.x + (target.x - f.x) * e;
        const fyp = f.y + (target.y - f.y) * e - Math.sin(k * Math.PI) * 80;
        drawCoin(ctx, fxp, fyp, 22, t * 8);
      }
      drawProgress(ctx, view.W / 2, 50, view.W * 0.36, Math.min(1, x / track.length), train.colors.main);
      drawCoinCounter(ctx, counterX(), 24, total);
      if (!arrived) {
        goBtn.pressed = goIds.size > 0 || keyGo;
        jumpBtn.pressed = jumpIds.size > 0;
        drawButton(ctx, goBtn, t);
        drawButton(ctx, jumpBtn, t);
      }
      uiFx.draw(ctx);
    },
    down(p) {
      if (hitButton(goBtn, p)) {
        goIds.add(p.id);
      } else if (hitButton(jumpBtn, p)) {
        jumpIds.add(p.id);
        doJump();
      }
    },
    up(p) {
      goIds.delete(p.id);
      jumpIds.delete(p.id);
    },
    key(code, isDown) {
      if (code === 'ArrowRight' || code === 'KeyD') keyGo = isDown;
      if (isDown && (code === 'Space' || code === 'ArrowUp' || code === 'KeyW')) doJump();
    },
  };
}
```

- [ ] **Paso 2: registrar la fase en `js/scenes/index.js`**

<!-- file: js/scenes/index.js -->
```js
import { createHome } from './home.js';
import { createGarage } from './garage.js';
import { createBuild } from './build.js';
import { createRun } from './run.js';

export function createScenes(game) {
  return {
    home: createHome(game),
    garage: createGarage(game),
    build: createBuild(game),
    run: createRun(game),
  };
}
```

- [ ] **Paso 3: comprobar en el navegador**

Recargar, montar el tren y esperar a la vía. Usar la tecla → o mantener pulsado el botón verde con el ratón. Esperado:
- El tren avanza con las ruedas girando y la carrocería botando un poco. Al soltar, frena hasta pararse.
- Las monedas del suelo se recogen solas y vuelan al contador, que sube.
- Una caja se rompe en trozos y suelta monedas que vuelan al contador. Aparece una mancha de barro en el tren.
- Una roca sin saltar hace rebotar el tren hacia atrás, con estrellas. A la tercera vez se rompe.
- Una roca saltando (Espacio): el tren pasa por encima.
- Una rampa lanza el tren por los aires y la cámara baja para que no se salga por arriba.
- El barro salpica y añade manchas.
- La barra de arriba avanza. Al final, el tren frena en la estación, sale confeti y a los 2 s la consola dice `La pantalla "wash" todavía no existe`.

---

### Tarea 13: fase C, limpiar el tren

**Archivos:**
- Crear: `js/scenes/wash.js`
- Modificar: `js/scenes/index.js`, que se da completo

Comportamiento:
- **Capa de suciedad:** el tren se dibuja en grande. La suciedad va en una capa aparte, un canvas a media resolución, recortada a la silueta del tren.
- **Recorte:** la silueta se dibuja primero en un canvas máscara y se aplica de una vez con `destination-in`. No se puede dibujar pieza a pieza con `destination-in`, porque cada pieza borraría las anteriores.
- **Chorro:** mientras el dedo toca, sale agua de la pistola hasta el dedo y borra un círculo de 45 px (`destination-out`).
- **Medición:** cada 0,3 s se cuentan los píxeles sucios dentro de la caja del tren.
- **Final:** al 90 % limpio, la suciedad restante se desvanece, el tren brilla, suma 5 monedas y a los 2,4 s pasa a `reward` con `{ coins }`.

- [ ] **Paso 1: crear `js/scenes/wash.js`**

<!-- file: js/scenes/wash.js -->
```js
// Fase C: limpiar el tren con la pistola de agua.
import { WASH, ECONOMY, DIRT } from '../config.js';
import { getTrain, trainBounds } from '../trains.js';
import { addSpots, countDirty, cleanFraction } from '../dirt.js';
import { createRng } from '../rng.js';
import { blobPath, MUD, drawCoinCounter, drawWaterGun, waterGunTip } from '../draw.js';
import { drawTrain } from '../drawTrain.js';
import { createFx } from '../fx.js';

const RES = 0.5; // la capa de suciedad va a media resolución: más rápida de medir

export function createWash(game) {
  const { view } = game;
  let train, scale, origin, spots, coins, layer, lctx, region, initial;
  let aim, spraying, sprayId, checkT, waterT, done, doneT, t, fx;

  const gun = () => ({ x: view.W / 2, y: view.H - 20 });

  function makeCanvas() {
    const c = document.createElement('canvas');
    c.width = Math.ceil(view.W * RES);
    c.height = Math.ceil(view.H * RES);
    return c;
  }

  function measure() {
    return countDirty(lctx.getImageData(region.x, region.y, region.w, region.h).data);
  }

  function buildDirtLayer() {
    layer = makeCanvas();
    lctx = layer.getContext('2d', { willReadFrequently: true });
    lctx.setTransform(RES, 0, 0, RES, 0, 0);

    // Manchas de barro, con motas más claras encima.
    lctx.save();
    lctx.translate(origin.x, origin.y);
    lctx.scale(scale, scale);
    lctx.fillStyle = MUD;
    lctx.beginPath();
    for (const sp of spots) blobPath(lctx, sp);
    lctx.fill();
    lctx.fillStyle = '#8d6e4a';
    lctx.beginPath();
    for (const sp of spots) blobPath(lctx, { x: sp.x + sp.r * 0.25, y: sp.y - sp.r * 0.25, r: sp.r * 0.4, seed: sp.seed + 7 });
    lctx.fill();
    lctx.restore();

    // Recortar la suciedad a la silueta del tren (máscara aplicada de una vez).
    const mask = makeCanvas();
    const mctx = mask.getContext('2d');
    mctx.setTransform(RES, 0, 0, RES, 0, 0);
    drawTrain(mctx, train, origin.x, origin.y, scale, { flat: '#000000' });
    lctx.save();
    lctx.setTransform(1, 0, 0, 1, 0, 0);
    lctx.globalCompositeOperation = 'destination-in';
    lctx.drawImage(mask, 0, 0);
    lctx.restore();

    // Zona que se mide: la caja del tren, en píxeles de la capa.
    const b = trainBounds(train);
    const x0 = Math.max(0, Math.floor((origin.x + b.minX * scale) * RES));
    const y0 = Math.max(0, Math.floor((origin.y + b.minY * scale) * RES));
    const x1 = Math.min(layer.width, Math.ceil((origin.x + b.maxX * scale) * RES));
    const y1 = Math.min(layer.height, Math.ceil((origin.y + b.maxY * scale) * RES));
    region = { x: x0, y: y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) };
    initial = measure();
  }

  function sprayAt(px, py) {
    lctx.save();
    lctx.globalCompositeOperation = 'destination-out';
    lctx.beginPath();
    lctx.arc(px, py, WASH.radius, 0, Math.PI * 2);
    lctx.fill();
    lctx.restore();
  }

  function finish() {
    done = true;
    doneT = 0;
    spraying = false;
    coins += ECONOMY.washBonus;
    game.sound('fanfare');
  }

  return {
    enter({ trainId, coins: c = 0, spots: sp = [] } = {}) {
      train = getTrain(trainId);
      coins = c;
      spots = sp.length ? sp : addSpots([], DIRT.base, createRng(Date.now() >>> 0), train);
      const b = trainBounds(train);
      scale = Math.min((view.W * 0.62) / b.w, (view.H * 0.58) / b.h);
      origin = { x: view.W / 2 - ((b.minX + b.maxX) / 2) * scale, y: view.H * 0.7 };
      aim = { x: view.W / 2, y: origin.y + (b.minY * scale) / 2 };
      spraying = false;
      sprayId = null;
      checkT = 0;
      waterT = 0;
      done = false;
      doneT = 0;
      t = 0;
      fx = createFx();
      buildDirtLayer();
      if (initial === 0) finish();
    },
    update(dt) {
      t += dt;
      fx.update(dt);
      if (done) {
        doneT += dt;
        if (Math.random() < 0.5) {
          const b = trainBounds(train);
          fx.burst(origin.x + (b.minX + Math.random() * b.w) * scale, origin.y + (b.minY + Math.random() * b.h) * scale, {
            count: 1, colors: ['#ffffff', '#fff59d'], speed: 40, gravity: 0, life: 0.7, size: 30, shape: 'star',
          });
        }
        if (doneT > 2.4) game.go('reward', { coins });
        return;
      }
      if (spraying) {
        sprayAt(aim.x, aim.y);
        waterT -= dt;
        if (waterT <= 0) {
          game.sound('water');
          waterT = 0.15;
        }
        fx.burst(aim.x, aim.y, { count: 2, colors: ['#81d4fa', '#e1f5fe', '#4fc3f7'], speed: 220, gravity: 900, life: 0.5, size: 12 });
      }
      checkT += dt;
      if (checkT >= WASH.checkEvery) {
        checkT = 0;
        if (cleanFraction(initial, measure()) >= WASH.cleanTarget) finish();
      }
    },
    draw(ctx) {
      // Lavadero: azulejos y suelo.
      ctx.fillStyle = '#e1f5fe';
      ctx.fillRect(0, 0, view.W, view.H);
      ctx.strokeStyle = 'rgba(79, 195, 247, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let gx = 0; gx < view.W; gx += 80) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, origin.y);
      }
      for (let gy = 0; gy < origin.y; gy += 80) {
        ctx.moveTo(0, gy);
        ctx.lineTo(view.W, gy);
      }
      ctx.stroke();
      ctx.fillStyle = '#90a4ae';
      ctx.fillRect(0, origin.y, view.W, view.H - origin.y);

      drawTrain(ctx, train, origin.x, origin.y, scale, {});
      ctx.save();
      if (done) ctx.globalAlpha = Math.max(0, 1 - doneT / 0.5);
      ctx.drawImage(layer, 0, 0, layer.width / RES, layer.height / RES);
      ctx.restore();

      const g = gun();
      const angle = Math.atan2(aim.y - g.y, aim.x - g.x);
      if (spraying) {
        const tip = waterGunTip(g.x, g.y, angle);
        const mx = (tip.x + aim.x) / 2 + Math.sin(t * 25) * 8;
        const my = (tip.y + aim.y) / 2 + Math.cos(t * 25) * 8;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(79, 195, 247, 0.85)';
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.quadraticCurveTo(mx, my, aim.x, aim.y);
        ctx.stroke();
        ctx.strokeStyle = '#e1f5fe';
        ctx.lineWidth = 8;
        ctx.stroke();
      }
      drawWaterGun(ctx, g.x, g.y, angle);
      fx.draw(ctx);
      drawCoinCounter(ctx, view.W - view.safe.right - 30, 24, game.store.state.coins + coins);
    },
    down(p) {
      if (done) return;
      spraying = true;
      sprayId = p.id;
      aim = { x: p.x, y: p.y };
    },
    move(p) {
      if (spraying && p.id === sprayId) aim = { x: p.x, y: p.y };
    },
    up(p) {
      if (p.id === sprayId) {
        spraying = false;
        sprayId = null;
      }
    },
  };
}
```

- [ ] **Paso 2: registrar la fase en `js/scenes/index.js`**

<!-- file: js/scenes/index.js -->
```js
import { createHome } from './home.js';
import { createGarage } from './garage.js';
import { createBuild } from './build.js';
import { createRun } from './run.js';
import { createWash } from './wash.js';

export function createScenes(game) {
  return {
    home: createHome(game),
    garage: createGarage(game),
    build: createBuild(game),
    run: createRun(game),
    wash: createWash(game),
  };
}
```

- [ ] **Paso 3: comprobar en el navegador**

Jugar hasta la estación. Esperado:
- Lavadero con azulejos y el tren grande con manchas marrones solo sobre el tren, nunca en el fondo.
- La pistola naranja abajo en el centro apunta hacia el ratón. Manteniendo pulsado y moviendo, sale el chorro, salpican gotas y las manchas se borran.
- Al quedar casi limpio: lo que queda se desvanece, destellos y fanfarria. A los 2 s la consola dice `La pantalla "reward" todavía no existe`.

---

### Tarea 14: pantalla de premio y recorrido completo

**Archivos:**
- Crear: `js/scenes/reward.js`
- Modificar: `js/scenes/index.js`, que se da completo, en su versión final

Comportamiento:
- **Guardado:** al entrar, guarda ya las monedas ganadas (`store.addCoins`), para no perderlas si se cierra la página.
- **Animación:** caen una a una en la hucha. El contador grande sube con cada una y la hucha se aplasta un poco.
- **Final:** después llega una fanfarria con confeti y, a los 3 s, vuelve al inicio.
- **Toques:** un toque durante la animación la salta. Un toque al final vuelve al inicio.

- [ ] **Paso 1: crear `js/scenes/reward.js`**

<!-- file: js/scenes/reward.js -->
```js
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

  return {
    enter({ coins = 0 } = {}) {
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
        if (endT > 3) game.go('home');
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
      else game.go('home');
    },
  };
}
```

- [ ] **Paso 2: versión final de `js/scenes/index.js`**

<!-- file: js/scenes/index.js -->
```js
import { createHome } from './home.js';
import { createGarage } from './garage.js';
import { createBuild } from './build.js';
import { createRun } from './run.js';
import { createWash } from './wash.js';
import { createReward } from './reward.js';

export function createScenes(game) {
  return {
    home: createHome(game),
    garage: createGarage(game),
    build: createBuild(game),
    run: createRun(game),
    wash: createWash(game),
    reward: createReward(game),
  };
}
```

- [ ] **Paso 3: comprobar el recorrido completo en el navegador**

Antes de empezar, `localStorage.clear()` en la consola y recargar. Esperado:
- Jugar una partida entera: montar, vía, limpiar y premio.
- En el premio, las monedas caen en la hucha, el contador sube hasta el total, suena la fanfarria y se vuelve al inicio con el total en el contador.
- El total debe ser 5 + las monedas recogidas + 5, normalmente entre 25 y 40.
- Al recargar la página, el contador del inicio conserva las monedas.
- Con 30 o más monedas, el tren bala brilla en el garaje y se puede comprar.

---

### Tarea 15: instalación en pantalla de inicio y juego sin conexión

**Archivos:**
- Crear: `manifest.webmanifest`, `sw.js`, `tools/make-icon.mjs`
- Generar: `icons/icon-180.png`, `icons/icon-192.png`, `icons/icon-512.png`

El service worker usa "primero la red": siempre intenta descargar la versión nueva y, si no hay conexión, usa la copia guardada. Así los cambios se ven al momento y sin internet sigue funcionando. Solo se activa en HTTPS, como al publicarlo; en `http://localhost` no se registra.

- [ ] **Paso 1: crear `manifest.webmanifest`**

<!-- file: manifest.webmanifest -->
```json
{
  "name": "Monster Tren",
  "short_name": "Monster Tren",
  "start_url": "./",
  "scope": "./",
  "display": "fullscreen",
  "orientation": "landscape",
  "background_color": "#4fc3f7",
  "theme_color": "#4fc3f7",
  "icons": [
    { "src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png" }
  ]
}
```

- [ ] **Paso 2: crear `sw.js`**

<!-- file: sw.js -->
```js
// Service worker: primero la red y, si falla, la copia guardada. Permite jugar sin conexión.
const CACHE = 'monstertren-v1';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'js/main.js',
  'js/config.js',
  'js/rng.js',
  'js/save.js',
  'js/trains.js',
  'js/snap.js',
  'js/track.js',
  'js/dirt.js',
  'js/draw.js',
  'js/drawTrain.js',
  'js/fx.js',
  'js/audio.js',
  'js/input.js',
  'js/scenes/index.js',
  'js/scenes/home.js',
  'js/scenes/garage.js',
  'js/scenes/build.js',
  'js/scenes/run.js',
  'js/scenes/wash.js',
  'js/scenes/reward.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))),
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        const copy = response.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request).then((cached) => cached || caches.match('index.html'))),
  );
});
```

- [ ] **Paso 3: crear `tools/make-icon.mjs`**

<!-- file: tools/make-icon.mjs -->
```js
// Genera los iconos PNG de la app sin dependencias: npm run icons
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  const row = size * 4 + 1;
  const raw = Buffer.alloc(row * size);
  for (let y = 0; y < size; y++) rgba.copy(raw, y * row + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const inRect = (x0, y0, x1, y1) => (u, v) => u >= x0 && u <= x1 && v >= y0 && v <= y1;
const inCircle = (cx, cy, r) => (u, v) => (u - cx) ** 2 + (v - cy) ** 2 <= r * r;
const wheel = (cx, cy) => [
  [inCircle(cx, cy, 0.16), '#212121'],
  [inCircle(cx, cy, 0.09), '#b0bec5'],
  [inCircle(cx, cy, 0.04), '#ffd54f'],
];

// Formas en coordenadas 0..1 (y hacia abajo); gana la última que contiene el punto.
const SHAPES = [
  [() => true, '#4fc3f7'],
  [inRect(0, 0.84, 1, 1), '#8d6e63'],
  [inRect(0, 0.82, 1, 0.86), '#7cb342'],
  [inRect(0.62, 0.16, 0.74, 0.34), '#37474f'],
  [inRect(0.59, 0.13, 0.77, 0.18), '#ffd54f'],
  [inRect(0.44, 0.32, 0.84, 0.56), '#e53935'],
  [inRect(0.16, 0.22, 0.46, 0.56), '#c62828'],
  [inRect(0.21, 0.28, 0.41, 0.4), '#b3e5fc'],
  [inRect(0.12, 0.54, 0.88, 0.61), '#37474f'],
  ...wheel(0.31, 0.7),
  ...wheel(0.71, 0.7),
];

function colorAt(u, v) {
  let color = SHAPES[0][1];
  for (const [test, c] of SHAPES) if (test(u, v)) color = c;
  return hex(color);
}

function render(size) {
  const buf = Buffer.alloc(size * size * 4);
  const ss = 3; // submuestreo para suavizar los bordes
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const [cr, cg, cb] = colorAt((x + (sx + 0.5) / ss) / size, (y + (sy + 0.5) / ss) / size);
          r += cr;
          g += cg;
          b += cb;
        }
      }
      const i = (y * size + x) * 4;
      const n = ss * ss;
      buf[i] = Math.round(r / n);
      buf[i + 1] = Math.round(g / n);
      buf[i + 2] = Math.round(b / n);
      buf[i + 3] = 255;
    }
  }
  return buf;
}

mkdirSync('icons', { recursive: true });
for (const size of [180, 192, 512]) {
  writeFileSync(`icons/icon-${size}.png`, encodePng(size, render(size)));
  console.log(`icons/icon-${size}.png`);
}
```

- [ ] **Paso 4: generar los iconos**

```powershell
npm run icons
```

Esperado: imprime las 3 rutas, `icons/icon-180.png`, `icons/icon-192.png` e `icons/icon-512.png`. Al abrir `icons/icon-512.png` se ve un tren rojo con dos ruedas gigantes sobre fondo azul.

- [ ] **Paso 5: comprobar**

```powershell
node --check sw.js
```

Esperado: sin errores. Al recargar `http://localhost:8080`, la consola ya no muestra avisos 404 de `manifest.webmanifest` ni de `icon-180.png`.

---

### Tarea 16: verificación final

**Archivos:** ninguno nuevo.

- [ ] **Paso 1: pruebas automáticas**

```powershell
npm test
```

Esperado: `# fail 0`, unas 57 pruebas.

- [ ] **Paso 2: comprobar la sintaxis de todos los módulos**

```powershell
Get-ChildItem -Recurse -Filter *.js js, sw.js | ForEach-Object { node --check $_.FullName }
```

Esperado: sin salida.

- [ ] **Paso 3: recorrido en el navegador en tamaño iPhone (844 × 390, horizontal)**

Con `localStorage.clear()` y recargando, revisar esta lista:
- [ ] El inicio se ve entero; los botones no quedan cortados.
- [ ] El puzzle de 6 piezas se completa, la pista aparece a los 8 s y las ruedas son intercambiables.
- [ ] En la vía se pueden avanzar y saltar a la vez. Monedas, cajas, rocas (3 choques la rompen), rampas, barro y llegada a la estación funcionan.
- [ ] La limpieza borra solo barro del tren y termina al 90 %.
- [ ] El premio suma las monedas y estas sobreviven a una recarga.
- [ ] En el garaje se compra el tren bala y luego se monta un tren de 8 piezas.
- [ ] En vertical aparece el aviso de girar el móvil.
- [ ] No hay errores en la consola, salvo los avisos de "todavía no existe" que ya no deberían salir.

- [ ] **Paso 4: probar en el iPhone por la wifi de casa**

En el PC, averiguar la IP local:

```powershell
(Get-NetIPAddress -AddressFamily IPv4 | Where-Object { $_.InterfaceAlias -notmatch 'Loopback' -and $_.IPAddress -notmatch '^169' }).IPAddress
```

Con `npm run serve` en marcha, abrir en Safari del iPhone `http://<IP>:8080`, con el móvil en la misma wifi. Si Windows pregunta por el cortafuegos para Python, permitir redes privadas.

Revisar en el iPhone:
- [ ] El sonido funciona tras el primer toque, con el interruptor de silencio desactivado.
- [ ] Avanzar y saltar responden a la vez con dos dedos.
- [ ] Ni el doble toque ni el pellizco hacen zoom, y la página no se desplaza.
- [ ] Los botones no quedan bajo la isla dinámica ni bajo la barra de inicio.
- [ ] La animación va fluida en la vía y en la limpieza.

El juego sin conexión y "Añadir a pantalla de inicio" con icono propio solo funcionan del todo cuando está publicado en HTTPS. Se comprueba después de publicarlo.
