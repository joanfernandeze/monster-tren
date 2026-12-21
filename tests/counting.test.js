import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRng } from '../js/rng.js';
import {
  NUM_LEVELS, TRIP_WAVE, MAX_NUM, numberWord, makeQuestion, makeOptions, questionText, questionLevel, levelOf,
  nextSkill, isLearned, learnedUpTo, ENDINGS, tripEndings, helpCount, GAPS_PER_TRIP,
} from '../js/counting.js';

test('nombres de los números en voz alta', () => {
  assert.equal(numberWord(1), 'uno');
  assert.equal(numberWord(1, 'f'), 'una');
  assert.equal(numberWord(7), 'siete');
  assert.equal(numberWord(16), 'dieciséis');
  assert.equal(numberWord(20), 'veinte');
});

test('los niveles empiezan en 1-3 y llegan al 20; nunca más de 10 cosas para contar', () => {
  assert.equal(NUM_LEVELS[0].max, 3);
  assert.equal(NUM_LEVELS.at(-1).max, MAX_NUM);
  for (let i = 1; i < NUM_LEVELS.length; i++) assert.ok(NUM_LEVELS[i].max >= NUM_LEVELS[i - 1].max);
  for (const L of NUM_LEVELS) {
    assert.ok(L.count <= 10 && L.count <= L.max);
    if (L.types.includes('add')) assert.ok(L.add >= 2 && L.add <= 10);
  }
});

test('la ola del viaje sube y baja, pero el viaje acaba más alto de lo que empieza', () => {
  assert.equal(TRIP_WAVE.length, GAPS_PER_TRIP);
  assert.ok(TRIP_WAVE.at(-1) > TRIP_WAVE[0]);
  assert.equal(questionLevel(0, 0), 0, 'nunca por debajo de 0');
  assert.equal(questionLevel(5.2, 0), 3);
  assert.equal(questionLevel(5.2, 7), 6);
  assert.equal(questionLevel(9.5, 7), NUM_LEVELS.length - 1, 'ni por encima del último');
});

test('la habilidad sube con los aciertos y baja con los fallos, sin salirse', () => {
  let s = 0;
  for (let i = 0; i < 3; i++) s = nextSkill(s, true);
  assert.equal(levelOf(s), 1, 'tres aciertos, un nivel más');
  s = nextSkill(s, false);
  s = nextSkill(s, false);
  assert.equal(levelOf(s), 0);
  assert.equal(nextSkill(0, false), 0);
  assert.ok(nextSkill(9.9, true) < 10);
});

test('cada pregunta tiene 3 piedras distintas y una es la buena, en todos los niveles', () => {
  const rng = createRng(7);
  for (let skill = 0; skill < 10; skill += 0.5) {
    let prev = null;
    for (let i = 0; i < GAPS_PER_TRIP; i++) {
      const q = makeQuestion(rng, { skill, i, prev });
      const L = NUM_LEVELS[q.level];
      assert.ok(L.types.includes(q.type));
      assert.equal(q.options.length, 3);
      assert.equal(new Set(q.options).size, 3);
      assert.ok(q.options.includes(q.answer));
      for (const n of q.options) assert.ok(n >= 1 && n <= MAX_NUM, `${n} fuera de rango`);
      assert.ok(q.answer >= 1 && q.answer <= L.max);
      if (q.type === 'count') assert.ok(q.answer <= L.count && q.thing);
      if (q.type === 'add') {
        assert.equal(q.a + q.b, q.answer);
        assert.ok(q.a >= 1 && q.b >= 1 && q.answer <= L.add);
      }
      if (q.type === 'next') {
        assert.ok(q.seq.length >= 1 && q.seq.length <= 3);
        assert.equal(q.seq.at(-1), q.answer - 1);
      }
      if (prev) assert.ok(q.answer !== prev.answer || L.max <= 1);
      assert.ok(questionText(q).length > 5);
      prev = q;
    }
  }
});

test('al principio solo se busca y se cuenta del 1 al 3 (el reto del final llega al 5)', () => {
  const rng = createRng(3);
  for (let k = 0; k < 50; k++) {
    const q = makeQuestion(rng, { skill: 0, i: k % 5 });
    assert.ok(['find', 'count'].includes(q.type));
    assert.ok(q.answer <= 3);
  }
});

test('la buena no está siempre en el mismo sitio', () => {
  const rng = createRng(11);
  const where = new Set();
  for (let k = 0; k < 30; k++) {
    const q = makeQuestion(rng, { skill: 4, i: k % 8 });
    where.add(q.options.indexOf(q.answer));
  }
  assert.equal(where.size, 3);
});

test('las piedras falsas: cercanas al contar, parecidas al buscar más adelante', () => {
  const rng = createRng(5);
  const opts = makeOptions(rng, 'count', 6, 10, 5);
  for (const n of opts) assert.ok(Math.abs(n - 6) <= 3);
  const find = makeOptions(rng, 'find', 6, 10, 5);
  assert.ok(find.includes(9), 'el 6 se confunde con el 9');
  const early = makeOptions(rng, 'find', 2, 3, 0);
  assert.deepEqual([...early].sort(), [1, 2, 3], 'con 1-3 no hay más donde elegir');
  const big = makeOptions(rng, 'find', 13, 15, 8);
  assert.ok(big.includes(3), 'el 13 se confunde con el 3');
});

test('las frases de las preguntas', () => {
  const vaca = { id: 'vaca', one: 'vaca', many: 'vacas', g: 'f' };
  const oso = { id: 'oso', one: 'osito', many: 'ositos', g: 'm' };
  assert.equal(questionText({ type: 'find', answer: 4 }), '¿Dónde está el cuatro?');
  assert.equal(questionText({ type: 'count', answer: 3, thing: vaca }), '¿Cuántas vacas hay?');
  assert.equal(questionText({ type: 'next', answer: 4, seq: [1, 2, 3] }), 'uno, dos, tres... ¿y después?');
  assert.equal(questionText({ type: 'add', answer: 3, a: 2, b: 1, thing: vaca }), 'Dos vacas y una más, ¿cuántas son?');
  assert.equal(questionText({ type: 'add', answer: 3, a: 1, b: 2, thing: oso }), 'Un osito y dos más, ¿cuántos son?');
  assert.equal(helpCount({ type: 'find', answer: 4 }), null);
  assert.equal(helpCount({ type: 'add', answer: 5 }), 5);
});

test('números aprendidos: 3 aciertos a la primera', () => {
  assert.equal(isLearned({ 4: 2 }, 4), false);
  assert.equal(isLearned({ 4: 3 }, 4), true);
  assert.equal(learnedUpTo({ 1: 3, 2: 5, 3: 3 }, 3), true);
  assert.equal(learnedUpTo({ 1: 3, 3: 3 }, 3), false);
});

test('12 finales distintos y en un viaje no se repiten', () => {
  assert.equal(ENDINGS.length, 12);
  assert.equal(new Set(ENDINGS.map((e) => e.id)).size, 12);
  for (const e of ENDINGS) assert.ok(['sink', 'bounce', 'launch', 'float'].includes(e.motion) && e.say);
  const trip = tripEndings(createRng(1));
  assert.equal(trip.length, GAPS_PER_TRIP);
  assert.equal(new Set(trip).size, GAPS_PER_TRIP);
});
