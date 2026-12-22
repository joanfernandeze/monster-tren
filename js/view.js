// Lo que se sabe de la pantalla: tamaño lógico, escala, zonas seguras y cuántas chispas dibujar.
// La rellena main.js; la leen las escenas (como game.view) y los efectos.
import { H } from './config.js';

export const view = { W: 1280, H, scale: 1, dpr: 1, fx: 1, portrait: false, safe: { top: 0, right: 0, bottom: 0, left: 0 } };
