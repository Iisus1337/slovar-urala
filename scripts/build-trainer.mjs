/**
 * Собирает public/data/trainer.json — карточки тренажёра «Мой словарь».
 *
 * Текст на обороте карточки — первый абзац статьи дословно, без пересказа:
 * если он длиннее лимита, обрезаем по границе слова и ставим многоточие.
 * Сами статьи в content/ скрипт не меняет.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';

const CONTENT = 'content';
const OUT = 'public/data/trainer.json';
const EXCERPT_MAX = 240;

const sections = JSON.parse(await fs.readFile(path.join(CONTENT, 'sections.json'), 'utf8'));
const titles = new Map(sections.map((section) => [section.slug, section.title]));
const order = new Map(sections.map((section) => [section.slug, section.order]));

/** Markdown → обычный текст: убираем картинки, ссылки и служебную разметку. */
function plainText(md) {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*_`>#]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Первое предложение абзаца — дословно, с обрезкой по слову при переполнении. */
function excerptOf(body, subtitle) {
  const text = plainText(body);
  if (!text) return subtitle;
  const sentence = text.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? text;
  if (sentence.length <= EXCERPT_MAX) return sentence;
  const cut = sentence.slice(0, EXCERPT_MAX);
  const space = cut.lastIndexOf(' ');
  return `${(space > 80 ? cut.slice(0, space) : cut).replace(/[.,;:!?]+$/, '')}…`;
}

const dir = path.join(CONTENT, 'entries');
const files = (await fs.readdir(dir)).filter((file) => file.endsWith('.md'));

const cards = [];
for (const file of files) {
  const slug = file.replace(/\.md$/, '');
  const { data, content } = matter(await fs.readFile(path.join(dir, file), 'utf8'));
  const section = String(data.section || 'other');
  const subtitle = data.subtitle ? String(data.subtitle) : '';
  cards.push({
    slug,
    title: String(data.title || slug),
    subtitle,
    section,
    sectionTitle: titles.get(section) || 'Словарь',
    excerpt: excerptOf(content, subtitle),
  });
}

cards.sort(
  (a, b) =>
    (order.get(a.section) ?? 99) - (order.get(b.section) ?? 99) ||
    a.title.localeCompare(b.title, 'ru'),
);

const body = JSON.stringify(cards);
await fs.mkdir(path.dirname(OUT), { recursive: true });
await fs.writeFile(OUT, body, 'utf8');

console.log(`trainer.json: ${cards.length} карточек, ${(Buffer.byteLength(body) / 1024).toFixed(0)} КБ`);
