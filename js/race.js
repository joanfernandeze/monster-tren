// Carrera contra un tren rival (en las vías del mapa que la traen): el rival corre por una vía
// de al lado hasta la meta, que está antes del jefe. Si el tren llega antes, premio gordo.
// El rival se adapta un poco (si va muy por delante afloja; si se queda atrás, acelera) para que
// la carrera esté reñida; en el último tramo corre siempre igual y gana el que mejor lo haga.
// Mientras el tren recoge viajeros, el rival también para. Lógica pura (para las pruebas).

export const RACE = {
  speed: 390, // un poco menos que el tren (420): sin chocar con nada, gana el tren
  slow: 300,
  fast: 460,
  aheadMax: 600, // si va así de por delante, afloja
  behindMax: 600, // si va así de por detrás, acelera
  freeLast: 4500, // último tramo: sin ayudas
  finishBeforeBoss: 2500, // la meta está antes del jefe, con sitio para celebrarlo antes de que salga
  swap: 120, // para contar un adelantamiento hay que sacarle esto
  prize: 15,
};

export function createRace(track, rivalId) {
  return { rivalId, x: 0, speed: 0, finishX: track.bossX - RACE.finishBeforeBoss, state: 'on', lead: null, t: 0 };
}

// playerX: morro del tren; paused: el tren está parado en la estación (o aún no ha salido).
// Devuelve lo que ha pasado: null | 'overtake' (el tren adelanta) | 'overtaken' | 'won' | 'lost'.
export function updateRace(race, dt, { playerX, paused = false }) {
  race.t += dt;
  if (race.state !== 'on') {
    race.speed = Math.max(0, race.speed - 300 * dt); // pasada la meta, frena
    race.x += race.speed * dt;
    return null;
  }
  const gap = race.x - playerX; // > 0: el rival va delante
  let want = RACE.speed;
  if (paused) want = 0;
  else if (race.finishX - race.x > RACE.freeLast) {
    if (gap > RACE.aheadMax) want = RACE.slow;
    else if (gap < -RACE.behindMax) want = RACE.fast;
  }
  race.speed += (want - race.speed) * Math.min(1, dt * 2);
  race.x += race.speed * dt;

  if (playerX >= race.finishX) {
    race.state = 'won';
    return 'won';
  }
  if (race.x >= race.finishX) {
    race.state = 'lost';
    return 'lost';
  }
  let ev = null;
  const d = race.x - playerX;
  if (race.lead === null) race.lead = d > 0 ? 'rival' : 'player';
  else if (race.lead === 'rival' && d < -RACE.swap) {
    race.lead = 'player';
    ev = 'overtake';
  } else if (race.lead === 'player' && d > RACE.swap) {
    race.lead = 'rival';
    ev = 'overtaken';
  }
  return ev;
}
