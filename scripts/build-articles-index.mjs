/**
 * Выгружает существующие статьи словаря в public/data, чтобы конструктор мог
 * открыть их для редактирования без доступа к файлам контента.
 * Запускается перед сборкой и вручную: node scripts/build-articles-index.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const root = process.cwd();
const entriesDir = path.join(root, 'content', 'entries');
const outDir = path.join(root, 'public', 'data');
const articlesDir = path.join(outDir, 'articles');

fs.rmSync(articlesDir, { recursive: true, force: true });
fs.mkdirSync(articlesDir, { recursive: true });

const index = [];

for (const file of fs.readdirSync(entriesDir).filter((f) => f.endsWith('.md'))) {
  const slug = file.replace(/\.md$/, '');
  const raw = fs.readFileSync(path.join(entriesDir, file), 'utf8');
  const { data, content } = matter(raw);
  const title = String(data.title || slug);
  const mapParts = data.map ? String(data.map).split(',') : [];

  fs.writeFileSync(
    path.join(articlesDir, `${slug}.json`),
    JSON.stringify({
      slug,
      title,
      subtitle: data.subtitle ? String(data.subtitle) : '',
      section: String(data.section || 'other'),
      body: content.trim(),
      video: data.video ? String(data.video) : '',
      audio: data.audio ? String(data.audio) : '',
      map:
        mapParts.length === 2
          ? { lat: mapParts[0].trim(), lng: mapParts[1].trim(), title: data.mapTitle ? String(data.mapTitle) : '' }
          : null,
    }),
  );

  index.push({ slug, title, section: String(data.section || 'other') });
}

index.sort((a, b) => a.title.localeCompare(b.title, 'ru'));
fs.writeFileSync(path.join(outDir, 'articles.json'), JSON.stringify(index));

const sections = JSON.parse(fs.readFileSync(path.join(root, 'content', 'sections.json'), 'utf8'))
  .sort((a, b) => a.order - b.order)
  .map((section) => ({ slug: section.slug, title: section.title }));
fs.writeFileSync(path.join(outDir, 'sections.json'), JSON.stringify(sections));

console.log(`Статей для конструктора: ${index.length}`);
