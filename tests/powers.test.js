import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POWER, STYLES, TRAIN_POWER, powerOf, placeStars } from '../js/powers.js';
import { TRAINS } from '../js/trains.js';
import { generateTrack, itemReach } from '../js/track.js';
import { TRACK } from '../js/config.js';
import { GADGET_KINDS } from '../js/track.js';
import { createRng } from '../js/rng.js';

test('cada tren tiene un superpoder de un tipo que existe', () => {
  for (const t of TRAINS) {
    assert.ok(TRAIN_POWER[t.id], t.id);
    const p = powerOf(t.id);
    assert.ok(['blast', 'fly', 'magnet', 'shield'].includes(p.kind), t.id);
    assert.ok(p.say && p.color && p.sound, t.id);
  }
  assert.deepEqual(Object.keys(TRAIN_POWER).sort(), TRAINS.map((t) => t.id).sort());
  for (const kind of ['blast', 'fly', 'magnet', 'shield']) assert.ok(Object.values(STYLES).some((s) => s.kind === kind), kind);
});

test('por la vía hay estrellas de sobra para usar el poder varias veces, y en sitios libres', () => {
  for (let seed = 1; seed <= 100; seed++) {
    const track = generateTrack(createRng(seed), TRACK, { difficulty: seed / 100, kinds: GADGET_KINDS });
    const stars = placeStars(track, itemReach);
    assert.ok(stars.length >= POWER.charge * 2, `semilla ${seed}: ${stars.length} estrellas`);
    for (const st of stars) {
      for (const it of track.items) {
        if (it.kind === 'coin') continue;
        assert.ok(st.x <= it.x - 260 || st.x >= it.x + itemReach(it) + 120, `semilla ${seed}: estrella en ${st.x} sobre ${it.kind}`);
      }
      assert.ok(st.x < track.bossX - 1000);
    }
  }
});
