/**
 * Бюджет проекта — 25 МиБ на файл (лимит GitHub Pages выше, но тяжёлые файлы
 * медленно отдаются посетителям). Проверяем public/ до сборки, чтобы деплой
 * не падал с непонятной ошибкой.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const LIMIT = 25 * 1024 * 1024;
const root = 'public';

const files = [];
async function walk(dir) {
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full);
    else if (entry.isFile()) files.push(full);
  }
}
await walk(root);

const tooBig = [];
let total = 0;
for (const file of files) {
  const { size } = await fs.stat(file);
  total += size;
  if (size > LIMIT) tooBig.push([file, size]);
}

if (tooBig.length) {
  console.error('\nФайлы больше 25 МиБ — превышают бюджет проекта:');
  for (const [file, size] of tooBig) {
    console.error(`  ${file} — ${(size / 1048576).toFixed(1)} МБ`);
  }
  console.error('\nСожмите: npm run compress-hero (для фонового видео).\n');
  process.exit(1);
}

console.log(
  `public/: ${files.length} файлов, ${(total / 1048576).toFixed(1)} МБ, максимум ${(
    Math.max(...(await Promise.all(files.map(async (f) => (await fs.stat(f)).size)))) / 1048576
  ).toFixed(1)} МБ — в бюджет 25 МиБ на файл укладывается`,
);
