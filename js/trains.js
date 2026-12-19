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
