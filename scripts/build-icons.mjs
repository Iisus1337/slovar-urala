/**
 * Рисует иконки приложения из тех же форм, что app/icon.svg:
 * малахитовый фон, светлые горы и золотая игла. Без внешних библиотек —
 * только zlib из Node.
 *
 * Запуск вручную после правки форм:  node scripts/build-icons.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const OUT = 'public/icons';

const MOUNTAIN = [
  [10, 44],
  [22, 30],
  [30, 39],
  [37, 30],
  [54, 44],
  [54, 50],
  [10, 50],
];
const NEEDLE = [
  [31.5, 16],
  [36.5, 16],
  [38.5, 36],
  [34, 44],
  [29.5, 36],
];

const crcTable = new Int32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const name = Buffer.from(type, 'ascii');
  const sum = Buffer.alloc(4);
  sum.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([length, name, data, sum]);
}

function toPng(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // бит на канал
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function inside(x, y, polygon) {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) result = !result;
  }
  return result;
}

function render(size, inset) {
  const supersample = 2;
  const width = size * supersample;
  const canvas = Buffer.alloc(width * width * 4);
  const scale = (size * (1 - inset * 2)) / 64;
  const offset = (size - 64 * scale) / 2;

  for (let py = 0; py < width; py += 1) {
    for (let px = 0; px < width; px += 1) {
      const fx = px / supersample + 0.25;
      const fy = py / supersample + 0.25;
      const t = (fx / size) * 0.55 + (fy / size) * 0.45;
      let r = Math.round(27 + (7 - 27) * t);
      let g = Math.round(122 + (39 - 122) * t);
      let b = Math.round(88 + (28 - 88) * t);

      const x64 = (fx - offset) / scale;
      const y64 = (fy - offset) / scale;

      if (inside(x64, y64, NEEDLE)) {
        r = 216;
        g = 176;
        b = 114;
      } else if (inside(x64, y64, MOUNTAIN)) {
        r = Math.round(r * 0.62 + 247 * 0.38);
        g = Math.round(g * 0.62 + 244 * 0.38);
        b = Math.round(b * 0.62 + 236 * 0.38);
      }

      const index = (py * width + px) * 4;
      canvas[index] = r;
      canvas[index + 1] = g;
      canvas[index + 2] = b;
      canvas[index + 3] = 255;
    }
  }

  const out = Buffer.alloc(size * size * 4);
  const count = supersample * supersample;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let sy = 0; sy < supersample; sy += 1) {
        for (let sx = 0; sx < supersample; sx += 1) {
          const index = ((y * supersample + sy) * width + (x * supersample + sx)) * 4;
          r += canvas[index];
          g += canvas[index + 1];
          b += canvas[index + 2];
        }
      }
      const index = (y * size + x) * 4;
      out[index] = Math.round(r / count);
      out[index + 1] = Math.round(g / count);
      out[index + 2] = Math.round(b / count);
      out[index + 3] = 255;
    }
  }

  return out;
}

const ICONS = [
  ['icon-192.png', 192, 0.08],
  ['icon-512.png', 512, 0.08],
  ['icon-maskable-512.png', 512, 0.2],
  ['apple-touch-icon.png', 180, 0.1],
];

fs.mkdirSync(OUT, { recursive: true });
for (const [name, size, inset] of ICONS) {
  const file = path.join(OUT, name);
  fs.writeFileSync(file, toPng(size, size, render(size, inset)));
  console.log(`${file}: ${size}×${size}, ${(fs.statSync(file).size / 1024).toFixed(1)} КБ`);
}
