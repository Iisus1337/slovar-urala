/**
 * Переключение домена slovar-urala.ru на GitHub Pages.
 *
 * Зачем: российское оборудование ТСПУ обрывает TLS с ECH (Cloudflare включает
 * его по умолчанию с ноября 2024) и с июня 2025 обрезает ответы с адресов
 * Cloudflare первыми ~16 КБ. Пока домен идёт через прокси Cloudflare, сайт
 * в РФ не открывается. Поэтому записи переводятся в режим DNS only на
 * адреса GitHub Pages, которые не входят в сети Cloudflare.
 *
 * Токен: положить в файл .cf-token в корне проекта (в .gitignore).
 * Права токена: Zone → DNS → Edit, Zone → Settings → Read, Zone → Zone → Read.
 * Для удаления Custom Domains воркера нужно ещё Workers Routes → Edit;
 * без этого права шаг пропускается и печатается подсказка.
 *
 * Запуск: node scripts/setup-cloudflare-dns.mjs
 */
import fs from 'node:fs/promises';

const ZONE_NAME = 'slovar-urala.ru';
const GITHUB_PAGES_IPV4 = [
  '185.199.108.153',
  '185.199.109.153',
  '185.199.110.153',
  '185.199.111.153',
];
const GITHUB_PAGES_IPV6 = [
  '2606:50c0:8000::153',
  '2606:50c0:8001::153',
  '2606:50c0:8002::153',
  '2606:50c0:8003::153',
];
const PAGES_HOSTNAME = 'iisus1337.github.io';
const ACCOUNT_ID = 'c322c5a3c262540a7af04116ca249a0d';

const API = 'https://api.cloudflare.com/client/v4';

async function main() {
  let raw;
  let token;
  try {
    raw = await fs.readFile('.cf-token', 'utf8');
  } catch {
    console.error(
      'Нет файла .cf-token. Создайте токен на dash.cloudflare.com/profile/api-tokens\n' +
        '(шаблон Edit zone DNS, зона slovar-urala.ru) и сохраните строку в файл .cf-token.',
    );
    process.exit(1);
  }
  // Файл может содержать как чистый токен, так и строку из .env:
  // CLOUDFLARE_API_TOKEN=..., "..." или Bearer ....
  token = raw
    .trim()
    .replace(/^Bearer\s+/i, '')
    .replace(/^[A-Za-z0-9_]*\s*=\s*/, '')
    .replace(/^["'`]|["'`]$/g, '')
    .trim();
  if (!token) {
    console.error('.cf-token пустой.');
    process.exit(1);
  }

  async function api(method, path, body) {
    const res = await fetch(API + path, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    const json = await res.json().catch(() => ({}));
    return { ok: res.ok && json.success !== false, status: res.status, json };
  }

  const verify = await api('GET', '/user/tokens/verify');
  if (!verify.ok) {
    console.error('Токен недействителен:', verify.status, JSON.stringify(verify.json.errors ?? ''));
    process.exit(1);
  }
  console.log('Токен действителен.');

  const zones = await api('GET', `/zones?name=${encodeURIComponent(ZONE_NAME)}`);
  const zone = zones.json.result?.[0];
  if (!zone) {
    console.error('Зона', ZONE_NAME, 'не найдена или у токена нет доступа к ней.');
    process.exit(1);
  }
  console.log('Зона:', zone.name, zone.id, 'статус:', zone.status);

  // 1. Custom Domains воркера держат apex/www за прокси Cloudflare — убираем.
  const domains = await api('GET', `/accounts/${ACCOUNT_ID}/workers/domains`);
  if (!domains.ok) {
    console.log(
      '\n[шаг 1] Удалить Custom Domains воркера не удалось (у токена нет права Workers Routes → Edit).\n' +
        '         Сделайте вручную: Workers & Pages → slovar-urala → Settings → Domains & Routes,\n' +
        '         удалите slovar-urala.ru и www.slovar-urala.ru. Иначе Cloudflare может вернуть\n' +
        '         прокси на эти имена.',
    );
  } else {
    const ours = (domains.json.result ?? []).filter((d) =>
      [ZONE_NAME, `www.${ZONE_NAME}`].includes(d.hostname),
    );
    if (!ours.length) console.log('\n[шаг 1] Custom Domains воркера для наших имён не найдены.');
    for (const d of ours) {
      const del = await api('DELETE', `/accounts/${ACCOUNT_ID}/workers/domains/${d.id}`);
      console.log(`[шаг 1] Custom Domain ${d.hostname}:`, del.ok ? 'удалён' : `ошибка ${del.status}`);
    }
  }

  // 2. Переписываем записи apex и www на GitHub Pages без прокси.
  const records = await api('GET', `/zones/${zone.id}/dns_records?per_page=200`);
  if (!records.ok) {
    console.error('Не удалось прочитать DNS-записи:', records.status);
    process.exit(1);
  }
  const existing = (records.json.result ?? []).filter((r) =>
    [ZONE_NAME, `www.${ZONE_NAME}`].includes(r.name),
  );
  console.log('\nТекущие записи домена:');
  for (const r of existing) {
    console.log(`  ${r.type.padEnd(6)} ${r.name.padEnd(24)} → ${r.content}${r.proxied ? ' [прокси]' : ''}`);
  }

  for (const r of existing) {
    const del = await api('DELETE', `/zones/${zone.id}/dns_records/${r.id}`);
    if (!del.ok) {
      console.error(`  удаление ${r.type} ${r.name} — ошибка ${del.status}`);
      process.exit(1);
    }
  }
  console.log('Старые записи удалены.');

  const wanted = [
    ...GITHUB_PAGES_IPV4.map((ip) => ({ type: 'A', name: ZONE_NAME, content: ip })),
    ...GITHUB_PAGES_IPV6.map((ip) => ({ type: 'AAAA', name: ZONE_NAME, content: ip })),
    { type: 'CNAME', name: `www.${ZONE_NAME}`, content: PAGES_HOSTNAME },
  ];
  for (const rec of wanted) {
    const created = await api('POST', `/zones/${zone.id}/dns_records`, {
      ...rec,
      proxied: false,
      ttl: 1,
    });
    console.log(
      `  + ${rec.type.padEnd(6)} ${rec.name.padEnd(24)} → ${rec.content}`,
      created.ok ? 'ok' : `ошибка ${created.status} ${JSON.stringify(created.json.errors ?? '')}`,
    );
    if (!created.ok) process.exit(1);
  }

  console.log(
    '\nГотово: домен указывает на GitHub Pages напрямую (DNS only).\n' +
      'Дальше: GitHub Pages выпустит сертификат Let\'s Encrypt (обычно 1–15 минут),',
  );
}

await main();
