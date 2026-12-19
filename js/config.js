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
};

export const TRACK = {
  length: 40000, // 1 min 35 s a velocidad máxima; con obstáculos, cerca de 1 min 45 s
  start: 900,
  endMargin: 800,
  gapMin: 800,
  gapMax: 1200,
  coinBudget: 54, // tope de monedas posibles por vía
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
  barrel: { w: 64, h: 80 }, // cada barril de un grupo (fila de 2 o pirámide de 3)
  rollbarrel: { w: 96, h: 96 }, // barril tumbado que rueda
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
