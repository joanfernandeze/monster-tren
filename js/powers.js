// Superpoderes: cada tren tiene el suyo. Se cargan cogiendo estrellas por la vía (3 estrellas,
// botón lleno) y se usan con el tercer botón. Hay cuatro tipos de poder:
//   blast  — ¡pum! todo lo que hay en pantalla delante se rompe o se aparta (y da monedas)
//   fly    — el tren vuela unos segundos por encima de todo, entre monedas
//   magnet — las monedas cercanas vuelan solas hacia el tren
//   shield — imparable: rompe lo que tiene delante según avanza, a toda velocidad
// Cada tren lo hace a su manera (style): el dibujo, el sonido y lo que se dice.
import { circle, starPath, drawBalloon } from './draw.js';
import { INK, inkStroke } from './comic.js';

export const POWER = {
  charge: 3, // estrellas para llenarlo
  starEvery: 2600, // una estrella cada tanto (se cambia una moneda por una estrella)
  flyTime: 5,
  flyAlt: 330,
  flyCoins: 10,
  magnetTime: 8,
  magnetCoins: 10, // monedas que trae el imán
  magnetRange: 1100,
  shieldTime: 6,
  shieldReach: 320, // lo que rompe por delante del morro
  blastReach: 0.8, // fracción de la pantalla que alcanza delante
};

export const STYLES = {
  steam: { kind: 'blast', say: '¡Nube de vapor!', color: '#26c6da', sound: 'pssst' },
  quake: { kind: 'blast', say: '¡Terremoto!', color: '#8d6e63', sound: 'boom' },
  comets: { kind: 'blast', say: '¡Lluvia de estrellas!', color: '#26c6da', sound: 'turbo' },
  roar: { kind: 'blast', say: '¡Rugido!', color: '#76ff03', sound: 'roar' },
  swing: { kind: 'fly', say: '¡A columpiarse!', color: '#7e57c2', sound: 'whoosh' },
  rocket: { kind: 'fly', say: '¡Despegamos!', color: '#ff6d00', sound: 'turbo' },
  balloons: { kind: 'fly', say: '¡Globos arriba!', color: '#ec407a', sound: 'balloon' },
  magnet: { kind: 'magnet', say: '¡Imán de monedas!', color: '#e53935', sound: 'beep' },
  vacuum: { kind: 'magnet', say: '¡Aspiradora!', color: '#43a047', sound: 'drill' },
  dash: { kind: 'shield', say: '¡Supervelocidad!', color: '#29b6f6', sound: 'turbo' },
  siren: { kind: 'shield', say: '¡Paso a la policía!', color: '#1e88e5', sound: 'beep' },
  water: { kind: 'shield', say: '¡Manguera!', color: '#4fc3f7', sound: 'splash' },
  coffee: { kind: 'magnet', say: '¡Café para todos!', color: '#795548', sound: 'pssst' },
  dig: { kind: 'shield', say: '¡A excavar!', color: '#ffb300', sound: 'drill' },
};

// El superpoder de cada tren.
export const TRAIN_POWER = {
  vapor: 'steam', bala: 'dash', arana: 'swing', gigante: 'quake', rayo: 'comets', mercancias: 'magnet',
  bomberos: 'water', monstruo: 'roar', dinosaurio: 'roar', policia: 'siren', cohete: 'rocket',
  circo: 'balloons', camionbomberos: 'water', basura: 'vacuum', excavadora: 'dig', cafetero: 'coffee',
};

export function powerOf(trainId) {
  const style = TRAIN_POWER[trainId] || 'steam';
  return { style, ...STYLES[style] };
}

// Estrellas por la vía, una cada POWER.starEvery más o menos, en sitios libres (no encima de un
// obstáculo). Casi todas a ras de suelo; una de cada tres, en el aire (hay que saltar).
// reach(it): hasta dónde ocupa cada cosa de la vía. Devuelve la lista de estrellas nuevas.
export function placeStars(track, reach, every = POWER.starEvery) {
  const solid = track.items.filter((it) => it.kind !== 'coin');
  const busy = (p) => solid.some((it) => p > it.x - 260 && p < it.x + reach(it) + 120)
    || Math.abs(p - track.stopX) < 1600 || (p > track.forkX - 400 && p < track.forkX + track.forkLen + 200);
  const stars = [];
  for (let p = 2400; p < track.bossX - 1200; p += every) {
    let q = p;
    while (busy(q) && q < p + every - 300) q += 40;
    if (busy(q) || q >= track.bossX - 1000) continue;
    stars.push({ kind: 'star', x: q, alt: stars.length % 3 === 2 ? 230 : 70 });
  }
  return stars;
}

// ---------- Dibujo ----------
// Estrella para coger en la vía.
export function drawPowerStar(ctx, x, y, r, t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(t * 2) * 0.25);
  circle(ctx, 0, 0, r * 1.45, 'rgba(255, 241, 118, 0.35)');
  starPath(ctx, 0, 0, r);
  ctx.fillStyle = '#ffd600';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ff6f00';
  ctx.stroke();
  starPath(ctx, -r * 0.1, -r * 0.1, r * 0.45);
  ctx.fillStyle = '#fff9c4';
  ctx.fill();
  ctx.restore();
}

// Botón del superpoder: se va llenando con las estrellas; lleno, brilla y late.
// b: { x, y, r, pressed }, charge: 0..POWER.charge, active: 0..1 (lo que queda del poder en marcha).
export function drawPowerButton(ctx, b, style, charge, active, t) {
  const full = charge >= POWER.charge;
  const st = STYLES[style];
  const s = b.pressed ? 0.9 : full ? 1 + Math.sin(t * 6) * 0.07 : 1;
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(s, s);
  if (full) {
    // Rayos de luz girando detrás.
    ctx.save();
    ctx.rotate(t * 1.5);
    ctx.fillStyle = 'rgba(255, 235, 59, 0.45)';
    for (let i = 0; i < 10; i++) {
      ctx.rotate((Math.PI * 2) / 10);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-14, -b.r * 1.55);
      ctx.lineTo(14, -b.r * 1.55);
      ctx.fill();
    }
    ctx.restore();
  }
  circle(ctx, 5, 9, b.r + 3, INK);
  circle(ctx, 0, 0, b.r, full || active > 0 ? st.color : '#90a4ae');
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  inkStroke(ctx, 6);
  // Anillo de carga: un trozo por estrella.
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  for (let i = 0; i < POWER.charge; i++) {
    const a0 = -Math.PI / 2 + (i * Math.PI * 2) / POWER.charge + 0.12;
    const a1 = -Math.PI / 2 + ((i + 1) * Math.PI * 2) / POWER.charge - 0.12;
    ctx.strokeStyle = active > 0 ? 'rgba(255, 255, 255, 0.35)' : i < charge ? '#ffeb3b' : 'rgba(255, 255, 255, 0.45)';
    ctx.beginPath();
    ctx.arc(0, 0, b.r - 8, a0, a1);
    ctx.stroke();
  }
  if (active > 0) {
    ctx.strokeStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, b.r - 8, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * active);
    ctx.stroke();
  }
  drawPowerIcon(ctx, style, b.r * 0.55, t);
  ctx.restore();
}

// Dibujito de cada poder dentro del botón (centrado, tamaño r).
export function drawPowerIcon(ctx, style, r, t = 0) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const white = '#ffffff';
  switch (style) {
    case 'steam':
      for (const [cx, cy, rr] of [[-r * 0.4, r * 0.2, r * 0.45], [r * 0.25, -r * 0.1, r * 0.55], [r * 0.1, r * 0.45, r * 0.4]]) circle(ctx, cx, cy, rr, white);
      break;
    case 'quake':
      ctx.strokeStyle = white;
      ctx.lineWidth = r * 0.22;
      ctx.beginPath();
      ctx.moveTo(-r, r * 0.3);
      ctx.lineTo(-r * 0.4, -r * 0.3);
      ctx.lineTo(0, r * 0.3);
      ctx.lineTo(r * 0.4, -r * 0.5);
      ctx.lineTo(r, r * 0.3);
      ctx.stroke();
      break;
    case 'comets':
      ctx.fillStyle = white;
      for (const [cx, cy, rr] of [[r * 0.3, r * 0.35, r * 0.62], [-r * 0.5, -r * 0.35, r * 0.38], [r * 0.45, -r * 0.7, r * 0.3]]) {
        starPath(ctx, cx, cy, rr);
        ctx.fill();
      }
      break;
    case 'coffee':
      ctx.fillStyle = white;
      ctx.beginPath();
      ctx.moveTo(-r * 0.7, -r * 0.2);
      ctx.lineTo(r * 0.5, -r * 0.2);
      ctx.quadraticCurveTo(r * 0.45, r * 0.85, -r * 0.1, r * 0.85);
      ctx.quadraticCurveTo(-r * 0.65, r * 0.85, -r * 0.7, -r * 0.2);
      ctx.fill();
      ctx.strokeStyle = white;
      ctx.lineWidth = r * 0.16;
      ctx.beginPath();
      ctx.arc(r * 0.5, r * 0.2, r * 0.26, -Math.PI / 2, Math.PI / 2);
      ctx.moveTo(-r * 0.35, -r * 0.45);
      ctx.lineTo(-r * 0.35, -r * 0.9);
      ctx.moveTo(r * 0.1, -r * 0.45);
      ctx.lineTo(r * 0.1, -r * 0.9);
      ctx.stroke();
      break;
    case 'dash':
      ctx.fillStyle = white;
      ctx.beginPath();
      ctx.moveTo(r * 0.2, -r);
      ctx.lineTo(-r * 0.55, r * 0.15);
      ctx.lineTo(-r * 0.05, r * 0.15);
      ctx.lineTo(-r * 0.25, r);
      ctx.lineTo(r * 0.55, -r * 0.2);
      ctx.lineTo(r * 0.05, -r * 0.2);
      ctx.closePath();
      ctx.fill();
      break;
    case 'roar':
      ctx.strokeStyle = white;
      ctx.lineWidth = r * 0.18;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(-r * 0.6, 0, r * (0.4 + i * 0.35), -0.7, 0.7);
        ctx.stroke();
      }
      break;
    case 'swing':
      // Gancho con su cuerda
      ctx.strokeStyle = white;
      ctx.lineWidth = r * 0.2;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.lineTo(0, r * 0.7);
      ctx.moveTo(-r * 0.75, r * 0.05);
      ctx.quadraticCurveTo(-r * 0.7, r * 0.85, 0, r * 0.8);
      ctx.quadraticCurveTo(r * 0.7, r * 0.85, r * 0.75, r * 0.05);
      ctx.stroke();
      break;
    case 'rocket':
      ctx.fillStyle = white;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.quadraticCurveTo(r * 0.5, -r * 0.3, r * 0.35, r * 0.5);
      ctx.lineTo(-r * 0.35, r * 0.5);
      ctx.quadraticCurveTo(-r * 0.5, -r * 0.3, 0, -r);
      ctx.fill();
      circle(ctx, 0, r * 0.85, r * 0.25, '#ffeb3b');
      break;
    case 'balloons':
      drawBalloon(ctx, -r * 0.35, -r * 0.2, r * 0.42, '#ffeb3b', t);
      drawBalloon(ctx, r * 0.35, -r * 0.35, r * 0.42, white, t + 1);
      break;
    case 'magnet':
    case 'vacuum':
      ctx.strokeStyle = white;
      ctx.lineWidth = r * 0.42;
      ctx.beginPath();
      ctx.arc(0, -r * 0.05, r * 0.6, Math.PI, 0, true);
      ctx.stroke();
      ctx.fillStyle = style === 'magnet' ? '#90a4ae' : '#a5d6a7';
      ctx.fillRect(-r * 0.81, -r * 0.1, r * 0.42, r * 0.4);
      ctx.fillRect(r * 0.39, -r * 0.1, r * 0.42, r * 0.4);
      break;
    case 'siren':
      circle(ctx, 0, 0, r * 0.75, white);
      circle(ctx, -r * 0.3, 0, r * 0.32, Math.sin(t * 10) > 0 ? '#e53935' : '#ef9a9a');
      circle(ctx, r * 0.3, 0, r * 0.32, Math.sin(t * 10) > 0 ? '#90caf9' : '#1e88e5');
      break;
    case 'water':
      ctx.fillStyle = white;
      ctx.beginPath();
      ctx.moveTo(0, -r);
      ctx.bezierCurveTo(r * 0.8, -r * 0.1, r * 0.7, r * 0.9, 0, r * 0.9);
      ctx.bezierCurveTo(-r * 0.7, r * 0.9, -r * 0.8, -r * 0.1, 0, -r);
      ctx.fill();
      break;
    case 'dig':
      ctx.fillStyle = white;
      ctx.beginPath();
      ctx.moveTo(-r * 0.8, -r * 0.6);
      ctx.lineTo(r * 0.5, -r * 0.6);
      ctx.quadraticCurveTo(r, r * 0.2, r * 0.2, r * 0.8);
      ctx.lineTo(-r * 0.8, r * 0.8);
      ctx.closePath();
      ctx.fill();
      break;
    default:
      starPath(ctx, 0, 0, r);
      ctx.fillStyle = white;
      ctx.fill();
  }
  ctx.restore();
}
