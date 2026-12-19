// Prepara la carpeta que se publica en la web: solo los archivos del juego.
// Uso: node tools/build.mjs [carpeta destino, por defecto dist]
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PUBLIC = ['index.html', 'manifest.webmanifest', 'sw.js', 'icons', 'js'];

// Lista de archivos que el service worker guarda para jugar sin conexión.
export function listSwFiles(swSource) {
  const block = swSource.match(/const FILES = \[([\s\S]*?)\];/);
  if (!block) throw new Error('sw.js no tiene la lista FILES');
  return [...block[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
}

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

export function buildSite(outDir, stamp) {
  const out = resolve(outDir);
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });
  for (const item of PUBLIC) cpSync(join(ROOT, item), join(out, item), { recursive: true });

  // Versión nueva de la copia sin conexión en cada publicación.
  const swPath = join(out, 'sw.js');
  const sw = readFileSync(swPath, 'utf8');
  if (!sw.includes("const CACHE = 'monstertren-v1';")) throw new Error('sw.js no tiene la línea CACHE esperada');
  writeFileSync(swPath, sw.replace("const CACHE = 'monstertren-v1';", `const CACHE = 'monstertren-${stamp}';`));

  const files = walk(out).map((p) => relative(out, p).split(sep).join('/'));
  const swFiles = listSwFiles(sw).filter((f) => f !== './');
  const missing = swFiles.filter((f) => !files.includes(f));
  const unlisted = files.filter((f) => f.startsWith('js/') && !swFiles.includes(f));
  if (missing.length) throw new Error(`sw.js lista archivos que no existen: ${missing.join(', ')}`);
  if (unlisted.length) throw new Error(`faltan en la lista de sw.js (no irían sin conexión): ${unlisted.join(', ')}`);
  return { files };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const outDir = process.argv[2] || join(ROOT, 'dist');
  const stamp = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
  const { files } = buildSite(outDir, stamp);
  console.log(`${files.length} archivos en ${relative(process.cwd(), resolve(outDir)) || '.'} (copia sin conexión ${stamp})`);
}
