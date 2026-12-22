import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

// Un nombre mal importado solo falla al llegar a esa pantalla: mejor saberlo antes.
test('todo lo que se importa existe y se usa', () => {
  let out = '';
  try {
    out = execFileSync(process.execPath, ['tools/sin-usar.mjs'], { encoding: 'utf8' });
  } catch (e) {
    out = e.stdout;
  }
  assert.equal(out.trim(), 'Todo bien');
});
