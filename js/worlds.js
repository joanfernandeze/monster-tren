// Mundos de la vía: cada partida va al siguiente. Solo datos (colores, animales, gravedad);
// el paisaje se dibuja en draw.js.
export const WORLDS = [
  {
    id: 'campo',
    sky: ['#4fc3f7', '#e1f5fe'], hills: ['#a5d6a7', '#81c784'],
    ground: '#8d6e63', top: '#7cb342', sleepers: '#5d4037',
    deco: 'tree', animals: ['vaca', 'oveja', 'cerdo'], rock: ['#90a4ae', '#607d8b'],
    gravity: 1, clouds: true,
  },
  {
    id: 'desierto',
    sky: ['#ffb74d', '#fff8e1'], hills: ['#ffe0b2', '#ffcc80'],
    ground: '#c89f6a', top: '#e6c088', sleepers: '#8d6e63',
    deco: 'cactus', animals: ['dino'], rock: ['#e0a96d', '#b7794a'],
    gravity: 1, clouds: true, sun: true,
  },
  {
    id: 'nieve',
    sky: ['#81d4fa', '#f1f8ff'], hills: ['#ffffff', '#e3f2fd'],
    ground: '#90a4ae', top: '#ffffff', sleepers: '#546e7a',
    deco: 'pine', animals: ['pinguino'], rock: ['#b3e5fc', '#81d4fa'],
    gravity: 1, clouds: true, snow: true,
  },
  {
    id: 'selva',
    sky: ['#26c6da', '#e0f7fa'], hills: ['#66bb6a', '#388e3c'],
    ground: '#5d4037', top: '#2e7d32', sleepers: '#3e2723',
    deco: 'palm', animals: ['dino', 'cerdo'], rock: ['#8d6e63', '#5d4037'],
    gravity: 1, clouds: true,
  },
  {
    id: 'luna',
    sky: ['#0b1026', '#2a2f5a'], hills: ['#9e9e9e', '#757575'],
    ground: '#616161', top: '#bdbdbd', sleepers: '#424242',
    deco: 'crater', animals: ['marciano'], rock: ['#bdbdbd', '#8d8d8d'],
    gravity: 0.6, clouds: false, stars: true, earth: true,
  },
];

export function worldAt(i) {
  const n = WORLDS.length;
  return WORLDS[((i % n) + n) % n];
}
