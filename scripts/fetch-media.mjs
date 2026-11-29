/**
 * Скачивает полноразмерные изображения, озвучку статей и фоновое видео главной.
 * Пишет .cache/media.json — карту «страница → аудио/видео/координаты карты».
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
  s = s.replace(/\/-\/[^/]+\/(?:[^/]+\/)?/, '/'); // /-/empty/file.jpg → /file.jpg
  return s;
};

const localImageName = (url) => {
  try {
    const u = new URL(url);
    const parts = u.pathname.split('/').filter(Boolean);
    return `${parts[0]}__${parts[parts.length - 1].replace(/[^\w.\-]+/g, '_')}`;
  } catch {
    return '';
  }
};

const images = new Map(); // localName -> remote url
const media = {};

for (const slug of slugs) {
  const file = `.cache/html/${slug === 'index' ? 'index' : slug.replace(/\//g, '__')}.html`;
  const html = await fs.readFile(file, 'utf8');
  const $ = cheerio.load(html);

  const addImage = (raw) => {
    const remote = toStatic(raw);
    if (!remote || /tildacopy|tildalabel|\.svg($|\?)/i.test(remote)) return;
    const name = localImageName(remote);
    if (name) images.set(name, remote);
  };

  $('img[data-original]').each((_, el) => addImage($(el).attr('data-original')));
  $('img[src]').each((_, el) => addImage($(el).attr('src')));
  $('.t-bgimg[data-original]').each((_, el) => addImage($(el).attr('data-original')));
  $('[style*="url("]').each((_, el) => {
    const m = ($(el).attr('style') || '').match(/url\(['"]?([^'")]+)['"]?\)/);
    if (m) addImage(m[1]);
  });

  // озвучка статьи
  const audioSrc = html.match(/<source src="(https:\/\/dl\.dropbox\.com[^"]+)"/i)?.[1];
  // видео Rutube
  const vTag = html.match(/<div[^>]*data-videolazy-id="[^"]+"[^>]*>/i)?.[0] || '';
  const vType = vTag.match(/data-videolazy-type="([^"]+)"/i)?.[1] || '';
  const vId = vTag.match(/data-videolazy-id="([^"]+)"/i)?.[1] || '';
  let videoUrl = '';
  if (vType === 'rutube') videoUrl = 'https://rutube.ru/play/embed/' + vId + '/';
  else if (vType === 'youtube') videoUrl = 'https://www.youtube.com/embed/' + vId;
  else if (vType === 'vkvideo') {
    const vk = vId.match(/video(-?\d+)_(\d+)/);
    if (vk) videoUrl = 'https://vkvideo.ru/video_ext.php?oid=' + vk[1] + '&id=' + vk[2] + '&hd=2';
  }
  // маркер Яндекс-карты
  const markers = html.match(/arMapMarkers\d+\s*=\s*\[(\{[\s\S]*?\})\s*,?\s*\];/i)?.[1];
  let map = null;
  if (markers) {
    const lat = markers.match(/lat:\s*"([^"]+)"/)?.[1];
    const lng = markers.match(/lng:\s*"([^"]+)"/)?.[1];
    const title = markers.match(/title:\s*"([^"]*)"/)?.[1];
    if (lat && lng) map = { lat, lng, title: title || '' };
  }

  if (slug !== 'index') {
    media[slug] = {
      audio: audioSrc ? `/audio/${slug}.m4a` : '',
      audioRemote: audioSrc ? audioSrc.replace(/dl=0/, 'dl=1') : '',
      video: videoUrl,
      map,
    };
  }
}

// фоновое видео главной
const homeHtml = await fs.readFile('.cache/html/index.html', 'utf8');
const heroSrc = homeHtml.match(/<source src="(https:\/\/dl\.dropbox\.com[^"]+\.mp4[^"]*)"/i)?.[1];
if (heroSrc) {
  media.__hero = { video: '/video/hero.mp4', remote: heroSrc.replace(/&amp;/g, '&').replace(/dl=0/, 'dl=1') };
}

await fs.writeFile('.cache/media.json', JSON.stringify(media, null, 1));
console.log('images:', images.size, '| audio:', Object.values(media).filter((m) => m.audioRemote).length, '| video:', Object.values(media).filter((m) => m.video).length, '| maps:', Object.values(media).filter((m) => m.map).length, '| hero:', !!media.__hero);

/* ------------------------------- загрузка ------------------------------- */
const dl = async (url, dest, minBytes = 3000) => {
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 120000);
      const r = await fetch(url, { signal: ctrl.signal, headers: { 'user-agent': 'Mozilla/5.0' }, redirect: 'follow' });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const buf = Buffer.from(await r.arrayBuffer());
      clearTimeout(timer);
      if (buf.length < minBytes) throw new Error('too small ' + buf.length);
      await fs.mkdir(path.dirname(dest), { recursive: true });
      await fs.writeFile(dest, buf);
      return buf.length;
    } catch (e) {
      if (attempt === 3) return 0;
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
};

const queue = [...images.entries()];
let done = 0, bytes = 0, fails = 0;
async function worker() {
  while (queue.length) {
    const [name, remote] = queue.shift();
    const size = await dl(remote, path.join('public/images', name));
    if (size) { done++; bytes += size; } else { fails++; console.log('FAIL image', remote); }
    if (done % 100 === 0 && done) console.log(`images ${done}/${images.size} ${(bytes / 1048576).toFixed(1)}MB`);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log(`images done=${done} fail=${fails} ${(bytes / 1048576).toFixed(1)}MB`);

// аудио
const audioJobs = Object.entries(media).filter(([slug, m]) => slug !== '__hero' && m.audioRemote);
const audioQueue = [...audioJobs];
let aDone = 0, aBytes = 0, aFails = 0;
async function audioWorker() {
  while (audioQueue.length) {
    const [slug, m] = audioQueue.shift();
    const size = await dl(m.audioRemote, path.join('public/audio', `${slug}.m4a`), 5000);
    if (size) { aDone++; aBytes += size; } else { aFails++; console.log('FAIL audio', slug); }
    if (aDone % 100 === 0 && aDone) console.log(`audio ${aDone}/${audioJobs.length} ${(aBytes / 1048576).toFixed(1)}MB`);
  }
}
await Promise.all(Array.from({ length: 6 }, audioWorker));
console.log(`audio done=${aDone} fail=${aFails} ${(aBytes / 1048576).toFixed(1)}MB`);

// фоновое видео
if (media.__hero) {
  const size = await dl(media.__hero.remote, 'public/video/hero.mp4', 100000);
  console.log('hero video:', size ? (size / 1048576).toFixed(1) + 'MB' : 'FAILED');
}
