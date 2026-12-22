// Robot que juega misiones enteras en el navegador (solo desarrollo), para ver que ninguna se atasca.
//   const r = await import('/tools/robot.js'); r.mission(5)
// Juega con los mismos toques que un niño; devuelve cómo ha terminado.
const G = () => window.__game;
const S = () => window.__scene();
const dt = 1 / 60;

function tap(x, y) {
  const s = S();
  s.down({ x, y, id: 1 });
  if (S() === s && s.up) s.up({ x, y, id: 1 });
}

const PLAY = {
  // wrong: probabilidad de fallar
  cookie(s, rng, wrong) {
    const d = s.debug();
    if (d.phase !== 'ask') return;
    const list = d.monsters.filter((m) => !m.off && (rng() < wrong ? !m.m.right : m.m.right));
    if (list[0]) tap(list[0].x, G().view.H - 220);
  },
  numbers(s, rng, wrong) {
    const d = s.debug();
    if (d.phase !== 'ask') return;
    const st = d.stones.find((o) => !o.gone && (rng() < wrong ? o.n !== d.q.answer : o.n === d.q.answer));
    if (st) s.key(`Digit${st.n % 10}`, true);
  },
  run(s, rng) {
    const d = s.debug();
    if (d.fork && d.fork.state === 'ask') s.chooseRoute(rng() < 0.5 ? 'up' : 'down');
    s.key(rng() < 0.75 ? 'Space' : 'KeyB', true);
    s.key('Space', false);
    s.key('KeyB', false);
  },
  rails(s, rng, wrong) {
    const d = s.debug();
    if (d.phase !== 'play') return;
    const X = (c) => d.ox + (c.c + 0.5) * d.S;
    const Y = (c) => d.oy + (c.r + 0.5) * d.S;
    const crooked = d.puzzle.cells.find((c) => c.loose && c.piece !== c.need);
    if (crooked) {
      tap(X(crooked), Y(crooked));
      return;
    }
    const gap = d.puzzle.cells.find((c) => c.gap && !c.piece);
    if (!gap) return;
    const free = d.pieces.filter((p) => !p.used);
    const p = free.find((o) => (rng() < wrong ? o.piece !== gap.need : o.piece === gap.need)) || free[0];
    if (p.back) return;
    s.down({ x: p.x, y: p.y, id: 1 });
    s.move({ x: X(gap), y: Y(gap) + d.S * 0.12, id: 1 });
    s.up({ x: X(gap), y: Y(gap) + d.S * 0.12, id: 1 });
  },
};

// Juega la parada i hasta los premios. Devuelve { ok, kind, secs, bits, coins } o dónde se atascó.
export function mission(i, { wrong = 0.2, max = 400, seed = 7 } = {}) {
  let a = seed;
  const rng = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  G().level = i;
  G().lastResult = null;
  const kind = ['run', 'cookie', 'numbers', 'rails'][i % 4];
  const coins = G().store.state.coins;
  G().go(kind, {});
  const scene = S();
  let t = 0;
  while (t < max) {
    if (scene.shell && scene.shell() === 'card') {
      for (let k = 0; k < 30; k++) scene.update(dt);
      tap(500, 300);
    }
    scene.update(dt);
    t += dt;
    if (S() !== scene) return { ok: true, i, kind, secs: Math.round(t), bits: G().lastResult && G().lastResult.bits, coins: G().store.state.coins - coins };
    if (Math.round(t * 60) % 40 === 0) PLAY[kind](scene, rng, wrong);
  }
  return { ok: false, i, kind, debug: JSON.stringify(scene.debug()).slice(0, 500) };
}
