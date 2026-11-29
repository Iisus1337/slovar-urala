import fs from 'node:fs/promises';
import path from 'node:path';

const list = JSON.parse(await fs.readFile('.cache/images.json', 'utf8'));
await fs.mkdir('public/images', { recursive: true });

function localName(u) {
  const url = new URL(u);
  const parts = url.pathname.split('/').filter(Boolean); // [hash, '-', 'empty', 'file.jpg']
  const hash = parts[0];
  const file = parts[parts.length - 1].replace(/[^\w.\-]+/g, '_');
  return `${hash}__${file}`;
}

let ok = 0, bytes = 0;
const fails = [];
const queue = [...list];
async function worker() {
  while (queue.length) {
    const u = queue.shift();
    const name = localName(u);
    try {
      const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; SiteMigration/1.0)' } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      await fs.writeFile(path.join('public/images', name), buf);
      ok++; bytes += buf.length;
      if (ok % 50 === 0) console.log(`images ${ok}/${list.length} ${(bytes/1048576).toFixed(1)}MB`);
    } catch (e) {
      fails.push(u + ' :: ' + e.message);
    }
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log(`DONE images ok=${ok} fail=${fails.length} total=${(bytes/1048576).toFixed(1)}MB`);
if (fails.length) await fs.writeFile('.cache/image-fails.txt', fails.join('\n'));
