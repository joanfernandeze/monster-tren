import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODES, MODE_HELP, ROUNDS, missionModes, makeRound, fits, questionOf, yumText, yuckText, MAX_CHIPS } from '../js/cookies.js';
import { createRng } from '../js/rng.js';

test('en todas las rondas hay un solo monstruo que quiere la galleta', () => {
  for (const mode of MODES) {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = createRng(seed);
      let prev = null;
      for (let i = 0; i < ROUNDS; i++) {
        const r = makeRound(rng, mode, { i, w: MODES.indexOf(mode), n: i % 4 === 3 ? 2 : 3, prev });
        const name = `${mode} semilla ${seed} ronda ${i}`;
        assert.ok(r.monsters.length >= 2 && r.monsters.length <= (i % 4 === 3 ? 2 : 3), name); // los tamaños empiezan con dos
        assert.equal(r.monsters.filter((m) => m.right).length, 1, name);
        for (const m of r.monsters) assert.equal(!!fits(r, m), !!m.right, `${name}: ${JSON.stringify(m)}`);
        if (prev) assert.notEqual(r.key, prev.key, `${name}: no se repite la misma galleta`);
        assert.ok(questionOf(r) && yumText(r) && yuckText(r, r.monsters[0]), name);
        if (mode === 'count') assert.ok(r.cookie.chips >= 1 && r.cookie.chips <= MAX_CHIPS, name);
        prev = r;
      }
    }
  }
});

test('cada mundo tiene su reto y repasa los anteriores', () => {
  assert.equal(MODES.length, 8);
  for (const m of MODES) assert.ok(MODE_HELP[m], m);
  for (let w = 0; w < 8; w++) {
    const list = missionModes(createRng(w + 1), w);
    assert.equal(list.length, ROUNDS);
    assert.ok(list.filter((m) => m === MODES[w]).length >= ROUNDS / 2, `mundo ${w + 1}: manda lo nuevo`);
    for (const m of list) assert.ok(MODES.indexOf(m) <= w, 'solo cosas ya vistas');
    assert.equal(list[0], MODES[w], 'empieza por lo que explica el cartel');
  }
});
