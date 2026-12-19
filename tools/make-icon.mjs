// Genera los iconos PNG de la app sin dependencias: npm run icons
import { writeFileSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(size, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  const row = size * 4 + 1;
  const raw = Buffer.alloc(row * size);
  for (let y = 0; y < size; y++) rgba.copy(raw, y * row + 1, y * size * 4, (y + 1) * size * 4);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const inRect = (x0, y0, x1, y1) => (u, v) => u >= x0 && u <= x1 && v >= y0 && v <= y1;
const inCircle = (cx, cy, r) => (u, v) => (u - cx) ** 2 + (v - cy) ** 2 <= r * r;
const wheel = (cx, cy) => [
  [inCircle(cx, cy, 0.16), '#212121'],
  [inCircle(cx, cy, 0.09), '#b0bec5'],
  [inCircle(cx, cy, 0.04), '#ffd54f'],
];

// Formas en coordenadas 0..1 (y hacia abajo); gana la última que contiene el punto.
const SHAPES = [
  [() => true, '#4fc3f7'],
  [inRect(0, 0.84, 1, 1), '#8d6e63'],
  [inRect(0, 0.82, 1, 0.86), '#7cb342'],
  [inRect(0.62, 0.16, 0.74, 0.34), '#37474f'],
  [inRect(0.59, 0.13, 0.77, 0.18), '#ffd54f'],
  [inRect(0.44, 0.32, 0.84, 0.56), '#e53935'],
  [inRect(0.16, 0.22, 0.46, 0.56), '#c62828'],
  [inRect(0.21, 0.28, 0.41, 0.4), '#b3e5fc'],
  [inRect(0.12, 0.54, 0.88, 0.61), '#37474f'],
  ...wheel(0.31, 0.7),
  ...wheel(0.71, 0.7),
];

function colorAt(u, v) {
  let color = SHAPES[0][1];
  for (const [test, c] of SHAPES) if (test(u, v)) color = c;
  return hex(color);
}

function render(size) {
  const buf = Buffer.alloc(size * size * 4);
  const ss = 3; // submuestreo para suavizar los bordes
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < ss; sy++) {
        for (let sx = 0; sx < ss; sx++) {
          const [cr, cg, cb] = colorAt((x + (sx + 0.5) / ss) / size, (y + (sy + 0.5) / ss) / size);
          r += cr;
          g += cg;
          b += cb;
        }
      }
      const i = (y * size + x) * 4;
      const n = ss * ss;
      buf[i] = Math.round(r / n);
      buf[i + 1] = Math.round(g / n);
      buf[i + 2] = Math.round(b / n);
      buf[i + 3] = 255;
    }
  }
  return buf;
}

mkdirSync('icons', { recursive: true });
for (const size of [180, 192, 512]) {
  writeFileSync(`icons/icon-${size}.png`, encodePng(size, render(size)));
  console.log(`icons/icon-${size}.png`);
}
