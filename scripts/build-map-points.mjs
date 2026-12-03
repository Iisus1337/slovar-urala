/**
 * Собирает точки карты из content/ в public/data/map-points.json.
 * Запускается перед сборкой (prebuild), поэтому новые статьи с координатами
 * появляются на карте без ручных действий.
 *
 * Координаты вне рамки Урала (ошибки геокодирования) на карту не ставим,
 * а называем в логе сборки — их стоит поправить в content/.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';

const CONTENT = 'content';
const OUT = 'public/data/map-points.json';
const FRAME = { latMin: 50.3, latMax: 62.1, lngMin: 50.8, lngMax: 75.3 };

const sections = JSON.parse(await fs.readFile(path.join(CONTENT, 'sections.json'), 'utf8'));
const sectionTitles = new Map(sections.map((section) => [section.slug, section.title]));

const dir = path.join(CONTENT, 'entries');
const files = (await fs.readdir(dir)).filter((file) => file.endsWith('.md'));

const points = [];
const skipped = [];

for (const file of files) {
  const slug = file.replace(/\.md$/, '');
  const { data } = matter(await fs.readFile(path.join(dir, file), 'utf8'));
  if (!data.map) continue;

  const [rawLat, rawLng] = String(data.map).split(',');
  const lat = Number(String(rawLat ?? '').trim().replace(',', '.'));
  const lng = Number(String(rawLng ?? '').trim().replace(',', '.'));

  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < FRAME.latMin ||
    lat > FRAME.latMax ||
    lng < FRAME.lngMin ||
    lng > FRAME.lngMax
  ) {
    skipped.push(slug);
    continue;
  }

  points.push({
    slug,
    title: String(data.title || slug),
    subtitle: data.subtitle ? String(data.subtitle) : '',
    section: String(data.section || 'other'),
    sectionTitle: sectionTitles.get(String(data.section)) || 'Словарь',
    lat,
    lng,
  });
}

points.sort((a, b) => a.title.localeCompare(b.title, 'ru'));

const body = JSON.stringify(points);
await fs.mkdir(path.dirname(OUT), { recursive: true });
await fs.writeFile(OUT, body, 'utf8');

if (skipped.length) {
  console.log(`Карта: ${skipped.length} статей вне рамки Урала — ${skipped.join(', ')}`);
}
console.log(`map-points.json: ${points.length} статей, ${(Buffer.byteLength(body) / 1024).toFixed(0)} КБ`);
