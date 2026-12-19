import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, parseTrack, noteFreq } from '../js/audio.js';

test('noteFreq: el la central es 440 y se puede transportar', () => {
  assert.equal(noteFreq('A4'), 440);
  assert.ok(Math.abs(noteFreq('C5') - 523.25) < 0.01);
  assert.ok(Math.abs(noteFreq('A4', 12) - 880) < 1e-9);
  assert.equal(noteFreq('-'), null);
  assert.equal(noteFreq('.'), null);
});

test('las canciones solo tienen notas válidas, y melodía y bajo van a la par', () => {
  for (const [name, song] of Object.entries(SONGS)) {
    const mel = parseTrack(song.melody);
    const bass = parseTrack(song.bass);
    assert.equal(mel.length % 8, 0, name);
    assert.equal(mel.length, bass.length, name);
    for (const n of [...mel, ...bass]) assert.ok(n === '-' || n === '.' || noteFreq(n), `${name}: ${n}`);
    assert.notEqual(mel[0], '-', name);
    assert.ok(/^[kshx.]+$/.test(song.drums), name);
    assert.ok(song.bpm >= 80 && song.bpm <= 180, name);
  }
  for (const name of ['menu', 'run', 'mini']) assert.ok(name in SONGS);
});
