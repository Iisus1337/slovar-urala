/**
 * Импорт сайта slovar-urala.ru (Tilda) в локальный контент.
 *
 * Вход:  .cache/html/*.html  (скачанные страницы)
 * Выход: content/entries/*.md, content/pages/*.md, content/sections.json,
 *        content/exercises.json, content/site.json, public/exercises/*.html,
 *        public/search-index.json
 *
 * Скрипт одноразовый (миграция). Дальше контент правится вручную в content/.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';

const SITE = 'https://slovar-urala.ru';
const SECTION_SLUGS = {
  geographia: 'География',
  priroda: 'Природа',
  kultura: 'Культура',
  lichnosti: 'Личности',
  history: 'История',
  promichlinnost: 'Промышленность',
};
const SKIP_TYPES = new Set(['258', '985', '345', '131', '217', '270', '354', '331']);
// Статьи, которых нет в оглавлениях разделов на исходном сайте.
const SECTION_OVERRIDES = {
  gornozavodskoy: 'history',
  'kaslinskoe-litie': 'promichlinnost',
  pticefabrika: 'promichlinnost',
  energosbit: 'promichlinnost',
  'geo-museum': 'kultura',
  'house-agafurovih': 'kultura',
  'museum-history-ekaterinburg': 'kultura',
};
const STATIC_PAGE_SLUGS = new Set([
  'predislovie', 'kak-polzovatca-slovar', 'spisok-sokr',
  'grammatica', 'leksika', 'razrabotanie_uroki',
]);

/* --------------------------------- utils --------------------------------- */

const unescape = (s) =>
  s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<')
   .replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
   .replace(/&laquo;/g, '«').replace(/&raquo;/g, '»').replace(/&mdash;/g, '—')
   .replace(/&ndash;/g, '–');

const squash = (s) => unescape(s).replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();

function normalizeHref(href, knownSlugs) {
  if (!href) return '';
  let h = unescape(href.trim());
  if (h.startsWith('#')) return '';
  h = h.replace(/^https?:\/\/(www\.)?slovar-urala?\.ru/i, '');
  if (/^https?:\/\//i.test(h)) return h;
  if (h.startsWith('/')) {
    const slug = h.slice(1).replace(/\/+$/, '');
    if (!slug) return '/';
    if (knownSlugs.has(slug)) return '/' + slug + '/';
    return h;
  }
  return h;
}

/** Экранирование символов, ломающих Markdown, в обычном тексте. */
const escapeMd = (s) => s.replace(/([\\`*_[\]<>])/g, '\\$1');

/** Рекурсивное превращение inline-HTML Tilda в Markdown. */
function inlineMd($, node, knownSlugs) {
  let out = '';
  $(node).contents().each((_, n) => {
    if (n.type === 'text') {
      out += escapeMd(unescape(n.data));
      return;
    }
    if (n.type !== 'tag') return;
    const tag = n.tagName.toLowerCase();
    const $n = $(n);
    switch (tag) {
      case 'br':
        out += '\n\n';
        break;
      case 'strong':
      case 'b': {
        // в Tilda внутри <strong> иногда лежит <em> с запятой — он дублирует помету
        const clean = $n.clone();
        clean.find('em, i').remove();
        const inner = inlineMd($, clean.get(0), knownSlugs).trim();
        out += inner ? `**${inner}**` : '';
        break;
      }
      case 'em':
      case 'i': {
        const inner = inlineMd($, n, knownSlugs).trim();
        out += inner ? `*${inner}*` : '';
        break;
      }
      case 'u':
        out += inlineMd($, n, knownSlugs);
        break;
      case 'sup':
        out += `<sup>${$(n).text()}</sup>`;
        break;
      case 'a': {
        const inner = inlineMd($, n, knownSlugs).replace(/\s+/g, ' ').trim();
        const href = normalizeHref($n.attr('href'), knownSlugs);
        out += inner && href ? `[${inner}](${href})` : inner;
        break;
      }
      case 'li':
        out += '\n- ' + inlineMd($, n, knownSlugs).trim();
        break;
      case 'ul':
      case 'ol':
        out += '\n' + inlineMd($, n, knownSlugs) + '\n';
        break;
      case 'p':
      case 'div':
      case 'section':
        out += '\n\n' + inlineMd($, n, knownSlugs) + '\n\n';
        break;
      case 'img': {
        const src = $n.attr('src') || $n.attr('data-original');
        if (src && !/tildacopy|tildalabel|\.svg$/i.test(src)) out += `\n\n![](${src})\n\n`;
        break;
      }
      case 'iframe':
        break;
      default:
        out += inlineMd($, n, knownSlugs);
    }
  });
  return out;
}

function tidyMarkdown(md) {
  return md
    // в исходной разметке Tilda иногда остаётся непарный ** — убираем его, чтобы не текли звёздочки
    .split('\n')
    .map((line) => {
      const marks = (line.match(/\*\*/g) || []).length;
      return marks % 2 === 1 ? line.replace(/\*\*/g, '') : line;
    })
    .join('\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\s+|\s+$/g, '');
}

/** Файл изображения так же, как в scripts/fetch-images.mjs */
function localImageName(url) {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    const hash = parts[0];
    const file = parts[parts.length - 1].replace(/[^\w.\-]+/g, '_');
    return `/images/${hash}__${file}`;
  } catch {
    return url;
  }
}

const mdImage = (src, caption) =>
  `![${(caption || '').replace(/[[\]]/g, '')}](${localImageName(src)})`;

/* ------------------------------- page parse ------------------------------- */

function parsePage(slug, html, knownSlugs) {
  const $ = cheerio.load(html);
  const page = {
    slug,
    pageTitle: squash($('title').text()),
    cover: null,
    headword: null,      // { title, subtitle }
    items: [],           // { kind: 'md' | 'img', ... }
    list: [],            // записи из блоков T1062 (оглавления)
    cards: [],           // карточки T401/T403
    coords: null,
    video: null,
    exerciseHtml: null,
  };

  const root = $('#allrecords');
  const scope = root.length ? root : $('body');

  scope.children('.t-rec').each((_, el) => {
    const $rec = $(el);
    const type = $rec.attr('data-record-type') || '';

    // --- обложка раздела ---
    if (type === '18') {
      const title = squash($rec.find('[field="title"]').first().text());
      const descr = squash($rec.find('[field="descr"]').first().text());
      const image = $rec.find('.t-cover__carrier').attr('data-content-cover-bg') || '';
      if (title) page.cover = { title, descr, image };
      return;
    }

    // --- алфавитный указатель: пересобираем сами ---
    if (type === '127') return;

    // --- оглавление раздела (список статей по буквам) ---
    if (type === '1062') {
      let letter = '';
      $rec.find('.t1062__blocktitle, .t1062__item').each((__, e) => {
        const $e = $(e);
        if ($e.hasClass('t1062__blocktitle')) {
          letter = squash($e.text());
          return;
        }
        const a = $e.find('a').first();
        const href = normalizeHref(a.attr('href'), knownSlugs);
        const title = squash($e.find('.t1062__title').text());
        if (href && title) page.list.push({ letter, title, href });
      });
      return;
    }

    // --- карточки-ссылки (главная, «Задания») ---
    if (type === '401' || type === '403') {
      $rec.find('a[href]').each((__, a) => {
        const $a = $(a);
        const href = normalizeHref($a.attr('href'), knownSlugs);
        const title = squash($a.find('.t-title, .t-name, .t401__title, .t403__title').first().text())
          || squash($a.text());
        if (!href || !title) return;
        const bg = $a.find('.t-bgimg').first();
        let image = bg.attr('data-original') || '';
        if (!image) {
          const style = bg.attr('style') || '';
          const m = style.match(/url\(['"]?([^'")]+)['"]?\)/);
          if (m) image = m[1];
        }
        page.cards.push({ href, title, image: image ? localImageName(image) : '' });
      });
      return;
    }

    // --- координаты на карте ---
    if (type === '125') {
      const map = $rec.find('[data-map-x]').first();
      const x = map.attr('data-map-x');
      const y = map.attr('data-map-y');
      if (x && y) page.coords = { lat: x, lon: y };
      return;
    }

    // --- слайдер изображений ---
    if (type === '670') {
      const seen = new Set();
      $rec.find('.t-slds__bgimg, .t-slds__img, img').each((__, im) => {
        const $im = $(im);
        let src = $im.attr('data-original') || $im.attr('src') || '';
        if (!src) {
          const m = ($im.attr('style') || '').match(/url\(['"]?([^'")]+)['"]?\)/);
          if (m) src = m[1];
        }
        if (!src || /tildacopy/.test(src) || seen.has(src)) return;
        seen.add(src);
        page.items.push({ kind: 'img', src, caption: squash($im.attr('alt') || '') });
      });
      return;
    }

    // --- видео ---
    if (type === '30' || type === '343') {
      const title = squash($rec.find('[field="title"]').first().text());
      const iframe = $rec.find('iframe').attr('src');
      const videoSrc = $rec.find('[data-video-url]').attr('data-video-url') || $rec.find('.t-video').attr('data-video-url');
      if (title) page.items.push({ kind: 'md', md: `## ${title}` });
      if (iframe) page.video = iframe;
      else if (videoSrc) page.video = videoSrc;
      return;
    }

    // --- Zero Block: интерактивные задания или одиночные элементы ---
    if (type === '396') {
      const atom = $rec.find('.t396__elem[data-elem-type="html"] .tn-atom').first();
      const atomHtml = atom.length ? atom.html() || '' : '';
      if (atomHtml.length > 1500 && /<(style|script|table)\b/i.test(atomHtml)) {
        page.exerciseHtml = atomHtml;
        return;
      }
      $rec.find('.t396__elem').each((__, e) => {
        const $e = $(e);
        const img = $e.find('img').first();
        if (img.length) {
          const src = img.attr('src') || img.attr('data-original');
          if (src && !/tildalabel/.test(src)) {
            page.items.push({ kind: 'img', src, caption: '' });
            return;
          }
        }
        const text = squash($e.text());
        if (text.length > 2 && /[А-Яа-яA-Za-z]{2}/.test(text)) {
          page.items.push({ kind: 'md', md: tidyMarkdown(inlineMd($, e, knownSlugs)) });
        }
      });
      return;
    }

    // --- блок с картинкой и подписью (T167) ---
    if (type === '182') {
      const img = $rec.find('img.t-img').first();
      const src = img.attr('src') || img.attr('data-original');
      const caption = squash($rec.find('.t167__imgdescr').first().text());
      if (src) page.items.push({ kind: 'img', src, caption });
      const body = $rec.find('.t167__text').first();
      if (body.length) {
        const md = tidyMarkdown(inlineMd($, body[0], knownSlugs));
        if (md) page.items.push({ kind: 'md', md });
      }
      return;
    }

    // --- обычные текстовые блоки ---
    const textSelector = '[field="text"], [field="descr"], [field="title"]';
    const $texts = $rec.find(textSelector);
    const $imgs = $rec.find('img.t-img, .t-bgimg[data-original]');

    // собираем в порядке документа
    const nodes = [];
    $texts.each((__, e) => {
      if ($(e).parents(textSelector).length) return; // вложенные не дублируем
      nodes.push({ el: e, kind: 'text' });
    });
    $imgs.each((__, e) => {
      if ($(e).parents(textSelector).length) return;
      nodes.push({ el: e, kind: 'img' });
    });
    nodes.sort((a, b) => {
      const pos = (n) => {
        let i = 0;
        let cur = n.el;
        const all = $(n.el).closest('.t-rec').get(0);
        $(all).find('*').each((idx, x) => { if (x === cur) i = idx; });
        return i;
      };
      return pos(a) - pos(b);
    });

    for (const node of nodes) {
      if (node.kind === 'img') {
        const $i = $(node.el);
        let src = $i.attr('src') || $i.attr('data-original') || '';
        if (!src) {
          const m = ($i.attr('style') || '').match(/url\(['"]?([^'")]+)['"]?\)/);
          if (m) src = m[1];
        }
        if (!src || /tildacopy|tildalabel/.test(src)) continue;
        page.items.push({ kind: 'img', src, caption: '' });
        continue;
      }

      const $t = $(node.el);
      const rawHtml = $t.html() || '';
      const md = tidyMarkdown(inlineMd($, node.el, knownSlugs));

      // блок-заголовок словарной статьи (крупный шрифт + strong)
      // крупный шрифт задаётся либо в обёртке с data-customstyle, либо прямо в <strong style="font-size:..">
      const styleAttrs = [$t.attr('style') || '', ...$t.find('[style]').map((__, e) => $(e).attr('style') || '').get()];
      let fontSize = 0;
      for (const style of styleAttrs) {
        const size = parseInt(style.match(/font-size:\s*(\d+)/)?.[1] || '0', 10);
        if (size > fontSize) fontSize = size;
      }
      const looksHeadword = !page.headword && rawHtml.includes('<strong') && (fontSize >= 24 || page.items.length === 0);

      if (looksHeadword) {
        const $clone = cheerio.load(`<div id="hwd">${rawHtml}</div>`)('#hwd');
        const $strong = $clone.find('strong');
        let title = squash($strong.length ? $strong.map((__, e) => $(e).text()).get().join(' ') : $clone.text())
          .replace(/[\s,;]+$/, '')
        let subtitle = '';
        const $ems = $clone.find('em');
        if ($ems.length) {
          subtitle = squash($ems.map((__, e) => $(e).text()).get().join(' '))
            .replace(/\s+([,;.])/g, '$1')
            .replace(/^[\s,;:.]+/, '');
        }
        const $rest = $clone.find('em');
        if (title && title.length > 1) {
          page.headword = { title, subtitle };
          // остаток блока (текст после заголовка) — если есть
          const full = squash($clone.text());
          const remainder = full.replace(title, '').replace(subtitle, '').replace(/^[\s,;►]+/, '').trim();
          if (remainder.length > 40) page.items.push({ kind: 'md', md: escapeMd(remainder) });
          continue;
        }
        void $rest;
      }

      if (md) page.items.push({ kind: 'md', md });
    }
  });

  return page;
}

/* ---------------------------------- main ---------------------------------- */

const urls = JSON.parse(await fs.readFile('.cache/urls.json', 'utf8'));
let mediaMap = {};
try {
  mediaMap = JSON.parse(await fs.readFile('.cache/media.json', 'utf8'));
} catch {
  console.warn('⚠ .cache/media.json не найден — запустите node scripts/fetch-media.mjs');
}
const slugs = urls.map((u) => {
  const p = new URL(u).pathname.replace(/^\/+|\/+$/g, '');
  return p || 'index';
});
const knownSlugs = new Set(slugs.filter((s) => s !== 'index'));

const pages = new Map();
for (const slug of slugs) {
  const file = `.cache/html/${slug === 'index' ? 'index' : slug.replace(/\//g, '__')}.html`;
  const html = await fs.readFile(file, 'utf8');
  pages.set(slug, parsePage(slug, html, knownSlugs));
}

// принадлежность статьям разделов
const sectionOf = new Map();
for (const [secSlug] of Object.entries(SECTION_SLUGS)) {
  const p = pages.get(secSlug);
  if (!p) continue;
  for (const item of p.list) {
    const target = item.href.replace(/^\/|\/$/g, '');
    if (!target || SECTION_SLUGS[target]) continue;
    if (!sectionOf.has(target)) sectionOf.set(target, secSlug);
  }
}

const report = { entries: 0, pages: 0, exercises: 0, cards: 0, missingHeadword: [], noSection: [], listTotal: 0, coords: 0, video: 0, images: 0 };

await fs.rm('content/entries', { recursive: true, force: true });
await fs.rm('content/exercises.json', { force: true });
await fs.rm('content/pages', { recursive: true, force: true });
await fs.mkdir('content/entries', { recursive: true });
await fs.mkdir('content/pages', { recursive: true });
await fs.mkdir('public/exercises', { recursive: true });

const searchIndex = [];
const sectionEntries = Object.fromEntries(Object.keys(SECTION_SLUGS).map((s) => [s, []]));

function itemsToMarkdown(items) {
  const chunks = [];
  for (const it of items) {
    if (it.kind === 'md') chunks.push(it.md);
    else chunks.push(mdImage(it.src, it.caption));
  }
  return tidyMarkdown(chunks.join('\n\n'));
}

for (const [slug, page] of pages) {
  if (slug === 'index') continue;
  // устаревшая пустая страница Tilda с расширением .html
  if (/\.html$/.test(slug)) continue;

  // разделы
  if (SECTION_SLUGS[slug]) continue;

  // интерактивные задания
  if (page.exerciseHtml) {
    await fs.writeFile(`public/exercises/${slug}.html`, page.exerciseHtml, 'utf8');
    const $ex = cheerio.load(page.exerciseHtml);
    const title = squash($ex('h1').first().text()) || page.cover?.title || page.headword?.title
      || squash($ex('title').text()) || page.pageTitle;
    const descr = squash($ex('h1').first().next().text()) || page.cover?.descr || '';
    const ex = { slug, title, descr };
    searchIndex.push({ slug, title, subtitle: descr, section: slug.startsWith('lek') ? 'leksika' : slug.startsWith('gram') || slug.startsWith('gzad') ? 'grammatica' : 'uroki', text: squash($ex('body').text()).slice(0, 400) });
    const file = 'content/exercises.json';
    let arr = [];
    try { arr = JSON.parse(await fs.readFile(file, 'utf8')); } catch {}
    arr.push(ex);
    await fs.writeFile(file, JSON.stringify(arr, null, 2) + '\n', 'utf8');
    report.exercises++;
    continue;
  }

  // статические страницы (предисловие и т.п.)
  if (STATIC_PAGE_SLUGS.has(slug) || (!page.headword && !sectionOf.has(slug))) {
    const title = page.cover?.title || page.headword?.title || page.pageTitle.split('|')[0].trim();
    let body = itemsToMarkdown(page.items);
    // оглавления (например, списки заданий) переносим как список ссылок
    if (page.list.length) {
      const links = page.list.map((item) => `- [${item.title}](${item.href})`).join('\n');
      body = tidyMarkdown(`${body}\n\n${links}`);
    }
    // на некоторых страницах заголовок повторён первой строкой текста
    const [first, ...rest] = body.split('\n');
    if (first && squash(first).toLowerCase() === title.toLowerCase()) body = rest.join('\n').trim();
    const fm = ['---', `title: ${JSON.stringify(title)}`];
    if (page.cover?.descr) fm.push(`descr: ${JSON.stringify(page.cover.descr)}`);
    if (page.cover?.image) fm.push(`image: ${JSON.stringify(localImageName(page.cover.image))}`);
    fm.push('---', '');
    await fs.writeFile(`content/pages/${slug}.md`, fm.join('\n') + body + '\n', 'utf8');
    searchIndex.push({ slug, title, subtitle: page.cover?.descr || '', section: 'info', text: body.replace(/[#*\[\]()]/g, ' ').slice(0, 400) });
    report.pages++;
    continue;
  }

  // словарная статья
  const section = sectionOf.get(slug) || SECTION_OVERRIDES[slug];
  if (!section) report.noSection.push(slug);
  const hw = page.headword || { title: page.pageTitle.split('|')[0].trim(), subtitle: '' };
  if (!page.headword) report.missingHeadword.push(slug);
  const body = itemsToMarkdown(page.items);
  const fm = ['---', `title: ${JSON.stringify(hw.title)}`];
  if (hw.subtitle) fm.push(`subtitle: ${JSON.stringify(hw.subtitle)}`);
  fm.push(`section: ${JSON.stringify(section || 'other')}`);
  const media = mediaMap[slug];
  if (media?.audio) fm.push(`audio: ${JSON.stringify(media.audio)}`);
  if (media?.video || page.video) fm.push(`video: ${JSON.stringify(media?.video || page.video)}`);
  if (media?.map) {
    fm.push(`map: ${JSON.stringify(`${media.map.lat},${media.map.lng}`)}`);
    if (media.map.title) fm.push(`mapTitle: ${JSON.stringify(media.map.title)}`);
  }
  fm.push('---', '');
  await fs.writeFile(`content/entries/${slug}.md`, fm.join('\n') + body + '\n', 'utf8');
  if (section) sectionEntries[section].push(slug);
  report.entries++;
  report.images += page.items.filter((i) => i.kind === 'img').length;
  if (page.coords) report.coords++;
  if (page.video) report.video++;
  searchIndex.push({
    slug,
    title: hw.title,
    subtitle: hw.subtitle,
    section: section || 'other',
    text: body.replace(/[#*\[\]()!]/g, ' ').replace(/\s+/g, ' ').slice(0, 500),
  });
  if (slug.includes('.html')) report.missingHeadword.push(slug);
}

// уникальные задания в content/exercises.json
let exercises = [];
try { exercises = JSON.parse(await fs.readFile('content/exercises.json', 'utf8')); } catch {}
await fs.writeFile('content/exercises.json', JSON.stringify(exercises, null, 2) + '\n', 'utf8');

// разделы
const sections = Object.entries(SECTION_SLUGS).map(([slug, title]) => {
  const p = pages.get(slug);
  const intro = p ? tidyMarkdown(p.items.filter((i) => i.kind === 'md').map((i) => i.md).join('\n\n')) : '';
  return {
    slug,
    title,
    subtitle: p?.cover?.descr || '',
    image: p?.cover?.image ? localImageName(p.cover.image) : '',
    intro,
    order: Object.keys(SECTION_SLUGS).indexOf(slug),
  };
});
await fs.writeFile('content/sections.json', JSON.stringify(sections, null, 2) + '\n', 'utf8');
await fs.writeFile('public/search-index.json', JSON.stringify(searchIndex), 'utf8');

// главная: отбрасываем служебную шапку страницы (название, авторы, рецензенты)
function homeIntro(homePage) {
  let text = tidyMarkdown(homePage.items.filter((i) => i.kind === 'md').map((i) => i.md).join('\n\n'));
  const marker = text.indexOf('ОТ АВТОРОВ');
  if (marker > -1) text = text.slice(marker + 'ОТ АВТОРОВ'.length);
  return text.replace(/\n+Задания\s*$/, '').replace(/^[\s*]+/, '').trim();
}

const home = pages.get('index');
const site = {
  title: 'Словарь Урала',
  subtitle: 'Лингворегионоведческий словарь Урала',
  hero: {
    title: home?.cover?.title || 'Словарь Урала',
    descr: home?.cover?.descr || '',
    image: home?.cover?.image ? localImageName(home.cover.image) : '',
  },
  intro: home ? homeIntro(home) : '',
  heroVideo: mediaMap.__hero?.video || '',
  cards: home?.cards || [],
};
await fs.writeFile('content/site.json', JSON.stringify(site, null, 2) + '\n', 'utf8');

report.listTotal = Object.values(sectionEntries).reduce((a, b) => a + b.length, 0);
report.perSection = Object.fromEntries(Object.entries(sectionEntries).map(([k, v]) => [k, v.length]));
console.log(JSON.stringify(report, null, 2));
console.log('\nexercises:', exercises.length, exercises.slice(0, 3).map((e) => e.slug + '=' + e.title));
console.log('site cards:', site.cards.map((c) => c.href + ' ' + c.title));
