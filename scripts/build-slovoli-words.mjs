/**
 * Готовит слова для игры «Уральское Словоли»: однословные существительные
 * и имена собственные из 5–6 букв. Тексты словарных статей не меняются —
 * игра только ссылается на существующие статьи.
 *
 * Запускается перед сборкой и вручную: node scripts/build-slovoli-words.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';

const root = process.cwd();
const entriesDir = path.join(root, 'content', 'entries');
const sectionsFile = path.join(root, 'content', 'sections.json');
const outFile = path.join(root, 'public', 'data', 'slovoli.json');

const sections = JSON.parse(fs.readFileSync(sectionsFile, 'utf8'));
const sectionTitle = new Map(sections.map((section) => [section.slug, section.title]));

/**
 * Убираем только знаки ударения (акут и гравис). Буквы «Й» и «Ё» состоят
 * из других комбинирующих знаков, поэтому их срезать нельзя.
 */
const dropStress = (value) => String(value).replace(/[\u0301\u0300]/g, '').normalize('NFC');

/** Заголовочное слово до скобок: «БЕРЁ́ЗА (дéрево)» → «БЕРЁЗА». */
const headword = (title) => dropStress(String(title).replace(/\([^)]*\)/g, ' ')).trim();

/** Краткое толкование: первое предложение статьи без markdown-разметки. */
function glossOf(body) {
  const text = String(body)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*([^*]*)\*\*/g, '$1')
    .replace(/[*_`#>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const intro = text.split('Упоминания в литературе')[0].trim();
  const end = intro.search(/[.!?](\s|$)/);
  const sentence = end > 30 ? intro.slice(0, end + 1) : intro;
  const short = sentence.trim();
  return short.length > 240 ? `${short.slice(0, 237).trimEnd()}…` : short;
}

const words = [];

for (const file of fs.readdirSync(entriesDir).filter((name) => name.endsWith('.md'))) {
  const slug = file.replace(/\.md$/, '');
  const { data, content } = matter(fs.readFileSync(path.join(entriesDir, file), 'utf8'));
  const word = headword(data.title).toUpperCase();
  // Одно слово: без пробелов, дефисов и цифр, только кириллица, 5–6 букв.
  if (!/^[А-ЯЁ]{5,6}$/.test(word)) continue;

  const subtitle = String(data.subtitle ?? '');
  // Только существительные и имена собственные: прилагательные и
  // аббревиатуры (УРГПУ, ЦПКИО) для отгадывания не подходят.
  if (!/сущ|им\.\s*собств/i.test(subtitle)) continue;
  if (/прил\.,/i.test(subtitle)) continue;
  if (/аббр|сокр/i.test(subtitle)) continue;

  const section = String(data.section ?? '');
  words.push({
    word,
    // Со знаками ударения и без пояснения в скобках: «БЕРЁ́ЗА».
    stressed: String(data.title)
      .replace(/\([^)]*\)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
    letters: [...word],
    slug,
    section,
    sectionTitle: sectionTitle.get(section) ?? '',
    gloss: glossOf(content),
  });
}

words.sort((a, b) => a.word.localeCompare(b.word, 'ru') || a.slug.localeCompare(b.slug));

const unique = [];
const seen = new Set();
for (const item of words) {
  if (seen.has(item.word)) continue;
  seen.add(item.word);
  unique.push(item);
}

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, `${JSON.stringify(unique)}\n`);

const byLength = (length) => unique.filter((item) => item.word.length === length).length;
console.log(
  `Словоли: ${unique.length} слов (5 букв: ${byLength(5)}, 6 букв: ${byLength(6)}), ` +
    `с Ё: ${unique.filter((item) => item.word.includes('Ё')).length}`,
);
