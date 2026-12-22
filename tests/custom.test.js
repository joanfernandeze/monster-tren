import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PAINTS, STICKERS, MAX_STICKERS, emptyCustom, paintPiece, addSticker, removeSticker,
  pieceAt, stickerAt, sanitizeCustom, shade,
} from '../js/custom.js';
import { getTrain } from '../js/trains.js';

const train = getTrain('vapor');
const byId = (id) => train.pieces.find((p) => p.id === id);

test('9 colores de pintura y 6 pegatinas', () => {
  assert.equal(PAINTS.length, 9);
  assert.equal(new Set(PAINTS).size, 9);
  assert.deepEqual(STICKERS, ['star', 'rayo', 'corazon', 'llama', 'ojos', 'sonrisa']);
});

test('pintar una pieza y borrarla con la goma', () => {
  const a = paintPiece(emptyCustom(), 'cuerpo', PAINTS[4]);
  assert.equal(a.colors.cuerpo, PAINTS[4]);
  const b = paintPiece(a, 'cuerpo', null);
  assert.equal('cuerpo' in b.colors, false);
  assert.equal(a.colors.cuerpo, PAINTS[4], 'no cambia el original');
  assert.equal(paintPiece(a, 'cuerpo', '#123456'), a, 'un color fuera de la paleta no se usa');
});

test('como mucho 10 pegatinas: al pasar, se va la más antigua', () => {
  let c = emptyCustom();
  for (let i = 0; i < 12; i++) c = addSticker(c, { kind: 'star', piece: 'cuerpo', x: i, y: 0 });
  assert.equal(c.stickers.length, MAX_STICKERS);
  assert.equal(c.stickers[0].x, 2);
  c = removeSticker(c, 0);
  assert.equal(c.stickers.length, 9);
  assert.equal(c.stickers[0].x, 3);
});

test('pieceAt encuentra la pieza de encima: rueda, cuerpo, vagón; fuera, nada', () => {
  const wheel = train.pieces.find((p) => p.type === 'wheel');
  assert.equal(pieceAt(train, wheel.x, wheel.y).id, wheel.id);
  const body = byId('cuerpo');
  assert.equal(pieceAt(train, body.x, body.y).id, 'cuerpo');
  const wagon = train.pieces.find((p) => p.type === 'wagon');
  assert.equal(pieceAt(train, wagon.x, wagon.y - wagon.h * 0.3).id, wagon.id);
  assert.equal(pieceAt(train, 5000, 5000), null);
});

test('stickerAt pega la pegatina a su pieza, medida desde el centro', () => {
  const body = byId('cuerpo');
  assert.deepEqual(stickerAt(train, 'corazon', body.x + 20, body.y - 10), { kind: 'corazon', piece: 'cuerpo', x: 20, y: -10 });
  assert.equal(stickerAt(train, 'corazon', 5000, 0), null);
});

test('al cargar se quitan colores, pegatinas y piezas que no valen', () => {
  const raw = {
    colors: { cuerpo: PAINTS[0], inventada: PAINTS[1], cabina: 'rgb(1,2,3)' },
    stickers: [
      { kind: 'star', piece: 'cuerpo', x: 10, y: 5 },
      { kind: 'dragon', piece: 'cuerpo', x: 0, y: 0 },
      { kind: 'ojos', piece: 'nada', x: 0, y: 0 },
      { kind: 'rayo', piece: 'cuerpo', x: 'a', y: 0 },
      { kind: 'llama', piece: 'cuerpo', x: 99999, y: -99999 },
      null,
    ],
  };
  const c = sanitizeCustom(raw, train);
  assert.deepEqual(c.colors, { cuerpo: PAINTS[0] });
  assert.equal(c.stickers.length, 2);
  const body = byId('cuerpo');
  assert.deepEqual(c.stickers[1], { kind: 'llama', piece: 'cuerpo', x: body.w / 2, y: -body.h / 2 });
  assert.deepEqual(sanitizeCustom('basura', train), emptyCustom());
  const many = { stickers: Array.from({ length: 15 }, (_, i) => ({ kind: 'star', piece: 'cuerpo', x: i, y: 0 })) };
  assert.equal(sanitizeCustom(many, train).stickers.length, MAX_STICKERS);
});

test('shade aclara y oscurece', () => {
  assert.equal(shade('#000000', 1), '#ffffff');
  assert.equal(shade('#ffffff', -1), '#000000');
  assert.equal(shade('#e53935', 0), '#e53935');
  assert.match(shade('#1e88e5', -0.35), /^#[0-9a-f]{6}$/);
});

test('las pegatinas brillantes son las de siempre en oro, y solo salen si se ha apoyado el juego', async () => {
  const { SHINY_STICKERS, stickersOf, hatsOf } = await import('../js/support.js');
  for (const k of SHINY_STICKERS) assert.ok(STICKERS.includes(k.replace('oro_', '')), k);
  const s = { gifts: ['pez', 'corona'], support: [] };
  assert.deepEqual([stickersOf(s), hatsOf(s)], [['pez'], ['corona']]);
  s.support = ['cafe_grande'];
  assert.deepEqual([stickersOf(s), hatsOf(s)], [['pez', ...SHINY_STICKERS], ['corona', 'oro']]);
});
