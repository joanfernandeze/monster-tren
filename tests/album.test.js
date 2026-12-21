import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STICKERS, STICKER_IDS, earnedStickers, stickerProgress, emptyStats } from '../js/album.js';
import { defaultState, addStats, checkAlbum, sanitize, completeLevel } from '../js/save.js';
import { MAP_WORLDS } from '../js/levels.js';

test('el álbum tiene 30 cromos con id único, frase y meta', () => {
  assert.equal(STICKERS.length, 30);
  assert.equal(new Set(STICKER_IDS).size, 30);
  for (const st of STICKERS) {
    assert.ok(st.say && st.goal >= 1 && st.icon, st.id);
    assert.ok(st.value(defaultState()) < st.goal, `${st.id} no se tiene al empezar`);
  }
  assert.equal(STICKERS.filter((st) => st.icon === 'boss').length, MAP_WORLDS.length);
});

test('al principio no hay cromos; se ganan haciendo cosas', () => {
  let s = defaultState();
  assert.deepEqual(earnedStickers(s), []);
  s = addStats(s, { cars: 12, eggs: 1, bosses: ['bear'], worlds: ['campo', 'bosque'] });
  s = addStats(s, { cars: 3, bosses: ['bear', 'truck'] });
  assert.equal(s.stats.cars, 15);
  assert.deepEqual(s.stats.bosses, ['bear', 'truck']);
  const res = checkAlbum(s);
  assert.deepEqual(res.fresh.sort(), ['coches10', 'huevo1', 'jefe_bear', 'jefe_truck'].sort());
  assert.deepEqual(checkAlbum(res.state).fresh, [], 'ya pegados no vuelven a salir');
  assert.equal(stickerProgress(res.state, STICKERS.find((st) => st.id === 'coches50')), 15);
});

test('los cromos del mapa y de los trenes salen del progreso guardado', () => {
  let s = completeLevel(defaultState(), 0, 7);
  s = { ...s, unlocked: ['vapor', 'bala', 'arana', 'gigante', 'rayo'] };
  const fresh = checkAlbum(s).fresh;
  assert.ok(fresh.includes('primera'));
  assert.ok(fresh.includes('trenes5'));
});

test('lo guardado del álbum se valida al cargar', () => {
  const s = sanitize({ stats: { cars: 5, eggs: -2, boxes: 1.5, bosses: ['bear', 'dragon'], worlds: ['mar', 'luna'] }, album: ['coches10', 'nada', 'coches10'] }, ['vapor']);
  assert.deepEqual(s.stats, { ...emptyStats(), cars: 5, bosses: ['bear'], worlds: ['mar'] });
  assert.deepEqual(s.album, ['coches10']);
});

test('los cromos del Tren de los Números', async () => {
  const { answerNumber, finishTrip } = await import('../js/save.js');
  let s = finishTrip(defaultState());
  for (let n = 1; n <= 5; n++) for (let k = 0; k < 3; k++) s = answerNumber(s, { answer: n, correct: true, first: true });
  const fresh = checkAlbum(s).fresh;
  assert.ok(fresh.includes('viajenum'));
  assert.ok(fresh.includes('num5'));
  assert.ok(fresh.includes('racha10'), '15 aciertos seguidos');
  assert.ok(!fresh.includes('num10'));
});
