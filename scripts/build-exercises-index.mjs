/**
 * Собирает public/data/exercises.json — список интерактивных заданий для
 * конструктора уроков. Заголовки те же, что и на сайте: без служебных эмодзи,
 * описания и сами задания не меняются. Запускается перед сборкой (prebuild).
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const contentDir = path.join(root, 'content');

/** Убирает эмодзи и служебные символы в начале заголовка (как lib/content.ts). */
const cleanTitle = (title) => title.replace(/^[^\p{L}\p{N}]+/u, '').trim();

function groupOf(slug) {
  if (slug.startsWith('leksika')) return 'leksika';
  if (slug.startsWith('grammatica') || slug.startsWith('gzad')) return 'grammatica';
  return 'lessons';
}

const GROUP_TITLES = {
  grammatica: 'Грамматика',
  leksika: 'Лексика',
  lessons: 'Разработанные уроки',
};

const list = JSON.parse(fs.readFileSync(path.join(contentDir, 'exercises.json'), 'utf8'));

const seen = new Set();
const items = [];
for (const exercise of list) {
  const slug = String(exercise.slug || '');
  if (!slug || seen.has(slug)) continue;
  seen.add(slug);
  const group = groupOf(slug);
  items.push({
    slug,
    title: cleanTitle(String(exercise.title || slug)),
    descr: exercise.descr ? String(exercise.descr) : '',
    group,
    groupTitle: GROUP_TITLES[group],
  });
}

items.sort(
  (a, b) =>
    a.group.localeCompare(b.group) || a.title.localeCompare(b.title, 'ru') || a.slug.localeCompare(b.slug),
);

const out = path.join(root, 'public', 'data', 'exercises.json');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(items));

console.log(`exercises.json: ${items.length} заданий для конструктора уроков`);
