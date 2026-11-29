/**
 * Приводит интерактивные задания (public/exercises/*.html) к палитре сайта:
 *  - перекрашивает литералы цветов в их CSS/JS (синие и фиолетовые градиенты
 *    Bootstrap/Tilda → малахит, медь, бумага, приглушённые служебные цвета);
 *  - подключает общий слой оформления public/exercises/site-theme.css.
 *
 * Скрипт идемпотентен: файлы с маркером slovar-urala-theme пропускаются.
 * Оригиналы сохраняются в .cache/exercises-original/.
 */
import fs from 'node:fs';
import path from 'node:path';

const DIR = 'public/exercises';
const BACKUP = '.cache/exercises-original';
const MARKER = '<!-- slovar-urala-theme -->';

/* Точная карта: фирменные градиенты Tilda/Bootstrap и частые служебные цвета. */
const EXACT = {
  '#667eea': '#1b7a58',
  '#764ba2': '#0d4a37',
  '#5a67d8': '#0d4a37',
  '#7c3aed': '#0d4a37',
  '#4f46e5': '#0d4a37',
  '#4338ca': '#07271c',
  '#6366f1': '#1b7a58',
  '#818cf8': '#2f9d74',
  '#007bff': '#1b7a58',
  '#0056b3': '#0d4a37',
  '#0d6efd': '#1b7a58',
  '#0b5ed7': '#0d4a37',
  '#1f5a96': '#1b7a58',
  '#2c5aa0': '#0d4a37',
  '#28a745': '#2f9d74',
  '#218838': '#1b7a58',
  '#1e7e34': '#1b7a58',
  '#198754': '#2f9d74',
  '#20c997': '#2f9d74',
  '#17a2b8': '#1b7a58',
  '#008000': '#1b7a58',
  '#d4edda': '#e7f2ec',
  '#c3e6cb': '#cfe6da',
  '#d1e7dd': '#e3efe8',
  '#155724': '#0d4a37',
  '#0f5132': '#0d4a37',
  '#e8f5e8': '#eaf3ee',
  '#dc3545': '#b4483c',
  '#c82333': '#96362c',
  '#b02a37': '#96362c',
  '#f8d7da': '#f8e6e2',
  '#f5c6cb': '#f0cfc8',
  '#f1aeb5': '#efd2cb',
  '#721c24': '#7d2f26',
  '#842029': '#7d2f26',
  '#ffc107': '#d9a154',
  '#e0a800': '#b8823a',
  '#ffca2c': '#e0b070',
  '#fff3cd': '#f9eed9',
  '#fff3e0': '#f9eed9',
  '#ffe5e0': '#f8e6e2',
  '#856404': '#7a5a25',
  '#664d03': '#6b5330',
  '#6c757d': '#6c766f',
  '#5a6268': '#3c4a43',
  '#495057': '#3c4a43',
  '#343a40': '#101a15',
  '#e3f2fd': '#eaf3ee',
  '#bbdefb': '#cfe6da',
  '#2196f3': '#1b7a58',
  '#1976d2': '#0d4a37',
  '#e8f5e9': '#eaf3ee',
  '#c8e6c9': '#cfe6da',
  '#4caf50': '#2f9d74',
  '#388e3c': '#1b7a58',
  '#ff6b6b': '#b4483c',
  '#ee5a24': '#a46f3c',
  '#f39c12': '#d9a154',
  '#2ecc71': '#2f9d74',
  '#3498db': '#1b7a58',
  '#9b59b6': '#0d4a37',
  '#34495e': '#101a15',
  '#2c3e50': '#101a15',
  '#ecf0f1': '#f2efe6',
  '#f8f9fa': '#fbf9f3',
  '#fafafa': '#fbf9f3',
  '#f8f9ff': '#f7f4ec',
  '#f0f4ff': '#f2efe6',
  '#eef2ff': '#f2efe6',
  '#f9f7ff': '#f7f4ec',
  '#e9ecef': '#e5dfd1',
  '#dee2e6': '#e5dfd1',
  '#ced4da': '#d3cab6',
  '#adb5bd': '#a9b2ab',
  '#e0e0e0': '#e5dfd1',
};

/* ------------------------------ цветовая математика ----------------------- */

function hexToRgb(hex) {
  let h = hex.slice(1).toLowerCase();
  if (h.length === 3 || h.length === 4) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl([r, g, b]) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return [h * 360, s, l];
}

function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360;
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const conv = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [conv(h + 1 / 3), conv(h), conv(h - 1 / 3)].map((v) => Math.round(v * 255));
}

const toHex = (rgb) => '#' + rgb.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, '0')).join('');

/* Нейтральные оттенки → бумага/графит сайта, цветные → малахит или медь. */
function remapHex(hex) {
  const [r, g, b] = hexToRgb(hex);
  const [h, s, l] = rgbToHsl([r, g, b]);

  if (s < 0.14) {
    if (l > 0.985) return '#ffffff';
    if (l > 0.93) return '#fbf9f3';
    if (l > 0.86) return '#f2efe6';
    if (l > 0.73) return '#e5dfd1';
    if (l > 0.58) return '#a9b2ab';
    if (l > 0.42) return '#6c766f';
    if (l > 0.26) return '#3c4a43';
    return '#101a15';
  }

  let targetHue;
  let maxSat;
  if (h < 18 || h >= 338) {
    targetHue = 8;
    maxSat = 0.5;
  } else if (h < 46) {
    targetHue = 30;
    maxSat = 0.5;
  } else if (h < 76) {
    targetHue = 38;
    maxSat = 0.48;
  } else if (h < 172) {
    targetHue = 157;
    maxSat = 0.5;
  } else if (h < 266) {
    targetHue = 160;
    maxSat = 0.52;
  } else {
    targetHue = 158;
    maxSat = 0.45;
  }

  const sat = Math.min(s, maxSat);
  const light = Math.max(0.08, Math.min(0.94, l));
  return toHex(hslToRgb(targetHue, sat, light));
}

function recolor(text) {
  // 1) точные значения
  text = text.replace(/#[0-9a-fA-F]{3,8}\b/g, (match) => {
    const key = match.toLowerCase();
    if (EXACT[key]) return EXACT[key];
    if (match.length === 4 || match.length === 5 || match.length === 7 || match.length === 9) {
      // с альфа-каналом не трогаем формат, только базовый цвет
      return match;
    }
    return remapHex(match);
  });

  // 2) синий/фиолетовый градиент Tilda в rgba()
  text = text.replace(
    /rgba\(\s*102\s*,\s*126\s*,\s*234\s*,\s*([\d.]+)\s*\)/gi,
    (_m, a) => `rgba(27, 122, 88, ${a})`,
  );
  text = text.replace(
    /rgba\(\s*118\s*,\s*75\s*,\s*162\s*,\s*([\d.]+)\s*\)/gi,
    (_m, a) => `rgba(13, 74, 55, ${a})`,
  );

  // 3) прочие rgb()/rgba() с цветным или серым оттенком
  text = text.replace(/rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*(?:,\s*([\d.]+)\s*)?\)/gi, (match, r, g, b, a) => {
    const rgb = [Number(r), Number(g), Number(b)];
    if (rgb.some((v) => v > 255)) return match;
    const mapped = hexToRgb(remapHex(toHex(rgb)));
    if (a === undefined) return `rgb(${mapped[0]}, ${mapped[1]}, ${mapped[2]})`;
    return `rgba(${mapped[0]}, ${mapped[1]}, ${mapped[2]}, ${a})`;
  });

  return text;
}

/* ---------------------------------- проход -------------------------------- */

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.html'));
fs.mkdirSync(BACKUP, { recursive: true });

let changed = 0;
let skipped = 0;

for (const file of files) {
  const full = path.join(DIR, file);
  const source = fs.readFileSync(full, 'utf8');

  if (source.includes(MARKER)) {
    skipped += 1;
    continue;
  }

  const backupPath = path.join(BACKUP, file);
  if (!fs.existsSync(backupPath)) fs.writeFileSync(backupPath, source);

  let out = recolor(source);

  const link = `\n${MARKER}\n<link rel="stylesheet" href="site-theme.css" />`;

  // Файлы заданий — HTML-фрагменты без <head>/<body>. Ставим тему сразу после
  // последнего блока стилей задания: так её правила идут в каскаде последними.
  const lastStyle = out.lastIndexOf('</style>');
  if (lastStyle !== -1) {
    const cut = lastStyle + '</style>'.length;
    out = out.slice(0, cut) + link + out.slice(cut);
  } else if (out.includes('</head>')) {
    out = out.replace('</head>', `${link}\n</head>`);
  } else {
    out = link + out;
  }

  fs.writeFileSync(full, out);
  changed += 1;
}

console.log(`Заданий обновлено: ${changed}, уже оформлено: ${skipped}, всего: ${files.length}`);
console.log(`Оригиналы: ${BACKUP}`);
