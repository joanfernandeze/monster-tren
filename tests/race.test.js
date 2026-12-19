import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RACE, createRace, updateRace } from '../js/race.js';

const TRACK = { bossX: 43100 };

// Simula la carrera con un tren a velocidad v que se queda parado wait segundos en stopAt.
function run(v, { stopAt = Infinity, wait = 0 } = {}) {
  const race = createRace(TRACK, 'bala');
  let px = 0;
  let waited = 0;
  const events = [];
  for (let i = 0; i < 60 * 300 && race.state === 'on'; i++) {
    const dt = 1 / 60;
    if (px >= stopAt && waited < wait) waited += dt;
    else px += v * dt;
    const ev = updateRace(race, dt, { playerX: px });
    if (ev) events.push(ev);
  }
  return { race, events };
}

test('sin fallos, el tren gana la carrera', () => {
  const { race, events } = run(420);
  assert.equal(race.state, 'won');
  assert.equal(events.at(-1), 'won');
});

test('si se queda parado mucho rato cerca del final, el rival gana', () => {
  assert.equal(run(420, { stopAt: 36000, wait: 15 }).race.state, 'lost');
  assert.equal(run(420, { stopAt: 36000, wait: 1 }).race.state, 'won', 'un momento parado no pasa nada');
});

test('el rival no se escapa: si va muy por delante, afloja (fuera del último tramo)', () => {
  const race = createRace(TRACK, 'bala');
  for (let i = 0; i < 60 * 40; i++) updateRace(race, 1 / 60, { playerX: 0 });
  assert.ok(race.speed < RACE.speed);
  assert.ok(race.x < 40 * RACE.speed);
});

test('mientras el tren recoge viajeros, el rival también para', () => {
  const race = createRace(TRACK, 'bala');
  for (let i = 0; i < 120; i++) updateRace(race, 1 / 60, { playerX: 0, paused: true });
  assert.ok(race.x < 5);
});

test('los adelantamientos se cuentan una vez (sin parpadeos cuando van a la par)', () => {
  const race = createRace(TRACK, 'bala');
  const events = [];
  let px = 0;
  for (let i = 0; i < 60 * 20; i++) {
    px = race.x + Math.sin(i / 10) * 60; // casi a la par
    const ev = updateRace(race, 1 / 60, { playerX: px });
    if (ev) events.push(ev);
  }
  assert.equal(events.length, 0);
  updateRace(race, 1 / 60, { playerX: race.x + 400 });
  assert.equal(race.lead, 'player');
});
