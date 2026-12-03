/**
 * Готовит контуры 8 регионов Урала из Natural Earth (admin-1, 1:10 млн).
 *
 * Запускается вручную, нужен интернет:  node scripts/build-map-regions.mjs
 * Результат public/data/ural-regions.json коммитится, поэтому сам сайт
 * работает без сети и без внешних тайлов. Исходник кешируется в .cache/.
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const SOURCE =
  'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson';
const CACHE = '.cache/ne_10m_admin_1.geojson';
const OUT = 'public/data/ural-regions.json';

/** Упрощение Дугласа–Пекера: выкидывает точки, почти лежащие на отрезке. */
const EPSILON = 0.0035;
/** Совсем маленькие островки и анклавы на такой карте только шумят. */
const MIN_AREA = 0.002;
/** До 0.0001° — это примерно 10 м, точнее для схемы не нужно. */
const ROUND = 4;

const REGIONS = [
  { source: 'Sverdlovsk', slug: 'sverdlovskaya', name: 'Свердловская область', short: 'Свердловская' },
  { source: 'Chelyabinsk', slug: 'chelyabinskaya', name: 'Челябинская область', short: 'Челябинская' },
  { source: 'Kurgan', slug: 'kurganskaya', name: 'Курганская область', short: 'Курганская' },
  { source: "Tyumen'", slug: 'tyumenskaya', name: 'Тюменская область', short: 'Тюменская' },
  { source: 'Orenburg', slug: 'orenburgskaya', name: 'Оренбургская область', short: 'Оренбургская' },
  { source: "Perm'", slug: 'permskiy-kray', name: 'Пермский край', short: 'Пермский край' },
  { source: 'Bashkortostan', slug: 'bashkortostan', name: 'Республика Башкортостан', short: 'Башкортостан' },
  { source: 'Udmurt', slug: 'udmurtiya', name: 'Удмуртская Республика', short: 'Удмуртия' },
];

async function loadSource() {
  try {
    return JSON.parse(await fs.readFile(CACHE, 'utf8'));
  } catch {
    const response = await fetch(SOURCE, { signal: AbortSignal.timeout(180000) });
    if (!response.ok) throw new Error(`Natural Earth: ${response.status} ${response.statusText}`);
    const text = await response.text();
    await fs.mkdir(path.dirname(CACHE), { recursive: true });
    await fs.writeFile(CACHE, text, 'utf8');
    return JSON.parse(text);
  }
}

function area(ring) {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += (ring[j][0] + ring[i][0]) * (ring[j][1] - ring[i][1]);
  }
  return Math.abs(sum / 2);
}

function simplify(ring, epsilon) {
  if (ring.length <= 4) return ring;
  const [first, last] = [ring[0], ring[ring.length - 1]];
  let index = -1;
  let maxDistance = 0;
  for (let i = 1; i < ring.length - 1; i += 1) {
    const [x, y] = ring[i];
    const dx = last[0] - first[0];
    const dy = last[1] - first[1];
    const scale = dx * dx + dy * dy;
    const t = scale === 0 ? 0 : Math.max(0, Math.min(1, ((x - first[0]) * dx + (y - first[1]) * dy) / scale));
    const distance = Math.hypot(x - (first[0] + t * dx), y - (first[1] + t * dy));
    if (distance > maxDistance) {
      maxDistance = distance;
      index = i;
    }
  }
  if (maxDistance <= epsilon || index === -1) return [first, last];
  const left = simplify(ring.slice(0, index + 1), epsilon);
  const right = simplify(ring.slice(index), epsilon);
  return [...left.slice(0, -1), ...right];
}

const roundPoints = (ring) => ring.map(([lng, lat]) => [Number(lng.toFixed(ROUND)), Number(lat.toFixed(ROUND))]);

function ringsOf(geometry) {
  if (!geometry) return [];
  if (geometry.type === 'Polygon') return geometry.coordinates;
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flat();
  return [];
}

const data = await loadSource();
const features = (data.features || []).filter(
  (feature) => feature.properties?.adm0_a3 === 'RUS' && REGIONS.some((region) => region.source === feature.properties.name),
);

if (features.length !== REGIONS.length) {
  console.error(`Ожидали ${REGIONS.length} регионов, нашли ${features.length}. Проверьте имена в Natural Earth.`);
  process.exit(1);
}

const regions = [];
for (const region of REGIONS) {
  const feature = features.find((item) => item.properties.name === region.source);
  const rings = ringsOf(feature.geometry)
    .filter((ring) => ring.length >= 4 && area(ring) >= MIN_AREA)
    .map((ring) => roundPoints(simplify(ring, EPSILON)))
    .filter((ring) => ring.length >= 4);

  if (rings.length === 0) throw new Error(`Пустая геометрия: ${region.source}`);

  const largest = rings.reduce((best, ring) => (area(ring) > area(best) ? ring : best), rings[0]);
  const label = largest.reduce(([lng, lat], [x, y]) => [lng + x, lat + y], [0, 0]).map((value) => value / largest.length);

  regions.push({
    slug: region.slug,
    name: region.name,
    short: region.short,
    label: label.map((value) => Number(value.toFixed(3))),
    rings,
  });
}

const all = regions.flatMap((region) => region.rings.flat());
const bbox = [
  Math.min(...all.map(([lng]) => lng)),
  Math.min(...all.map(([, lat]) => lat)),
  Math.max(...all.map(([lng]) => lng)),
  Math.max(...all.map(([, lat]) => lat)),
].map((value) => Number(value.toFixed(3)));

const body = JSON.stringify({
  source: 'Natural Earth 1:10m admin-1, naturalearthdata.com (public domain)',
  bbox,
  regions,
});

await fs.mkdir(path.dirname(OUT), { recursive: true });
await fs.writeFile(OUT, body, 'utf8');

const points = regions.reduce((sum, region) => sum + region.rings.reduce((n, ring) => n + ring.length, 0), 0);
console.log(
  `ural-regions.json: ${regions.length} регионов, ${points} точек, ${(Buffer.byteLength(body) / 1024).toFixed(0)} КБ`,
);
