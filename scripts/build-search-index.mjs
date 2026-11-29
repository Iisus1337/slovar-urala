/**
 * Собирает public/search-index.json из content/.
 * Запускается автоматически перед `npm run build` (prebuild),
 * поэтому новые статьи попадают в поиск без ручных действий.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';

const CONTENT = 'content';

const plain = (md) =>
  md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const sections = JSON.parse(await fs.readFile(path.join(CONTENT, 'sections.json'), 'utf8'));
const sectionTitles = new Map(sections.map((s) => [s.slug, s.title]));

const dir = path.join(CONTENT, 'entries');
let files = [];
try {
  files = (await fs.readdir(dir)).filter((f) => f.endsWith('.md'));
} catch {
  files = [];
}

const items = [];
for (const file of files) {
  const slug = file.replace(/\.md$/, '');
  const { data, content } = matter(await fs.readFile(path.join(dir, file), 'utf8'));
  items.push({
    slug,
    title: String(data.title || slug),
    subtitle: data.subtitle ? String(data.subtitle) : '',
    sectionTitle: sectionTitles.get(String(data.section)) || 'Словарь',
    text: plain(content).slice(0, 900),
  });
}

await fs.mkdir('public', { recursive: true });
await fs.writeFile('public/search-index.json', JSON.stringify(items), 'utf8');
console.log(`search-index.json: ${items.length} статей`);
