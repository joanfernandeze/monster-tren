// Cada tren es solo datos. Unidades de diseño: origen en el suelo bajo el centro de la locomotora,
// y negativa hacia arriba; (x, y) es el centro de cada pieza. El orden es el orden de dibujo.
const WHEELS_6 = { r: 72, xs: [-130, 130] };
const WHEELS_8 = { r: 62, xs: [-195, -65, 65, 195] };

function wheels({ r, xs }) {
  return xs.map((x, i) => ({ id: `rueda${i + 1}`, type: 'wheel', shape: 'wheel', x, y: -r, w: r * 2, h: r * 2 }));
}

// Vagón enganchado detrás (a la izquierda), con ruedas del mismo tamaño que la locomotora.
// Su caja llega hasta el suelo; cargo: 'coal' | 'windows' | 'logs' | 'water' | 'eggs' | 'bones' | 'stars'
// | 'cage' | 'firegear' | 'trash' | 'sand' | 'ropes' | 'boulders'
// | 'comets' | 'cakes'.
function wagon6(cargo) {
  return { id: 'vagon', type: 'wagon', shape: 'wagon', cargo, r: 72, x: -375, y: -140, w: 310, h: 280 };
}
function wagon8(cargo, id = 'vagon', x = -410) {
  return { id, type: 'wagon', shape: 'wagon', cargo, r: 62, x, y: -130, w: 280, h: 260 };
}
// Dos vagones iguales en fila (trenes de 12 piezas): se pueden poner en cualquiera de los dos huecos.
function twoWagons8(cargo) {
  return [wagon8(cargo, 'vagon2', -700), wagon8(cargo, 'vagon1', -410)];
}

const CHASSIS_6 = { id: 'chasis', type: 'chassis', shape: 'chassis', x: 0, y: -150, w: 420, h: 34 };
const CHASSIS_8 = { id: 'chasis', type: 'chassis', shape: 'chassis', x: 0, y: -130, w: 520, h: 34 };

export const TRAINS = [
  {
    id: 'vapor',
    name: 'Tren de vapor',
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
    name: 'Tren bala',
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
  // Trenes de superhéroes inventados, baratos para jugar ya.
  // power: lo que hacen en la vía ('hook' lanza un gancho al saltar, 'smash' hace temblar al aterrizar,
  // 'spark' va dejando estrellas al correr).
  {
    id: 'arana',
    name: 'Súper Gancho',
    price: 50,
    power: 'hook',
    colors: { main: '#7e57c2', accent: '#ffca28', dark: '#4527a0' },
    pieces: [
      wagon8('ropes'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'hookbody', x: -80, y: -212, w: 330, h: 130 },
      { id: 'cabina', type: 'cabin', shape: 'visorcabin', x: 170, y: -222, w: 160, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'winch', x: -90, y: -315, w: 180, h: 84 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'gigante',
    name: 'Súper Toro',
    price: 50,
    power: 'smash',
    colors: { main: '#a1623a', accent: '#ffe0b2', dark: '#5d3416' },
    pieces: [
      wagon8('boulders'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'bullbody', x: -80, y: -217, w: 330, h: 140 },
      { id: 'cabina', type: 'cabin', shape: 'bullcabin', x: 170, y: -222, w: 160, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'horns', x: 170, y: -318, w: 210, h: 66 },
      { id: 'puno1', type: 'fist', shape: 'glove', x: -195, y: -330, w: 90, h: 124 },
      { id: 'puno2', type: 'fist', shape: 'glove', x: 5, y: -330, w: 90, h: 124 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'rayo',
    name: 'Súper Cometa',
    price: 50,
    power: 'spark',
    colors: { main: '#303f9f', accent: '#26c6da', dark: '#1a237e' },
    pieces: [
      wagon8('comets'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'cometbody', x: 60, y: -217, w: 320, h: 140 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: -170, y: -222, w: 140, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'comettail', x: -170, y: -328, w: 150, h: 70 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'mercancias',
    name: 'Tren de mercancías',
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
    name: 'Tren bomba',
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
    name: 'Tren monstruo',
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
  {
    id: 'dinosaurio',
    name: 'Tren dinosaurio',
    price: 200,
    colors: { main: '#7cb342', accent: '#ff9800', dark: '#33691e' },
    pieces: [
      wagon8('bones'),
      CHASSIS_8,
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: -175, y: -222, w: 140, h: 150 },
      { id: 'cuerpo', type: 'body', shape: 'dinobody', x: 25, y: -207, w: 260, h: 120 },
      { id: 'accesorio', type: 'accessory', shape: 'plates', x: 20, y: -289, w: 220, h: 44 },
      { id: 'brazo', type: 'arm', shape: 'arm', x: 150, y: -165, w: 54, h: 44 },
      { id: 'cabeza', type: 'head', shape: 'trexhead', x: 225, y: -252, w: 140, h: 112 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'policia',
    name: 'Tren de policía',
    price: 250,
    colors: { main: '#1565c0', accent: '#ffffff', dark: '#0d47a1' },
    pieces: [
      wagon8('windows'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'policebody', x: -80, y: -212, w: 330, h: 130 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: 170, y: -222, w: 160, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'siren', x: 170, y: -315, w: 110, h: 36 },
      { id: 'foco', type: 'light', shape: 'searchlight', x: -140, y: -301, w: 76, h: 48 },
      { id: 'parachoques', type: 'bumper', shape: 'bumper', x: 285, y: -168, w: 56, h: 76 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'cohete',
    name: 'Tren cohete',
    price: 350,
    colors: { main: '#5c6bc0', accent: '#ff7043', dark: '#283593' },
    pieces: [
      ...twoWagons8('stars'),
      CHASSIS_8,
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: -175, y: -222, w: 140, h: 150 },
      { id: 'cuerpo', type: 'body', shape: 'rocket', x: 60, y: -212, w: 300, h: 120 },
      { id: 'aletas', type: 'fins', shape: 'fins', x: -50, y: -296, w: 84, h: 56 },
      { id: 'propulsor', type: 'booster', shape: 'booster', x: 70, y: -297, w: 150, h: 46 },
      { id: 'antena', type: 'antenna', shape: 'antenna', x: 185, y: -300, w: 36, h: 64 },
      { id: 'accesorio', type: 'accessory', shape: 'dish', x: -175, y: -322, w: 84, h: 50 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'circo',
    name: 'Tren del circo',
    price: 450,
    colors: { main: '#e53935', accent: '#fdd835', dark: '#b71c1c' },
    pieces: [
      ...twoWagons8('cage'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'circus', x: -80, y: -212, w: 330, h: 130 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: 170, y: -222, w: 160, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'flags', x: -20, y: -295, w: 210, h: 40 },
      { id: 'trompeta', type: 'trumpet', shape: 'trumpet', x: -180, y: -303, w: 96, h: 52 },
      { id: 'globos', type: 'balloons', shape: 'balloons', x: 195, y: -352, w: 100, h: 110 },
      { id: 'estrella', type: 'star', shape: 'bigstar', x: 290, y: -220, w: 76, h: 76 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'camionbomberos',
    name: 'Camión de bomberos',
    price: 500,
    colors: { main: '#e53935', accent: '#ffd600', dark: '#b71c1c' },
    pieces: [
      wagon8('firegear'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'firetruck', x: -80, y: -212, w: 330, h: 130 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: 170, y: -222, w: 160, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'aerial', x: -70, y: -325, w: 300, h: 96 },
      { id: 'luces', type: 'light', shape: 'siren', x: 170, y: -315, w: 110, h: 36 },
      { id: 'manguera', type: 'reel', shape: 'hosereel', x: -150, y: -205, w: 92, h: 92 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'basura',
    name: 'Camión de la basura',
    price: 600,
    colors: { main: '#66bb6a', accent: '#ffffff', dark: '#1b5e20' },
    pieces: [
      wagon8('trash'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'garbage', x: -80, y: -222, w: 330, h: 150 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: 170, y: -222, w: 160, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'bin', x: -175, y: -336, w: 80, h: 90 },
      { id: 'luz', type: 'light', shape: 'beacon', x: 170, y: -322, w: 50, h: 50 },
      { id: 'escoba', type: 'broom', shape: 'broom', x: 10, y: -215, w: 150, h: 100 },
      ...wheels(WHEELS_8),
    ],
  },
  {
    id: 'excavadora',
    name: 'Excavadora',
    price: 700,
    colors: { main: '#ffb300', accent: '#212121', dark: '#e65100' },
    pieces: [
      ...twoWagons8('sand'),
      CHASSIS_8,
      { id: 'cuerpo', type: 'body', shape: 'excavbody', x: -110, y: -207, w: 270, h: 120 },
      { id: 'tubo', type: 'pipe', shape: 'exhaust', x: -60, y: -300, w: 34, h: 66 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: 60, y: -222, w: 140, h: 150 },
      { id: 'luz', type: 'light', shape: 'beacon', x: 60, y: -322, w: 50, h: 50 },
      { id: 'accesorio', type: 'accessory', shape: 'boom', x: 200, y: -300, w: 200, h: 170 },
      { id: 'pala', type: 'bucket', shape: 'bucket', x: 290, y: -200, w: 90, h: 80 },
      ...wheels(WHEELS_8),
    ],
  },
  // Regalo para quien apoya el juego (ver support.js): no se compra con monedas ni sale si no se tiene.
  {
    id: 'cafetero',
    name: 'Tren cafetero',
    price: 0,
    gift: true,
    colors: { main: '#795548', accent: '#ffe0b2', dark: '#3e2723' },
    pieces: [
      wagon6('cakes'),
      CHASSIS_6,
      { id: 'cuerpo', type: 'body', shape: 'coffeebody', x: 60, y: -222, w: 250, h: 110 },
      { id: 'cabina', type: 'cabin', shape: 'cabin', x: -130, y: -242, w: 140, h: 150 },
      { id: 'accesorio', type: 'accessory', shape: 'cupchimney', x: 105, y: -325, w: 120, h: 100 },
      ...wheels(WHEELS_6),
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
