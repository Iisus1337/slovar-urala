import fs from 'node:fs/promises';
import * as cheerio from 'cheerio';
const files = await fs.readdir('.cache/html');
const urls = new Map();
for (const f of files) {
  const html = await fs.readFile('.cache/html/'+f,'utf8');
  const $ = cheerio.load(html);
  $('img').each((_, el) => {
    let src = $(el).attr('src') || $(el).attr('data-original') || '';
    if (!/tildacdn\.com/.test(src) || /tildacopy|tildalabel/.test(src)) return;
    src = src.replace(/^\/\//,'https://');
    urls.set(src, true);
  });
}
const list = [...urls.keys()];
await fs.writeFile('.cache/images.json', JSON.stringify(list, null, 1));
console.log('unique images:', list.length);
console.log(list.slice(0,5).join('\n'));
