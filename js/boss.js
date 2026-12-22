// Jefes finales: uno distinto en cada mundo, que corta la vía antes de la estación. A todos se les
// gana igual, saltándoles encima 3 veces, pero cada uno tiene su truco:
//   truck   (campo)    camión monstruo: sin trucos
//   bear    (bosque)   oso: se tapa con las patas (guard) hasta que oye la bocina
//   cactus  (desierto) cactus: saca y esconde los pinchos; hay que saltar cuando los esconde
//   gorilla (selva)    gorila: tira cocos que ruedan hacia el tren (hay que saltarlos)
//   crab    (mar)      cangrejo: anda de lado, adelante y atrás
//   snowman (nieve)    muñeco de nieve: tira bolas de nieve y encoge con cada pisotón
//   jelly   (caramelo) gominola: da botes
//   ufo     (espacio)  platillo volante: sube y baja
// La lógica es pura (para las pruebas); el dibujo está en drawBosses.js.
import { BOSS } from './config.js';

export const BOSS_OF = {
  campo: 'truck', bosque: 'bear', desierto: 'cactus', selva: 'gorilla',
  mar: 'crab', nieve: 'snowman', caramelo: 'jelly', espacio: 'ufo',
};

// say: se dice en alto al aparecer; title: el cartel; album: el cromo; hint: botón que ayuda.
export const BOSS_INFO = {
  truck: { title: '¡EL CAMIÓN MONSTRUO!', say: '¡Cuidado, el camión monstruo! ¡Salta encima!', album: 'Gana al camión monstruo', hint: 'jump' },
  bear: { title: '¡EL OSO GIGANTE!', say: '¡Cuidado, el oso gigante! ¡Toca la bocina y salta encima!', album: 'Gana al oso gigante', hint: 'horn' },
  cactus: { title: '¡EL CACTUS PINCHÓN!', say: '¡Cuidado, el cactus pinchón! ¡Salta cuando esconda los pinchos!', album: 'Gana al cactus pinchón', hint: 'jump' },
  gorilla: { title: '¡EL GORILA DE LOS COCOS!', say: '¡Cuidado, el gorila de los cocos! ¡Salta los cocos!', album: 'Gana al gorila de los cocos', hint: 'jump' },
  crab: { title: '¡EL CANGREJO GIGANTE!', say: '¡Cuidado, el cangrejo gigante! ¡Salta encima!', album: 'Gana al cangrejo gigante', hint: 'jump' },
  snowman: { title: '¡EL MUÑECO DE NIEVE!', say: '¡Cuidado, el muñeco de nieve! ¡Salta las bolas de nieve!', album: 'Gana al muñeco de nieve', hint: 'jump' },
  jelly: { title: '¡LA GOMINOLA GIGANTE!', say: '¡Cuidado, la gominola gigante! ¡Salta encima!', album: 'Gana a la gominola gigante', hint: 'jump' },
  ufo: { title: '¡EL PLATILLO VOLANTE!', say: '¡Cuidado, el platillo volante! ¡Salta encima!', album: 'Gana al platillo volante', hint: 'jump' },
};

export const BOSS_TRICKS = {
  bearOpen: 2.6, // segundos que el oso se queda con la cara destapada tras la bocina
  bearTired: 14, // si en este rato nadie le pisa, se cansa y se destapa solo (hasta el pisotón)
  help: 7, // segundos sin pisarle antes de repetir el truco y enseñar qué botón es
  helpEvery: 13,
  giveUp: 30, // si nadie le pisa en este rato, tropieza solo (cuenta como un pisotón)
  hornRange: 1000,
  spikesUp: 1.6,
  spikesDown: 1.9,
  crabWalk: 150, // cuánto anda a cada lado
  shotEvery: { gorilla: 2.3, snowman: 2.5 },
  shotRange: 1100, // empieza a tirar cuando el tren está así de cerca (ya se le ve)
  shotGravity: 1300,
  shotR: 26,
};

export function createBoss(x, kind = 'truck') {
  return {
    kind, x, w: BOSS.w, h: BOSS.h, hits: 0, state: 'wait', t: 0, k: 0, from: x, to: x, laugh: 0,
    home: x, // centro de los paseos del cangrejo
    guard: kind === 'bear' || kind === 'cactus', // tapado / con pinchos: no se le puede pisar
    guardT: kind === 'cactus' ? BOSS_TRICKS.spikesUp : 0,
    lift: kind === 'ufo' ? 90 : 0, // altura sobre la vía (platillo, gominola)
    shots: [], // cocos y bolas de nieve
    shotT: 1.2,
    throwT: 0, // > 0 justo al tirar (para el dibujo)
    seen: false, // ya se ha presentado
    stuck: 0, // segundos con el tren delante sin conseguir pisarle
    helpT: BOSS_TRICKS.help, // cuándo toca repetir el truco
  };
}

// Altura del jefe ahora (el muñeco de nieve encoge con cada pisotón).
export function bossHeight(boss) {
  return boss.kind === 'snowman' ? boss.h * (1 - boss.hits * 0.2) : boss.h;
}

// Qué pasa entre el tren y el jefe: 'none' | 'block' (le corta el paso) | 'stomp' (pisotón) |
// 'guard' (le cae encima pero está protegido: rebota) | 'over' (lo ha sobrevolado).
export function bossContact(boss, { front, back, alt }) {
  if (boss.state === 'defeated') return 'none';
  if (back > boss.x + boss.w) return 'over';
  if (front < boss.x + 10 || boss.state === 'stomped') return 'none';
  if (alt >= boss.lift + bossHeight(boss) * BOSS.stompAlt) return boss.guard ? 'guard' : 'stomp';
  return 'block';
}

export function stompBoss(boss) {
  boss.hits += 1;
  boss.stuck = 0;
  boss.helpT = BOSS_TRICKS.help;
  if (boss.hits >= BOSS.hitsToWin) {
    boss.state = 'defeated';
    boss.shots = [];
    return 'defeated';
  }
  boss.state = 'stomped';
  boss.from = boss.x;
  boss.to = boss.x + BOSS.retreat;
  boss.k = 0;
  if (boss.kind === 'bear') boss.guard = true; // se vuelve a tapar
  return 'stomped';
}

// Botón que hay que tocar ahora: 'horn', 'jump' o null (el cactus tiene los pinchos fuera: a esperar).
export function bossButton(boss) {
  if (boss.state !== 'wait') return null;
  if (boss.guard) return boss.kind === 'bear' ? 'horn' : null;
  return 'jump';
}

// Lleva rato delante sin conseguirlo: true cada vez que toca repetir el truco.
export function bossNeedsHelp(boss) {
  if (boss.state !== 'wait' || boss.stuck < boss.helpT) return false;
  boss.helpT = boss.stuck + BOSS_TRICKS.helpEvery;
  return true;
}

// La bocina: el oso se destapa la cara. Devuelve true si le ha hecho efecto.
export function honkBoss(boss, front) {
  if (boss.kind !== 'bear' || boss.state !== 'wait' || !boss.guard) return false;
  if (boss.x - front > BOSS_TRICKS.hornRange) return false;
  boss.guard = false;
  boss.guardT = BOSS_TRICKS.bearOpen;
  return true;
}

// front: morro del tren (para tirarle cosas solo cuando está cerca).
// Devuelve los disparos que han caído al suelo en este paso (para el ¡plof!).
export function updateBoss(boss, dt, front = -Infinity) {
  boss.t += dt;
  boss.laugh = Math.max(0, boss.laugh - dt);
  boss.throwT = Math.max(0, boss.throwT - dt);
  if (boss.state === 'stomped') {
    boss.k = Math.min(1, boss.k + dt / BOSS.retreatTime);
    const e = 1 - (1 - boss.k) ** 2;
    boss.x = boss.from + (boss.to - boss.from) * e;
    if (boss.k >= 1) {
      boss.x = boss.to;
      boss.home = boss.to;
      boss.state = 'wait';
    }
  }
  const T = BOSS_TRICKS;
  if (boss.state === 'wait') {
    if (boss.x - front < T.hornRange) boss.stuck += dt;
    if (boss.kind === 'bear') {
      const tired = boss.stuck > T.bearTired - boss.hits * 3; // cada vez aguanta menos
      if (boss.guard && tired) boss.guard = false;
      else if (!boss.guard && !tired) {
        boss.guardT -= dt;
        if (boss.guardT <= 0) boss.guard = true;
      }
    }
    if (boss.kind === 'cactus') {
      boss.guardT -= dt;
      if (boss.guardT <= 0) {
        boss.guard = !boss.guard;
        boss.guardT = boss.guard ? T.spikesUp : T.spikesDown;
      }
    }
    if (boss.kind === 'crab') boss.x = boss.home + Math.sin(boss.t * 1.4) * T.crabWalk;
    if (boss.kind === 'jelly') boss.lift = Math.abs(Math.sin(boss.t * 2.6)) * 80;
    if (boss.kind === 'ufo') boss.lift = 90 + Math.sin(boss.t * 1.3) * 70;
    const every = T.shotEvery[boss.kind];
    const d = boss.x - front;
    if (every && d < T.shotRange && d > 250) {
      boss.shotT -= dt;
      if (boss.shotT <= 0) {
        boss.shotT = every;
        boss.throwT = 0.35;
        const h = bossHeight(boss);
        if (boss.kind === 'gorilla') boss.shots.push({ kind: 'coconut', x: boss.x + 30, alt: h * 0.8, vx: -330, vy: 250, rot: 0 });
        else boss.shots.push({ kind: 'snowball', x: boss.x + 30, alt: h * 0.95, vx: -Math.min(620, Math.max(300, d * 0.7)), vy: 560, rot: 0 });
      }
    }
  }
  const landed = [];
  for (const sh of boss.shots) {
    sh.vy -= T.shotGravity * dt;
    sh.x += sh.vx * dt;
    sh.alt += sh.vy * dt;
    sh.rot += (sh.vx * dt) / T.shotR;
    if (sh.alt <= T.shotR) {
      if (sh.kind === 'coconut') {
        // Rebota un poco y sigue rodando hacia el tren.
        sh.alt = T.shotR;
        sh.vy = Math.abs(sh.vy) > 200 ? Math.abs(sh.vy) * 0.35 : 0;
      } else {
        sh.gone = true;
        landed.push(sh);
      }
    }
  }
  boss.shots = boss.shots.filter((sh) => !sh.gone && sh.x > boss.x - 4000);
  return landed;
}

// Si el tren lo ha saltado entero, se vuelve a poner delante (y se ríe).
export function jumpInFront(boss, front) {
  boss.x = front + 250;
  boss.home = boss.x;
  boss.laugh = 1;
}

// ¿Le da al tren un disparo? (caja del tren: x0..x1, alt..alt+h)
export function shotHits(sh, { x0, x1, alt, h }) {
  const r = BOSS_TRICKS.shotR;
  return sh.x + r > x0 && sh.x - r < x1 && sh.alt + r > alt && sh.alt - r < alt + h;
}
