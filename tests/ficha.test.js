import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

// Lo que Google Play no deja pasar: longitudes de los textos y tamaños de las imágenes.
const section = (text, title) => text.split(/^## /m).find((s) => s.startsWith(title)).split('\n').slice(1).join('\n').trim();

function pngSize(file) {
  const b = readFileSync(file);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), alpha: b[25] === 6 || b[25] === 4, bytes: b.length };
}

function jpgSize(file) {
  const b = readFileSync(file);
  for (let i = 2; i < b.length;) {
    const mark = b[i + 1];
    if (mark >= 0xc0 && mark <= 0xc2) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7), bytes: b.length };
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(file);
}

for (const lang of ['es', 'en']) {
  test(`ficha de la tienda (${lang}): textos dentro de los límites`, () => {
    const t = readFileSync(`docs/google-play/${lang}/ficha.md`, 'utf8');
    const name = section(t, 'Nombre');
    const short = section(t, 'Descripción breve');
    assert.ok(name.length <= 30, `${name.length}: ${name}`);
    assert.ok(short.length <= 80, `${short.length}: ${short}`);
    assert.ok(section(t, 'Descripción completa').length <= 4000);
    assert.ok(section(t, 'Novedades').length <= 500);
    assert.doesNotMatch(name + short, /gratis|free|mejor|best|nuevo|\bnew\b|\p{Extended_Pictographic}/iu);
  });

  test(`gráficos de la tienda (${lang}): tamaños que pide Google Play`, () => {
    const head = pngSize(`docs/google-play/${lang}/cabecera-1024x500.png`);
    assert.deepEqual([head.w, head.h, head.alpha], [1024, 500, false]);
    for (const [kind, size] of [['movil', [1920, 1080]], ['tablet', [1920, 1200]]]) {
      for (let i = 1; i <= 6; i++) {
        const s = jpgSize(`docs/google-play/${lang}/${kind}-${i}.jpg`);
        assert.deepEqual([s.w, s.h, s.bytes < 8e6], [...size, true]);
      }
    }
  });
}

test('icono de la tienda: 512 x 512, menos de 1 MB', () => {
  const i = pngSize('docs/google-play/icono-512.png');
  assert.deepEqual([i.w, i.h, i.bytes < 1024 * 1024], [512, 512, true]);
});

test('la política de privacidad está en los dos idiomas, y la zona de padres enlaza a ellas', () => {
  const code = readFileSync('js/scenes/parents.js', 'utf8');
  for (const f of ['privacidad.html', 'privacy.html']) {
    assert.ok(existsSync(f));
    assert.ok(code.includes(`/${f}`), f);
  }
});
