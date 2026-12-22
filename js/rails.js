// Constructor de vías: lógica pura. Un tablero visto desde arriba con un camino de vías desde la
// salida (izquierda) hasta la estación (derecha). Faltan trozos (se arrastran) o están torcidos
// (se tocan para girarlos). Lados: 0 derecha, 1 abajo, 2 izquierda, 3 arriba.
import { shuffle } from './rng.js';

export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const opposite = (d) => (d + 2) % 4;
export const RAIL_COINS = { puzzle: 5, end: 10, cell: 1 };
export const PUZZLES = 3;
export const MAX_HINTS = 1; // con estas ayudas como mucho se gana la segunda estrella
// Girar de más: desde este mundo, una pieza que ya está bien se puede torcer otra vez si se sigue
// tocando. Tras unas pocas por tablero se queda fija, para que siempre se pueda terminar.
export const OVER = { world: 3, perPuzzle: 3, star: 3, wait: 0.7 };

// Lo que toca en cada mundo: 3 tableros. put: trozos que faltan; turn: trozos torcidos;
// extra: piezas de más en la bandeja (no encajan en ningún hueco).
export const RAIL_WORLDS = [
  [{ cols: 5, rows: 3, put: 1, bends: 0 }, { cols: 5, rows: 3, put: 1, bends: 2, extra: 1 }, { cols: 5, rows: 3, put: 2, bends: 2 }],
  [{ cols: 5, rows: 3, turn: 1, bends: 0 }, { cols: 5, rows: 3, turn: 2, bends: 2 }, { cols: 5, rows: 3, turn: 3, bends: 2 }],
  [{ cols: 5, rows: 3, put: 2, bends: 2 }, { cols: 5, rows: 3, put: 2, bends: 4 }, { cols: 5, rows: 3, put: 3, bends: 4 }],
  [{ cols: 5, rows: 3, turn: 2, bends: 2 }, { cols: 5, rows: 3, turn: 3, bends: 4 }, { cols: 5, rows: 3, turn: 4, bends: 4 }],
  [{ cols: 5, rows: 3, put: 2, bends: 4, extra: 1 }, { cols: 5, rows: 3, put: 3, bends: 4, extra: 1 }, { cols: 6, rows: 4, put: 3, bends: 4, extra: 1 }],
  [{ cols: 5, rows: 3, turn: 3, bends: 4 }, { cols: 6, rows: 4, turn: 4, bends: 4 }, { cols: 6, rows: 4, turn: 5, bends: 4 }],
  [{ cols: 5, rows: 3, put: 1, turn: 2, bends: 2 }, { cols: 6, rows: 4, put: 2, turn: 2, bends: 4 }, { cols: 6, rows: 4, put: 2, turn: 3, bends: 4 }],
  [{ cols: 6, rows: 4, put: 2, turn: 3, bends: 4, extra: 1 }, { cols: 6, rows: 4, put: 3, turn: 3, bends: 6, extra: 1 }, { cols: 6, rows: 4, put: 3, turn: 4, bends: 6, extra: 1 }],
];

export function railHelp(specs) {
  const put = specs.some((s) => s.put);
  const turn = specs.some((s) => s.turn);
  if (put && turn) return 'Pon los trozos que faltan y gira los torcidos.';
  return put ? 'Arrastra cada trozo de vía a su hueco.' : 'Toca los trozos de vía para girarlos.';
}

// Una pieza es la pareja de lados que une, de menor a mayor: '02' recta tumbada, '01' curva...
export const pieceOf = (a, b) => (a < b ? `${a}${b}` : `${b}${a}`);
export const PIECES = ['02', '13', '01', '12', '23', '03'];
export const isStraight = (piece) => piece === '02' || piece === '13';
export const turnPiece = (piece, n = 1) => pieceOf((Number(piece[0]) + n) % 4, (Number(piece[1]) + n) % 4);

// Camino al azar de la salida a la estación. bends: curvas que se quieren (0: todo recto).
// Nunca pasa por casillas pegadas a otras del camino, para que se vea claro.
export function makePath(rng, cols, rows, bends) {
  if (bends === 0) {
    const r = Math.floor(rows / 2);
    return Array.from({ length: cols }, (_, c) => ({ c, r, from: 2, to: 0 }));
  }
  let best = null;
  for (let tryN = 0; tryN < 400; tryN++) {
    const path = [];
    const used = new Set();
    const key = (c, r) => `${c},${r}`;
    let c = 0;
    let r = Math.floor(rng() * rows);
    let from = 2;
    let ok = false;
    while (path.length < cols * rows) {
      used.add(key(c, r));
      const goals = shuffle(rng, [0, 0, 1, 3]).filter((d) => {
        if (d === from) return false;
        const nc = c + DIRS[d][0];
        const nr = r + DIRS[d][1];
        if (nc === cols && d === 0) return true;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows || used.has(key(nc, nr))) return false;
        // Que la casilla nueva no toque otra del camino (menos la de la que viene).
        return DIRS.every(([dx, dy]) => (nc + dx === c && nr + dy === r) || !used.has(key(nc + dx, nr + dy)));
      });
      if (!goals.length) break;
      const to = goals[0];
      path.push({ c, r, from, to });
      c += DIRS[to][0];
      r += DIRS[to][1];
      from = opposite(to);
      if (c === cols) {
        ok = true;
        break;
      }
    }
    if (!ok) continue;
    const n = path.filter((p) => !isStraight(pieceOf(p.from, p.to))).length;
    if (!best || Math.abs(n - bends) < Math.abs(best.n - bends)) best = { path, n };
    if (n === bends) break;
  }
  return best.path;
}

// Elige k casillas del camino, separadas si se puede y sin contar las que ya están en taken.
function spread(rng, path, k, taken, want) {
  const idx = shuffle(rng, path.map((_, i) => i).filter((i) => !taken.includes(i)));
  idx.sort((a, b) => want(path[b]) - want(path[a]));
  const out = [];
  for (const i of idx) if (out.length < k && ![...out, ...taken].some((j) => Math.abs(i - j) < 2)) out.push(i);
  for (const i of idx) if (out.length < k && !out.includes(i)) out.push(i);
  return out;
}

export function makePuzzle(rng, spec, { decoKinds = 4 } = {}) {
  const { cols, rows, put = 0, turn = 0, bends = 0, extra = 0 } = spec;
  const path = makePath(rng, cols, rows, bends);
  const cells = path.map((p) => ({ ...p, need: pieceOf(p.from, p.to), piece: pieceOf(p.from, p.to), gap: false, loose: false }));
  // Mejor que lo que falte sean curvas (si las hay): se ve qué hace cada pieza.
  const bend = (p) => (isStraight(pieceOf(p.from, p.to)) ? 0 : 1);
  const gaps = spread(rng, path, put, [], (p) => bend(p) * rng());
  const turns = spread(rng, path, turn, gaps, (p) => bend(p) * rng());
  for (const i of gaps) {
    cells[i].gap = true;
    cells[i].piece = null;
  }
  for (const i of turns) {
    cells[i].loose = true;
    cells[i].piece = turnPiece(cells[i].need, isStraight(cells[i].need) ? 1 : 1 + Math.floor(rng() * 3));
  }
  const need = gaps.map((i) => cells[i].need);
  const tray = [...need];
  const others = shuffle(rng, PIECES.filter((p) => !need.includes(p)));
  for (let i = 0; i < extra && others.length; i++) tray.push(others.pop());
  // Adornos en casillas libres; en uno se esconde el huevo dorado.
  const free = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!path.some((p) => p.c === c && p.r === r)) free.push({ c, r });
  const deco = shuffle(rng, free).slice(0, Math.max(3, Math.ceil(free.length * 0.6))).map((d) => ({ ...d, kind: Math.floor(rng() * decoKinds) }));
  return { cols, rows, cells, tray: shuffle(rng, tray), deco };
}

export const fitsCell = (cell, piece) => cell.gap && !cell.piece && cell.need === piece;
export const isDone = (puzzle) => puzzle.cells.every((c) => c.piece === c.need);

// Pone una pieza en su hueco. Devuelve true si encaja.
export function placePiece(cell, piece) {
  if (!fitsCell(cell, piece)) return false;
  cell.piece = piece;
  return true;
}

export function turnCell(cell) {
  if (!cell.loose || cell.piece === cell.need) return false;
  cell.piece = turnPiece(cell.piece);
  return true;
}

// Tuerce una pieza que ya estaba bien.
export function overTurn(cell) {
  if (!cell.loose || cell.piece !== cell.need) return false;
  cell.piece = turnPiece(cell.piece);
  return true;
}

// Puntos del recorrido (en casillas; el centro de la casilla c,r es c+0.5, r+0.5), con su ángulo.
export function pathPoints(cells, steps = 10) {
  const pts = [];
  for (const p of cells) {
    const a = [p.c + 0.5 + DIRS[p.from][0] / 2, p.r + 0.5 + DIRS[p.from][1] / 2];
    const b = [p.c + 0.5 + DIRS[p.to][0] / 2, p.r + 0.5 + DIRS[p.to][1] / 2];
    if (isStraight(pieceOf(p.from, p.to))) {
      for (let i = 0; i < steps; i++) pts.push({ x: a[0] + ((b[0] - a[0]) * i) / steps, y: a[1] + ((b[1] - a[1]) * i) / steps });
    } else {
      // Un cuarto de círculo alrededor de la esquina que une los dos lados.
      const cx = p.c + 0.5 + (DIRS[p.from][0] + DIRS[p.to][0]) / 2;
      const cy = p.r + 0.5 + (DIRS[p.from][1] + DIRS[p.to][1]) / 2;
      const a0 = Math.atan2(a[1] - cy, a[0] - cx);
      let a1 = Math.atan2(b[1] - cy, b[0] - cx);
      if (a1 - a0 > Math.PI) a1 -= Math.PI * 2;
      if (a1 - a0 < -Math.PI) a1 += Math.PI * 2;
      for (let i = 0; i < steps; i++) {
        const an = a0 + ((a1 - a0) * i) / steps;
        pts.push({ x: cx + Math.cos(an) / 2, y: cy + Math.sin(an) / 2 });
      }
    }
  }
  const last = cells[cells.length - 1];
  pts.push({ x: last.c + 0.5 + DIRS[last.to][0] / 2, y: last.r + 0.5 + DIRS[last.to][1] / 2 });
  return pts;
}
