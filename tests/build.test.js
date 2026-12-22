import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildSite, listSwFiles } from '../tools/build.mjs';

function withBuild(fn) {
  const out = mkdtempSync(join(tmpdir(), 'monstertren-build-'));
  try {
    const result = buildSite(out, 'prueba123');
    fn(out, result);
  } finally {
    rmSync(out, { recursive: true, force: true });
  }
}

test('la build copia la página, el manifiesto, el service worker, los iconos y todo el código', () => {
  withBuild((out) => {
    for (const f of ['index.html', 'manifest.webmanifest', 'sw.js', 'icons/icon-180.png', 'js/main.js', 'js/scenes/run.js']) {
      assert.ok(existsSync(join(out, f)), f);
    }
  });
});

test('la build no publica documentos, pruebas ni herramientas', () => {
  withBuild((out) => {
    for (const f of ['docs', 'tests', 'tools', 'package.json', '.claude']) {
      assert.ok(!existsSync(join(out, f)), f);
    }
  });
});

test('cada archivo que guarda el service worker existe en la build', () => {
  withBuild((out) => {
    for (const f of listSwFiles(readFileSync(join(out, 'sw.js'), 'utf8'))) {
      if (f !== './') assert.ok(existsSync(join(out, f)), f);
    }
  });
});

test('todo el código va en la copia sin conexión', () => {
  withBuild((out, { files }) => {
    const listed = listSwFiles(readFileSync(join(out, 'sw.js'), 'utf8'));
    for (const f of files) if (f.startsWith('js/') || f.startsWith('icons/')) assert.ok(listed.includes(f), f);
  });
});

test('el service worker de la build lleva una versión nueva de la copia guardada', () => {
  withBuild((out) => {
    const sw = readFileSync(join(out, 'sw.js'), 'utf8');
    assert.match(sw, /const CACHE = 'monstertren-prueba123';/);
  });
});

test('la build devuelve la lista de archivos copiados', () => {
  withBuild((out, result) => {
    assert.ok(result.files.includes('index.html'));
    assert.ok(result.files.length >= 25);
  });
});

test('la página publicada pide todos los módulos a la vez', () => {
  withBuild((out, { files }) => {
    const html = readFileSync(join(out, 'index.html'), 'utf8');
    const asked = [...html.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual([...asked].sort(), files.filter((f) => /^js\/.*\.js$/.test(f) && f !== 'js/main.js').sort());
  });
});
