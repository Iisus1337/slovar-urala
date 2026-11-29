import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const CONTENT_DIR = path.join(process.cwd(), 'content');

export type Section = {
  slug: string;
  title: string;
  subtitle?: string;
  image?: string;
  intro?: string;
  order: number;
};

export type EntryMeta = {
  slug: string;
  title: string;
  subtitle?: string;
  section: string;
  letter: string;
  sortKey: string;
};

export type Entry = EntryMeta & {
  body: string;
  audio?: string;
  video?: string;
  map?: { lat: string; lng: string; title?: string };
};

export type InfoPage = {
  slug: string;
  title: string;
  descr?: string;
  image?: string;
  body: string;
};

export type Exercise = {
  slug: string;
  title: string;
  descr?: string;
};

export type Site = {
  title: string;
  subtitle: string;
  hero: { title: string; descr: string; image: string };
  intro: string;
  heroVideo?: string;
  cards: { href: string; title: string; image: string }[];
};

/* ------------------------------- helpers ------------------------------- */

/** Кириллическая буква заголовка без учёта знаков ударения. */
export function firstLetter(title: string): string {
  const match = title.normalize('NFC').toUpperCase().match(/[А-ЯЁA-Z]/);
  return match ? match[0] : '#';
}

/** Ключ сортировки: без ударений, регистронезависимый. */
function sortKey(title: string): string {
  return title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

/** Убирает эмодзи и служебные символы в начале заголовка. */
export function cleanTitle(title: string): string {
  return title.replace(/^[^\p{L}\p{N}]+/u, '').trim();
}

function readJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, file), 'utf8')) as T;
  } catch {
    return fallback;
  }
}

let entriesCache: Entry[] | null = null;

/* --------------------------------- data --------------------------------- */

export function getSections(): Section[] {
  return readJson<Section[]>('sections.json', []).sort((a, b) => a.order - b.order);
}

export function getSection(slug: string): Section | undefined {
  return getSections().find((s) => s.slug === slug);
}

export function getEntries(): Entry[] {
  if (entriesCache) return entriesCache;
  const dir = path.join(CONTENT_DIR, 'entries');
  if (!fs.existsSync(dir)) return [];
  entriesCache = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const slug = file.replace(/\.md$/, '');
      const raw = fs.readFileSync(path.join(dir, file), 'utf8');
      const { data, content } = matter(raw);
      const title = String(data.title || slug);
      const mapParts = data.map ? String(data.map).split(',') : [];
      return {
        slug,
        title,
        subtitle: data.subtitle ? String(data.subtitle) : undefined,
        section: String(data.section || 'other'),
        letter: firstLetter(title),
        sortKey: sortKey(title),
        body: content,
        audio: data.audio ? String(data.audio) : undefined,
        video: data.video ? String(data.video) : undefined,
        map:
          mapParts.length === 2
            ? { lat: mapParts[0].trim(), lng: mapParts[1].trim(), title: data.mapTitle ? String(data.mapTitle) : undefined }
            : undefined,
      };
    })
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey, 'ru'));
  return entriesCache;
}

export function getEntry(slug: string): Entry | undefined {
  return getEntries().find((e) => e.slug === slug);
}

export function getEntriesBySection(section: string): Entry[] {
  return getEntries().filter((e) => e.section === section);
}

export function getInfoPages(): InfoPage[] {
  const dir = path.join(CONTENT_DIR, 'pages');
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((file) => {
      const slug = file.replace(/\.md$/, '');
      const { data, content } = matter(fs.readFileSync(path.join(dir, file), 'utf8'));
      return {
        slug,
        title: String(data.title || slug),
        descr: data.descr ? String(data.descr) : undefined,
        image: data.image ? String(data.image) : undefined,
        body: content,
      };
    });
}

export function getInfoPage(slug: string): InfoPage | undefined {
  return getInfoPages().find((p) => p.slug === slug);
}

export function getExercises(): Exercise[] {
  const list = readJson<Exercise[]>('exercises.json', []);
  const order = (slug: string) => {
    const m = slug.match(/_zadanie(\d+)$/);
    if (m) return parseInt(m[1], 10);
    const u = slug.match(/^urok(\d+)$/);
    if (u) return 100 + parseInt(u[1], 10);
    if (slug.startsWith('grammatica')) return 0;
    if (slug.startsWith('leksika')) return 50;
    return 200;
  };
  return list
    .map((ex) => ({ ...ex, title: cleanTitle(ex.title) }))
    .sort((a, b) => {
      const ga = a.slug.startsWith('grammatica') ? 0 : a.slug.startsWith('leksika') ? 1 : 2;
      const gb = b.slug.startsWith('grammatica') ? 0 : b.slug.startsWith('leksika') ? 1 : 2;
      return ga - gb || order(a.slug) - order(b.slug) || a.slug.localeCompare(b.slug);
    });
}

export function getExercise(slug: string): Exercise | undefined {
  return getExercises().find((e) => e.slug === slug);
}

export function getSite(): Site {
  return readJson<Site>('site.json', {
    title: 'Словарь Урала',
    subtitle: 'Лингворегионоведческий словарь Урала',
    hero: { title: 'Словарь Урала', descr: '', image: '' },
    intro: '',
    heroVideo: '',
    cards: [],
  });
}

export function getAllSlugs(): string[] {
  return [
    ...getEntries().map((e) => e.slug),
    ...getSections().map((s) => s.slug),
    ...getInfoPages().map((p) => p.slug),
    ...getExercises().map((e) => e.slug),
  ].filter((slug, i, arr) => arr.indexOf(slug) === i);
}

/** Текст без Markdown-разметки — для описаний и поиска. */
export function plainText(md: string): string {
  return md
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
