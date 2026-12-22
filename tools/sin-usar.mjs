// Revisión rápida del código (solo desarrollo): nombres importados que no existen o que no se usan.
// Uso: node tools/sin-usar.mjs
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';

const files = [];
(function walk(dir) {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js')) files.push(p);
  }
})('js');

const src = new Map(files.map((f) => [resolve(f), readFileSync(f, 'utf8')]));
let bad = 0;
const say = (...a) => {
  bad += 1;
  console.log(...a);
};
for (const [file, text] of src) {
  const names = new Set();
  for (const m of text.matchAll(/^import\s+\{([^}]*)\}\s+from\s+'([^']+)';/gms)) {
    const target = src.get(resolve(dirname(file), m[2]));
    if (!target) {
      say(file, 'importa un archivo que no existe:', m[2]);
      continue;
    }
    for (const part of m[1].split(',').map((s) => s.trim()).filter(Boolean)) {
      const [orig, as] = part.split(/\s+as\s+/);
      const name = as || orig;
      names.add(name);
      const has = new RegExp(`export\\s+(?:async\\s+)?(?:function\\*?|const|let|class)\\s+${orig}\\b`).test(target)
        || new RegExp(`export\\s*\\{[^}]*\\b${orig}\\b[^}]*\\}`).test(target);
      if (!has) say(file, 'importa algo que no existe:', orig, 'de', m[2]);
      const uses = text.split(new RegExp(`(?<![\\w$]|[^.]\\.)${name}(?![\\w$])`)).length - 1;
      if (uses < 2) say(file, 'no usa', name);
    }
  }
  // Funciones de otros módulos usadas sin importar.
  const code = text.replace(/\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
  for (const m of code.matchAll(/(?<![\w$.])([a-z]\w+)\(/g)) {
    const n = m[1];
    if (names.has(n)) continue;
    if (new RegExp(`(?:function|const|let|var)\\s+${n}\\b|[{,(]\\s*${n}\\s*[,})=:]|\\b${n}\\s*\\([^)]*\\)\\s*\\{|\\b${n}\\s*=[^=]|^\\s*(?:let|const)[^;]*\\b${n}\\b`, 'm').test(code)) continue;
    const from = [...src].find(([f, t]) => f !== file && new RegExp(`export\\s+(?:function|const)\\s+${n}\\b`).test(t));
    if (from) say(file, 'usa sin importar:', n);
  }
}
console.log(bad ? `${bad} avisos` : 'Todo bien');
process.exitCode = bad ? 1 : 0;
