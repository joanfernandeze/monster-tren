// Misión de la partida: un reto sencillo que se dice en voz alta al empezar ("¡Rompe 3 cajas!").
// Siempre se puede cumplir con la vía que ha salido. Solo lógica; se dibuja en run.js.

import { tr, numberWord } from './i18n.js';

// event: lo que cuenta para la misión (run.js avisa con ese nombre).
export const MISSIONS = {
  cajas: { event: 'box', say: (n) => tr('¡Rompe {n} cajas!', { n }) },
  saltos: { event: 'jump', say: (n) => tr('¡Salta {n} animales!', { n }) },
  coches: { event: 'car', say: (n) => tr('¡Aplasta {n} coches!', { n }) },
  vallas: { event: 'fence', say: (n, one) => (one ? tr('¡Rompe la valla!') : tr('¡Rompe {n} vallas!', { n })) },
  monedas: { event: 'coin', say: (n) => tr('¡Coge {n} monedas!', { n }) },
  bocina: { event: 'horn', say: (n) => tr('¡Toca la bocina {n} veces!', { n }) },
};
// Lo que se dice en voz alta (con el número en palabras).
export const missionText = (id, goal) => MISSIONS[id].say(numberWord(goal), goal === 1);

export const MISSION_IDS = Object.keys(MISSIONS);

// Cuántas veces se puede hacer cada cosa en esta vía, y la meta que se pide.
export function missionGoals(items) {
  const count = (pred) => items.filter(pred).length;
  const boxes = count((it) => it.kind === 'box' || it.kind === 'barrels');
  const animals = count((it) => it.kind === 'animal');
  const cars = items.filter((it) => it.kind === 'cars').reduce((n, it) => n + it.count, 0);
  const fences = count((it) => it.kind === 'fence');
  const goals = { monedas: 25, bocina: 5 };
  if (boxes >= 3) goals.cajas = Math.min(4, boxes - 1);
  if (animals >= 3) goals.saltos = Math.min(3, animals - 1);
  if (cars >= 3) goals.coches = Math.min(4, cars - 1);
  if (fences >= 1) goals.vallas = Math.min(2, fences);
  return goals;
}

export function pickMission(rng, items) {
  const goals = missionGoals(items);
  const ids = MISSION_IDS.filter((id) => id in goals);
  const id = ids[Math.floor(rng() * ids.length)];
  return { id, goal: goals[id], done: 0, complete: false, text: missionText(id, goals[id]) };
}

// Cuenta un suceso; devuelve true justo cuando la misión se cumple.
export function missionEvent(mission, event, n = 1) {
  if (!mission || mission.complete || MISSIONS[mission.id].event !== event) return false;
  mission.done = Math.min(mission.goal, mission.done + n);
  if (mission.done >= mission.goal) {
    mission.complete = true;
    return true;
  }
  return false;
}
