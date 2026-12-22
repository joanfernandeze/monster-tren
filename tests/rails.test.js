import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RAIL_WORLDS, PUZZLES, makePuzzle, placePiece, turnCell, isDone, pathPoints, railHelp } from '../js/rails.js';
import { createRng } from '../js/rng.js';

const all = (fn) => RAIL_WORLDS.forEach((specs, w) => specs.forEach((spec, n) => {
  for (let seed = 1; seed <= 40; seed++) fn(makePuzzle(createRng(seed * 31 + n), spec), spec, `mundo ${w + 1}, tablero ${n + 1}, semilla ${seed}`);
}));

test('cada mundo tiene 3 tableros y su explicación', () => {
  assert.equal(RAIL_WORLDS.length, 8);
  for (const specs of RAIL_WORLDS) {
    assert.equal(specs.length, PUZZLES);
    assert.ok(railHelp(specs));
  }
});

test('el camino va de la izquierda a la derecha sin cortes, y al empezar no está hecho', () => {
  all((p, spec, name) => {
    assert.equal(p.cells[0].c, 0, name);
    assert.equal(p.cells[p.cells.length - 1].c, p.cols - 1, name);
    for (let i = 1; i < p.cells.length; i++) {
      const a = p.cells[i - 1];
      const b = p.cells[i];
      assert.equal(Math.abs(a.c - b.c) + Math.abs(a.r - b.r), 1, name);
    }
    assert.equal(new Set(p.cells.map((c) => `${c.c},${c.r}`)).size, p.cells.length, `${name}: no se cruza`);
    assert.ok(!isDone(p), name);
    assert.equal(p.cells.filter((c) => c.gap).length, spec.put || 0, name);
    for (const d of p.deco) assert.ok(!p.cells.some((c) => c.c === d.c && c.r === d.r), `${name}: adorno fuera de la vía`);
  });
});

test('siempre se puede resolver con lo que hay en la bandeja y girando', () => {
  all((p, spec, name) => {
    const tray = [...p.tray];
    for (const cell of p.cells.filter((c) => c.gap)) {
      const i = tray.indexOf(cell.need);
      assert.ok(i >= 0, `${name}: falta ${cell.need}`);
      const other = tray.find((x) => x !== cell.need);
      if (other) assert.ok(!placePiece(cell, other), `${name}: una pieza que no es no entra`);
      assert.ok(placePiece(cell, tray.splice(i, 1)[0]), name);
    }
    for (const cell of p.cells.filter((c) => c.loose)) {
      let n = 0;
      while (cell.piece !== cell.need) {
        assert.ok(turnCell(cell), name);
        n += 1;
        assert.ok(n < 4, `${name}: girando se arregla`);
      }
      assert.ok(n > 0, `${name}: estaba torcida`);
      assert.ok(!turnCell(cell), `${name}: ya bien puesta, no se estropea`);
    }
    assert.ok(isDone(p), name);
  });
});

test('el tren sigue el camino de punta a punta sin saltos', () => {
  all((p, spec, name) => {
    const pts = pathPoints(p.cells);
    assert.ok(Math.abs(pts[0].x) < 0.01 && Math.abs(pts[pts.length - 1].x - p.cols) < 0.01, name);
    for (let i = 1; i < pts.length; i++) assert.ok(Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y) <= 1.01, name);
  });
});
