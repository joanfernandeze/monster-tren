// Mundos de la vía. Solo datos (colores, animales, gravedad, estilo de la vía);
// el paisaje se dibuja en draw.js.
// Estilo de la vía: rail ('steel' | 'neon' | 'candy') y sleeperStyle ('plank' | 'log' | 'choco').
// tune: cómo suena la canción de la vía en ese mundo (semitonos y timbre).
import { createRng, shuffle } from './rng.js';

export const WORLDS = [
  {
    id: 'campo', tune: { transpose: 0 },
    sky: ['#4fc3f7', '#e1f5fe'], hills: ['#a5d6a7', '#81c784'],
    ground: '#8d6e63', top: '#7cb342', sleepers: '#5d4037',
    deco: 'tree', animals: ['vaca', 'oveja', 'cerdo'], rock: ['#90a4ae', '#607d8b'],
    gravity: 1, clouds: true,
  },
  {
    id: 'desierto', tune: { transpose: 2 },
    sky: ['#ffb74d', '#fff8e1'], hills: ['#ffe0b2', '#ffcc80'],
    ground: '#c89f6a', top: '#e6c088', sleepers: '#8d6e63',
    deco: 'cactus', animals: ['dino'], rock: ['#e0a96d', '#b7794a'],
    gravity: 1, clouds: true, sun: true,
  },
  {
    id: 'nieve', tune: { transpose: 5, wave: 'triangle' },
    sky: ['#81d4fa', '#f1f8ff'], hills: ['#ffffff', '#e3f2fd'],
    ground: '#90a4ae', top: '#ffffff', sleepers: '#546e7a',
    deco: 'pine', animals: ['pinguino'], rock: ['#b3e5fc', '#81d4fa'],
    gravity: 1, clouds: true, snow: true,
  },
  {
    id: 'selva', tune: { transpose: -3 },
    sky: ['#26c6da', '#e0f7fa'], hills: ['#66bb6a', '#388e3c'],
    ground: '#5d4037', top: '#2e7d32', sleepers: '#3e2723',
    deco: 'palm', animals: ['dino', 'cerdo'], rock: ['#8d6e63', '#5d4037'],
    gravity: 1, clouds: true, sleeperStyle: 'log',
  },
  {
    // Bajo el mar: rayos de luz, peces y burbujas; se flota un poco al saltar.
    id: 'mar', tune: { transpose: -5, wave: 'sine' },
    sky: ['#4dd0e1', '#01579b'], hills: ['#00838f', '#006064'],
    ground: '#d7b97a', top: '#f0dca0', sleepers: '#6d4c41',
    deco: 'seaweed', animals: ['pulpo', 'cangrejo'], rock: ['#80cbc4', '#4db6ac'],
    gravity: 0.75, clouds: false, rays: true, fish: true, bubbles: true,
  },
  {
    // El espacio: planetas, estrellas y una vía de neón.
    id: 'espacio', tune: { transpose: 0, wave: 'sine' },
    sky: ['#0b0630', '#3a1c71'], hills: ['#4527a0', '#311b92'],
    ground: '#1a1040', top: '#7c4dff', sleepers: '#00e5ff',
    deco: 'alienplant', animals: ['marciano'], rock: ['#9575cd', '#5e35b1'],
    gravity: 0.6, clouds: false, stars: true, planets: true, rail: 'neon',
  },
  {
    id: 'bosque', tune: { transpose: -2, wave: 'triangle' },
    sky: ['#64b5f6', '#e3f2fd'], hills: ['#388e3c', '#1b5e20'],
    ground: '#4e342e', top: '#689f38', sleepers: '#795548',
    deco: 'oak', animals: ['oso', 'conejo'], rock: ['#9e9e9e', '#616161'],
    gravity: 1, clouds: true, leaves: true, sleeperStyle: 'log',
  },
  {
    // Mundo de caramelo: piruletas, bastones de caramelo y vía de chocolate.
    id: 'caramelo', tune: { transpose: 7 },
    sky: ['#f48fb1', '#fff3e0'], hills: ['#ce93d8', '#f8bbd0'],
    ground: '#6d4c41', top: '#f06292', sleepers: '#4e342e',
    deco: 'candy', animals: ['gominola', 'conejo'], rock: ['#f48fb1', '#ec407a'],
    gravity: 1, clouds: true, sprinkles: true, rail: 'candy', sleeperStyle: 'choco',
  },
];

// Orden al azar de los mundos en una tanda de partidas (siempre el mismo para la misma tanda).
function rawOrder(cycle) {
  return shuffle(createRng(cycle * 7919 + 13), WORLDS.map((_, i) => i));
}

function cycleOrder(cycle) {
  const order = rawOrder(cycle);
  // Que la tanda no empiece por el mismo mundo con el que acabó la anterior.
  if (order[0] === rawOrder(cycle - 1)[order.length - 1]) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

// Mundo de la partida número i: van saliendo al azar y no se repite ninguno hasta que han
// salido todos (ni dos veces seguidas).
export function worldAt(i) {
  const n = WORLDS.length;
  return WORLDS[cycleOrder(Math.floor(i / n))[((i % n) + n) % n]];
}
