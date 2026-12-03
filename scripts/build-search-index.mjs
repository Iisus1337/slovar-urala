/**
 * Собирает поисковый индекс из content/ двумя слоями:
 *  - public/data/search/meta.json — названия, подзаголовки и разделы
 *    (маленький файл, грузится сразу при открытии поиска);
 *  - public/data/search/text/<буква>.json — сниппеты текстов статей,
 *    клиент подгружает их по буквам и догружает в фоне.
 * Дополнительно пишется прежний public/search-index.json — на случай
 * отката клиента и для scripts/import.mjs.
 * Запускается автоматически перед `npm run build` (prebuild),
 * поэтому новые статьи попадают в поиск без ручных действий.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';

const CONTENT = 'content';
const OUT = 'public/data/search';
const TEXT_DIR = path.join(OUT, 'text');
const TEXT_LIMIT = 900;

const plain = (md) =>
  md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** Первая буква заголовка без учёта знаков ударения — имя файла с текстами. */
const letterOf = (title) => {
  const match = title.normalize('NFC').toUpperCase().match(/[А-ЯЁA-Z]/);
  return (match ? match[0] : '_').toLowerCase();
};

const sections = JSON.parse(await fs.readFile(path.join(CONTENT, 'sections.json'), 'utf8'));
const sectionTitles = new Map(sections.map((s) => [s.slug, s.title]));

const dir = path.join(CONTENT, 'entries');
let files = [];
try {
  files = (await fs.readdir(dir)).filter((f) => f.endsWith('.md'));
} catch {
  files = [];
}

const meta = [];
const buckets = new Map();
const legacy = [];

for (const file of files) {
  const slug = file.replace(/\.md$/, '');
  const { data, content } = matter(await fs.readFile(path.join(dir, file), 'utf8'));
  const title = String(data.title || slug);
  const subtitle = data.subtitle ? String(data.subtitle) : '';
  const section = String(data.section || 'other');
  const sectionTitle = sectionTitles.get(section) || 'Словарь';
  const text = plain(content).slice(0, TEXT_LIMIT);

  meta.push({ slug, title, subtitle, section, sectionTitle });
  if (text) {
    const letter = letterOf(title);
    if (!buckets.has(letter)) buckets.set(letter, {});
    buckets.get(letter)[slug] = text;
  }
  legacy.push({ slug, title, subtitle, sectionTitle, text });
}

meta.sort((a, b) => a.title.localeCompare(b.title, 'ru'));

await fs.rm(OUT, { recursive: true, force: true });
await fs.mkdir(TEXT_DIR, { recursive: true });
await fs.writeFile(
  path.join(OUT, 'meta.json'),
  JSON.stringify({ version: 1, count: meta.length, items: meta }),
  'utf8',
);

let textBytes = 0;
for (const [letter, items] of buckets) {
  const body = JSON.stringify(items);
  textBytes += Buffer.byteLength(body, 'utf8');
  await fs.writeFile(path.join(TEXT_DIR, `${letter}.json`), body, 'utf8');
}

await fs.writeFile('public/search-index.json', JSON.stringify(legacy), 'utf8');

console.log(
  `meta.json: ${meta.length} статей (${(
    Buffer.byteLength(JSON.stringify({ version: 1, count: meta.length, items: meta }), 'utf8') / 1024
  ).toFixed(0)} КБ), тексты: ${buckets.size} файлов (${(textBytes / 1024).toFixed(0)} КБ)`,
);
