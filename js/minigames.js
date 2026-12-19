// Minijuegos del final de la partida (después de la limpieza): cada partida, uno.
// Salen por tandas al azar, sin repetir el mismo dos veces seguidas.
import { bagAt } from './rng.js';

export const MINIGAMES = ['fuel', 'catch', 'wheels'];

export function minigameAt(round) {
  return MINIGAMES[bagAt(round, MINIGAMES.length, 101)];
}
