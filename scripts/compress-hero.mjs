/**
 * Пересжимает фоновое видео главной под лимит Cloudflare Pages (25 МиБ на файл).
 * Нужен после `npm run fetch-media`, который скачивает исходник с Tilda.
 *
 *   npm i --no-save ffmpeg-static
 *   npm run compress-hero
 *
 * Исходный файл не перезаписывается: он копируется в .cache/hero-original.mp4.
 */
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';

let ffmpeg;
try {
  ({ default: ffmpeg } = await import('ffmpeg-static'));
} catch {
  console.error('Нет ffmpeg-static. Установите: npm i --no-save ffmpeg-static');
  process.exit(1);
}

const source = 'public/video/hero.mp4';
const backup = '.cache/hero-original.mp4';
const target = 'public/video/hero.mp4';

const exists = async (file) =>
  fs.access(file).then(
    () => true,
    () => false,
  );

// исходник сохраняем один раз, чтобы повторный запуск сжимал то же самое
if (!(await exists(backup))) {
  await fs.mkdir('.cache', { recursive: true });
  await fs.copyFile(source, backup);
  console.log(`исходник сохранён: ${backup}`);
}

const args = [
  '-y',
  '-hide_banner',
  '-loglevel', 'error',
  '-i', backup,
  '-an',
  '-vf', 'scale=-2:720',
  '-c:v', 'libx264',
  '-profile:v', 'main',
  '-preset', 'slow',
  '-crf', '30',
  '-pix_fmt', 'yuv420p',
  '-movflags', '+faststart',
  target,
];

await new Promise((resolve, reject) => {
  const proc = spawn(ffmpeg, args, { stdio: 'inherit' });
  proc.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`))));
});

const { size } = await fs.stat(target);
console.log(`готово: ${target} — ${(size / 1048576).toFixed(1)} МБ`);
