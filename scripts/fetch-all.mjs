import fs from 'node:fs/promises';

const base = 'https://slovar-urala.ru';
const sm = await (await fetch(base + '/sitemap.xml')).text();
const urls = [...sm.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1].replace(/&amp;/g, '&'));
await fs.mkdir('.cache/html', { recursive: true });
await fs.writeFile('.cache/urls.json', JSON.stringify(urls, null, 1));

const queue = [...urls];
let ok = 0;
const fails = [];

async function grab(u) {
  const slug = new URL(u).pathname.replace(/^\/+|\/+$/g, '') || 'index';
  const file = `.cache/html/${slug.replace(/\//g, '__')}.html`;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; SiteMigration/1.0)' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const html = await r.text();
      if (html.length < 500) throw new Error('too small ' + html.length);
      await fs.writeFile(file, html);
      ok++;
      if (ok % 50 === 0) console.log(`downloaded ${ok}/${urls.length}`);
      return;
    } catch (e) {
      if (attempt === 3) { fails.push(u + ' :: ' + e.message); console.log('FAIL', u, e.message); }
      else await new Promise(r => setTimeout(r, 500 * attempt));
    }
  }
}

async function worker() { while (queue.length) await grab(queue.shift()); }
await Promise.all(Array.from({ length: 8 }, worker));
console.log('DONE ok=' + ok + ' fail=' + fails.length);
if (fails.length) await fs.writeFile('.cache/fails.txt', fails.join('\n'));
