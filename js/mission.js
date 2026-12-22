// Fin de una misión: se guardan las estrellas y se va a la pantalla de premios.
import { LEVELS, STAR, firstOpen } from './levels.js';

// La parada que se está jugando (la que eligió el mapa; si no, la primera del mismo tipo).
export function currentLevel(game, kind) {
  const lv = LEVELS[game.level ?? -1];
  if (lv && lv.kind === kind) return lv;
  const open = firstOpen(game.store.state.stars);
  return LEVELS.find((l) => l.kind === kind && l.index >= open) || LEVELS.find((l) => l.kind === kind);
}

// good: segunda estrella; egg: huevo dorado. Devuelve las estrellas de esta vez.
export function saveMission(game, level, { good = false, egg = false, extra = {} } = {}) {
  const before = game.store.state.stars[level.index] || 0;
  const bits = STAR.arrive | (good ? STAR.mission : 0) | (egg ? STAR.egg : 0);
  const reachBefore = game.store.state.reach;
  const openBefore = Math.max(firstOpen(game.store.state.stars), reachBefore);
  game.store.completeLevel(level.index, bits);
  game.lastResult = {
    level: level.index, before, after: game.store.state.stars[level.index] || 0, bits, openBefore, ...extra,
  };
  return bits;
}
