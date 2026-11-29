/**
 * Докачивает все изображения в полном размере (static.tildacdn.com)
 * в public/images/. Имена совпадают с теми, что использует импортёр.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';

const urls = JSON.parse(await fs.readFile('.cache/urls.json', 'utf8'));
const slugs = urls.map((u) => new URL(u).pathname.replace(/^\/+|\/+$/g, '') || 'index');

const toStatic = (u) => {
  if (!u) return '';
  let s = u.trim().replace(/^\/\//, 'https://').replace(/&amp;/g, '&');
  if (!/tildacdn\.com/.test(s)) return '';
  s = s.replace('//thb.tildacdn.com/', '//static.tildacdn.com/');
  s = s.replace(/\/-\/[^/]+\/(?:[^/]+\/)?/, '/');
  return s;
};

const localName = (url) => {
  const p = new URL(url).pathname.split('/').filter(Boolean);
  return `${p[0]}__${p[p.length - 1].replace(/[^\w.\-]+/g, '_')}`;
};

const images = new Map();
for (const slug of slugs) {
  const file = `.cache/html/${slug === 'index' ? 'index' : slug.replace(/\//g, '__')}.html`;
  const html = await fs.readFile(file, 'utf8');
  const $ = cheerio.load(html);
  const add = (raw) => {
    const r = toStatic(raw);
    if (!r || /tildacopy|tildalabel|\.svg($|\?)/i.test(r)) return;
    images.set(localName(r), r);
  };
  $('img[data-original]').each((_, el) => add($(el).attr('data-original')));
  $('img[src]').each((_, el) => add($(el).attr('src')));
  $('.t-bgimg[data-original]').each((_, el) => add($(el).attr('data-original')));
  $('[style*="url("]').each((_, el) => {
    const m = ($(el).attr('style') || '').match(/url\(['"]?([^'")]+)['"]?\)/);
    if (m) add(m[1]);
  });
}

await fs.mkdir('public/images', { recursive: true });
const queue = [...images.entries()];
let ok = 0, fail = 0, bytes = 0;

async function worker() {
  while (queue.length) {
    const [name, url] = queue.shift();
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 60000);
        const r = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'Mozilla/5.0' }, redirect: 'follow' });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const buf = Buffer.from(await r.arrayBuffer());
        clearTimeout(timer);
        if (buf.length < 3000) throw new Error('small ' + buf.length);
        await fs.writeFile(path.join('public/images', name), buf);
        ok++;
        bytes += buf.length;
        break;
      } catch (e) {
        if (attempt === 3) {
          fail++;
          console.log('FAIL', url, e.message);
        } else await new Promise((r) => setTimeout(r, 400 * attempt));
      }
    }
    if (ok && ok % 100 === 0) console.log(`images ${ok}/${images.size} ${(bytes / 1048576).toFixed(1)}MB`);
  }
}

await Promise.all(Array.from({ length: 6 }, worker));
console.log(`DONE images ok=${ok} fail=${fail} ${(bytes / 1048576).toFixed(1)}MB`);
