// Iconos y gráficos de la tienda, dibujados con el motor del juego.
// 1. node tools/graficos.mjs            (sirve el juego en http://localhost:8137 y espera las imágenes)
// 2. abrir http://localhost:8137/tools/lienzo.html en un navegador: dibuja y manda los iconos y la cabecera
// 3. las capturas de la ficha: ver tools/capturas.js
// Cada imagen llega por POST /guardar/<nombre>.png y se guarda en su sitio, reducida con ffmpeg.
import { createServer } from 'node:http';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TMP = mkdtempSync(join(tmpdir(), 'graficos-'));
const RES = join(ROOT, 'android/app/src/main/res');
const STORE = join(ROOT, 'docs/google-play');
const DENSITIES = [['mdpi', 1], ['hdpi', 1.5], ['xhdpi', 2], ['xxhdpi', 3], ['xxxhdpi', 4]];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

const resize = (from, to, w, h, format) => {
  mkdirSync(dirname(to), { recursive: true });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', from, '-vf', `scale=${w}:${h}:flags=lanczos`, '-pix_fmt', format, to]);
};

function save(name, file) {
  if (name === 'icono') {
    for (const size of [180, 192, 512]) resize(file, join(ROOT, `icons/icon-${size}.png`), size, size, 'rgb24');
    resize(file, join(STORE, 'icono-512.png'), 512, 512, 'rgba');
    for (const [d, k] of DENSITIES) resize(file, join(RES, `mipmap-${d}/ic_launcher.png`), 48 * k, 48 * k, 'rgba');
  } else if (['foreground', 'background', 'monochrome'].includes(name)) {
    for (const [d, k] of DENSITIES) resize(file, join(RES, `mipmap-${d}/ic_launcher_${name}.png`), 108 * k, 108 * k, 'rgba');
  } else if (name.includes('cabecera')) {
    resize(file, join(STORE, `${name}.png`), 1024, 500, 'rgb24');
  } else {
    // Capturas («es/movil-1»): a JPEG, que ocupa mucho menos
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', file, '-q:v', '3', '-pix_fmt', 'yuvj444p', join(STORE, `${name}.jpg`)]);
  }
}

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const m = path.match(/^\/guardar\/((?:es\/|en\/)?[\w-]+)\.png$/);
  if (req.method === 'POST' && m) {
    const parts = [];
    req.on('data', (d) => parts.push(d));
    req.on('end', () => {
      try {
        const file = join(TMP, `${m[1].replace('/', '_')}.png`);
        writeFileSync(file, Buffer.concat(parts));
        save(m[1], file);
        console.log('guardada', m[1]);
        res.end('ok');
      } catch (e) {
        console.error(e.message);
        res.writeHead(500).end(e.message);
      }
    });
    return;
  }
  const file = normalize(join(ROOT, path === '/' ? 'index.html' : path));
  if (!file.startsWith(ROOT) || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
  res.end(readFileSync(file));
}).listen(8137, '127.0.0.1', () => console.log('Abre http://localhost:8137/tools/lienzo.html'));
