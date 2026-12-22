// Constantes del juego. Todo lo que se quiera ajustar (física, tamaños, economía) está aquí.
export const H = 720; // alto lógico de la pantalla; el ancho depende del móvil

export const ECONOMY = {
  buildBonus: 5, // monedas por montar el tren
  washBonus: 5, // monedas por dejarlo limpio
};

export const BUILD = {
  snapRadius: 115, // distancia (px lógicos) a la que una pieza encaja sola
  hintDelay: 4.5, // segundos sin encajar nada antes de dar una pista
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
  // Animales que vienen por la vía
  animalWake: 1100, // a esta distancia del morro empiezan a andar hacia el tren
  animalSpeed: 110,
  animalWalkMax: 450, // como mucho andan esto (así no se meten en el obstáculo anterior)
  // Barriles que ruedan hacia el tren
  rollWake: 1300,
  rollSpeed: 170,
  rollMax: 600,
  // Bocina
  hornRange: 900, // los animales que estén hasta aquí delante se apartan
  hornCooldown: 0.9,
  // Coches para aplastar y turbo
  carBounce: 380, // bote al aplastar un coche
  turboTime: 4, // segundos de turbo
  turboSpeed: 680,
  // Estación de mitad de vía
  stationBrake: 700, // a esta distancia de la parada el tren frena solo
  stationHint: 5, // segundos sin subir a nadie antes de enseñar cómo se hace
  stationHintNew: 1.5, // lo mismo mientras aún está aprendiendo
  helpAgain: 9, // segundos sin que haga nada antes de repetir la explicación en voz alta
  // Las primeras veces, ante un animal en la vía el tren frena y se explica la bocina.
  teach: 3, // animales apartados (o andenes hechos) hasta darlo por aprendido
  teachRange: 800,
  teachStop: 70, // se para a esta distancia del animal
  teachAuto: 14, // si no hace nada, al rato el animal se aparta solo
  stationAuto: 22, // si no lo consigue, al rato se suben solos
  passengerCoins: 1, // por cada viajero que sube
  unloadCoins: 5, // al bajar todos en la estación final
  turboClear: 500, // durante el turbo, los animales que estén hasta aquí delante se apartan solos
  startDelay: 1, // segundos parado al empezar, antes de arrancar solo
  // Valla: corta el paso aunque se salte; el tren rebota y a la segunda la rompe.
  fenceHits: 2,
  fenceBounce: -380,
  fenceCoins: 2,
};

export const TRACK = {
  length: 45000, // 1 min 47 s a velocidad máxima; con obstáculos y el desvío, unos 2 min
  start: 900,
  endMargin: 800,
  gapMin: 800,
  gapMax: 1200,
  coinBudget: 54, // tope de monedas posibles por vía
  groundCoinAlt: 45,
  airCoinAlt: 250,
  rampCoinAlt: 420,
  coinSpacing: 80,
  carChance: 0.7, // probabilidad de que una rampa lleve coches detrás
  carGap: 260, // distancia desde el final de la rampa hasta los coches (donde aterriza el tren)
  turboAlt: 90,
  maxTurbos: 2,
  bossZone: 3200, // los últimos metros sin obstáculos: ahí espera el jefe
  bossFromEnd: 1900,
  // Estación de mitad de vía (viajeros): sin obstáculos un poco antes y un poco después.
  stopClearBefore: 1500,
  stopClearAfter: 1300, // el jefe empieza aquí antes del final
  // Desvío (puente o cueva): un tramo sin obstáculos donde el niño elige por dónde ir.
  forkLen: 4200,
  forkClearBefore: 1500,
  forkClearAfter: 300,
};

// Misiones, sorpresas y desvíos de la vía.
export const EXTRAS = {
  firstLength: 31000, // el primer viaje es más corto, y sin desvío, sorpresas ni superpoder
  missionCoins: 10, // premio por cumplir la misión
  missionCard: 3, // segundos que se ve la misión en grande al empezar
  rainCoins: 14, // monedas que caen en la lluvia de monedas
  chaseTime: 5, // segundos que persigue el dinosaurio gigante
  nightLen: 4200, // tramo de noche
  forkSign: 3500, // a esta distancia del desvío salen los botones para elegir (y el tren va más despacio)
  forkChooseSpeed: 260,
};

export const BOSS = {
  w: 300,
  h: 190,
  stompAlt: 0.45, // si el tren le llega por encima de esta fracción de su altura, es pisotón
  retreat: 450, // tras cada pisotón retrocede esto
  retreatTime: 0.8,
  hitsToWin: 3,
  coins: 10, // lluvia de monedas al ganarle
};

export const SIZES = {
  coinR: 22,
  boxes: [
    { w: 90, h: 90 }, // caja
    { w: 72, h: 96 }, // barril
    { w: 150, h: 76 }, // coche de cartón
  ],
  barrel: { w: 64, h: 80 }, // cada barril de un grupo (fila de 2 o pirámide de 3)
  rollbarrel: { w: 96, h: 96 }, // barril tumbado que rueda
  car: { w: 120, h: 66 }, // cada coche de una fila para aplastar
  turbo: { r: 34 },
  rock: { w: 110, h: 75 },
  ramp: { w: 220, h: 75 },
  mud: { w: 170 },
  fence: { w: 120, h: 210 },
};

// Cosas de la vía que se estrenan en el mapa (ver levels.js, NEW_AT). tail: sitio libre detrás
// (por donde vuela el tren). Las velocidades se ajustan a la gravedad de cada mundo.
export const GADGETS = {
  // Trampolín: el tren bota muy alto; si salta justo al botar, ¡súper bote!
  trampoline: { w: 170, h: 40, vel: 1300, superVel: 1650, superWindow: 0.4, tail: 900 },
  // Paso a nivel: la barrera se abre tocando la bocina (si no, se abre sola al rato).
  barrier: { w: 200, h: 230, open: 0.5, auto: 7, coins: 2 },
  // Puente levadizo sobre un río: baja tocando la bocina.
  drawbridge: { w: 400, pillar: 44, h: 250, open: 0.9, auto: 7, coins: 2 },
  // Cañón: el tren se mete dentro y, al tocar la bocina, ¡sale disparado por el aire!
  cannon: { w: 290, h: 210, wait: 3, vel: 1250, alt: 185, mouth: 262, tail: 1550 },
};

export const DIRT = {
  base: 3, // manchas que siempre trae del viaje
  perCrash: 1,
  perMud: 2,
  max: 15,
};

// Minijuegos del final (después de la limpieza).
export const MINI = {
  fuelTime: 4, // segundos manteniendo el botón para llenar el depósito
  fuelCoins: 5,
  catchItems: 16, // cosas que suelta la tolva
  catchEvery: 1.05, // segundos entre una y otra
  catchFall: 360, // velocidad máxima de caída
  wheelsCoins: 5,
  hint: 4, // segundos sin hacer nada antes de enseñar qué hacer
};

// Túnel de lavado: un cepillo giratorio que se mueve a izquierda y derecha.
export const WASH = {
  brushWidth: 150,
  brushSpeed: 500, // px lógicos por segundo con las flechas
  brushPower: 2.6, // lo que frota: hacen falta unas tres pasadas
  cleanTarget: 0.9, // al 90 % se da por limpio
  checkEvery: 0.3, // segundos entre mediciones
  idleHint: 2.5, // segundos sin mover el cepillo antes de que las flechas llamen la atención
};
